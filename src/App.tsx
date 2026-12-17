import React, { useCallback, useEffect, useState } from 'react';
import {
  LayoutDashboard,
  BookOpen,
  FolderKanban,
  ClipboardCheck,
  Trash2,
  GraduationCap,
} from 'lucide-react';
import type { AppState, AppTab, LessonItem, LibraryItem, QuizQuestion } from './types';
import {
  LOCAL_GLOSSARY,
  buildLocalFallbackQuiz,
  clearAllPdfBlobs,
  deletePdfBlob,
  getDefaultState,
  loadState,
  savePdfBlob,
  saveState,
} from './lib/storage';
import { extractPdfTextFromBlob } from './lib/pdf';
import { DashboardView } from './components/DashboardView';
import { MaterialsView } from './components/MaterialsView';
import { LibraryView } from './components/LibraryView';
import { QuizView } from './components/QuizView';
import { PdfViewerModal } from './components/PdfViewerModal';
import { AiExplainModal, type AiModalMode } from './components/AiExplainModal';
import { PWAInstallButton } from './components/PWAInstallButton';
import { OfflineIndicator } from './components/OfflineIndicator';

const NAV_ITEMS: Array<{
  id: AppTab;
  label: string;
  mobileLabel: string;
  icon: React.FC<{ className?: string }>;
}> = [
  { id: 'dashboard', label: 'لوحة المتابعة والجدول', mobileLabel: 'الجدول', icon: LayoutDashboard },
  { id: 'materials', label: 'المواد وقارئ PDF', mobileLabel: 'المواد', icon: BookOpen },
  { id: 'library', label: 'مكتبة الداتا الشاملة', mobileLabel: 'المكتبة', icon: FolderKanban },
  { id: 'quiz', label: 'الاختبارات التقييمية', mobileLabel: 'الاختبار', icon: ClipboardCheck },
];

