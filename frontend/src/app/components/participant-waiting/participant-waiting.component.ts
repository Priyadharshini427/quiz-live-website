import { Component, OnInit, OnDestroy } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';
import { WebSocketService } from '../../services/websocket.service';
import { QuizService } from '../../services/quiz.service';

@Component({
  selector: 'app-participant-waiting',
  templateUrl: './participant-waiting.component.html',
})
export class ParticipantWaitingComponent implements OnInit, OnDestroy {
  quizCode: string = '';
  participantName: string = '';
  private destroy$ = new Subject<void>();

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private webSocketService: WebSocketService,
    private quizService: QuizService
  ) {}

  ngOnInit(): void {
    this.route.params
      .pipe(takeUntil(this.destroy$))
      .subscribe(params => {
        this.quizCode = params['code'];
      });

    // Listen for quiz started event
    this.webSocketService.onQuizStarted()
      .pipe(takeUntil(this.destroy$))
      .subscribe(() => {
        console.log('Quiz started! Redirecting...');
        this.router.navigate(['/play', this.quizCode]);
      });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  goBack(): void {
    this.router.navigate(['/join']);
  }
}