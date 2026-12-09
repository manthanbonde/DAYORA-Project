declare const __DAYORA_PDF_WORKER_SRC__: string | undefined;

export interface PdfStageProgress {
  status: 'processing' | 'extracting' | 'ocr';
  progress: number;
  label: string;
}

export interface PdfClientExtractionResult {
  extractedText: string;
  pageImages: string[];
  meta: {
    pageCount: number;
    processedPages: number;
    textPages: number[];
    ocrPages: number[];
    unreadablePages: number[];
    clientExtracted: boolean;
  };
}

const MAX_CLIENT_PDF_PAGES = 30;
const MAX_CLIENT_TEXT_CHARS = 24000;
const LOW_TEXT_THRESHOLD = 35;

function groupPdfTextItems(items: Array<{ str?: string; transform?: number[]; hasEOL?: boolean }>): string {
  const tokens: Array<{ x: number; y: number; text: string; hasEOL: boolean }> = [];
  for (const item of items) {
    const str = typeof item?.str === 'string' ? item.str : '';
    if (!str && !item?.hasEOL) continue;
    const tr = Array.isArray(item?.transform) ? item.transform : [1, 0, 0, 1, 0, 0];
    tokens.push({
      x: Number(tr[4] || 0),
      y: Number(tr[5] || 0),
      text: str,
      hasEOL: Boolean(item?.hasEOL),
    });
  }
  if (!tokens.length) return '';

  // Sort top-to-bottom (higher Y first in PDF space), then left-to-right
  tokens.sort((a, b) => {
    if (Math.abs(a.y - b.y) > 3.5) return b.y - a.y;
    return a.x - b.x;
  });

  const lines: string[] = [];
  let currentLine: string[] = [];
  let lastY: number | null = null;
  let lastX: number | null = null;

  for (const tok of tokens) {
    if (lastY !== null && Math.abs(tok.y - lastY) > 3.5) {
      const line = currentLine.join('').replace(/\s+/g, ' ').trim();
      if (line) lines.push(line);
      currentLine = [];
      lastX = null;
    }
    if (tok.text) {
      if (currentLine.length > 0 && lastX !== null && tok.x - lastX > 4) {
        const prev = currentLine[currentLine.length - 1];
        if (prev && !prev.endsWith(' ') && !tok.text.startsWith(' ')) {
          currentLine.push(' ');
        }
      }
      currentLine.push(tok.text);
      lastX = tok.x + tok.text.length * 4;
    }
    lastY = tok.y;
    if (tok.hasEOL) {
      const line = currentLine.join('').replace(/\s+/g, ' ').trim();
      if (line) lines.push(line);
      currentLine = [];
      lastY = null;
      lastX = null;
    }
  }

  if (currentLine.length) {
    const line = currentLine.join('').replace(/\s+/g, ' ').trim();
    if (line) lines.push(line);
  }

  return lines.join('\n').trim();
}

