import { Component, OnInit, OnDestroy } from '@angular/core';
import { Router } from '@angular/router';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Subject } from 'rxjs';
import { takeUntil, finalize } from 'rxjs/operators';
import { QuizService } from '../../services/quiz.service';
import { WebSocketService } from '../../services/websocket.service';
import { JoinQuizRequest } from '../../models/quiz.model';
import { ApiStatus, LoadingState } from '../../models/api-response.model';

@Component({
  selector: 'app-quiz-join',
  templateUrl: './quiz-join.component.html',
  styleUrls: ['./quiz-join.component.scss']
})
export class QuizJoinComponent implements OnInit, OnDestroy {
  joinForm!: FormGroup;
  loadingState: LoadingState = { status: ApiStatus.IDLE };
  private destroy$ = new Subject<void>();
  currentQuizCode: string = ''; // Store quiz code for navigation (public for template access)
  isWaitingForQuiz: boolean = false; // Flag to show waiting UI

  constructor(
    private fb: FormBuilder,
    private quizService: QuizService,
    private webSocketService: WebSocketService,
    private router: Router
  ) {
    this.initializeForm();
  }

  ngOnInit(): void {
    // Setup listener for quiz started event
    this.setupQuizStartedListener();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  private setupQuizStartedListener(): void {
  console.log('Setting up quiz started listener...');
  this.webSocketService.onQuizStarted()
    .pipe(takeUntil(this.destroy$))
    .subscribe((data) => {
      console.log('🎉 Quiz started event received!', data);
      console.log('Current quiz code:', this.currentQuizCode);
      console.log('Navigating to:', `/play/${this.currentQuizCode}`);
      
      if (this.currentQuizCode) {
        this.router.navigate(['/play', this.currentQuizCode]);
      } else {
        console.error('No quiz code stored!');
      }
    });
}

  private initializeForm(): void {
    this.joinForm = this.fb.group({
      code: ['', [
        Validators.required,
        Validators.minLength(6),
        Validators.maxLength(6),
        Validators.pattern(/^[A-Z0-9]+$/)
      ]],
      name: ['', [
        Validators.required,
        Validators.minLength(2),
        Validators.maxLength(30),
        Validators.pattern(/^[a-zA-Z0-9\s]+$/)
      ]]
    });
  }

  onCodeInput(event: any): void {
    // Auto-uppercase the quiz code
    const value = event.target.value.toUpperCase();
    this.joinForm.patchValue({ code: value });
  }

  onSubmit(): void {
    if (!this.joinForm.valid) {
      this.markFormGroupTouched();
      return;
    }

    this.loadingState = { status: ApiStatus.LOADING };

    const formValue = this.joinForm.value;
    const quizCode = formValue.code.toUpperCase();
    const joinRequest = {
      name: formValue.name.trim()
    };

    // Store quiz code for later use when quiz starts
    this.currentQuizCode = quizCode;

    this.quizService.joinQuiz(quizCode, joinRequest)
      .pipe(
        takeUntil(this.destroy$),
        finalize(() => {
          if (this.loadingState.status === ApiStatus.LOADING) {
            this.loadingState = { status: ApiStatus.IDLE };
          }
        })
      )
      .subscribe({
        next: (response) => {
          if (response.success && response.participantId) {
            this.loadingState = {
              status: ApiStatus.SUCCESS,
              message: response.message || 'Successfully joined quiz! Waiting for host to start...'
            };

            // Critical: Store participant ID in the service FIRST
            this.quizService.setParticipantId(response.participantId);

            // Then join WebSocket room
            this.webSocketService.joinQuizRoom(quizCode, response.participantId);

            // Show waiting state
            this.isWaitingForQuiz = true;
            
            console.log('Joined quiz successfully. Waiting for host to start quiz...');
          } else {
            this.loadingState = {
              status: ApiStatus.ERROR,
              error: response.message || 'Failed to join quiz'
            };
          }
        },
        error: (error) => {
          let errorMessage = 'An error occurred while joining the quiz';
          
          if (error?.error?.message) {
            errorMessage = error.error.message;
          } else if (error?.message) {
            errorMessage = error.message;
          }

          this.loadingState = {
            status: ApiStatus.ERROR,
            error: errorMessage
          };
        }
      });
  }

  private markFormGroupTouched(): void {
    Object.keys(this.joinForm.controls).forEach(key => {
      this.joinForm.get(key)?.markAsTouched();
    });
  }

  goBack(): void {
    this.router.navigate(['']);
  }

  // Validation helper methods
  isFieldInvalid(fieldName: string): boolean {
    const field = this.joinForm.get(fieldName);
    return !!(field && field.invalid && field.touched);
  }

  getFieldError(fieldName: string): string {
    const field = this.joinForm.get(fieldName);
    if (!field || !field.errors || !field.touched) return '';

    const errors = field.errors;
    
    if (errors['required']) {
      return `${this.getFieldDisplayName(fieldName)} is required`;
    }
    
    if (fieldName === 'code') {
      if (errors['minlength'] || errors['maxlength']) {
        return 'Quiz code must be exactly 6 characters';
      }
      if (errors['pattern']) {
        return 'Quiz code must contain only letters and numbers';
      }
    }
    
    if (fieldName === 'name') {
      if (errors['minlength']) {
        return 'Name must be at least 2 characters long';
      }
      if (errors['maxlength']) {
        return 'Name must not exceed 30 characters';
      }
      if (errors['pattern']) {
        return 'Name can only contain letters, numbers, and spaces';
      }
    }

    return '';
  }

  private getFieldDisplayName(fieldName: string): string {
    const displayNames: { [key: string]: string } = {
      code: 'Quiz code',
      name: 'Name'
    };
    return displayNames[fieldName] || fieldName;
  }

  // Helper methods for template
  isLoading(): boolean {
    return this.loadingState.status === ApiStatus.LOADING;
  }

  hasError(): boolean {
    return this.loadingState.status === ApiStatus.ERROR;
  }

  hasSuccess(): boolean {
    return this.loadingState.status === ApiStatus.SUCCESS;
  }

  getErrorMessage(): string {
    return this.loadingState.error || '';
  }

  getSuccessMessage(): string {
    return this.loadingState.message || '';
  }
}