export interface Paper {
  id: string;
  name: string;
  exam_type: string;
  description: string;
  total_score: number;
  duration: number;
  question_count: number;
  created_at: string;
  updated_at: string;
  questions?: Question[];
}

export type QuestionType = 'single_choice' | 'multi_choice' | 'true_false' | 'short_answer';

export interface Keyword {
  id?: string;
  question_id?: string;
  word: string;
  weight: number;
}

export interface Question {
  id: string;
  paper_id: string;
  type: QuestionType;
  content: string;
  options: string[];
  answer: string;
  keywords: Keyword[];
  score: number;
  order_index: number;
  analysis: string;
  created_at: string;
}

export interface ExamSession {
  id: string;
  paper_id: string;
  paper_name: string;
  student_name: string;
  student_id: string;
  total_score: number;
  status: string;
  start_time: string;
  end_time?: string;
  created_at: string;
  answers?: Answer[];
}

export interface KeywordMatch {
  keyword: string;
  weight: number;
  matched: boolean;
  score: number;
}

export interface Answer {
  id: string;
  session_id: string;
  question_id: string;
  question_type: QuestionType;
  question_content: string;
  student_answer: string;
  standard_answer: string;
  score: number;
  max_score: number;
  is_correct?: boolean;
  keyword_matches?: KeywordMatch[];
  graded_at?: string;
}

export interface GradingResult {
  session_id: string;
  total_score: number;
  max_score: number;
  correct_count: number;
  total_count: number;
  answers: Answer[];
}

export interface PaperStats {
  paper_id: string;
  paper_name: string;
  total_exams: number;
  avg_score: number;
  highest_score: number;
  lowest_score: number;
  pass_rate: number;
}

export const questionTypeLabels: Record<QuestionType, string> = {
  single_choice: '单选题',
  multi_choice: '多选题',
  true_false: '判断题',
  short_answer: '简答题',
};
