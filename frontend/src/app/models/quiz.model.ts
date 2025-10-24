// quiz.model.ts

export interface Quiz {
  id: number;
  code: string;
  title: string;
  description?: string;
  host_name: string;
  is_active: boolean;
  is_completed: boolean;
  current_question_index: number;
  created_at: string;
  questions?: Question[];
}

export interface Question {
  id: number;
  question_text: string;
  option_a: string;
  option_b: string;
  option_c?: string;
  option_d?: string;
  correct_answer: string;
  time_limit: number;
  question_order: number;
}

export interface CurrentQuestion {
  number: number;
  total: number;
  text: string;
  options: string[];
  timeLimit: number;
  questionId: number;
}

export interface Participant {
  id: number;
  name: string;
  score: number;
  is_connected: boolean;
  joined_at: string;
}

export interface JoinQuizRequest {
  name: string;
}

export interface JoinQuizResponse {
  success: boolean;
  message?: string;
  participantId: string;
  quiz: Quiz;
}

export interface SubmitAnswerRequest {
  participantId: string;
  answer: number;  // 0-based index
}

export interface SubmitAnswerResponse {
  success: boolean;
  isCorrect?: boolean;
  score?: number;
  correctAnswer?: string;
  message?: string;
}

export interface QuizResults {
  success: boolean;
  quiz: Quiz;
  results: ParticipantResult[];
}

export interface ParticipantResult extends Participant {
  answers: Answer[];
}

export interface Answer {
  id: number;
  participant_id: number;
  question_id: number;
  selected_answer: string;
  is_correct: boolean;
  answered_at: string;
}

export interface CreateQuizRequest {
  title: string;
  description?: string;
  host_name: string;
  questions: CreateQuestionRequest[];
}

export interface CreateQuestionRequest {
  question_text: string;
  option_a: string;
  option_b: string;
  option_c?: string;
  option_d?: string;
  correct_answer: string;
  time_limit?: number;
}

export interface ApiResponse<T = any> {
  success: boolean;
  message?: string;
  data?: T;
  error?: string;
}