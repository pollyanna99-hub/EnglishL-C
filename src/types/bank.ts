export type Grade = 1 | 2;
export type Difficulty = '상' | '하';
export type GradeFilter = 'all' | Grade;
export type DifficultyFilter = 'all' | Difficulty;
export type QuestionMode = 'original' | 'variant';
export type AppView = 'home' | 'practice' | 'catalog';

export interface ScriptLine {
  speaker: string;
  en: string;
  ko: string;
}

export interface Choice {
  number: number;
  text: string;
  feedback: string | null;
}

export interface Evidence {
  en: string;
  ko: string;
}

export interface QuestionBlock {
  question: string;
  choices: Choice[];
  answer: number;
  explanation: string;
  evidence: Evidence;
}

export interface ListeningItem {
  id: string;
  year: number;
  grade: Grade;
  month: number;
  number: number;
  difficulty: Difficulty;
  type: string;
  audio: string;
  image: string | null;
  script: ScriptLine[];
  summary: string;
  original: QuestionBlock;
  variant: QuestionBlock;
}

export interface BankData {
  schemaVersion: number;
  source: string;
  items: ListeningItem[];
}

export interface BankFetchError {
  url: string;
  message: string;
}

export type PracticePhase = 'original' | 'variant' | 'summary';

export interface RoundState {
  clearedIds: Record<string, boolean>;
  failedIds: Record<string, boolean>;
  firstTryIds: Record<string, boolean>;
  wrongAttempts: Record<string, number[]>;
}

export interface StageBreakdown {
  total: number;
  stage1: number; // resolved correct with 0 wrong attempts
  stage2: number; // resolved correct with 1 wrong attempt
  stage3: number; // resolved correct with 2 wrong attempts
  stage4: number; // resolved correct with 3 wrong attempts
  revealed: number; // 4 wrong attempts (answer revealed)
  clearedTotal: number;
  wrongAttemptTotal: number;
  sum: number;
}
