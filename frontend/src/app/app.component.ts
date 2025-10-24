import { Component, OnInit, OnDestroy } from '@angular/core';
import { WebSocketService } from './services/websocket.service';
import { QuizService } from './services/quiz.service';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.scss']
})
export class AppComponent implements OnInit, OnDestroy {
  title = 'QuizLive';
  isConnected = false;
  private destroy$ = new Subject<void>();

  constructor(
    private webSocketService: WebSocketService,
    private quizService: QuizService
  ) {}

  ngOnInit(): void {
    // Initialize WebSocket connection
    this.webSocketService.connect();
    
    // Monitor connection status
    this.webSocketService.connectionStatus$
      .pipe(takeUntil(this.destroy$))
      .subscribe(status => {
        this.isConnected = status;
      });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
    this.webSocketService.disconnect();
    this.quizService.clearState();
  }
}