import React, { useRef, useState } from 'react';
import { FileUp, FileText, Trash2, Loader2 } from 'lucide-react';
import type { LibraryItem } from '../types';

interface LibraryViewProps {
  items: LibraryItem[];
  onAddLibraryItem: (title: string, file: File) => Promise<void>;
  onOpenPdf: (item: LibraryItem) => void;
  onDeleteItem: (id: string) => void;
}

export const LibraryView: React.FC<LibraryViewProps> = ({
  items,
  onAddLibraryItem,
  onOpenPdf,
  onDeleteItem,
}) => {
  const [title, setTitle] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) return;
    setIsSaving(true);
    try {
      await onAddLibraryItem(title.trim() || file.name.replace(/\.pdf$/i, ''), file);
      setTitle('');
      setFile(null);
      if (fileRef.current) fileRef.current.value = '';
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-black text-slate-900">مكتبة الداتا الشاملة</h2>
        <p className="text-xs text-slate-500 mt-1">
          مكان واحد لرفع الكتب والمراجع والمذكرات لتكون متاحة دائماً للفتح السريع حتى دون اتصال.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-2xl p-5 border border-slate-200 grid grid-cols-1 sm:grid-cols-3 gap-3"
      >
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="اسم الكتاب أو الملف"
          className="px-4 min-h-[44px] rounded-xl border border-slate-200 focus:border-indigo-600 focus:outline-none text-sm bg-slate-50/60"
        />

        <label className="flex items-center justify-center gap-2 px-4 min-h-[44px] rounded-xl border-2 border-dashed border-indigo-300 bg-indigo-50/40 hover:bg-indigo-50 text-indigo-800 text-sm font-bold cursor-pointer transition-colors">
          <FileUp className="w-4 h-4 shrink-0" />
          <span className="truncate">{file ? file.name : 'اختيار ملف PDF'}</span>
          <input
            ref={fileRef}
            type="file"
            accept="application/pdf,.pdf"
            className="hidden"
            onChange={(e) => setFile(e.target.files?.[0] || null)}
          />
        </label>

        <button
          type="submit"
          disabled={!file || isSaving}
          className="inline-flex items-center justify-center gap-2 px-5 min-h-[44px] rounded-xl bg-indigo-700 hover:bg-indigo-800 disabled:opacity-50 text-white text-sm font-extrabold whitespace-nowrap transition-colors cursor-pointer"
        >
          {isSaving ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>جاري الرفع...</span>
            </>
          ) : (
            <span>رفع للمكتبة</span>
          )}
        </button>
      </form>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {items.length === 0 ? (
          <div className="md:col-span-2 bg-white rounded-2xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500">
            المكتبة فارغة حالياً. ارفع أول كتاب أو مذكرة بالأعلى.
          </div>
        ) : (
          items.map((item) => (
            <article
              key={item.id}
              className="bg-white rounded-2xl p-4 border border-slate-200 flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-700 flex items-center justify-center shrink-0">
                  <FileText className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h4 className="text-sm font-extrabold text-slate-900 truncate">{item.title}</h4>
                  <p className="text-xs text-slate-500 truncate mt-0.5">
                    {item.fileName || 'مرجع PDF محفوظ'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => onOpenPdf(item)}
                  className="px-4 min-h-[40px] rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold whitespace-nowrap transition-colors cursor-pointer"
                >
                  فتح
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteItem(item.id)}
                  aria-label={`حذف ${item.title}`}
                  className="min-w-[40px] min-h-[40px] rounded-xl bg-slate-100 hover:bg-rose-50 text-slate-500 hover:text-rose-600 flex items-center justify-center transition-colors cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </article>
          ))
        )}
      </div>
    </div>
  );
};
