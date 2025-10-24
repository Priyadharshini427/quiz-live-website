import { Component, OnInit, OnDestroy } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { Subject, interval } from 'rxjs';
import { takeUntil, switchMap } from 'rxjs/operators';
import { QuizService } from '../../services/quiz.service';
import { WebSocketService } from '../../services/websocket.service';
import { Quiz } from '../../models/quiz.model';
import { Participant } from '../../models/participant.model';
import { ApiStatus, LoadingState } from '../../models/api-response.model';

@Component({
  selector: 'app-quiz-host',
  templateUrl: './quiz-host.component.html',
  styleUrls: ['./quiz-host.component.scss']
})
export class QuizHostComponent implements OnInit, OnDestroy {
  quizCode: string = '';
  currentQuiz: Quiz | null = null;
  participants: Participant[] = [];
  loadingState: LoadingState = { status: ApiStatus.IDLE };
  isQuizStarted = false;
  
  private destroy$ = new Subject<void>();

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private quizService: QuizService,
    private webSocketService: WebSocketService
  ) {}

  ngOnInit(): void {
    // Get quiz code from route params
    this.route.params
      .pipe(takeUntil(this.destroy$))
      .subscribe(params => {
        this.quizCode = params['code'];
        if (this.quizCode) {
          this.loadQuizData();
          this.setupWebSocketListeners();
          this.startParticipantPolling();
        }
      });

    // Get current quiz from service
    this.quizService.currentQuiz$
      .pipe(takeUntil(this.destroy$))
      .subscribe(quiz => {
        this.currentQuiz = quiz;
      });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  loadQuizData(): void {
    this.loadingState = { status: ApiStatus.LOADING };
    this.loadParticipants();
  }

  private setupWebSocketListeners(): void {
    // Listen for new participants joining
    this.webSocketService.onParticipantJoined()
      .pipe(takeUntil(this.destroy$))
      .subscribe(() => {
        this.loadParticipants();
      });
  }

  private startParticipantPolling(): void {
    // Poll for participants every 3 seconds
    interval(3000)
      .pipe(
        takeUntil(this.destroy$),
        switchMap(() => this.quizService.getParticipants(this.quizCode))
      )
      .subscribe({
        next: (response) => {
          if (response.success) {
            this.participants = response.participants;
            this.loadingState = { status: ApiStatus.SUCCESS };
          }
        },
        error: (error) => {
          console.error('Error loading participants:', error);
        }
      });
  }

  private loadParticipants(): void {
    this.quizService.getParticipants(this.quizCode)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (response) => {
          if (response.success) {
            this.participants = response.participants;
            this.loadingState = { status: ApiStatus.SUCCESS };
          } else {
            this.loadingState = {
              status: ApiStatus.ERROR,
              error: response.message || 'Failed to load participants'
            };
          }
        },
        error: (error) => {
          this.loadingState = {
            status: ApiStatus.ERROR,
            error: error?.error?.message || 'An error occurred'
          };
        }
      });
  }

  startQuiz(): void {
  if (this.participants.length === 0) {
    this.loadingState = {
      status: ApiStatus.ERROR,
      error: 'Wait for at least one participant to join'
    };
    return;
  }

  this.loadingState = { status: ApiStatus.LOADING };

  this.quizService.startQuiz(this.quizCode)
    .pipe(takeUntil(this.destroy$))
    .subscribe({
      next: (response) => {
        if (response.success) {
          this.isQuizStarted = true;
          this.loadingState = { status: ApiStatus.SUCCESS };
          // REMOVE THIS LINE - Host should stay on host screen
          // this.router.navigate(['/play', this.quizCode]);
        } else {
          this.loadingState = {
            status: ApiStatus.ERROR,
            error: response.message || 'Failed to start quiz'
          };
        }
      },
      error: (error) => {
        this.loadingState = {
          status: ApiStatus.ERROR,
          error: error?.error?.message || 'An error occurred while starting quiz'
        };
      }
    });
}

  endQuiz(): void {
    this.quizService.clearState();
    this.router.navigate(['']);
  }

  copyQuizCode(): void {
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(this.quizCode).then(() => {
        // Could show a toast notification here
        console.log('Quiz code copied to clipboard');
      });
    } else {
      // Fallback for older browsers
      const textArea = document.createElement('textarea');
      textArea.value = this.quizCode;
      document.body.appendChild(textArea);
      textArea.select();
      document.execCommand('copy');
      document.body.removeChild(textArea);
    }
  }

  // Helper methods for template
  isLoading(): boolean {
    return this.loadingState.status === ApiStatus.LOADING;
  }

  hasError(): boolean {
    return this.loadingState.status === ApiStatus.ERROR;
  }

  getErrorMessage(): string {
    return this.loadingState.error || '';
  }

  getParticipantCount(): number {
    return this.participants.length;
  }

  // Helper methods for template
  trackParticipant(index: number, participant: Participant): any {
    return participant.id;
  }

  getParticipantInitials(name: string): string {
    return name
      .split(' ')
      .map(word => word.charAt(0))
      .join('')
      .toUpperCase()
      .substring(0, 2);
  }
}