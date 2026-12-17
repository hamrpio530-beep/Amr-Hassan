import type { AppState, PdfBlobRecord, QuizQuestion } from '../types';

const STORAGE_KEY = 'study_companion_amr_hassan_v1';
const PDF_DB_NAME = 'StudyCompanionPDFsDB';
const PDF_STORE_NAME = 'pdfs';

export const LOCAL_GLOSSARY: Record<string, string> = {
  algorithm: 'خوارزمية: خطوات منطقية متسلسلة لحل مشكلة أو تنفيذ عملية.',
  database: 'قاعدة بيانات: مجموعة منظمة من البيانات يسهل تخزينها والوصول إليها.',
  network: 'شبكة: ربط جهازين أو أكثر لتبادل البيانات والموارد.',
  function: 'دالة: جزء برمجي ينفذ مهمة محددة عند استدعائه.',
  variable: 'متغير: مكان في الذاكرة لتخزين قيمة قد تتغير أثناء التشغيل.',
  anatomy: 'علم التشريح: دراسة تركيب وأجزاء الجسم البشري.',
  physiology: 'علم وظائف الأعضاء: دراسة كيف تعمل أجهزة وأعضاء الجسم.',
  pathology: 'علم الأمراض: دراسة أسباب الأمراض وتغيراتها في الأنسجة.',
  pharmacology: 'علم الأدوية: دراسة تأثير الأدوية على الجسم واستخداماتها.',
  cell: 'الخلية: الوحدة الأساسية للبناء والوظيفة في الكائنات الحية.',
  metabolism: 'الأيض / التمثيل الغذائي: مجموع التفاعلات الكيميائية داخل الجسم.',
  infection: 'عدوى: دخول وتكاثر كائنات دقيقة مسببة للمرض داخل الجسم.',
  diagnosis: 'تشخيص: تحديد نوع المرض أو الحالة بناءً على الأعراض والفحوصات.',
  treatment: 'علاج: الخطوات أو الأدوية المستخدمة للتعافي من المرض.',
  lecture: 'محاضرة: وحدة دراسية تحتوي على شرح موضوع محدد.',
  exam: 'امتحان: تقييم لقياس مدى فهم الطالب للمادة.',
};

export function getDefaultState(): AppState {
  return {
    dailyHours: 4,
    selectedMaterialSubjectId: null,
    selectedQuizSubjectId: null,
    subjects: [],
    library: [],
  };
}

export function loadState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return getDefaultState();
    const parsed = JSON.parse(raw);
    return { ...getDefaultState(), ...parsed };
  } catch {
    return getDefaultState();
  }
}

export function saveState(state: AppState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (e) {
    console.warn('Failed to persist state in localStorage:', e);
  }
}

function openPdfDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(PDF_DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(PDF_STORE_NAME)) {
        db.createObjectStore(PDF_STORE_NAME, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function savePdfBlob(id: string, blob: Blob, name: string): Promise<void> {
  const db = await openPdfDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(PDF_STORE_NAME, 'readwrite');
    tx.objectStore(PDF_STORE_NAME).put({ id, blob, name, savedAt: Date.now() });
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function getPdfBlob(id: string): Promise<PdfBlobRecord | null> {
  const db = await openPdfDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(PDF_STORE_NAME, 'readonly');
    const req = tx.objectStore(PDF_STORE_NAME).get(id);
    req.onsuccess = () => resolve((req.result as PdfBlobRecord) || null);
    req.onerror = () => reject(req.error);
  });
}

export async function deletePdfBlob(id: string): Promise<void> {
  const db = await openPdfDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(PDF_STORE_NAME, 'readwrite');
    tx.objectStore(PDF_STORE_NAME).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function clearAllPdfBlobs(): Promise<void> {
  const db = await openPdfDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(PDF_STORE_NAME, 'readwrite');
    tx.objectStore(PDF_STORE_NAME).clear();
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export function buildLocalFallbackQuiz(title: string, sourceText: string): QuizQuestion[] {
  const cleanSentences = sourceText
    .split(/[.!؟\n]+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 20 && s.length < 180);

  const stopWords = new Set(['that', 'with', 'from', 'this', 'have', 'which', 'their', 'about', 'there', 'these']);
  const matches = sourceText.match(/[A-Za-z]{4,}|[\u0600-\u06FF]{5,}/g) || [];
  const keyTerms = [...new Set(matches.filter((w) => !stopWords.has(w.toLowerCase())))].slice(0, 12);

  if (keyTerms.length === 0) {
    return [
      {
        id: `q-${Date.now()}-0`,
        question: `ما الموضوع الأساسي الذي تركز عليه محاضرة «${title}»؟`,
        options: [title, 'مراجعة عامة غير مرتبطة', 'ملحق إضافي'],
        correctIndex: 0,
        rationale: `تمحور الملف حول «${title}».`,
      },
    ];
  }

  const mcqs: QuizQuestion[] = [];
  const count = Math.min(4, keyTerms.length);
  for (let i = 0; i < count; i++) {
    const term = keyTerms[i];
    const sampleSentence =
      cleanSentences[i] || `المفهوم الأساسي المرتبط بـ «${term}» ضمن محاضرة ${title}.`;
    const distractors = keyTerms.filter((t) => t !== term).slice(0, 2);
    while (distractors.length < 2) {
      distractors.push(`مصطلح ثانوي ${distractors.length + 1}`);
    }
    const options = [term, ...distractors].sort(() => Math.random() - 0.5);
    const escapedTerm = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    mcqs.push({
      id: `q-${Date.now()}-${i}`,
      question: `في محاضرة «${title}»، أي مصطلح يكمل العبارة: "${sampleSentence.replace(new RegExp(escapedTerm, 'gi'), '______')}"؟`,
      options,
      correctIndex: options.indexOf(term),
      rationale: `المصطلح الصحيح في السياق هو «${term}».`,
    });
  }
  return mcqs;
}

export function parseExamDate(dateStr: string): Date | null {
  if (!dateStr) return null;
  const trimmed = dateStr.trim();

  // Match DD/MM/YYYY (or D/M/YYYY)
  const dmyMatch = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(trimmed);
  if (dmyMatch) {
    const day = Number(dmyMatch[1]);
    const month = Number(dmyMatch[2]);
    const year = Number(dmyMatch[3]);
    if (month < 1 || month > 12 || day < 1 || day > 31) return null;
    const d = new Date(year, month - 1, day);
    if (d.getFullYear() === year && d.getMonth() === month - 1 && d.getDate() === day) {
      return d;
    }
    return null;
  }

  // Match legacy YYYY-MM-DD
  const ymdMatch = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(trimmed);
  if (ymdMatch) {
    const year = Number(ymdMatch[1]);
    const month = Number(ymdMatch[2]);
    const day = Number(ymdMatch[3]);
    if (month < 1 || month > 12 || day < 1 || day > 31) return null;
    const d = new Date(year, month - 1, day);
    if (d.getFullYear() === year && d.getMonth() === month - 1 && d.getDate() === day) {
      return d;
    }
    return null;
  }

  return null;
}

export function formatExamDateDDMMYYYY(dateStr: string): string {
  const parsed = parseExamDate(dateStr);
  if (!parsed) return dateStr;
  const dd = String(parsed.getDate()).padStart(2, '0');
  const mm = String(parsed.getMonth() + 1).padStart(2, '0');
  const yyyy = parsed.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
}

export function toIsoDate(dateStr: string): string {
  const parsed = parseExamDate(dateStr);
  if (!parsed) return '';
  const dd = String(parsed.getDate()).padStart(2, '0');
  const mm = String(parsed.getMonth() + 1).padStart(2, '0');
  const yyyy = parsed.getFullYear();
  return `${yyyy}-${mm}-${dd}`;
}

export function daysUntil(dateStr: string): number {
  const parsed = parseExamDate(dateStr);
  if (!parsed) return 7;
  const now = new Date();
  const todayMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const targetMidnight = parsed.getTime();
  const diff = Math.ceil((targetMidnight - todayMidnight) / (1000 * 60 * 60 * 24));
  return Math.max(1, diff);
}

export function getYoutubeSearchUrl(query: string): string {
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(`${query} شرح`)}`;
}

export function getGoogleImagesUrl(query: string): string {
  return `https://www.google.com/search?tbm=isch&q=${encodeURIComponent(query)}`;
}
