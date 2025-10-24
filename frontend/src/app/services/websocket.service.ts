// websocket.service.ts
import { Injectable } from '@angular/core';
import { Observable, BehaviorSubject } from 'rxjs';
import { io, Socket } from 'socket.io-client';

@Injectable({
  providedIn: 'root'
})
export class WebSocketService {
  private socket: Socket;
  private connectionStatusSubject = new BehaviorSubject<boolean>(false);
  public connectionStatus$ = this.connectionStatusSubject.asObservable();
  private readonly SOCKET_URL = 'http://localhost:5000';

  constructor() {
    // Auto-connect enabled
    this.socket = io(this.SOCKET_URL, {
      autoConnect: true,
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionAttempts: 10
    });
    
    this.setupSocketListeners();
  }

  private setupSocketListeners(): void {
    this.socket.on('connect', () => {
      console.log('✅ Connected to WebSocket server, Socket ID:', this.socket.id);
      this.connectionStatusSubject.next(true);
    });

    this.socket.on('disconnect', (reason) => {
      console.log('❌ Disconnected from WebSocket server. Reason:', reason);
      this.connectionStatusSubject.next(false);
    });

    this.socket.on('connect_error', (error: any) => {
      console.error('🔴 WebSocket connection error:', error);
      this.connectionStatusSubject.next(false);
    });

    this.socket.on('room_joined', (data) => {
      console.log('🎉 Successfully joined room:', data);
    });

    this.socket.on('error', (error: any) => {
      console.error('🔴 WebSocket error:', error);
    });
  }

  // Connect to WebSocket server
  connect(): void {
    if (!this.socket.connected) {
      console.log('🔌 Connecting to WebSocket...');
      this.socket.connect();
    }
  }

  // Disconnect from WebSocket server
  disconnect(): void {
    if (this.socket.connected) {
      console.log('🔌 Disconnecting from WebSocket...');
      this.socket.disconnect();
    }
  }

  // Join a quiz room
  joinQuizRoom(quizCode: string, participantId?: string): void {
    console.log(`🚪 Joining quiz room: ${quizCode}, participant: ${participantId}`);
    this.socket.emit('join_quiz', {
      quiz_code: quizCode,
      participant_id: participantId || null
    });
  }

  // Leave a quiz room
  leaveQuizRoom(quizCode: string): void {
    console.log(`🚪 Leaving quiz room: ${quizCode}`);
    this.socket.emit('leave_quiz', {
      quiz_code: quizCode
    });
  }

  // Listen for quiz started event
  onQuizStarted(): Observable<any> {
  return new Observable(observer => {
    this.socket.on('quiz_started', (data) => {
      console.log('Quiz started event received:', data);
      observer.next(data);
      });
      
      return () => {
        this.socket.off('quiz_started');
      };
    });
  }

  // Listen for next question event
  onNextQuestion(): Observable<any> {
    return new Observable(observer => {
      this.socket.on('next_question', (data) => {
        console.log('➡️ Next question event received:', data);
        observer.next(data);
      });
      
      return () => {
        this.socket.off('next_question');
      };
    });
  }

  // Listen for participant joined event
  onParticipantJoined(): Observable<any> {
    return new Observable(observer => {
      this.socket.on('joined_quiz', (data) => {
        console.log('👤 Participant joined event received:', data);
        observer.next(data);
      });
      
      return () => {
        this.socket.off('joined_quiz');
      };
    });
  }

  // Listen for quiz ended event
  onQuizEnded(): Observable<any> {
    return new Observable(observer => {
      this.socket.on('quiz_completed', (data) => {
        console.log('🏁 Quiz ended event received:', data);
        observer.next(data);
      });
      
      return () => {
        this.socket.off('quiz_completed');
      };
    });
  }

  // Listen for timer updates
  onTimerUpdate(): Observable<any> {
    return new Observable(observer => {
      this.socket.on('timer_update', (data) => {
        observer.next(data);
      });
      
      return () => {
        this.socket.off('timer_update');
      };
    });
  }

  // Listen for answer results
  onAnswerResult(): Observable<any> {
    return new Observable(observer => {
      this.socket.on('answer_result', (data) => {
        console.log('✅ Answer result received:', data);
        observer.next(data);
      });
      
      return () => {
        this.socket.off('answer_result');
      };
    });
  }
  

  // Send custom event
  emit(event: string, data: any): void {
    console.log(`📤 Emitting event: ${event}`, data);
    this.socket.emit(event, data);
  }

  // Listen for custom events
  on(event: string): Observable<any> {
    return new Observable(observer => {
      this.socket.on(event, (data) => {
        observer.next(data);
      });
      
      return () => {
        this.socket.off(event);
      };
    });
  }

  // Get connection status
  isConnected(): boolean {
    return this.socket.connected;
  }

  // Get socket ID
  getSocketId(): string | undefined {
    return this.socket.id;
  }
}