export default function App() {
  const [state, setState] = useState<AppState>(() => loadState());
  const [activeTab, setActiveTab] = useState<AppTab>('dashboard');
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [showResetConfirm, setShowResetConfirm] = useState(false);

  // Full-screen PDF viewer state
  const [viewerPdf, setViewerPdf] = useState<{ id: string; title: string } | null>(null);

  // AI Translate / Explain Modal state
  const [aiModal, setAiModal] = useState<{
    isOpen: boolean;
    mode: AiModalMode;
    selectedText: string;
    resultText: string;
    errorText: string | null;
    isLoading: boolean;
  }>({
    isOpen: false,
    mode: 'translate',
    selectedText: '',
    resultText: '',
    errorText: null,
    isLoading: false,
  });

  useEffect(() => {
    saveState(state);
  }, [state]);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
  }, []);

  useEffect(() => {
    if (!toastMsg) return;
    const t = window.setTimeout(() => setToastMsg(null), 3000);
    return () => window.clearTimeout(t);
  }, [toastMsg]);

  // Subject Actions
  const handleAddSubject = (name: string, examDate: string) => {
    const id = `subj-${Date.now()}`;
    setState((prev) => ({
      ...prev,
      selectedMaterialSubjectId: id,
      subjects: [
        ...prev.subjects,
        {
          id,
          name,
          examDate,
          lessons: [],
          quiz: null,
          lastScore: null,
        },
      ],
    }));
    showToast(`تمت إضافة مادة «${name}» بنجاح`);
  };

  const handleDeleteSubject = async (id: string) => {
    const target = state.subjects.find((s) => s.id === id);
    if (target) {
      for (const lesson of target.lessons) {
        if (lesson.hasPdfBlob) {
          await deletePdfBlob(lesson.id).catch(() => {});
        }
      }
    }
    setState((prev) => {
      const nextSubjects = prev.subjects.filter((s) => s.id !== id);
      return {
        ...prev,
        subjects: nextSubjects,
        selectedMaterialSubjectId:
          prev.selectedMaterialSubjectId === id
            ? nextSubjects[0]?.id || null
            : prev.selectedMaterialSubjectId,
        selectedQuizSubjectId:
          prev.selectedQuizSubjectId === id
            ? nextSubjects[0]?.id || null
            : prev.selectedQuizSubjectId,
      };
    });
    showToast('تم حذف المادة');
  };

  const handleUpdateDailyHours = (dailyHours: number) => {
    setState((prev) => ({ ...prev, dailyHours }));
  };

  // Materials & PDF Lesson Actions
  const handleAddLessons = async (
    subjectId: string,
    titleInput: string,
    summaryInput: string,
    files: File[]
  ) => {
    if (files.length > 0) {
      const newLessons: LessonItem[] = [];
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const lessonId = `l-${Date.now()}-${i}`;
        const lessonTitle =
          files.length === 1 && titleInput
            ? titleInput
            : file.name.replace(/\.pdf$/i, '');

        await savePdfBlob(lessonId, file, file.name);
        newLessons.push({
          id: lessonId,
          title: lessonTitle,
          summary: summaryInput,
          hasPdfBlob: true,
          fileName: file.name,
          completed: false,
          createdAt: Date.now(),
        });
      }

      setState((prev) => ({
        ...prev,
        subjects: prev.subjects.map((s) =>
          s.id === subjectId ? { ...s, lessons: [...s.lessons, ...newLessons] } : s
        ),
      }));

      showToast('تم حفظ الملفات بنجاح');
      if (newLessons[0]) {
        setViewerPdf({ id: newLessons[0].id, title: newLessons[0].title });
      }
      return;
    }

    const newLesson: LessonItem = {
      id: `l-${Date.now()}`,
      title: titleInput || 'محاضرة جديدة',
      summary: summaryInput,
      hasPdfBlob: false,
      completed: false,
      createdAt: Date.now(),
    };

    setState((prev) => ({
      ...prev,
      subjects: prev.subjects.map((s) =>
        s.id === subjectId ? { ...s, lessons: [...s.lessons, newLesson] } : s
      ),
    }));
    showToast('تمت إضافة المحاضرة بنجاح');
  };

  const handleToggleLesson = (subjectId: string, lessonId: string) => {
    setState((prev) => ({
      ...prev,
      subjects: prev.subjects.map((s) =>
        s.id === subjectId
          ? {
              ...s,
              lessons: s.lessons.map((l) =>
                l.id === lessonId ? { ...l, completed: !l.completed } : l
              ),
            }
          : s
      ),
    }));
  };

  const handleDeleteLesson = async (subjectId: string, lessonId: string) => {
    await deletePdfBlob(lessonId).catch(() => {});
    setState((prev) => ({
      ...prev,
      subjects: prev.subjects.map((s) =>
        s.id === subjectId
          ? { ...s, lessons: s.lessons.filter((l) => l.id !== lessonId) }
          : s
      ),
    }));
    showToast('تم حذف الملف');
  };

  // Library Actions
  const handleAddLibraryItem = async (title: string, file: File) => {
    const id = `lib-${Date.now()}`;
    await savePdfBlob(id, file, file.name);
    const newItem: LibraryItem = {
      id,
      title,
      fileName: file.name,
      createdAt: Date.now(),
    };
    setState((prev) => ({
      ...prev,
      library: [...prev.library, newItem],
    }));
    showToast('تم رفع الملف إلى المكتبة');
    setViewerPdf({ id, title });
  };

  const handleDeleteLibraryItem = async (id: string) => {
    await deletePdfBlob(id).catch(() => {});
    setState((prev) => ({
      ...prev,
      library: prev.library.filter((item) => item.id !== id),
    }));
    showToast('تم حذف الملف من المكتبة');
  };

  // AI Translation & Explanation inside PDF reader
  const runAiLookup = useCallback(async (text: string, mode: AiModalMode) => {
    const clean = text.trim();
    if (!clean) return;

    if (mode === 'translate') {
      const localHit = LOCAL_GLOSSARY[clean.toLowerCase()] || LOCAL_GLOSSARY[clean];
      if (localHit) {
        setAiModal({
          isOpen: true,
          mode,
          selectedText: clean,
          resultText: localHit,
          errorText: null,
          isLoading: false,
        });
        return;
      }
    }

    setAiModal({
      isOpen: true,
      mode,
      selectedText: clean,
      resultText: '',
      errorText: null,
      isLoading: true,
    });

    try {
      const endpoint = mode === 'translate' ? '/api/ai/translate' : '/api/ai/explain';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: clean }),
      });
      const data = await res.json();

      if (!res.ok) {
        setAiModal((prev) => ({
          ...prev,
          isLoading: false,
          errorText: data?.error || 'تعذر الاتصال بالمساعد الذكي حالياً.',
        }));
        return;
      }

      const output = mode === 'translate' ? data.translation : data.explanation;
      setAiModal((prev) => ({
        ...prev,
        isLoading: false,
        resultText: output || 'لم يتم استلام رد.',
      }));
    } catch {
      setAiModal((prev) => ({
        ...prev,
        isLoading: false,
        errorText:
          'تعذر الاتصال بالخادم. يمكنك استخدام أزرار البحث في يوتيوب والصور بالأسفل عند توفر الإنترنت.',
      }));
    }
  }, []);

  // Quiz Generation (Server AI with local PDF extraction fallback)
  const handleGenerateQuiz = async (subjectId: string, lesson: LessonItem) => {
    showToast('جاري قراءة المحاضرة وتوليد الاختبار...');
    let sourceText = lesson.summary || '';

    if (lesson.hasPdfBlob) {
      try {
        const extracted = await extractPdfTextFromBlob(lesson.id, 8);
        if (extracted.length > 30) {
          sourceText = extracted;
        }
      } catch (err) {
        console.warn('PDF text extraction error:', err);
      }
    }

    let mcqs: QuizQuestion[] = [];
    let generatedBy: 'ai' | 'local' = 'local';

    if (sourceText.length >= 25 && navigator.onLine) {
      try {
        const res = await fetch('/api/ai/quiz', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ title: lesson.title, content: sourceText }),
        });
        const data = await res.json();
        if (res.ok && Array.isArray(data?.questions) && data.questions.length > 0) {
          mcqs = data.questions.map((q: Omit<QuizQuestion, 'id'>, idx: number) => ({
            id: `q-${Date.now()}-${idx}`,
            question: q.question,
            options: Array.isArray(q.options) ? q.options : [],
            correctIndex: typeof q.correctIndex === 'number' ? q.correctIndex : 0,
            rationale: q.rationale,
          }));
          generatedBy = 'ai';
        }
      } catch {
        // Fall back to local extraction below
      }
    }

    if (mcqs.length === 0) {
      mcqs = buildLocalFallbackQuiz(lesson.title, sourceText || lesson.title);
      generatedBy = 'local';
    }

    setState((prev) => ({
      ...prev,
      selectedQuizSubjectId: subjectId,
      subjects: prev.subjects.map((s) =>
        s.id === subjectId
          ? {
              ...s,
              quiz: {
                title: lesson.title,
                mcqs,
                generatedBy,
              },
            }
          : s
      ),
    }));

    setActiveTab('quiz');
    showToast(`تم توليد اختبار من «${lesson.title}»`);
  };

  const handleSubmitQuizScore = (subjectId: string, score: number) => {
    setState((prev) => ({
      ...prev,
      subjects: prev.subjects.map((s) =>
        s.id === subjectId ? { ...s, lastScore: score } : s
      ),
    }));
    showToast(`نتيجتك: ${score}%`);
  };

  const handleResetAllData = async () => {
    await clearAllPdfBlobs().catch(() => {});
    setState(getDefaultState());
    setShowResetConfirm(false);
    setActiveTab('dashboard');
    showToast('تم تفريغ جميع البيانات بنجاح');
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-slate-50 text-slate-900">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-72 bg-slate-950 text-white p-5 shrink-0 justify-between sticky top-0 h-screen border-l border-slate-800">
        <div className="space-y-7">
          <div className="flex items-center gap-3 px-1">
            <div className="w-11 h-11 rounded-2xl bg-indigo-700/40 border border-indigo-400/20 flex items-center justify-center text-amber-300 shrink-0">
              <GraduationCap className="w-6 h-6" />
            </div>
            <div className="min-w-0">
              <h1 className="text-lg font-black leading-tight truncate">رفيق المذاكرة</h1>
              <p className="text-sm text-amber-300 font-extrabold tracking-wide prose-ltr truncate">
                Dr. Amr Hassan
              </p>
            </div>
          </div>

          <nav className="space-y-1.5" aria-label="التنقل الرئيسي">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center gap-3 px-4 min-h-[44px] rounded-xl text-sm font-bold whitespace-nowrap transition-colors cursor-pointer ${
                    active
                      ? 'bg-indigo-700 text-white'
                      : 'text-slate-300 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="space-y-3 pt-4 border-t border-slate-800">
          <PWAInstallButton variant="sidebar" />

          <div className="bg-white/5 border border-white/10 rounded-xl p-3.5 text-xs leading-relaxed text-slate-300 space-y-1">
            <p className="font-bold text-amber-300 prose-ltr">Dr. Amr Hassan</p>
            <p>
              ارفع ملفات الـ PDF مباشرةً، وسيُفتح القارئ بملء الشاشة مع ترجمة وشرح فوري بالذكاء الاصطناعي عند تحديد النص.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setShowResetConfirm(true)}
            className="w-full inline-flex items-center justify-center gap-2 px-3 min-h-[40px] rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-200 text-xs font-bold whitespace-nowrap transition-colors cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5 shrink-0" />
            <span>تفريغ وإعادة ضبط البيانات</span>
          </button>
        </div>
      </aside>

      {/* Mobile Compact Header */}
      <header className="lg:hidden sticky top-0 z-30 h-14 bg-slate-950/95 backdrop-blur-md text-white px-4 border-b border-slate-800 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <GraduationCap className="w-5 h-5 text-amber-300 shrink-0" />
          <div className="min-w-0">
            <h1 className="text-sm font-black leading-tight truncate">رفيق المذاكرة</h1>
            <p className="text-[11px] text-amber-300 font-bold prose-ltr truncate">
              Dr. Amr Hassan
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <PWAInstallButton variant="mobile" />
          <button
            type="button"
            onClick={() => setShowResetConfirm(true)}
            aria-label="تفريغ البيانات"
            className="w-10 h-10 rounded-lg bg-white/10 hover:bg-white/15 flex items-center justify-center text-rose-200 cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 pb-24 lg:pb-10 max-w-6xl mx-auto w-full">
        {activeTab === 'dashboard' && (
          <DashboardView
            subjects={state.subjects}
            dailyHours={state.dailyHours}
            onUpdateDailyHours={handleUpdateDailyHours}
            onAddSubject={handleAddSubject}
            onDeleteSubject={handleDeleteSubject}
            onOpenMaterials={(subjectId) => {
              setState((prev) => ({ ...prev, selectedMaterialSubjectId: subjectId }));
              setActiveTab('materials');
            }}
            onOpenQuiz={(subjectId) => {
              setState((prev) => ({ ...prev, selectedQuizSubjectId: subjectId }));
              setActiveTab('quiz');
            }}
          />
        )}

        {activeTab === 'materials' && (
          <MaterialsView
            subjects={state.subjects}
            selectedSubjectId={state.selectedMaterialSubjectId}
            onSelectSubject={(id) =>
              setState((prev) => ({ ...prev, selectedMaterialSubjectId: id }))
            }
            onGoToDashboard={() => setActiveTab('dashboard')}
            onAddLessons={handleAddLessons}
            onToggleLesson={handleToggleLesson}
            onDeleteLesson={handleDeleteLesson}
            onOpenPdf={(lesson) =>
              setViewerPdf({ id: lesson.id, title: lesson.title })
            }
            onGenerateQuiz={handleGenerateQuiz}
          />
        )}

        {activeTab === 'library' && (
          <LibraryView
            items={state.library}
            onAddLibraryItem={handleAddLibraryItem}
            onOpenPdf={(item) => setViewerPdf({ id: item.id, title: item.title })}
            onDeleteItem={handleDeleteLibraryItem}
          />
        )}

        {activeTab === 'quiz' && (
          <QuizView
            subjects={state.subjects}
            selectedSubjectId={state.selectedQuizSubjectId}
            onSelectSubject={(id) =>
              setState((prev) => ({ ...prev, selectedQuizSubjectId: id }))
            }
            onOpenMaterials={(subjectId) => {
              setState((prev) => ({ ...prev, selectedMaterialSubjectId: subjectId }));
              setActiveTab('materials');
            }}
            onSubmitScore={handleSubmitQuizScore}
          />
        )}
      </main>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="التنقل السريع"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 h-16 bg-white/95 backdrop-blur-md border-t border-slate-200 px-2 grid grid-cols-4 items-center"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`flex flex-col items-center justify-center gap-1 min-h-[48px] rounded-xl text-[11px] font-bold transition-colors cursor-pointer ${
                active ? 'text-indigo-700 bg-indigo-50/70' : 'text-slate-500'
              }`}
            >
              <Icon className="w-5 h-5 shrink-0" />
              <span className="truncate">{item.mobileLabel}</span>
            </button>
          );
        })}
      </nav>

      {/* Full-Screen PDF Viewer */}
      <PdfViewerModal
        pdfId={viewerPdf?.id || null}
        title={viewerPdf?.title || ''}
        onClose={() => setViewerPdf(null)}
        onRequestAi={(text, mode) => runAiLookup(text, mode)}
        onToast={showToast}
      />

      {/* AI Translate / Explain Modal */}
      <AiExplainModal
        isOpen={aiModal.isOpen}
        mode={aiModal.mode}
        selectedText={aiModal.selectedText}
        resultText={aiModal.resultText}
        errorText={aiModal.errorText}
        isLoading={aiModal.isLoading}
        onClose={() => setAiModal((prev) => ({ ...prev, isOpen: false }))}
        onSwitchMode={(newMode) => runAiLookup(aiModal.selectedText, newMode)}
      />

      {/* Reset Confirmation Modal */}
      {showResetConfirm && (
        <div
          className="fixed inset-0 z-[70] bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setShowResetConfirm(false)}
        >
          <div
            className="bg-white w-full max-w-sm rounded-2xl p-6 border border-slate-200 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-lg font-extrabold text-slate-900">
              تفريغ وإعادة ضبط البيانات؟
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              سيتم مسح جميع المواد والملفات المحفوظة والاختبارات من هذا المتصفح نهائياً.
            </p>
            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={handleResetAllData}
                className="flex-1 min-h-[44px] rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-extrabold transition-colors cursor-pointer"
              >
                نعم، تفريغ الكل
              </button>
              <button
                type="button"
                onClick={() => setShowResetConfirm(false)}
                className="flex-1 min-h-[44px] rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold transition-colors cursor-pointer"
              >
                إلغاء
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Offline PWA Banner */}
      <OfflineIndicator />

      {/* Toast Notification */}
      {toastMsg && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-4 left-1/2 -translate-x-1/2 z-[80] bg-slate-900 text-white px-5 py-2.5 rounded-full text-xs font-bold shadow-xl border border-white/10 pointer-events-none"
        >
          {toastMsg}
        </div>
      )}
    </div>
  );
}
