export interface Participant {
  id: number;
  name: string;
  score: number;
  joined_at: string;
  is_connected: boolean;
}

export interface JoinQuizRequest {
  quiz_code: string;
  name: string;
}

export interface SubmitAnswerRequest {
  answer: string;
  time_taken: number;
}