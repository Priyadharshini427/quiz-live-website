import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { JoinQuizRequest, SubmitAnswerRequest, Participant } from '../models/participant.model';
import { ApiResponse } from '../models/api-response.model';
import { Quiz } from '../models/quiz.model';

@Injectable({
  providedIn: 'root'
})
export class ParticipantService {
  private apiUrl = environment.apiUrl;

  constructor(private http: HttpClient) {}

  joinQuiz(request: JoinQuizRequest): Observable<ApiResponse<{participant: Participant, quiz: Quiz}>> {
    return this.http.post<ApiResponse<{participant: Participant, quiz: Quiz}>>(`${this.apiUrl}/participant/join`, request);
  }

  submitAnswer(participantId: number, answer: SubmitAnswerRequest): Observable<ApiResponse<{is_correct: boolean}>> {
    return this.http.post<ApiResponse<{is_correct: boolean}>>(`${this.apiUrl}/participant/${participantId}/answer`, answer);
  }
}