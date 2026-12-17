import React from 'react';
import { ExternalLink, Sparkles, Languages, X, Loader2 } from 'lucide-react';
import { getGoogleImagesUrl, getYoutubeSearchUrl } from '../lib/storage';

export type AiModalMode = 'translate' | 'explain';

interface AiExplainModalProps {
  isOpen: boolean;
  mode: AiModalMode;
  selectedText: string;
  resultText: string;
  errorText: string | null;
  isLoading: boolean;
  onClose: () => void;
  onSwitchMode: (mode: AiModalMode) => void;
}

export const AiExplainModal: React.FC<AiExplainModalProps> = ({
  isOpen,
  mode,
  selectedText,
  resultText,
  errorText,
  isLoading,
  onClose,
  onSwitchMode,
}) => {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[60] bg-slate-950/65 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-white w-full max-w-lg rounded-2xl shadow-2xl border border-slate-200 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-slate-900 text-white px-5 py-3.5 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h3 className="text-sm font-extrabold truncate">
              {mode === 'translate' ? 'الترجمة الفورية للمصطلح' : 'الشرح الأكاديمي المبسط'}
            </h3>
            <p className="text-[11px] text-amber-300 font-bold prose-ltr truncate">
              Dr. Amr Hassan
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق النافذة"
            className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 max-h-[72vh] overflow-y-auto space-y-4 text-sm leading-relaxed">
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
            <span className="block text-[11px] font-bold text-slate-500 mb-1">النص المحدد</span>
            <p className="font-semibold text-slate-900 break-words">{selectedText}</p>
          </div>

          {isLoading ? (
            <div className="p-6 rounded-xl bg-slate-50 border border-slate-200 text-center space-y-2.5">
              <Loader2 className="w-6 h-6 text-indigo-700 animate-spin mx-auto" />
              <p className="text-xs font-bold text-slate-600">
                {mode === 'translate'
                  ? 'جاري الترجمة الدقيقة...'
                  : 'جاري إعداد الشرح المبسط والمثال العملي...'}
              </p>
            </div>
          ) : errorText ? (
            <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-slate-800 space-y-1.5">
              <p className="text-xs font-extrabold text-amber-900">تنبيه</p>
              <p className="text-xs leading-relaxed text-slate-700">{errorText}</p>
            </div>
          ) : (
            <div
              className={`p-4 rounded-xl border text-slate-900 whitespace-pre-line leading-relaxed ${
                mode === 'translate'
                  ? 'bg-emerald-50/70 border-emerald-200 font-bold'
                  : 'bg-indigo-50/60 border-indigo-200'
              }`}
            >
              {resultText}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2 pt-1">
            {mode === 'translate' ? (
              <button
                type="button"
                onClick={() => onSwitchMode('explain')}
                className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[40px] rounded-xl bg-indigo-700 hover:bg-indigo-800 text-white text-xs font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>شرح بالذكاء الاصطناعي</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onSwitchMode('translate')}
                className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[40px] rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer"
              >
                <Languages className="w-3.5 h-3.5" />
                <span>ترجمة مختصرة</span>
              </button>
            )}

            <a
              href={getYoutubeSearchUrl(selectedText)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[40px] rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold whitespace-nowrap shrink-0 transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>فيديو توضيحي</span>
            </a>

            <a
              href={getGoogleImagesUrl(selectedText)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[40px] rounded-xl bg-sky-700 hover:bg-sky-800 text-white text-xs font-bold whitespace-nowrap shrink-0 transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>صور ومخططات</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};
