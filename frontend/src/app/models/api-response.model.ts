// src/app/models/api-response.model.ts

export enum ApiStatus {
  IDLE = 'idle',
  LOADING = 'loading',
  SUCCESS = 'success',
  ERROR = 'error'
}

export interface LoadingState {
  status: ApiStatus;
  message?: string;
  error?: string;
}

export interface ApiResponse<T = any> {
  success: boolean;
  message: string;
  data?: T;
  error?: string;
}

export interface CreateQuizResponse extends ApiResponse {
  quizCode: string;
  quiz?: any;
}

export interface JoinQuizResponse extends ApiResponse {
  participantId: string;
  quiz?: any;
  score?: number;
}

export interface ParticipantsResponse extends ApiResponse {
  participants: any[];
}

export interface QuizStatusResponse extends ApiResponse {
  quiz_completed?: boolean;
  current_question?: any;
}