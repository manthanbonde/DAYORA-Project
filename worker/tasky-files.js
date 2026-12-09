export const MAX_TASKY_FILE_BYTES = 15 * 1024 * 1024; // 15 MB per file
export const MAX_TASKY_TOTAL_BYTES = 35 * 1024 * 1024; // 35 MB per upload batch
export const MAX_TASKY_FILES = 6;
const ATTACHMENT_TTL_SEC = 30 * 60;
const ATTACHMENT_TTL_MS = ATTACHMENT_TTL_SEC * 1000;
const MAX_MEMORY_ATTACHMENTS = 40;
const MAX_EXTRACTED_CHARS = 24_000;
const MAX_VISION_IMAGE_BYTES = 4 * 1024 * 1024; // 4 MB cap for base64 vision payload in Workers RAM/KV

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

const memoryAttachmentStore = new Map();

function pruneMemoryStore() {
  const now = Date.now();
  for (const [id, item] of memoryAttachmentStore.entries()) {
    if (now - item.createdAt > ATTACHMENT_TTL_MS) {
      memoryAttachmentStore.delete(id);
    }
  }
  while (memoryAttachmentStore.size > MAX_MEMORY_ATTACHMENTS) {
    const oldest = memoryAttachmentStore.keys().next().value;
    if (!oldest) break;
    memoryAttachmentStore.delete(oldest);
  }
}

export async function saveTaskyAttachment(env, record) {
  if (env?.TASKY_ATTACHMENTS && typeof env.TASKY_ATTACHMENTS.put === 'function') {
    await env.TASKY_ATTACHMENTS.put(`att:${record.id}`, JSON.stringify(record), {
      expirationTtl: ATTACHMENT_TTL_SEC,
    });
    return;
  }
  pruneMemoryStore();
  memoryAttachmentStore.set(record.id, record);
}

