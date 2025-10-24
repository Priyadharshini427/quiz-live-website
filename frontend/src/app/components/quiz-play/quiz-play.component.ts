
import { Component, OnInit, OnDestroy } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { Subject, interval } from 'rxjs';
import { takeUntil } from 'rxjs/operators';
import { QuizService } from '../../services/quiz.service';
import { WebSocketService } from '../../services/websocket.service';

enum ApiStatus {
  IDLE = 'IDLE',
  LOADING = 'LOADING',
  SUCCESS = 'SUCCESS',
  ERROR = 'ERROR'
}

@Component({
  selector: 'app-quiz-play',
  templateUrl: './quiz-play.component.html',
  styleUrls: ['./quiz-play.component.scss']
})
export class QuizPlayComponent implements OnInit, OnDestroy {
  quizCode: string = '';
  currentQuestion: any = null;
  selectedAnswer: number | null = null;
  showingAnswer = false;
  timeLeft = 30;
  loadingState: any = { status: ApiStatus.IDLE };
  isHost = false;
  participantId: string | null = null;
  currentScore = 0;
  correctAnswerIndex: number | null = null;
  pointsEarned: number = 0;
  participantReady = false;

  private destroy$ = new Subject<void>();
  private timer: any;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private quizService: QuizService,
    private webSocketService: WebSocketService
  ) {}

  ngOnInit(): void {
    this.quizCode = this.route.snapshot.params['code'];
    
    if (!this.quizCode) {
      console.error('No quiz code found');
      this.router.navigate(['/']);
      return;
    }

    console.log('Quiz Play Component initialized with code:', this.quizCode);

    this.quizService.participantId$
      .pipe(takeUntil(this.destroy$))
      .subscribe(participantId => {
        this.participantId = participantId;
        this.isHost = !participantId;
        console.log('Participant ID:', participantId, 'Is Host:', this.isHost);

        if (this.webSocketService.isConnected()) {
          this.joinRoom();
        } else {
          this.webSocketService.connectionStatus$
            .pipe(takeUntil(this.destroy$))
            .subscribe(connected => {
              if (connected) {
                this.joinRoom();
              }
            });
        }
      });

    this.setupWebSocketListeners();
    
    setTimeout(() => {
      if (!this.currentQuestion) {
        this.loadCurrentQuestion();
      }
    }, 1000);
  }

  private joinRoom(): void {
    console.log('Joining room:', this.quizCode, 'Participant:', this.participantId);
    this.webSocketService.joinQuizRoom(this.quizCode, this.participantId || undefined);
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
    this.clearTimer();
    this.webSocketService.leaveQuizRoom(this.quizCode);
  }

  private setupWebSocketListeners(): void {
    console.log('Setting up WebSocket listeners...');
    
    this.webSocketService.onQuizStarted()
      .pipe(takeUntil(this.destroy$))
      .subscribe((data) => {
        console.log('Quiz started event received!', data);
        if (!this.currentQuestion || this.currentQuestion.number === 0) {
          this.resetQuestionState();
          setTimeout(() => this.loadCurrentQuestion(), 500);
        }
      });

    this.webSocketService.onNextQuestion()
      .pipe(takeUntil(this.destroy$))
      .subscribe((data) => {
        console.log('Next question event received!', data);
        
        if (!this.isHost && !this.participantReady) {
          console.log('Participant loading next question from WebSocket event');
          this.resetQuestionState();
          setTimeout(() => this.loadCurrentQuestion(), 500);
        } else if (this.participantReady) {
          console.log('Participant already advanced manually, ignoring WebSocket event');
          setTimeout(() => {
            this.participantReady = false;
          }, 1000);
        } else {
          console.log('Host ignoring WebSocket next question event');
        }
      });

    this.webSocketService.onQuizEnded()
      .pipe(takeUntil(this.destroy$))
      .subscribe((data) => {
        console.log('Quiz completed event received!', data);
        this.showResults();
      });

    this.webSocketService.onTimerUpdate()
      .pipe(takeUntil(this.destroy$))
      .subscribe((data) => {
        if (data.timeLeft !== undefined) {
          this.timeLeft = data.timeLeft;
          if (this.timeLeft <= 0) {
            this.showCorrectAnswer();
          }
        }
      });
  }

  private loadCurrentQuestion(): void {
    if (this.loadingState.status === ApiStatus.LOADING) {
      console.log('Already loading a question, skipping...');
      return;
    }
    
    this.loadingState = { status: ApiStatus.LOADING };

    this.quizService.getCurrentQuestion(this.quizCode)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (response) => {
          console.log('Current question loaded:', response);
          
          if (response.success !== false) {
            this.currentQuestion = response;
            
            if (this.isHost) {
              this.correctAnswerIndex = response.correctAnswer !== undefined 
                ? response.correctAnswer 
                : response.correctAnswerIndex;
              console.log('Correct answer index for host:', this.correctAnswerIndex);
            }
            
            this.loadingState = { status: ApiStatus.SUCCESS };
            this.startTimer();
          } else {
            throw new Error(response.message || 'Failed to load question');
          }
        },
        error: (error) => {
          console.error('Error loading question:', error);
          const message = error?.error?.message || error?.message || 'Failed to load question';
          
          this.loadingState = {
            status: ApiStatus.ERROR,
            error: message
          };
          
          if (message.includes('completed') || message.includes('not started')) {
            setTimeout(() => {
              this.showResults();
            }, 2000);
          }
        }
      });
  }

  private startTimer(): void {
    this.timeLeft = this.currentQuestion?.timeLimit || 30;
    this.clearTimer();
    
    this.timer = interval(1000)
      .pipe(takeUntil(this.destroy$))
      .subscribe(() => {
        this.timeLeft--;
        if (this.timeLeft <= 0) {
          this.showCorrectAnswer();
          this.clearTimer();
        }
      });
  }

  private clearTimer(): void {
    if (this.timer) {
      this.timer.unsubscribe();
      this.timer = null;
    }
  }

  selectAnswer(answerIndex: number): void {
    if (this.showingAnswer || this.selectedAnswer !== null) {
      console.log('Answer already selected or showing');
      return;
    }

    console.log('Answer selected:', answerIndex);
    this.selectedAnswer = answerIndex;

    if (this.participantId) {
      const submitRequest = {
        participantId: this.participantId,
        answer: answerIndex
      };

      this.quizService.submitAnswer(this.quizCode, submitRequest)
        .pipe(takeUntil(this.destroy$))
        .subscribe({
          next: (response) => {
            console.log('Answer submitted:', response);
            if (response.success !== false) {
              const previousScore = this.currentScore;
              this.currentScore = response.score || response.totalScore || this.currentScore;
              this.pointsEarned = this.currentScore - previousScore;
              
              this.correctAnswerIndex = response.correctAnswer !== undefined 
                ? response.correctAnswer 
                : (response.correctAnswerIndex !== undefined 
                    ? response.correctAnswerIndex 
                    : response.correct_answer);
              
              console.log('Points earned:', this.pointsEarned);
              console.log('Correct answer index:', this.correctAnswerIndex);
              console.log('Selected answer:', this.selectedAnswer);
              
              this.showingAnswer = true;
              this.clearTimer();
            }
          },
          error: (error) => {
            console.error('Error submitting answer:', error);
          }
        });
    } else {
      this.correctAnswerIndex = this.currentQuestion?.correctAnswer !== undefined 
        ? this.currentQuestion.correctAnswer 
        : (this.currentQuestion?.correctAnswerIndex !== undefined
            ? this.currentQuestion.correctAnswerIndex
            : this.currentQuestion?.correct_answer);
      
      console.log('Host correct answer index:', this.correctAnswerIndex);
      
      this.showingAnswer = true;
      this.clearTimer();
    }
  }

  private showCorrectAnswer(): void {
    this.showingAnswer = true;
    this.clearTimer();
  }

  nextQuestion(): void {
    console.log('Next question clicked!', { isHost: this.isHost, participantReady: this.participantReady });
    
    if (this.isHost) {
      this.hostNextQuestion();
    } else {
      this.participantNextQuestion();
    }
  }

  private participantNextQuestion(): void {
    console.log('Participant advancing to next question...');
    this.participantReady = true;
    this.resetQuestionState();
    
    this.quizService.nextQuestion(this.quizCode)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (response) => {
          console.log('Participant next question response:', response);
          
          if (response.success !== false) {
            if (response.data?.quiz_completed || response.quiz_completed || response.completed) {
              console.log('Quiz completed, navigating to results');
              this.showResults();
            } else {
              setTimeout(() => this.loadCurrentQuestion(), 300);
            }
          }
        },
        error: (error) => {
          console.error('Error going to next question:', error);
          
          const errorMsg = error?.error?.message || error?.message || '';
          if (errorMsg.includes('completed') || errorMsg.includes('no more questions')) {
            console.log('Quiz completed (from error), navigating to results');
            this.showResults();
          } else {
            this.loadCurrentQuestion();
          }
        }
      });
  }

  private hostNextQuestion(): void {
    console.log('Host moving to next question...');
    this.resetQuestionState();
    
    this.quizService.nextQuestion(this.quizCode)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (response) => {
          console.log('Next question response:', response);
          
          if (response.success !== false) {
            if (response.data?.quiz_completed || response.quiz_completed || response.completed) {
              console.log('Quiz completed, navigating to results');
              this.showResults();
            } else {
              setTimeout(() => this.loadCurrentQuestion(), 300);
            }
          }
        },
        error: (error) => {
          console.error('Error going to next question:', error);
          
          const errorMsg = error?.error?.message || error?.message || '';
          if (errorMsg.includes('completed') || errorMsg.includes('no more questions')) {
            console.log('Quiz completed (from error), navigating to results');
            this.showResults();
          } else {
            this.loadCurrentQuestion();
          }
        }
      });
  }

  showResults(): void {
    console.log('=== SHOW RESULTS CLICKED ===');
    console.log('Quiz Code:', this.quizCode);
    console.log('Navigating to: /results/' + this.quizCode);
    
    if (!this.quizCode) {
      console.error('ERROR: No quiz code available!');
      this.router.navigate(['/']);
      return;
    }
    
    this.router.navigate(['/results', this.quizCode]).then(
      (success) => {
        console.log('Navigation successful:', success);
      },
      (error) => {
        console.error('Navigation error:', error);
      }
    );
  }

  private resetQuestionState(): void {
    console.log('Resetting question state');
    this.selectedAnswer = null;
    this.showingAnswer = false;
    this.timeLeft = 30;
    this.correctAnswerIndex = null;
    this.pointsEarned = 0;
    this.clearTimer();
    this.loadingState = { status: ApiStatus.IDLE };
  }

  isLoading(): boolean {
    return this.loadingState.status === ApiStatus.LOADING;
  }

  hasError(): boolean {
    return this.loadingState.status === ApiStatus.ERROR;
  }

  getErrorMessage(): string {
    return this.loadingState.error || '';
  }

  isAnswerCorrect(answerIndex: number): boolean {
    return this.correctAnswerIndex !== null && answerIndex === this.correctAnswerIndex;
  }

  isAnswerSelected(answerIndex: number): boolean {
    return this.selectedAnswer === answerIndex;
  }

  canSelectAnswer(): boolean {
    return !this.showingAnswer && this.selectedAnswer === null && this.timeLeft > 0;
  }

  hasNextQuestion(): boolean {
    if (!this.currentQuestion) return false;
    return this.currentQuestion.number < this.currentQuestion.total;
  }

  getTimerColor(): string {
    if (this.timeLeft > 20) return '#28a745';
    if (this.timeLeft > 10) return '#ffc107';
    return '#dc3545';
  }

  getProgressPercentage(): number {
    if (!this.currentQuestion) return 0;
    return (this.currentQuestion.number / this.currentQuestion.total) * 100;
  }

  String = String;
}
