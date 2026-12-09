import { execFile } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { extname, join } from 'node:path';
import { promisify } from 'node:util';
import JSZip from 'jszip';
import mammoth from 'mammoth';
import { PDFParse } from 'pdf-parse';
import { createWorker } from 'tesseract.js';
import * as XLSX from 'xlsx';

const execFileAsync = promisify(execFile);

export const MAX_TASKY_FILE_BYTES = 15 * 1024 * 1024; // 15 MB per file
export const MAX_TASKY_TOTAL_BYTES = 35 * 1024 * 1024; // 35 MB per upload batch
export const MAX_TASKY_FILES = 6;
const ATTACHMENT_TTL_MS = 30 * 60 * 1000;
const MAX_STORED_ATTACHMENTS = 120;
const MAX_EXTRACTED_CHARS = 24000;

const IMAGE_EXTS = new Set(['jpg', 'jpeg', 'png', 'webp', 'gif', 'bmp']);
const DOC_EXTS = new Set(['pdf', 'doc', 'docx', 'txt', 'rtf', 'md']);
const SHEET_EXTS = new Set(['xls', 'xlsx', 'csv', 'ods']);
const SLIDE_EXTS = new Set(['ppt', 'pptx', 'odp']);
const CODE_EXTS = new Set([
  'js', 'jsx', 'ts', 'tsx', 'html', 'css', 'json', 'xml',
  'py', 'cpp', 'c', 'h', 'hpp', 'java', 'sql', 'yaml', 'yml', 'sh', 'tsv', 'log',
]);

export const SUPPORTED_EXTENSIONS = new Set([
  ...IMAGE_EXTS,
  ...DOC_EXTS,
  ...SHEET_EXTS,
  ...SLIDE_EXTS,
  ...CODE_EXTS,
]);

const EXECUTABLE_OR_DISALLOWED_MIMES = new Set([
  'application/x-msdownload',
  'application/x-executable',
  'application/x-mach-binary',
  'application/x-sh',
]);

// Short-lived in-memory attachment store scoped strictly to Tasky
const attachmentStore = new Map();

let ocrWorkerPromise = null;
async function getOcrWorker() {
  if (!ocrWorkerPromise) {
    ocrWorkerPromise = createWorker('eng', 1, {
      logger: () => {},
    }).catch((err) => {
      ocrWorkerPromise = null;
      throw err;
    });
  }
  return ocrWorkerPromise;
}

async function runOcr(buffer, timeoutMs = 12000) {
  try {
    const worker = await getOcrWorker();
    const result = await Promise.race([
      worker.recognize(buffer),
      new Promise((_, rej) => setTimeout(() => rej(new Error('OCR timeout')), timeoutMs)),
    ]);
    return String(result?.data?.text || '').replace(/\n{3,}/g, '\n\n').trim();
  } catch {
    return '';
  }
}

export function pruneTaskyAttachments() {
  const now = Date.now();
  for (const [id, item] of attachmentStore.entries()) {
    if (now - item.createdAt > ATTACHMENT_TTL_MS) {
      attachmentStore.delete(id);
    }
  }
  while (attachmentStore.size > MAX_STORED_ATTACHMENTS) {
    const oldestKey = attachmentStore.keys().next().value;
    if (!oldestKey) break;
    attachmentStore.delete(oldestKey);
  }
}

export function getTaskyAttachmentsByIds(ids) {
  pruneTaskyAttachments();
  if (!Array.isArray(ids)) return [];
  const out = [];
  for (const id of ids.slice(0, MAX_TASKY_FILES)) {
    if (typeof id !== 'string') continue;
    const found = attachmentStore.get(id);
    if (found) out.push(found);
  }
  return out;
}

function classifyExt(ext) {
  if (IMAGE_EXTS.has(ext)) return 'image';
  if (ext === 'pdf') return 'pdf';
  if (DOC_EXTS.has(ext)) return 'document';
  if (SHEET_EXTS.has(ext)) return 'spreadsheet';
  if (SLIDE_EXTS.has(ext)) return 'presentation';
  if (CODE_EXTS.has(ext)) return 'code';
  return 'other';
}

