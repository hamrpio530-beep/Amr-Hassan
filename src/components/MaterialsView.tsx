import React, { useRef, useState } from 'react';
import { FileUp, FileText, Sparkles, Trash2, CheckCircle2, Circle, Loader2 } from 'lucide-react';
import type { LessonItem, SubjectItem } from '../types';

interface MaterialsViewProps {
  subjects: SubjectItem[];
  selectedSubjectId: string | null;
  onSelectSubject: (id: string) => void;
  onGoToDashboard: () => void;
  onAddLessons: (
    subjectId: string,
    titleInput: string,
    summaryInput: string,
    files: File[]
  ) => Promise<void>;
  onToggleLesson: (subjectId: string, lessonId: string) => void;
  onDeleteLesson: (subjectId: string, lessonId: string) => void;
  onOpenPdf: (lesson: LessonItem) => void;
  onGenerateQuiz: (subjectId: string, lesson: LessonItem) => Promise<void>;
}

export const MaterialsView: React.FC<MaterialsViewProps> = ({
  subjects,
  selectedSubjectId,
  onSelectSubject,
  onGoToDashboard,
  onAddLessons,
  onToggleLesson,
  onDeleteLesson,
  onOpenPdf,
  onGenerateQuiz,
}) => {
  const [titleInput, setTitleInput] = useState('');
  const [summaryInput, setSummaryInput] = useState('');
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [generatingQuizId, setGeneratingQuizId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  if (subjects.length === 0) {
    return (
      <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-10 text-center space-y-4">
        <p className="font-bold text-slate-800">أضف مادة أولاً من لوحة المتابعة</p>
        <button
          type="button"
          onClick={onGoToDashboard}
          className="px-5 min-h-[44px] rounded-xl bg-indigo-700 hover:bg-indigo-800 text-white text-sm font-bold transition-colors cursor-pointer"
        >
          الانتقال للوحة المتابعة
        </button>
      </div>
    );
  }

  const activeSubject =
    subjects.find((s) => s.id === selectedSubjectId) || subjects[0];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedFiles.length === 0 && !summaryInput.trim()) return;
    setIsSaving(true);
    try {
      await onAddLessons(activeSubject.id, titleInput.trim(), summaryInput.trim(), selectedFiles);
      setTitleInput('');
      setSummaryInput('');
      setSelectedFiles([]);
      if (fileInputRef.current) fileInputRef.current.value = '';
    } finally {
      setIsSaving(false);
    }
  };

  const handleQuizClick = async (lesson: LessonItem) => {
    setGeneratingQuizId(lesson.id);
    try {
      await onGenerateQuiz(activeSubject.id, lesson);
    } finally {
      setGeneratingQuizId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black text-slate-900">المواد وقارئ PDF</h2>
          <p className="text-xs text-slate-500 mt-1">
            ارفع ملفاً أو عدة ملفات PDF وسيُفتح القارئ بملء الشاشة مع الترجمة والشرح عند التحديد.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-200/70 rounded-xl">
          {subjects.map((s) => {
            const active = s.id === activeSubject.id;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => onSelectSubject(s.id)}
                className={`px-3.5 min-h-[38px] rounded-lg text-xs font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active
                    ? 'bg-white text-indigo-800 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {s.name}
              </button>
            );
          })}
        </div>
      </div>

      <section className="bg-white rounded-2xl p-5 border border-slate-200 space-y-4">
        <h3 className="text-base font-extrabold text-slate-900">
          رفع ملفات PDF لمادة <span className="text-indigo-700">{activeSubject.name}</span>
        </h3>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              value={titleInput}
              onChange={(e) => setTitleInput(e.target.value)}
              placeholder="عنوان المحاضرة (اختياري عند رفع PDF)"
              className="px-4 min-h-[44px] rounded-xl border border-slate-200 focus:border-indigo-600 focus:outline-none text-sm bg-slate-50/60"
            />

            <label className="flex items-center justify-center gap-2 px-4 min-h-[44px] rounded-xl border-2 border-dashed border-indigo-300 bg-indigo-50/40 hover:bg-indigo-50 text-indigo-800 text-sm font-bold cursor-pointer transition-colors">
              <FileUp className="w-4 h-4 shrink-0" />
              <span className="truncate">
                {selectedFiles.length > 0
                  ? `تم اختيار ${selectedFiles.length} ملف`
                  : 'اختر ملف أو عدة ملفات PDF'}
              </span>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/pdf,.pdf"
                multiple
                className="hidden"
                onChange={(e) => setSelectedFiles(Array.from(e.target.files || []))}
              />
            </label>
          </div>

          {selectedFiles.length > 0 && (
            <p className="text-xs font-semibold text-emerald-700">
              الملفات المختارة: {selectedFiles.map((f) => f.name).join(' · ')}
            </p>
          )}

          <textarea
            rows={2}
            value={summaryInput}
            onChange={(e) => setSummaryInput(e.target.value)}
            placeholder="ملاحظة أو ملخص (اختياري — ليس مطلوباً عند رفع PDF)"
            className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-indigo-600 focus:outline-none text-sm bg-slate-50/60"
          />

          <button
            type="submit"
            disabled={isSaving || (selectedFiles.length === 0 && !summaryInput.trim())}
            className="inline-flex items-center justify-center gap-2 px-6 min-h-[44px] rounded-xl bg-indigo-700 hover:bg-indigo-800 disabled:opacity-50 text-white text-sm font-extrabold whitespace-nowrap transition-colors cursor-pointer"
          >
            {isSaving ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>جاري الحفظ...</span>
              </>
            ) : (
              <span>حفظ وفتح الـ PDF مباشرةً</span>
            )}
          </button>
        </form>
      </section>

      <section className="space-y-3">
        {activeSubject.lessons.length === 0 ? (
          <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500">
            لا توجد ملفات مرفوعة في هذه المادة بعد.
          </div>
        ) : (
          activeSubject.lessons.map((lesson) => {
            const isGenerating = generatingQuizId === lesson.id;
            return (
              <article
                key={lesson.id}
                className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <button
                    type="button"
                    onClick={() => onToggleLesson(activeSubject.id, lesson.id)}
                    aria-label={lesson.completed ? 'تحديد كغير مكتمل' : 'تحديد كمكتمل'}
                    className="min-w-[40px] min-h-[40px] -m-1.5 flex items-center justify-center text-indigo-700 cursor-pointer shrink-0"
                  >
                    {lesson.completed ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                    ) : (
                      <Circle className="w-5 h-5 text-slate-300 hover:text-indigo-600" />
                    )}
                  </button>

                  <div className="min-w-0">
                    <h4
                      className={`text-base font-extrabold truncate ${
                        lesson.completed ? 'line-through text-slate-400' : 'text-slate-900'
                      }`}
                    >
                      {lesson.title}
                    </h4>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mt-0.5">
                      <span>{lesson.hasPdfBlob ? 'ملف PDF محفوظ محلياً' : 'ملاحظة نصية'}</span>
                      {lesson.completed && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-emerald-700 font-semibold">تمت المذاكرة</span>
                        </>
                      )}
                    </div>
                    {lesson.summary && (
                      <p className="text-xs text-slate-600 mt-1.5 line-clamp-2">{lesson.summary}</p>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {lesson.hasPdfBlob && (
                    <button
                      type="button"
                      onClick={() => onOpenPdf(lesson)}
                      className="inline-flex items-center gap-1.5 px-4 min-h-[42px] rounded-xl text-xs font-extrabold bg-rose-600 hover:bg-rose-700 text-white whitespace-nowrap transition-colors cursor-pointer"
                    >
                      <FileText className="w-4 h-4 shrink-0" />
                      <span>فتح قارئ PDF</span>
                    </button>
                  )}

                  <button
                    type="button"
                    disabled={isGenerating}
                    onClick={() => handleQuizClick(lesson)}
                    className="inline-flex items-center gap-1.5 px-4 min-h-[42px] rounded-xl text-xs font-extrabold bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white whitespace-nowrap transition-colors cursor-pointer"
                  >
                    {isGenerating ? (
                      <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                    ) : (
                      <Sparkles className="w-4 h-4 shrink-0" />
                    )}
                    <span>{isGenerating ? 'جاري التوليد...' : 'اختبار من الملف'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onDeleteLesson(activeSubject.id, lesson.id)}
                    aria-label={`حذف ${lesson.title}`}
                    className="min-w-[42px] min-h-[42px] rounded-xl text-slate-500 hover:text-rose-600 bg-slate-100 hover:bg-rose-50 flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </article>
            );
          })
        )}
      </section>
    </div>
  );
};
