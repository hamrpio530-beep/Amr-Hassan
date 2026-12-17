import React, { useEffect, useState } from 'react';
import { CheckCircle2, XCircle, BookOpen } from 'lucide-react';
import type { SubjectItem } from '../types';

interface QuizViewProps {
  subjects: SubjectItem[];
  selectedSubjectId: string | null;
  onSelectSubject: (id: string) => void;
  onOpenMaterials: (subjectId: string) => void;
  onSubmitScore: (subjectId: string, score: number) => void;
}

export const QuizView: React.FC<QuizViewProps> = ({
  subjects,
  selectedSubjectId,
  onSelectSubject,
  onOpenMaterials,
  onSubmitScore,
}) => {
  const activeSubject =
    subjects.find((s) => s.id === selectedSubjectId) || subjects[0] || null;

  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [resultScore, setResultScore] = useState<number | null>(null);

  useEffect(() => {
    setAnswers({});
    setResultScore(null);
  }, [activeSubject?.id, activeSubject?.quiz?.title]);

  if (!activeSubject) {
    return (
      <div className="bg-white rounded-2xl p-10 text-center border border-dashed border-slate-300 text-sm text-slate-500">
        أضف مادة وملف PDF أولاً لتوليد اختبار تقييمي.
      </div>
    );
  }

  const quiz = activeSubject.quiz;

  const handleGrade = () => {
    if (!quiz || quiz.mcqs.length === 0) return;
    let correct = 0;
    for (const q of quiz.mcqs) {
      if (answers[q.id] === q.correctIndex) correct++;
    }
    const score = Math.round((correct / quiz.mcqs.length) * 100);
    setResultScore(score);
    onSubmitScore(activeSubject.id, score);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black text-slate-900">الاختبارات التقييمية</h2>
          <p className="text-xs text-slate-500 mt-1">
            أسئلة مولّدة مباشرة من محتوى ملفاتك مع تصحيح فوري وتفسير لكل إجابة.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-200/70 rounded-xl">
          {subjects.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => onSelectSubject(s.id)}
              className={`px-3.5 min-h-[38px] rounded-lg text-xs font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                s.id === activeSubject.id
                  ? 'bg-white text-indigo-800 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {s.name}
            </button>
          ))}
        </div>
      </div>

      {!quiz || quiz.mcqs.length === 0 ? (
        <div className="bg-white rounded-2xl p-10 text-center border border-dashed border-slate-300 space-y-3">
          <p className="font-bold text-slate-800">
            لا يوجد اختبار مولّد لمادة «{activeSubject.name}» بعد
          </p>
          <p className="text-xs text-slate-500">
            افتح تبويب «المواد» واضغط زر «اختبار من الملف» بجانب أي محاضرة.
          </p>
          <button
            type="button"
            onClick={() => onOpenMaterials(activeSubject.id)}
            className="inline-flex items-center gap-2 px-5 min-h-[44px] rounded-xl bg-indigo-700 hover:bg-indigo-800 text-white text-xs font-bold transition-colors cursor-pointer"
          >
            <BookOpen className="w-4 h-4" />
            <span>الذهاب للمواد</span>
          </button>
        </div>
      ) : (
        <section className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200 space-y-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-100 pb-4">
            <h3 className="text-xl font-black text-slate-900">
              اختبار: {quiz.title || activeSubject.name}
            </h3>
            <span className="text-xs font-semibold text-slate-500 tabular-nums">
              {quiz.mcqs.length} أسئلة · {quiz.generatedBy === 'ai' ? 'مولّد بالذكاء الاصطناعي' : 'استخلاص محلي'}
            </span>
          </div>

          <div className="space-y-4">
            {quiz.mcqs.map((q, idx) => {
              const selected = answers[q.id];
              const isGraded = resultScore !== null;
              const isRight = selected === q.correctIndex;

              return (
                <div
                  key={q.id}
                  className="p-4 sm:p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-3"
                >
                  <p className="text-sm font-extrabold text-slate-900 leading-relaxed">
                    <span className="tabular-nums">{idx + 1}.</span> {q.question}
                  </p>

                  <div className="space-y-2">
                    {q.options.map((opt, oIdx) => {
                      const checked = selected === oIdx;
                      const showCorrect = isGraded && oIdx === q.correctIndex;
                      const showWrong = isGraded && checked && oIdx !== q.correctIndex;

                      return (
                        <label
                          key={oIdx}
                          className={`flex items-center gap-3 px-3.5 min-h-[44px] rounded-xl border text-sm cursor-pointer transition-colors ${
                            showCorrect
                              ? 'bg-emerald-50 border-emerald-400 text-emerald-950 font-bold'
                              : showWrong
                                ? 'bg-rose-50 border-rose-400 text-rose-950'
                                : checked
                                  ? 'bg-indigo-50 border-indigo-400 text-indigo-950 font-semibold'
                                  : 'bg-white border-slate-200 hover:border-slate-300 text-slate-800'
                          }`}
                        >
                          <input
                            type="radio"
                            name={q.id}
                            value={oIdx}
                            checked={checked}
                            disabled={isGraded}
                            onChange={() =>
                              setAnswers((prev) => ({ ...prev, [q.id]: oIdx }))
                            }
                            className="accent-indigo-700 w-4 h-4 shrink-0"
                          />
                          <span className="flex-1">{opt}</span>
                          {showCorrect && <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />}
                          {showWrong && <XCircle className="w-4 h-4 text-rose-700 shrink-0" />}
                        </label>
                      );
                    })}
                  </div>

                  {isGraded && q.rationale && (
                    <p
                      className={`text-xs font-semibold pt-1 ${
                        isRight ? 'text-emerald-800' : 'text-slate-700'
                      }`}
                    >
                      {q.rationale}
                    </p>
                  )}
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
            <button
              type="button"
              onClick={handleGrade}
              className="px-6 min-h-[44px] rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-extrabold transition-colors cursor-pointer"
            >
              تصحيح وحساب النتيجة
            </button>

            {resultScore !== null && (
              <div className="px-5 py-3 rounded-xl bg-emerald-50 border border-emerald-200 font-black text-emerald-900 text-base tabular-nums">
                نتيجتك النهائية: {resultScore}%
              </div>
            )}
          </div>
        </section>
      )}
    </div>
  );
};
