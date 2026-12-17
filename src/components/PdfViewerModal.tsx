import React, { useEffect, useRef, useState, useCallback } from 'react';
import { Minus, Plus, X, Languages, Sparkles, Loader2 } from 'lucide-react';
import { getPdfBlob } from '../lib/storage';
import { loadPdfFromBlob, pdfjsLib } from '../lib/pdf';
import type { AiModalMode } from './AiExplainModal';

interface PdfViewerModalProps {
  pdfId: string | null;
  title: string;
  onClose: () => void;
  onRequestAi: (text: string, mode: AiModalMode) => void;
  onToast: (msg: string) => void;
}

export const PdfViewerModal: React.FC<PdfViewerModalProps> = ({
  pdfId,
  title,
  onClose,
  onRequestAi,
  onToast,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [scale, setScale] = useState(1.15);
  const [numPages, setNumPages] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [selectedText, setSelectedText] = useState('');
  const lastSelectionRef = useRef('');
  const timerRef = useRef<number | null>(null);
  const renderIdRef = useRef(0);

  const renderPages = useCallback(async (targetPdfId: string, zoomScale: number) => {
    const container = containerRef.current;
    if (!container) return;

    const currentRenderId = ++renderIdRef.current;
    setIsLoading(true);
    container.innerHTML = '';

    try {
      const record = await getPdfBlob(targetPdfId);
      if (!record || !record.blob) {
        onToast('لم يتم العثور على ملف الـ PDF');
        onClose();
        return;
      }

      const pdfDoc = await loadPdfFromBlob(record.blob);
      if (currentRenderId !== renderIdRef.current) return;
      setNumPages(pdfDoc.numPages);

      const maxAvailWidth = Math.max(300, window.innerWidth - 32);

      for (let pageNum = 1; pageNum <= pdfDoc.numPages; pageNum++) {
        if (currentRenderId !== renderIdRef.current) return;

        const page = await pdfDoc.getPage(pageNum);
        const viewport = page.getViewport({ scale: zoomScale });
        const displayWidth = Math.min(viewport.width, maxAvailWidth);

        const wrapper = document.createElement('div');
        wrapper.className = 'pdf-page-wrapper';
        wrapper.style.width = `${displayWidth}px`;

        const canvas = document.createElement('canvas');
        const outputScale = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.floor(viewport.width * outputScale);
        canvas.height = Math.floor(viewport.height * outputScale);
        const ctx = canvas.getContext('2d');

        if (ctx) {
          ctx.setTransform(outputScale, 0, 0, outputScale, 0, 0);
          await page.render({ canvasContext: ctx, canvas, viewport }).promise;
        }

        const textLayerDiv = document.createElement('div');
        textLayerDiv.className = 'pdf-text-layer';
        const textContent = await page.getTextContent();
        const scaleX = displayWidth / viewport.width;

        for (const item of textContent.items) {
          if (!('str' in item) || !item.str) continue;
          const tx = pdfjsLib.Util.transform(viewport.transform, item.transform);
          const span = document.createElement('span');
          span.textContent = item.str;
          const fontHeight = Math.hypot(tx[2], tx[3]);
          span.style.left = `${(tx[4] / viewport.width) * 100}%`;
          span.style.top = `${((tx[5] - fontHeight) / viewport.height) * 100}%`;
          span.style.fontSize = `${fontHeight * scaleX}px`;
          span.style.fontFamily = 'sans-serif';
          textLayerDiv.appendChild(span);
        }

        wrapper.appendChild(canvas);
        wrapper.appendChild(textLayerDiv);
        container.appendChild(wrapper);
      }
    } catch (err) {
      console.error('PDF render error:', err);
      onToast('تعذر فتح ملف الـ PDF');
    } finally {
      if (currentRenderId === renderIdRef.current) {
        setIsLoading(false);
      }
    }
  }, [onClose, onToast]);

  useEffect(() => {
    if (!pdfId) {
      setNumPages(0);
      setSelectedText('');
      lastSelectionRef.current = '';
      return;
    }
    renderPages(pdfId, scale);
  }, [pdfId, scale, renderPages]);

  const handleCaptureSelection = useCallback((autoTrigger: boolean) => {
    if (timerRef.current) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => {
      const sel = window.getSelection()?.toString()?.trim() || '';
      setSelectedText(sel);
      if (!autoTrigger || sel.length < 2 || sel === lastSelectionRef.current) return;
      lastSelectionRef.current = sel;
      const wordCount = sel.split(/\s+/).length;
      onRequestAi(sel, wordCount <= 2 ? 'translate' : 'explain');
    }, 480);
  }, [onRequestAi]);

  useEffect(() => {
    if (!pdfId) return;
    const onSelChange = () => {
      const sel = window.getSelection()?.toString()?.trim() || '';
      setSelectedText(sel);
    };
    document.addEventListener('selectionchange', onSelChange);
    return () => {
      document.removeEventListener('selectionchange', onSelChange);
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, [pdfId]);

  if (!pdfId) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950 flex flex-col w-screen h-screen">
      <header className="bg-slate-900 text-white px-4 py-2.5 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2.5">
            <h3 className="text-sm sm:text-base font-extrabold truncate">{title || 'قارئ PDF'}</h3>
            <span className="hidden sm:inline text-xs text-amber-300 font-bold prose-ltr shrink-0">
              Dr. Amr Hassan
            </span>
          </div>
          <p className="text-[11px] text-slate-300 truncate">
            {numPages > 0 ? `${numPages} صفحة · ` : ''}
            حدّد أي كلمة أو جملة للترجمة والشرح الفوري
          </p>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setScale((s) => Math.max(0.6, +(s - 0.15).toFixed(2)))}
            aria-label="تصغير"
            className="w-10 h-10 rounded-lg bg-slate-800 hover:bg-slate-700 flex items-center justify-center transition-colors cursor-pointer"
          >
            <Minus className="w-4 h-4" />
          </button>
          <span className="text-xs font-mono tabular-nums min-w-[48px] text-center">
            {Math.round(scale * 100)}%
          </span>
          <button
            type="button"
            onClick={() => setScale((s) => Math.min(2.2, +(s + 0.15).toFixed(2)))}
            aria-label="تكبير"
            className="w-10 h-10 rounded-lg bg-slate-800 hover:bg-slate-700 flex items-center justify-center transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 px-3.5 h-10 rounded-lg bg-rose-600 hover:bg-rose-700 text-xs font-bold mr-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
            <span>إغلاق</span>
          </button>
        </div>
      </header>

      <div
        className="flex-1 overflow-auto p-3 sm:p-5 bg-slate-950 relative"
        onMouseUp={() => handleCaptureSelection(true)}
        onTouchEnd={() => handleCaptureSelection(true)}
      >
        {isLoading && (
          <div className="flex items-center justify-center gap-2 text-white py-8 text-sm font-bold">
            <Loader2 className="w-5 h-5 animate-spin text-amber-300" />
            <span>جاري تحميل صفحات الملف...</span>
          </div>
        )}
        <div ref={containerRef} className="flex flex-col items-center gap-4 pb-24 w-full" />
      </div>

      {selectedText.length >= 2 && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-[55] bg-slate-900/95 backdrop-blur-md border border-slate-700 rounded-2xl px-3 py-2 shadow-2xl flex items-center gap-2">
          <button
            type="button"
            onClick={() => onRequestAi(selectedText, 'translate')}
            className="inline-flex items-center gap-1.5 px-3.5 min-h-[40px] rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Languages className="w-4 h-4" />
            <span>ترجمة</span>
          </button>
          <button
            type="button"
            onClick={() => onRequestAi(selectedText, 'explain')}
            className="inline-flex items-center gap-1.5 px-3.5 min-h-[40px] rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            <span>شرح بالذكاء الاصطناعي</span>
          </button>
        </div>
      )}
    </div>
  );
};
