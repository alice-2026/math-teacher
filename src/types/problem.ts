export interface ProblemMeta {
  id: string;
  grade: number;
  semester: string;
  chapter: string;
  topic: string;
  tags: string[];
}

export interface Concept {
  id: string;
  name: string;
  description: string;
}

export interface ProblemOption {
  text: string;
  correct: boolean;
}

export interface ProblemFeedback {
  correct?: string;
  incorrect?: string;
}

export interface Problem {
  id: string;
  type: 'multiple_choice' | 'fill_blank' | 'interactive';
  concept: string;
  difficulty: number;
  question: string;
  options?: ProblemOption[];
  answer?: string;
  feedback?: ProblemFeedback;
  explanation?: string;
  diagram?: string;
}

export interface ProblemSet {
  meta: ProblemMeta;
  concepts: Concept[];
  problems: Problem[];
  compiledAt: string;
}

export interface ProblemIndex {
  version: string;
  compiledAt: string;
  totalProblems: number;
  byGrade: Record<number, number>;
  byType: Record<string, number>;
  files: string[];
}
