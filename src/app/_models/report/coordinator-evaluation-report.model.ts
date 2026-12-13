export type CoordinatorEvaluationStatus = 'completed' | 'not_started';
export type CoordinatorEvaluationExportScope = 'filters' | 'general' | 'byState';

export interface CoordinatorEvaluationAnswer {
  number: number;
  option: string | null;
  optionLabel: string | null;
  score: number | null;
}

export interface CoordinatorEvaluationQuestion {
  number: number;
  dimension: string;
  question: string;
}

export interface CoordinatorEvaluationOption {
  code: string;
  label: string;
  description: string;
  score?: number;
  percentage?: number;
}

export interface CoordinatorEvaluationInstrument {
  version: number;
  maxQuestionScore: number | null;
  maxTotal: number | null;
  options: CoordinatorEvaluationOption[];
  questions: CoordinatorEvaluationQuestion[];
}

export interface CoordinatorEvaluationRecord {
  pecaId: string;
  schoolId: string;
  schoolName: string;
  schoolCode: string | null;
  state: { id: string; name: string } | null;
  coordinator: { id: string | null; name: string | null };
  status: CoordinatorEvaluationStatus;
  statusLabel: string;
  answers: CoordinatorEvaluationAnswer[];
  totalScore: number | null;
  submittedAt: string | null;
}

export interface CoordinatorEvaluationCounts {
  total: number;
  completed: number;
  pending: number;
  averageScore: number | null;
}

export interface CoordinatorEvaluationReport {
  schoolYear: { id: string; name: string; status: string };
  instrument: CoordinatorEvaluationInstrument;
  counts: CoordinatorEvaluationCounts;
  records: CoordinatorEvaluationRecord[];
}
