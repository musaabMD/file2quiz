export type Question = {
  id: string;
  question: string;
  options: string[];
  correctIndex: number | null;
  source: string;
  category?: string;
};

export type ExtractedFile = {
  name: string;
  questions: Question[];
  warning?: string;
};