function decodeXmlEntities(str) {
  return String(str || '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_, h) => String.fromCharCode(parseInt(h, 16)));
}

function clampText(text, max = MAX_EXTRACTED_CHARS) {
  const clean = String(text || '').replace(/\r\n/g, '\n').replace(/\u0000/g, '').trim();
  if (clean.length <= max) return clean;
  return `${clean.slice(0, max)}\n\n[Truncated at ${max.toLocaleString()} characters for context efficiency]`;
}

function safeBaseName(name) {
  return String(name || 'attachment')
    .replace(/[\r\n\0/\\]+/g, '_')
    .trim()
    .slice(0, 140) || 'attachment';
}

function imageMimeForExt(ext, fallbackMime) {
  switch (ext) {
    case 'jpg':
    case 'jpeg':
      return 'image/jpeg';
    case 'png':
      return 'image/png';
    case 'webp':
      return 'image/webp';
    case 'gif':
      return 'image/gif';
    case 'bmp':
      return 'image/bmp';
    default:
      return fallbackMime && fallbackMime.startsWith('image/') ? fallbackMime : 'image/png';
  }
}

async function normalizeImageForVision(buffer, ext, workDir, fallbackMime) {
  let outBuf = buffer;
  let outMime = imageMimeForExt(ext, fallbackMime);

  // Convert BMP or oversized images to compact PNG/JPEG via macOS sips
  if (ext === 'bmp' || buffer.length > 1.8 * 1024 * 1024) {
    try {
      const inPath = join(workDir, `in.${ext}`);
      const outPath = join(workDir, 'norm.jpg');
      writeFileSync(inPath, buffer);
      await execFileAsync('/usr/bin/sips', ['-s', 'format', 'jpeg', '-Z', '1600', inPath, '--out', outPath], {
        timeout: 10000,
      });
      outBuf = readFileSync(outPath);
      outMime = 'image/jpeg';
    } catch {
      outBuf = buffer;
    }
  }

  return {
    dataUrl: `data:${outMime};base64,${outBuf.toString('base64')}`,
    ocrBuffer: ext === 'bmp' || ext === 'webp' ? outBuf : buffer,
  };
}

async function extractPdf(buffer) {
  const parser = new PDFParse({ data: new Uint8Array(buffer) });
  try {
    const textResult = await parser.getText();
    let extracted = String(textResult?.text || '').trim();
    const pageCount = Number(textResult?.total || 0);
    let ocrText = '';
    let fallbackImageUrl = '';

    // Scanned PDF fallback: render first pages and run OCR + attach first page for vision
    if (extracted.replace(/\s+/g, '').length < 40) {
      try {
        const shots = await parser.getScreenshot({ first: 2, scale: 1.5 });
        const pages = shots?.pages || [];
        const ocrParts = [];
        for (let i = 0; i < pages.length; i++) {
          const png = pages[i]?.data;
          if (!png) continue;
          if (i === 0) {
            fallbackImageUrl = `data:image/png;base64,${Buffer.from(png).toString('base64')}`;
          }
          const txt = await runOcr(Buffer.from(png), 10000);
          if (txt) ocrParts.push(`[Page ${i + 1} OCR]\n${txt}`);
        }
        ocrText = ocrParts.join('\n\n');
      } catch {}
    }

    return {
      extractedText: clampText(extracted || ocrText),
      ocrText: extracted ? '' : clampText(ocrText),
      imageDataUrl: fallbackImageUrl,
      meta: { pageCount },
    };
  } finally {
    await parser.destroy().catch(() => {});
  }
}

async function extractWordOrRtf(buffer, ext, workDir) {
  if (ext === 'docx') {
    const res = await mammoth.extractRawText({ buffer });
    return { extractedText: clampText(res?.value || ''), meta: {} };
  }
  const tmpPath = join(workDir, `doc.${ext}`);
  writeFileSync(tmpPath, buffer);
  try {
    const { stdout } = await execFileAsync('/usr/bin/textutil', ['-convert', 'txt', '-stdout', tmpPath], {
      timeout: 10000,
      maxBuffer: 8 * 1024 * 1024,
    });
    return { extractedText: clampText(stdout || ''), meta: {} };
  } catch {
    // Clean printable ASCII fallback for legacy binary .doc if textutil rejects
    const text = buffer
      .toString('latin1')
      .replace(/[^\x20-\x7E\n\t]+/g, ' ')
      .replace(/ {3,}/g, ' ')
      .trim();
    return { extractedText: clampText(text), meta: {} };
  }
}

function extractSpreadsheet(buffer) {
  const wb = XLSX.read(buffer, { type: 'buffer', cellFormula: false, cellHTML: false });
  const parts = [];
  for (const name of wb.SheetNames.slice(0, 8)) {
    const sheet = wb.Sheets[name];
    if (!sheet) continue;
    const csv = XLSX.utils.sheet_to_csv(sheet, { blankrows: false });
    const rows = csv.split('\n').filter((r) => r.trim().length > 0);
    parts.push(`### Sheet: ${name} (${rows.length} non-empty rows)\n${rows.slice(0, 220).join('\n')}`);
  }
  return {
    extractedText: clampText(parts.join('\n\n')),
    meta: { sheetCount: wb.SheetNames.length },
  };
}

async function extractPresentation(buffer, ext, workDir) {
  if (ext === 'pptx') {
    const zip = await JSZip.loadAsync(buffer);
    const slideFiles = Object.keys(zip.files)
      .filter((k) => /^ppt\/slides\/slide\d+\.xml$/i.test(k))
      .sort((a, b) => {
        const na = Number(a.match(/slide(\d+)/i)?.[1] || 0);
        const nb = Number(b.match(/slide(\d+)/i)?.[1] || 0);
        return na - nb;
      });
    const slides = [];
    for (let i = 0; i < slideFiles.length; i++) {
      const xml = await zip.files[slideFiles[i]].async('string');
      const runs = [...xml.matchAll(/<a:t[^>]*>([\s\S]*?)<\/a:t>/g)].map((m) => decodeXmlEntities(m[1]));
      const text = runs.join(' ').replace(/\s+/g, ' ').trim();
      if (text) slides.push(`Slide ${i + 1}: ${text}`);
    }
    return {
      extractedText: clampText(slides.join('\n\n')),
      meta: { slideCount: slideFiles.length },
    };
  }

  if (ext === 'odp') {
    const zip = await JSZip.loadAsync(buffer);
    const contentXml = await zip.files['content.xml']?.async('string');
    if (contentXml) {
      const paras = [...contentXml.matchAll(/<text:(?:h|p)[^>]*>([\s\S]*?)<\/text:(?:h|p)>/g)]
        .map((m) => decodeXmlEntities(m[1].replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim())
        .filter(Boolean);
      return { extractedText: clampText(paras.join('\n')), meta: {} };
    }
  }

  // Legacy binary .ppt fallback
  const tmpPath = join(workDir, `slides.${ext}`);
  writeFileSync(tmpPath, buffer);
  const raw = buffer
    .toString('utf8')
    .replace(/[^\x20-\x7E\n\t]+/g, ' ')
    .replace(/ {3,}/g, ' ')
    .trim();
  return { extractedText: clampText(raw), meta: {} };
}

function extractTextOrCode(buffer, ext) {
  if (buffer.includes(0)) {
    throw Object.assign(new Error(`File ".${ext}" appears to contain binary data rather than UTF-8 text.`), { status: 400 });
  }
  const raw = buffer.toString('utf8').replace(/^\uFEFF/, '');
  const lines = raw.split(/\r?\n/);
  const numbered =
    CODE_EXTS.has(ext) && lines.length <= 800
      ? lines.map((l, idx) => `${String(idx + 1).padStart(3, ' ')} | ${l}`).join('\n')
      : raw;
  return {
    extractedText: clampText(numbered),
    meta: { lineCount: lines.length },
  };
}

export async function processTaskyUploadFile(fileObj, clientExtra = null) {
  const name = safeBaseName(fileObj.name);
  const ext = extname(name).replace(/^\./, '').toLowerCase();
  const mime = String(fileObj.type || '').toLowerCase();

  if (!ext || !SUPPORTED_EXTENSIONS.has(ext)) {
    throw Object.assign(
      new Error(`Unsupported file "${name}". Supported formats include images, PDF, Word, Excel/CSV, PowerPoint, and code/text files.`),
      { status: 400 },
    );
  }
  if (mime && EXECUTABLE_OR_DISALLOWED_MIMES.has(mime) && ext !== 'sh') {
    throw Object.assign(new Error(`Executable file type "${mime}" is not permitted.`), { status: 400 });
  }

  const buffer = Buffer.from(await fileObj.arrayBuffer());
  if (buffer.length === 0) {
    throw Object.assign(new Error(`File "${name}" is empty.`), { status: 400 });
  }
  if (buffer.length > MAX_TASKY_FILE_BYTES) {
    throw Object.assign(new Error(`File "${name}" exceeds the 15 MB limit.`), { status: 400 });
  }

  const category = classifyExt(ext);
  const workDir = mkdtempSync(join(tmpdir(), 'dayora-tasky-'));

  try {
    let extractedText = '';
    let ocrText = '';
    let imageDataUrl = '';
    let previewDataUrl = '';
    let meta = {};

    if (category === 'image') {
      const norm = await normalizeImageForVision(buffer, ext, workDir, mime);
      imageDataUrl = norm.dataUrl;
      previewDataUrl = norm.dataUrl;
      ocrText = await runOcr(norm.ocrBuffer, 10000);
      extractedText = ocrText ? `[OCR text extracted from image]\n${ocrText}` : '';
    } else if (category === 'pdf') {
      const clientText = typeof clientExtra?.extractedText === 'string' ? clampText(clientExtra.extractedText.trim()) : '';
      const clientMeta = clientExtra?.meta && typeof clientExtra.meta === 'object' ? clientExtra.meta : {};
      const clientImages = Array.isArray(clientExtra?.pageImages)
        ? clientExtra.pageImages.filter((u) => typeof u === 'string' && u.startsWith('data:image/')).slice(0, 2)
        : [];
      if (clientText || clientImages.length) {
        extractedText = clientText;
        imageDataUrl = clientImages[0] || '';
        previewDataUrl = clientImages[0] || '';
        meta = { ...clientMeta, clientProcessed: true };
      } else {
        const pdf = await extractPdf(buffer).catch((err) => {
          throw Object.assign(
            new Error(`Could not read PDF "${name}": ${err?.message || 'file may be corrupted or encrypted.'}`),
            { status: 422, extractionStatus: 'failed' },
          );
        });
        extractedText = pdf.extractedText;
        ocrText = pdf.ocrText;
        imageDataUrl = pdf.imageDataUrl;
        meta = pdf.meta;
      }
      if (!extractedText.trim() && !imageDataUrl) {
        throw Object.assign(
          new Error(`Could not extract readable text from "${name}". The PDF may be corrupted, password-protected, or contain unreadable scans.`),
          { status: 422, extractionStatus: 'failed' },
        );
      }
    } else if (ext === 'doc' || ext === 'docx' || ext === 'rtf') {
      const doc = await extractWordOrRtf(buffer, ext, workDir);
      extractedText = doc.extractedText;
      meta = doc.meta;
    } else if (category === 'spreadsheet') {
      const sheet = extractSpreadsheet(buffer);
      extractedText = sheet.extractedText;
      meta = sheet.meta;
    } else if (category === 'presentation') {
      const pres = await extractPresentation(buffer, ext, workDir);
      extractedText = pres.extractedText;
      meta = pres.meta;
    } else {
      const txt = extractTextOrCode(buffer, ext);
      extractedText = txt.extractedText;
      meta = txt.meta;
    }

    const id = randomUUID();
    const record = {
      id,
      name,
      ext,
      mime: mime || 'application/octet-stream',
      size: buffer.length,
      category,
      extractedText,
      ocrText,
      imageDataUrl,
      previewDataUrl,
      meta,
      createdAt: Date.now(),
    };

    pruneTaskyAttachments();
    attachmentStore.set(id, record);

    return {
      id: record.id,
      name: record.name,
      ext: record.ext,
      size: record.size,
      category: record.category,
      previewDataUrl: record.previewDataUrl,
      charCount: record.extractedText.length,
      hasVision: Boolean(record.imageDataUrl),
      meta: record.meta,
    };
  } finally {
    rmSync(workDir, { recursive: true, force: true });
  }
}