export async function extractPdfClient(
  file: File,
  onStage?: (stage: PdfStageProgress) => void,
): Promise<PdfClientExtractionResult> {
  onStage?.({ status: 'processing', progress: 8, label: 'Opening PDF…' });

  const pdfjs = await import('pdfjs-dist/build/pdf.min.mjs');
  const workerSrc =
    typeof __DAYORA_PDF_WORKER_SRC__ === 'string' && __DAYORA_PDF_WORKER_SRC__
      ? __DAYORA_PDF_WORKER_SRC__
      : '/bundles/pdf.worker.min.js';
  if (pdfjs?.GlobalWorkerOptions) {
    pdfjs.GlobalWorkerOptions.workerSrc = workerSrc;
  }

  const buffer = await file.arrayBuffer();
  if (!buffer || buffer.byteLength === 0) {
    throw new Error(`"${file.name}" is empty.`);
  }

  let doc: Awaited<ReturnType<typeof pdfjs.getDocument>['promise']>;
  try {
    const loadingTask = pdfjs.getDocument({
      data: new Uint8Array(buffer),
      useSystemFonts: true,
    });
    doc = await loadingTask.promise;
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err || 'Invalid PDF structure');
    throw new Error(`Could not open PDF "${file.name}": ${msg}`);
  }

  const totalPages = Math.max(1, Number(doc.numPages || 1));
  const pagesToProcess = Math.min(totalPages, MAX_CLIENT_PDF_PAGES);
  const parts: string[] = [];
  const pageImages: string[] = [];
  const textPages: number[] = [];
  const ocrPages: number[] = [];
  const unreadablePages: number[] = [];

  let tesseractWorker: { recognize: (img: HTMLCanvasElement) => Promise<{ data?: { text?: string } }>; terminate: () => Promise<unknown> } | null = null;

  try {
    for (let pageNum = 1; pageNum <= pagesToProcess; pageNum++) {
      const basePct = 10 + Math.round(((pageNum - 1) / pagesToProcess) * 70);
      onStage?.({
        status: 'extracting',
        progress: basePct,
        label: pagesToProcess > 1 ? `Extracting text (Page ${pageNum}/${pagesToProcess})…` : 'Extracting text…',
      });

      const page = await doc.getPage(pageNum);
      const content = await page.getTextContent();
      const pageText = groupPdfTextItems((content?.items || []) as Array<{ str?: string; transform?: number[]; hasEOL?: boolean }>);
      const cleanLen = pageText.replace(/\s+/g, '').length;

      if (cleanLen >= LOW_TEXT_THRESHOLD) {
        textPages.push(pageNum);
        parts.push(`--- Page ${pageNum} ---\n${pageText}`);
        if (pageNum === 1 && pageImages.length === 0) {
          // Render lightweight thumbnail for page 1 preview
          try {
            const vpThumb = page.getViewport({ scale: 0.45 });
            const canvas = document.createElement('canvas');
            canvas.width = Math.max(1, Math.round(vpThumb.width));
            canvas.height = Math.max(1, Math.round(vpThumb.height));
            const ctx = canvas.getContext('2d');
            if (ctx) {
              await page.render({ canvasContext: ctx, viewport: vpThumb, canvas }).promise;
              pageImages.push(canvas.toDataURL('image/jpeg', 0.72));
            }
          } catch {}
        }
        continue;
      }

      // Low-text / scanned page: render & run OCR
      onStage?.({
        status: 'ocr',
        progress: Math.min(82, basePct + 6),
        label: pagesToProcess > 1 ? `Running OCR (Page ${pageNum}/${pagesToProcess})…` : 'Running OCR…',
      });

      try {
        const baseVp = page.getViewport({ scale: 1 });
        const maxSide = Math.max(baseVp.width || 800, baseVp.height || 1000);
        const scale = Math.min(2.0, Math.max(1.2, 1600 / maxSide));
        const vp = page.getViewport({ scale });
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(vp.width));
        canvas.height = Math.max(1, Math.round(vp.height));
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('Canvas 2D context unavailable');

        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        await page.render({ canvasContext: ctx, viewport: vp, canvas }).promise;

        if (pageImages.length < 2) {
          pageImages.push(canvas.toDataURL('image/jpeg', 0.78));
        }

        if (!tesseractWorker) {
          const { createWorker } = await import('tesseract.js');
          tesseractWorker = await createWorker('eng');
        }
        const ocrRes = await tesseractWorker.recognize(canvas);
        const ocrText = String(ocrRes?.data?.text || '')
          .replace(/\r\n?/g, '\n')
          .replace(/[ \t]+\n/g, '\n')
          .replace(/\n{3,}/g, '\n\n')
          .trim();

        const combinedPage = [pageText, ocrText].filter(Boolean).join('\n').trim();
        if (combinedPage.replace(/\s+/g, '').length >= 8) {
          ocrPages.push(pageNum);
          parts.push(`--- Page ${pageNum} (OCR) ---\n${combinedPage}`);
        } else {
          unreadablePages.push(pageNum);
        }
      } catch {
        if (pageText.replace(/\s+/g, '').length >= 8) {
          textPages.push(pageNum);
          parts.push(`--- Page ${pageNum} ---\n${pageText}`);
        } else {
          unreadablePages.push(pageNum);
        }
      }
    }
  } finally {
    if (tesseractWorker) {
      await tesseractWorker.terminate().catch(() => {});
    }
    await doc.destroy?.().catch(() => {});
  }

  let extractedText = parts.join('\n\n').trim();
  if (totalPages > pagesToProcess && extractedText) {
    extractedText += `\n\n[Note: Extracted first ${pagesToProcess} of ${totalPages} pages.]`;
  }
  if (extractedText.length > MAX_CLIENT_TEXT_CHARS) {
    extractedText = `${extractedText.slice(0, MAX_CLIENT_TEXT_CHARS)}\n\n[Document truncated at ${MAX_CLIENT_TEXT_CHARS} characters for prompt efficiency.]`;
  }

  if (!extractedText.replace(/\s+/g, '').length && pageImages.length === 0) {
    throw new Error(`Could not extract readable text from "${file.name}". The PDF may be corrupted or contain unreadable scans.`);
  }

  console.info('[Tasky PDF Client]', {
    pageCount: totalPages,
    processedPages: pagesToProcess,
    textPages: textPages.length,
    ocrPages: ocrPages.length,
    unreadablePages: unreadablePages.length,
    charCount: extractedText.length,
    pageImages: pageImages.length,
  });

  return {
    extractedText,
    pageImages,
    meta: {
      pageCount: totalPages,
      processedPages: pagesToProcess,
      textPages,
      ocrPages,
      unreadablePages,
      clientExtracted: true,
    },
  };
}