export async function getTaskyAttachmentsByIds(env, ids) {
  if (!Array.isArray(ids) || !ids.length) return [];
  const cleanIds = ids.filter((id) => typeof id === 'string' && id.length > 0).slice(0, MAX_TASKY_FILES);
  if (!cleanIds.length) return [];

  if (env?.TASKY_ATTACHMENTS && typeof env.TASKY_ATTACHMENTS.get === 'function') {
    const records = await Promise.all(
      cleanIds.map((id) => env.TASKY_ATTACHMENTS.get(`att:${id}`, 'json').catch(() => null)),
    );
    return records.filter(Boolean);
  }

  pruneMemoryStore();
  return cleanIds.map((id) => memoryAttachmentStore.get(id)).filter(Boolean);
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

function safeBaseName(name) {
  return (
    String(name || 'attachment')
      .replace(/[\r\n\0/\\]+/g, '_')
      .trim()
      .slice(0, 140) || 'attachment'
  );
}

function clampText(text, max = MAX_EXTRACTED_CHARS) {
  const clean = String(text || '').replace(/\r\n/g, '\n').replace(/\u0000/g, '').trim();
  if (clean.length <= max) return clean;
  return `${clean.slice(0, max)}\n\n[Truncated at ${max.toLocaleString()} characters for context efficiency]`;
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

function bytesToBase64(bytes) {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

async function decompressRaw(bytes, format) {
  const ds = new DecompressionStream(format);
  const readPromise = new Response(ds.readable).arrayBuffer().catch(() => null);
  const writer = ds.writable.getWriter();
  try {
    await writer.write(bytes);
    await writer.close();
  } catch {
    await writer.abort().catch(() => {});
    return null;
  }
  const ab = await readPromise;
  return ab ? new Uint8Array(ab) : null;
}

async function extractZipEntries(bytes, pathFilter) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  // Locate End of Central Directory (0x06054b50)
  const minPos = Math.max(0, bytes.length - 65557);
  let eocdPos = -1;
  for (let i = bytes.length - 22; i >= minPos; i--) {
    if (view.getUint32(i, true) === 0x06054b50) {
      eocdPos = i;
      break;
    }
  }
  if (eocdPos === -1) {
    throw new Error('Invalid ZIP archive.');
  }

  const cdOffset = view.getUint32(eocdPos + 16, true);
  const totalEntries = view.getUint16(eocdPos + 10, true);
  const decoder = new TextDecoder('utf-8', { fatal: false });
  const out = new Map();

  let pos = cdOffset;
  for (let idx = 0; idx < totalEntries && pos + 46 <= bytes.length; idx++) {
    if (view.getUint32(pos, true) !== 0x02014b50) break;
    const method = view.getUint16(pos + 10, true);
    const compSize = view.getUint32(pos + 20, true);
    const nameLen = view.getUint16(pos + 28, true);
    const extraLen = view.getUint16(pos + 30, true);
    const commentLen = view.getUint16(pos + 32, true);
    const localHeaderOffset = view.getUint32(pos + 42, true);
    const entryName = decoder.decode(bytes.subarray(pos + 46, pos + 46 + nameLen));
    pos += 46 + nameLen + extraLen + commentLen;

    if (pathFilter && !pathFilter(entryName)) continue;
    if (localHeaderOffset + 30 > bytes.length) continue;
    if (view.getUint32(localHeaderOffset, true) !== 0x04034b50) continue;

    const lNameLen = view.getUint16(localHeaderOffset + 26, true);
    const lExtraLen = view.getUint16(localHeaderOffset + 28, true);
    const dataStart = localHeaderOffset + 30 + lNameLen + lExtraLen;
    const compData = bytes.subarray(dataStart, Math.min(bytes.length, dataStart + compSize));

    let raw;
    if (method === 0) {
      raw = compData;
    } else if (method === 8) {
      raw = await decompressRaw(compData, 'deflate-raw').catch(() => null);
    } else {
      continue;
    }
    if (raw) {
      out.set(entryName, decoder.decode(raw));
    }
  }
  return out;
}

async function extractDocx(bytes) {
  const entries = await extractZipEntries(bytes, (name) => name === 'word/document.xml');
  const xml = entries.get('word/document.xml');
  if (!xml) return { extractedText: '', meta: {} };

  const paragraphs = xml
    .split(/<\/w:p>/i)
    .map((p) => {
      const runs = [...p.matchAll(/<w:t[^>]*>([\s\S]*?)<\/w:t>/gi)].map((m) => decodeXmlEntities(m[1]));
      return runs.join('').replace(/\s+/g, ' ').trim();
    })
    .filter(Boolean);

  return { extractedText: clampText(paragraphs.join('\n\n')), meta: {} };
}

async function extractPptx(bytes) {
  const entries = await extractZipEntries(bytes, (name) => /^ppt\/slides\/slide\d+\.xml$/i.test(name));
  const slideFiles = [...entries.keys()].sort((a, b) => {
    const na = Number(a.match(/slide(\d+)/i)?.[1] || 0);
    const nb = Number(b.match(/slide(\d+)/i)?.[1] || 0);
    return na - nb;
  });

  const slides = [];
  for (let i = 0; i < slideFiles.length; i++) {
    const xml = entries.get(slideFiles[i]) || '';
    const runs = [...xml.matchAll(/<a:t[^>]*>([\s\S]*?)<\/a:t>/gi)].map((m) => decodeXmlEntities(m[1]));
    const text = runs.join(' ').replace(/\s+/g, ' ').trim();
    if (text) slides.push(`Slide ${i + 1}: ${text}`);
  }
  return {
    extractedText: clampText(slides.join('\n\n')),
    meta: { slideCount: slideFiles.length },
  };
}

async function extractOdp(bytes) {
  const entries = await extractZipEntries(bytes, (name) => name === 'content.xml');
  const xml = entries.get('content.xml');
  if (!xml) return { extractedText: '', meta: {} };
  const paras = [...xml.matchAll(/<text:(?:h|p)[^>]*>([\s\S]*?)<\/text:(?:h|p)>/gi)]
    .map((m) => decodeXmlEntities(m[1].replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim())
    .filter(Boolean);
  return { extractedText: clampText(paras.join('\n')), meta: {} };
}

async function extractXlsx(bytes) {
  const entries = await extractZipEntries(
    bytes,
    (name) => name === 'xl/sharedStrings.xml' || /^xl\/worksheets\/sheet\d+\.xml$/i.test(name),
  );
  const sharedXml = entries.get('xl/sharedStrings.xml') || '';
  const sharedStrings = [...sharedXml.matchAll(/<si>([\s\S]*?)<\/si>/gi)].map((m) =>
    [...m[1].matchAll(/<t[^>]*>([\s\S]*?)<\/t>/gi)].map((t) => decodeXmlEntities(t[1])).join(''),
  );

  const sheetNames = [...entries.keys()]
    .filter((k) => /^xl\/worksheets\/sheet\d+\.xml$/i.test(k))
    .sort((a, b) => {
      const na = Number(a.match(/sheet(\d+)/i)?.[1] || 0);
      const nb = Number(b.match(/sheet(\d+)/i)?.[1] || 0);
      return na - nb;
    })
    .slice(0, 8);

  const parts = [];
  for (let sIdx = 0; sIdx < sheetNames.length; sIdx++) {
    const xml = entries.get(sheetNames[sIdx]) || '';
    const rows = [];
    for (const rowMatch of xml.matchAll(/<row[^>]*>([\s\S]*?)<\/row>/gi)) {
      const cells = [];
      for (const cellMatch of rowMatch[1].matchAll(/<c([^>]*)>([\s\S]*?)<\/c>/gi)) {
        const attrs = cellMatch[1] || '';
        const body = cellMatch[2] || '';
        const typeMatch = attrs.match(/\bt="([^"]+)"/i);
        const cellType = typeMatch ? typeMatch[1] : '';
        if (cellType === 'inlineStr') {
          const inline = [...body.matchAll(/<t[^>]*>([\s\S]*?)<\/t>/gi)].map((t) => decodeXmlEntities(t[1])).join('');
          cells.push(inline);
        } else {
          const valMatch = body.match(/<v[^>]*>([\s\S]*?)<\/v>/i);
          const rawVal = valMatch ? valMatch[1] : '';
          if (cellType === 's') {
            cells.push(sharedStrings[Number(rawVal)] ?? '');
          } else {
            cells.push(decodeXmlEntities(rawVal));
          }
        }
      }
      if (cells.some((c) => c.trim().length > 0)) {
        rows.push(cells.join(','));
      }
      if (rows.length >= 220) break;
    }
    parts.push(`### Sheet ${sIdx + 1} (${rows.length} non-empty rows)\n${rows.join('\n')}`);
  }

  return {
    extractedText: clampText(parts.join('\n\n')),
    meta: { sheetCount: sheetNames.length },
  };
}

function unescapePdfLiteral(str) {
  return String(str || '')
    .replace(/\\n/g, '\n')
    .replace(/\\r/g, '\r')
    .replace(/\\t/g, '\t')
    .replace(/\\([()\\])/g, '$1')
    .replace(/\\([0-7]{1,3})/g, (_, oct) => String.fromCharCode(parseInt(oct, 8)));
}

function decodePdfLiteralString(raw) {
  const unescaped = unescapePdfLiteral(raw);
  // UTF-16BE BOM (\xFE\xFF)
  if (unescaped.length >= 2 && unescaped.charCodeAt(0) === 0xfe && unescaped.charCodeAt(1) === 0xff) {
    let out = '';
    for (let i = 2; i + 1 < unescaped.length; i += 2) {
      out += String.fromCharCode((unescaped.charCodeAt(i) << 8) | unescaped.charCodeAt(i + 1));
    }
    return out;
  }
  return unescaped;
}

function parseToUnicodeCMap(cmapText, map) {
  for (const blk of cmapText.matchAll(/beginbfchar([\s\S]*?)endbfchar/g)) {
    for (const m of blk[1].matchAll(/<([0-9a-fA-F]+)>\s*<([0-9a-fA-F]+)>/g)) {
      const src = m[1].toUpperCase();
      const dstHex = m[2];
      let dst = '';
      for (let i = 0; i + 3 < dstHex.length; i += 4) {
        dst += String.fromCodePoint(parseInt(dstHex.slice(i, i + 4), 16));
      }
      if (!dst && dstHex.length >= 2) {
        dst = String.fromCharCode(parseInt(dstHex, 16));
      }
      if (dst) map.set(src, dst);
    }
  }
  for (const blk of cmapText.matchAll(/beginbfrange([\s\S]*?)endbfrange/g)) {
    for (const m of blk[1].matchAll(/<([0-9a-fA-F]+)>\s*<([0-9a-fA-F]+)>\s*<([0-9a-fA-F]+)>/g)) {
      const start = parseInt(m[1], 16);
      const end = parseInt(m[2], 16);
      let dstCode = parseInt(m[3], 16);
      const padLen = m[1].length;
      if (end >= start && end - start <= 512) {
        for (let c = start; c <= end; c++) {
          const key = c.toString(16).toUpperCase().padStart(padLen, '0');
          map.set(key, String.fromCodePoint(dstCode++));
        }
      }
    }
  }
}

function decodePdfHexString(hexRaw, cmap) {
  const hex = String(hexRaw || '').replace(/\s+/g, '').toUpperCase();
  if (!hex) return '';
  if (hex.startsWith('FEFF') && hex.length >= 8) {
    let out = '';
    for (let i = 4; i + 3 < hex.length; i += 4) {
      out += String.fromCharCode(parseInt(hex.slice(i, i + 4), 16));
    }
    return out;
  }
  if (cmap && cmap.size > 0) {
    let out = '';
    const step = hex.length % 4 === 0 && cmap.has(hex.slice(0, 4)) ? 4 : 2;
    for (let i = 0; i + step <= hex.length; i += step) {
      const code = hex.slice(i, i + step);
      if (cmap.has(code)) {
        out += cmap.get(code);
      } else if (step === 4) {
        const v = parseInt(code, 16);
        if (v >= 32 && v < 127) out += String.fromCharCode(v);
      } else {
        const v = parseInt(code, 16);
        if (v >= 32 && v < 127) out += String.fromCharCode(v);
      }
    }
    if (out.trim()) return out;
  }
  let ascii = '';
  const step = hex.length >= 4 && hex.slice(0, 2) === '00' && hex.length % 4 === 0 ? 4 : 2;
  for (let i = 0; i + step <= hex.length; i += step) {
    const code = parseInt(hex.slice(i, i + step), 16);
    if (code >= 32 && code <= 126) ascii += String.fromCharCode(code);
  }
  return ascii;
}

function readBalancedPdfLiteral(str, openParenIdx) {
  let depth = 1;
  let i = openParenIdx + 1;
  while (i < str.length && depth > 0) {
    const ch = str[i];
    if (ch === '\\') {
      i += 2;
      continue;
    }
    if (ch === '(') depth++;
    else if (ch === ')') depth--;
    i++;
  }
  return {
    raw: str.slice(openParenIdx + 1, i - 1),
    nextIndex: i,
  };
}

function extractTextFromPdfContentStream(streamText, cmap) {
  const out = [];
  const btBlocks = [...streamText.matchAll(/BT([\s\S]*?)ET/g)];
  for (const blk of btBlocks) {
    const body = blk[1];
    const parts = [];
    let i = 0;
    while (i < body.length) {
      const ch = body[i];
      if (ch === '(') {
        const { raw, nextIndex } = readBalancedPdfLiteral(body, i);
        const after = body.slice(nextIndex, nextIndex + 12);
        if (/^\s*(?:Tj|'|")/.test(after)) {
          parts.push(decodePdfLiteralString(raw));
        }
        i = nextIndex;
        continue;
      }
      if (ch === '<' && body[i + 1] !== '<') {
        const close = body.indexOf('>', i + 1);
        if (close !== -1) {
          const after = body.slice(close + 1, close + 12);
          if (/^\s*Tj\b/.test(after)) {
            parts.push(decodePdfHexString(body.slice(i + 1, close), cmap));
          }
          i = close + 1;
          continue;
        }
      }
      if (ch === '[') {
        let j = i + 1;
        const innerParts = [];
        while (j < body.length && body[j] !== ']') {
          if (body[j] === '(') {
            const { raw, nextIndex } = readBalancedPdfLiteral(body, j);
            innerParts.push(decodePdfLiteralString(raw));
            j = nextIndex;
          } else if (body[j] === '<' && body[j + 1] !== '<') {
            const close = body.indexOf('>', j + 1);
            if (close !== -1) {
              innerParts.push(decodePdfHexString(body.slice(j + 1, close), cmap));
              j = close + 1;
            } else {
              j++;
            }
          } else {
            j++;
          }
        }
        const after = body.slice(j + 1, j + 12);
        if (body[j] === ']' && /^\s*TJ\b/.test(after) && innerParts.length) {
          parts.push(innerParts.join(''));
        }
        i = j + 1;
        continue;
      }
      i++;
    }
    const line = parts.join(' ').replace(/\s+/g, ' ').trim();
    if (line) out.push(line);
  }
  return out.join('\n');
}

async function extractPdf(bytes) {
  const latin1 = new TextDecoder('latin1').decode(bytes);
  if (!latin1.startsWith('%PDF-')) {
    throw Object.assign(new Error('Invalid or corrupted PDF header.'), { status: 422 });
  }
  const pageCount = (latin1.match(/\/Type\s*\/Page\b(?!s)/g) || []).length;
  const decodedStreams = [];
  const cmap = new Map();

  let cursor = 0;
  let streamCount = 0;
  while (cursor < bytes.length && streamCount < 120) {
    const streamIdx = latin1.indexOf('stream', cursor);
    if (streamIdx === -1) break;
    let dataStart = streamIdx + 6;
    if (latin1[dataStart] === '\r' && latin1[dataStart + 1] === '\n') dataStart += 2;
    else if (latin1[dataStart] === '\n' || latin1[dataStart] === '\r') dataStart += 1;

    const endIdx = latin1.indexOf('endstream', dataStart);
    if (endIdx === -1) break;

    const headerWindow = latin1.slice(Math.max(0, streamIdx - 360), streamIdx);
    let dataEnd = endIdx;
    while (dataEnd > dataStart && (bytes[dataEnd - 1] === 0x0a || bytes[dataEnd - 1] === 0x0d)) {
      dataEnd--;
    }
    const streamBytes = bytes.subarray(dataStart, dataEnd);
    streamCount++;

    let decodedText = '';
    if (/\/FlateDecode/i.test(headerWindow)) {
      const inflated =
        (await decompressRaw(streamBytes, 'deflate').catch(() => null)) ||
        (await decompressRaw(bytes.subarray(dataStart, endIdx), 'deflate').catch(() => null)) ||
        (await decompressRaw(streamBytes, 'deflate-raw').catch(() => null));
      if (inflated) {
        decodedText = new TextDecoder('latin1').decode(inflated);
      }
    } else if (!/\/DCTDecode|\/JPXDecode/i.test(headerWindow)) {
      decodedText = latin1.slice(dataStart, endIdx);
    }

    if (decodedText) {
      if (decodedText.includes('begincmap') || decodedText.includes('beginbfchar') || decodedText.includes('beginbfrange')) {
        parseToUnicodeCMap(decodedText, cmap);
      } else if (decodedText.includes('BT')) {
        decodedStreams.push(decodedText);
      }
    }

    cursor = endIdx + 9;
  }

  const pageChunks = [];
  for (let i = 0; i < decodedStreams.length; i++) {
    const txt = extractTextFromPdfContentStream(decodedStreams[i], cmap);
    if (txt) {
      pageChunks.push(`--- Page ${i + 1} ---\n${txt}`);
    }
  }

  const extracted = pageChunks.join('\n\n').trim();
  const hasReadable = extracted.replace(/\s+/g, '').length >= 12;
  return {
    extractedText: hasReadable ? clampText(extracted) : '',
    extractionStatus: hasReadable ? 'ready' : 'failed',
    error: hasReadable
      ? ''
      : 'No selectable text could be extracted from this PDF. Upload from the DAYORA browser interface to run automatic PDF.js + OCR extraction.',
    meta: { pageCount: pageCount || Math.max(1, pageChunks.length) },
  };
}

function extractTextOrCode(bytes, ext) {
  for (let i = 0; i < Math.min(bytes.length, 8192); i++) {
    if (bytes[i] === 0) {
      throw Object.assign(new Error(`File ".${ext}" appears to contain binary data rather than UTF-8 text.`), { status: 400 });
    }
  }
  let raw = new TextDecoder('utf-8', { fatal: false }).decode(bytes).replace(/^\uFEFF/, '');
  if (ext === 'rtf') {
    raw = raw
      .replace(/\{\\\*[\s\S]*?\}/g, ' ')
      .replace(/\\[a-z]+-?\d*\s?/gi, ' ')
      .replace(/[{}]/g, ' ')
      .replace(/[ \t]+/g, ' ')
      .trim();
  }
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

function extractLegacyBinaryText(bytes) {
  const raw = new TextDecoder('latin1')
    .decode(bytes)
    .replace(/[^\x20-\x7E\n\t]+/g, ' ')
    .replace(/ {3,}/g, ' ')
    .trim();
  return { extractedText: clampText(raw), meta: {} };
}

export async function processTaskyUploadFile(fileObj, env, clientExtra = null) {
  const name = safeBaseName(fileObj.name);
  const dotIdx = name.lastIndexOf('.');
  const ext = dotIdx > 0 ? name.slice(dotIdx + 1).toLowerCase() : '';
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

  const bytes = new Uint8Array(await fileObj.arrayBuffer());
  if (bytes.length === 0) {
    throw Object.assign(new Error(`File "${name}" is empty.`), { status: 400 });
  }
  if (bytes.length > MAX_TASKY_FILE_BYTES) {
    throw Object.assign(new Error(`File "${name}" exceeds the 15 MB limit.`), { status: 400 });
  }

  const category = classifyExt(ext);
  let extractedText = '';
  let imageDataUrl = '';
  let previewDataUrl = '';
  let meta = {};
  let extractionStatus = 'ready';
  let extractionError = '';

  const hasClientText = typeof clientExtra?.extractedText === 'string' && clientExtra.extractedText.trim().length > 0;
  const clientImages = Array.isArray(clientExtra?.pageImages)
    ? clientExtra.pageImages.filter((u) => typeof u === 'string' && u.startsWith('data:image/')).slice(0, 3)
    : [];

  if (hasClientText) {
    extractedText = clampText(clientExtra.extractedText);
    if (clientImages.length) imageDataUrl = clientImages[0];
    meta = clientExtra?.meta && typeof clientExtra.meta === 'object' ? clientExtra.meta : {};
  } else if (category === 'image') {
    const outMime = imageMimeForExt(ext, mime);
    if (bytes.length <= MAX_VISION_IMAGE_BYTES) {
      const dataUrl = `data:${outMime};base64,${bytesToBase64(bytes)}`;
      imageDataUrl = dataUrl;
      previewDataUrl = dataUrl;
      extractedText = '[Image attached — analyze visually via multimodal model]';
    } else {
      extractedText = `[Image "${name}" (${(bytes.length / (1024 * 1024)).toFixed(1)} MB) exceeds the 4 MB inline Vision limit on Workers Free. Resize below 4 MB for visual inspection.]`;
    }
  } else if (category === 'pdf') {
    const pdf = await extractPdf(bytes);
    extractedText = pdf.extractedText;
    meta = pdf.meta;
    extractionStatus = pdf.extractionStatus || (extractedText ? 'ready' : 'failed');
    extractionError = pdf.error || '';
    if (!extractedText && clientImages.length) {
      imageDataUrl = clientImages[0];
      extractedText = '[Scanned PDF page image attached for Vision OCR]';
      extractionStatus = 'ready';
      extractionError = '';
    }
  } else if (ext === 'docx') {
    const doc = await extractDocx(bytes);
    extractedText = doc.extractedText;
    meta = doc.meta;
  } else if (ext === 'doc') {
    const doc = extractLegacyBinaryText(bytes);
    extractedText = doc.extractedText;
  } else if (ext === 'xlsx') {
    const sheet = await extractXlsx(bytes);
    extractedText = sheet.extractedText;
    meta = sheet.meta;
  } else if (ext === 'xls' || ext === 'ods') {
    const sheet = ext === 'ods' ? await extractOdp(bytes) : extractLegacyBinaryText(bytes);
    extractedText = sheet.extractedText;
  } else if (ext === 'pptx') {
    const pres = await extractPptx(bytes);
    extractedText = pres.extractedText;
    meta = pres.meta;
  } else if (ext === 'odp') {
    const pres = await extractOdp(bytes);
    extractedText = pres.extractedText;
  } else if (ext === 'ppt') {
    const pres = extractLegacyBinaryText(bytes);
    extractedText = pres.extractedText;
  } else {
    const txt = extractTextOrCode(bytes, ext);
    extractedText = txt.extractedText;
    meta = txt.meta;
  }

  if (extractionStatus === 'failed' || (!extractedText.trim() && !imageDataUrl)) {
    throw Object.assign(
      new Error(extractionError || `Could not extract readable text from "${name}".`),
      { status: 422 },
    );
  }

  const id = crypto.randomUUID();
  const record = {
    id,
    name,
    ext,
    mime: mime || 'application/octet-stream',
    size: bytes.length,
    category,
    extractedText,
    imageDataUrl,
    previewDataUrl,
    meta,
    extractionStatus: 'ready',
    createdAt: Date.now(),
  };

  await saveTaskyAttachment(env, record);

  return {
    id: record.id,
    name: record.name,
    ext: record.ext,
    size: record.size,
    category: record.category,
    previewDataUrl: record.previewDataUrl,
    charCount: record.extractedText.length,
    hasVision: Boolean(record.imageDataUrl),
    extractionStatus: record.extractionStatus,
    meta: record.meta,
  };
}
