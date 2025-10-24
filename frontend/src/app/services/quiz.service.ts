// src/app/services/quiz.service.ts

import { Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { BehaviorSubject, Observable, throwError } from 'rxjs';
import { catchError, tap } from 'rxjs/operators';

@Injectable({
  providedIn: 'root'
})
export class QuizService {
  private apiUrl = 'http://localhost:5000/api';
  
  // State management
  private currentQuizSubject = new BehaviorSubject<any>(null);
  private participantIdSubject = new BehaviorSubject<string | null>(null);

  public currentQuiz$ = this.currentQuizSubject.asObservable();
  public participantId$ = this.participantIdSubject.asObservable();

  constructor(private http: HttpClient) {}

  // Create quiz
  createQuiz(request: any): Observable<any> {
    const headers = {
      'Content-Type': 'application/json',
      'Accept': 'application/json'
    };
    
    console.log('Creating quiz with data:', request);
    
    return this.http.post<any>(`${this.apiUrl}/quiz/create`, request, { headers })
      .pipe(
        tap(response => console.log('Quiz creation response:', response)),
        catchError(this.handleError)
      );
  }

  // Join quiz
  joinQuiz(code: string, request: any): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}/quiz/${code}/join`, request)
      .pipe(
        tap(response => {
          if (response.success && response.participantId) {
            this.setParticipantId(response.participantId);
            if (response.quiz) {
              this.setCurrentQuiz(response.quiz);
            }
          }
        }),
        catchError(this.handleError)
      );
  }

  // Get participants
  getParticipants(code: string): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/quiz/${code}/participants`)
      .pipe(catchError(this.handleError));
  }

  // Start quiz
  startQuiz(code: string): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}/quiz/${code}/start`, {})
      .pipe(catchError(this.handleError));
  }

  // Get current question - FIXED ENDPOINT
  getCurrentQuestion(code: string): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/quiz/${code}/current-question`)
      .pipe(catchError(this.handleError));
  }

  // Submit answer - FIXED ENDPOINT
  submitAnswer(code: string, request: any): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}/quiz/${code}/submit-answer`, request)
      .pipe(catchError(this.handleError));
  }

  // Next question - FIXED ENDPOINT
  nextQuestion(code: string): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}/quiz/${code}/next-question`, {})
      .pipe(catchError(this.handleError));
  }

  // Get results - FIXED ENDPOINT
  getResults(code: string): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/quiz/${code}/results`)
      .pipe(catchError(this.handleError));
  }

  // Error handling
  private handleError = (error: HttpErrorResponse): Observable<never> => {
    let errorMessage = 'An unknown error occurred';
    
    if (error.status === 0) {
      errorMessage = 'Unable to connect to server. Please check if the server is running.';
    } else if (error.error instanceof ErrorEvent) {
      errorMessage = `Network error: ${error.error.message}`;
    } else {
      errorMessage = error.error?.message || `Server error: ${error.status} ${error.statusText}`;
    }

    console.error('Quiz service error:', error);
    return throwError(() => ({ message: errorMessage, error: error.error }));
  }

  // State management
  setCurrentQuiz(quiz: any): void {
    this.currentQuizSubject.next(quiz);
  }

  setParticipantId(participantId: string): void {
    this.participantIdSubject.next(participantId);
  }

  clearState(): void {
    this.currentQuizSubject.next(null);
    this.participantIdSubject.next(null);
  }

  get currentQuiz(): any {
    return this.currentQuizSubject.value;
  }

  get participantId(): string | null {
    return this.participantIdSubject.value;
  }
  getResultsByCode(quizCode: string): Observable<any> {
  console.log('QuizService: Fetching results for code:', quizCode);
  const url = `${this.apiUrl}/quiz/${quizCode}/results`;
  console.log('API URL:', url);
  return this.http.get(url).pipe(
    tap(response => console.log('Service received response:', response)),
    catchError(error => {
      console.error('Service caught error:', error);
      return throwError(() => error);
    })
  );
}


}