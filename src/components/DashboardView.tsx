import React, { useRef, useState } from 'react';
import { BookOpen, ClipboardCheck, Plus, Trash2, Calendar, Clock } from 'lucide-react';
import type { SubjectItem } from '../types';
import { daysUntil, formatExamDateDDMMYYYY, parseExamDate, toIsoDate } from '../lib/storage';

interface DashboardViewProps {
  subjects: SubjectItem[];
  dailyHours: number;
  onUpdateDailyHours: (hours: number) => void;
  onAddSubject: (name: string, examDate: string) => void;
  onDeleteSubject: (id: string) => void;
  onOpenMaterials: (subjectId: string) => void;
  onOpenQuiz: (subjectId: string) => void;
}

function maskDDMMYYYY(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 8);
  if (digits.length <= 2) return digits;
  if (digits.length <= 4) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  subjects,
  dailyHours,
  onUpdateDailyHours,
  onAddSubject,
  onDeleteSubject,
  onOpenMaterials,
  onOpenQuiz,
}) => {
  const [name, setName] = useState('');
  const [examDate, setExamDate] = useState('');
  const [dateError, setDateError] = useState<string | null>(null);
  const pickerRef = useRef<HTMLInputElement | null>(null);

  const totalLessons = subjects.reduce((acc, s) => acc + s.lessons.length, 0);
  const doneLessons = subjects.reduce(
    (acc, s) => acc + s.lessons.filter((l) => l.completed).length,
    0
  );
  const progress = totalLessons ? Math.round((doneLessons / totalLessons) * 100) : 0;

  const handleDateChange = (val: string) => {
    setDateError(null);
    setExamDate(maskDDMMYYYY(val));
  };

  const handlePickerChange = (isoVal: string) => {
    if (!isoVal) return;
    setDateError(null);
    setExamDate(formatExamDateDDMMYYYY(isoVal));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    const parsed = parseExamDate(examDate);
    if (!parsed) {
      setDateError('أدخل التاريخ بصيغة اليوم/الشهر/السنة (مثال: 25/05/2026)');
      return;
    }
    onAddSubject(trimmed, formatExamDateDDMMYYYY(examDate));
    setName('');
    setExamDate('');
    setDateError(null);
  };

  return (
    <div className="space-y-6">
      <section className="bg-slate-900 text-white rounded-3xl p-6 sm:p-7 border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-1.5 max-w-2xl">
          <p className="text-xs font-extrabold tracking-wide text-amber-300 prose-ltr">
            Dr. Amr Hassan
          </p>
          <h2 className="text-2xl sm:text-3xl font-black leading-tight">
            لوحة المتابعة وخطة المذاكرة
          </h2>
          <p className="text-sm text-slate-300 leading-relaxed">
            أضف موادك ومواعيد امتحاناتك، وسيتم حساب المعدل اليومي المطلوب تلقائياً بناءً على ملفات الـ PDF المتبقية.
          </p>
        </div>

        <div className="bg-white/5 border border-white/10 rounded-2xl px-5 py-4 text-center shrink-0 min-w-[160px]">
          <div className="text-3xl font-black text-amber-300 tabular-nums">{progress}%</div>
          <div className="text-xs text-slate-300 font-semibold mt-1 tabular-nums">
            الإنجاز الكلي ({doneLessons} / {totalLessons})
          </div>
        </div>
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl p-5 border border-slate-200 lg:col-span-2">
          <div className="flex items-center gap-2 mb-4">
            <Calendar className="w-4 h-4 text-indigo-700 shrink-0" />
            <h3 className="text-base font-extrabold text-slate-900">إضافة مادة وموعد امتحان</h3>
          </div>

          <form onSubmit={handleSubmit} className="space-y-2">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="اسم المادة (مثال: Anatomy)"
                className="px-4 min-h-[44px] rounded-xl border border-slate-200 focus:border-indigo-600 focus:outline-none text-sm bg-slate-50/60"
              />

              <div className="relative flex items-center">
                <input
                  type="text"
                  inputMode="numeric"
                  required
                  maxLength={10}
                  value={examDate}
                  onChange={(e) => handleDateChange(e.target.value)}
                  placeholder="يوم/شهر/سنة (25/05/2026)"
                  aria-label="تاريخ الامتحان بصيغة اليوم/الشهر/السنة"
                  className={`w-full pl-11 pr-4 min-h-[44px] rounded-xl border focus:outline-none text-sm bg-slate-50/60 tabular-nums prose-ltr text-right ${
                    dateError
                      ? 'border-rose-400 focus:border-rose-600'
                      : 'border-slate-200 focus:border-indigo-600'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => {
                    const picker = pickerRef.current;
                    if (!picker) return;
                    if (typeof picker.showPicker === 'function') {
                      picker.showPicker();
                    } else {
                      picker.click();
                    }
                  }}
                  aria-label="اختيار التاريخ من التقويم"
                  title="اختيار من التقويم"
                  className="absolute left-1.5 w-9 h-9 rounded-lg text-slate-500 hover:text-indigo-700 hover:bg-indigo-50 flex items-center justify-center transition-colors cursor-pointer"
                >
                  <Calendar className="w-4 h-4" />
                </button>
                <input
                  ref={pickerRef}
                  type="date"
                  tabIndex={-1}
                  aria-hidden="true"
                  value={toIsoDate(examDate)}
                  onChange={(e) => handlePickerChange(e.target.value)}
                  className="sr-only"
                />
              </div>

              <button
                type="submit"
                className="inline-flex items-center justify-center gap-2 px-5 min-h-[44px] rounded-xl bg-indigo-700 hover:bg-indigo-800 text-white text-sm font-extrabold whitespace-nowrap shrink-0 transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4 shrink-0" />
                <span>إضافة المادة</span>
              </button>
            </div>
            {dateError && (
              <p className="text-xs font-semibold text-rose-600">{dateError}</p>
            )}
          </form>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-indigo-700 shrink-0" />
              <h3 className="text-base font-extrabold text-slate-900">ساعات المذاكرة يومياً</h3>
            </div>
            <span className="text-sm font-extrabold text-indigo-700 tabular-nums">
              {dailyHours} ساعات / يوم
            </span>
          </div>

          <div className="mt-4 space-y-2">
            <input
              type="range"
              min={1}
              max={12}
              value={dailyHours}
              aria-label="ساعات المذاكرة يومياً"
              onChange={(e) => onUpdateDailyHours(Number(e.target.value))}
              className="w-full accent-indigo-700 cursor-pointer"
            />
            <div className="flex justify-between text-[11px] text-slate-400 font-medium tabular-nums">
              <span>1 ساعة</span>
              <span>6 ساعات</span>
              <span>12 ساعة</span>
            </div>
          </div>
        </div>
      </section>

      <section className="space-y-4">
        <div className="flex items-baseline justify-between gap-2">
          <h3 className="text-lg font-extrabold text-slate-900">
            المواد والامتحانات المجدولة
          </h3>
          <span className="text-xs font-semibold text-slate-500 tabular-nums">
            {subjects.length} مادة
          </span>
        </div>

        {subjects.length === 0 ? (
          <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-10 text-center space-y-2">
            <p className="font-bold text-slate-800 text-base">لا توجد مواد مضافة بعد</p>
            <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
              ابدأ بإضافة أول مادة وموعد امتحانها بالأعلى، ثم ارفع ملفات الـ PDF الخاصة بها لفتح القارئ التفاعلي.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {subjects.map((subj) => {
              const days = daysUntil(subj.examDate);
              const remaining = subj.lessons.filter((l) => !l.completed).length;
              const dailyTarget = remaining > 0 ? Math.ceil(remaining / days) : 0;
              const doneCount = subj.lessons.filter((l) => l.completed).length;
              const pct = subj.lessons.length
                ? Math.round((doneCount / subj.lessons.length) * 100)
                : 0;

              return (
                <article
                  key={subj.id}
                  className="bg-white rounded-2xl p-5 border border-slate-200 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h4 className="text-lg font-extrabold text-slate-900 truncate">
                          {subj.name}
                        </h4>
                        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mt-1 tabular-nums">
                          <span>
                            الامتحان:{' '}
                            <span className="prose-ltr font-semibold text-slate-700">
                              {formatExamDateDDMMYYYY(subj.examDate)}
                            </span>
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>متبقي {days} يوم</span>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => onDeleteSubject(subj.id)}
                        aria-label={`حذف مادة ${subj.name}`}
                        className="min-w-[40px] min-h-[40px] rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 flex items-center justify-center transition-colors cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-slate-600 tabular-nums">
                      <span>الملفات: {subj.lessons.length}</span>
                      <span aria-hidden="true">·</span>
                      <span>الخطة: {dailyTarget} ملف / يوم</span>
                      {subj.lastScore !== null && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-emerald-700 font-bold">
                            آخر اختبار: {subj.lastScore}%
                          </span>
                        </>
                      )}
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex justify-between text-[11px] font-semibold text-slate-500 tabular-nums">
                        <span>التقدم</span>
                        <span>{pct}%</span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className="h-full bg-indigo-700 rounded-full transition-all duration-300"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => onOpenMaterials(subj.id)}
                      className="flex-1 inline-flex items-center justify-center gap-2 px-4 min-h-[44px] rounded-xl bg-indigo-700 hover:bg-indigo-800 text-white text-xs font-bold whitespace-nowrap transition-colors cursor-pointer"
                    >
                      <BookOpen className="w-4 h-4 shrink-0" />
                      <span>المواد ورفع PDF</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenQuiz(subj.id)}
                      className="inline-flex items-center justify-center gap-1.5 px-4 min-h-[44px] rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                    >
                      <ClipboardCheck className="w-4 h-4 shrink-0" />
                      <span>الاختبار</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
