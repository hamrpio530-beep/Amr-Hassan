export type AppTab = 'dashboard' | 'materials' | 'library' | 'quiz';

export interface LessonItem {
  id: string;
  title: string;
  summary: string;
  hasPdfBlob: boolean;
  fileName?: string;
  completed: boolean;
  createdAt?: number;
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  rationale?: string;
}

export interface SubjectQuiz {
  title: string;
  mcqs: QuizQuestion[];
  generatedBy?: 'ai' | 'local';
}

export interface SubjectItem {
  id: string;
  name: string;
  examDate: string;
  lessons: LessonItem[];
  quiz: SubjectQuiz | null;
  lastScore: number | null;
}

export interface LibraryItem {
  id: string;
  title: string;
  fileName?: string;
  createdAt?: number;
}

export interface AppState {
  dailyHours: number;
  selectedMaterialSubjectId: string | null;
  selectedQuizSubjectId: string | null;
  subjects: SubjectItem[];
  library: LibraryItem[];
}

export interface PdfBlobRecord {
  id: string;
  blob: Blob;
  name: string;
  savedAt: number;
}
