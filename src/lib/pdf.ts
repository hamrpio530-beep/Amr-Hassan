import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { getPdfBlob } from './storage';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

export { pdfjsLib };

export async function loadPdfFromBlob(blob: Blob) {
  const arrayBuffer = await blob.arrayBuffer();
  return pdfjsLib.getDocument({ data: arrayBuffer }).promise;
}

export async function extractPdfTextFromBlob(pdfId: string, maxPages = 8): Promise<string> {
  const record = await getPdfBlob(pdfId);
  if (!record || !record.blob) return '';
  const doc = await loadPdfFromBlob(record.blob);
  const limit = Math.min(doc.numPages, maxPages);
  let fullText = '';
  for (let i = 1; i <= limit; i++) {
    const page = await doc.getPage(i);
    const content = await page.getTextContent();
    const pageStr = content.items
      .map((item) => ('str' in item ? item.str : ''))
      .join(' ');
    fullText += pageStr + '\n';
  }
  return fullText.trim();
}
