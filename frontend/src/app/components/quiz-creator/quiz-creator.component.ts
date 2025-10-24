import { Component, OnInit, OnDestroy } from '@angular/core';
import { Router } from '@angular/router';
import { FormBuilder, FormGroup, FormArray, Validators, AbstractControl } from '@angular/forms';
import { Subject } from 'rxjs';
import { takeUntil, finalize } from 'rxjs/operators';
import { QuizService } from '../../services/quiz.service';
import { CreateQuizRequest } from '../../models/quiz.model';
import { ApiStatus, LoadingState } from '../../models/api-response.model';

@Component({
  selector: 'app-quiz-creator',
  templateUrl: './quiz-creator.component.html',
  styleUrls: ['./quiz-creator.component.scss']
})
export class QuizCreatorComponent implements OnInit, OnDestroy {
  quizForm!: FormGroup;
  loadingState: LoadingState = { status: ApiStatus.IDLE };
  private destroy$ = new Subject<void>();
  
  constructor(
    private fb: FormBuilder,
    private router: Router,
    private quizService: QuizService
  ) {
    this.initializeForm();
  }

  ngOnInit(): void {
    this.addQuestion();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  private initializeForm(): void {
    this.quizForm = this.fb.group({
      title: ['', [Validators.required, Validators.minLength(3)]],
      description: [''],
      hostName: ['', [Validators.required, Validators.minLength(2)]],
      questions: this.fb.array([])
    });
  }

  get questions(): FormArray {
    return this.quizForm.get('questions') as FormArray;
  }

  get questionsControls(): AbstractControl[] {
    return this.questions.controls;
  }

  private createQuestionGroup(): FormGroup {
    return this.fb.group({
      text: ['', [Validators.required]],
      options: this.fb.array([
        this.fb.group({ text: ['', [Validators.required]] }),
        this.fb.group({ text: ['', [Validators.required]] }),
        this.fb.group({ text: [''] }),
        this.fb.group({ text: [''] })
      ]),
      correctAnswer: [null, [Validators.required]]
    });
  }

  private getCorrectAnswerLetter(index: number): string {
    const letters = ['A', 'B', 'C', 'D'];
    return letters[index] || '';
  }

  addQuestion(): void {
    this.questions.push(this.createQuestionGroup());
  }

  removeQuestion(index: number): void {
    if (this.questions.length > 1) {
      this.questions.removeAt(index);
    }
  }

  getQuestionOptions(questionIndex: number): FormArray {
    const question = this.questions.at(questionIndex);
    return question.get('options') as FormArray;
  }

  onCorrectAnswerChange(questionIndex: number, optionIndex: number): void {
    const questionControl = this.questions.at(questionIndex);
    questionControl.patchValue({ correctAnswer: optionIndex });
    questionControl.get('correctAnswer')?.markAsTouched();
  }

  validateQuestion(questionIndex: number): boolean {
    const question = this.questions.at(questionIndex);
    const questionText = question.get('text')?.value?.trim();
    const options = question.get('options')?.value;
    const correctAnswer = question.get('correctAnswer')?.value;
    
    if (!questionText) return false;
    
    const filledOptions = options?.filter((opt: any) => opt.text?.trim()).length || 0;
    if (filledOptions < 2) return false;
    
    if (correctAnswer === null || correctAnswer === undefined) return false;
    if (correctAnswer < 0 || correctAnswer >= options.length) return false;
    
    if (!options[correctAnswer]?.text?.trim()) return false;
    
    return true;
  }

  validateForm(): boolean {
    if (this.questions.length === 0) return false;
    
    const title = this.quizForm.get('title')?.value?.trim();
    if (!title || title.length < 3) return false;
    
    const hostName = this.quizForm.get('hostName')?.value?.trim();
    if (!hostName || hostName.length < 2) return false;
    
    for (let i = 0; i < this.questions.length; i++) {
      if (!this.validateQuestion(i)) return false;
    }
    
    return true;
  }

  onSubmit(): void {
    // Mark all fields as touched to trigger validation display
    this.quizForm.markAllAsTouched();
    this.questions.controls.forEach(question => {
      question.markAllAsTouched();
      const options = question.get('options') as FormArray;
      options.controls.forEach(option => option.markAllAsTouched());
      question.get('correctAnswer')?.markAsTouched();
    });

    // Debug logging
    console.log('=== FORM DEBUG ===');
    console.log('Form valid:', this.quizForm.valid);
    console.log('Form value:', this.quizForm.value);
    console.log('Host name control exists:', !!this.quizForm.get('hostName'));
    console.log('Host name value:', this.quizForm.get('hostName')?.value);
    console.log('Host name type:', typeof this.quizForm.get('hostName')?.value);
    console.log('Host name length:', this.quizForm.get('hostName')?.value?.length);
    console.log('==================');

    // Validate the form
    if (!this.validateForm()) {
      this.loadingState = {
        status: ApiStatus.ERROR,
        error: 'Please fill in all required fields and ensure each question has at least 2 options with a correct answer selected'
      };
      return;
    }

    this.loadingState = { status: ApiStatus.LOADING };
    
    const formValue = this.quizForm.value;
    
    // Process questions into the format expected by the backend
    const questions: any[] = formValue.questions.map((q: any, index: number) => {
      const filteredOptions = q.options
        .filter((opt: any) => opt.text?.trim())
        .map((opt: any) => opt.text.trim());
      
      return {
        question_text: q.text.trim(),
        option_a: filteredOptions[0] || '',
        option_b: filteredOptions[1] || '',
        option_c: filteredOptions[2] || '',
        option_d: filteredOptions[3] || '',
        correct_answer: this.getCorrectAnswerLetter(q.correctAnswer),
        time_limit: 30
      };
    });

    // Create the request payload with proper host_name handling
    const hostNameValue = formValue.hostName;
    console.log('=== HOST NAME PROCESSING ===');
    console.log('Raw hostName from form:', hostNameValue);
    console.log('Type:', typeof hostNameValue);
    console.log('Trimmed:', hostNameValue?.trim());
    console.log('Is valid:', hostNameValue && hostNameValue.trim().length > 0);
    
    const finalHostName = (hostNameValue && hostNameValue.trim().length > 0) 
      ? hostNameValue.trim() 
      : 'Anonymous Host';
    
    console.log('Final host name to use:', finalHostName);
    console.log('==========================');
    
    const createRequest: any = {
      title: formValue.title.trim(),
      description: formValue.description?.trim() || '',
      host_name: finalHostName,
      questions: questions
    };

    console.log('Final create request:', JSON.stringify(createRequest, null, 2));

    // Send the request to create the quiz
    this.quizService.createQuiz(createRequest)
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
          console.log('Quiz creation successful:', response);
          if (response.success && response.quiz) {
            const quizCode = response.quiz.code;
            
            // Set the current quiz in the service
            this.quizService.setCurrentQuiz(response.quiz);
            
            this.loadingState = {
              status: ApiStatus.SUCCESS,
              message: `Quiz created successfully! Code: ${quizCode}`
            };
            
            setTimeout(() => {
              this.router.navigate(['/host', quizCode]);
            }, 1500);
          } else {
            this.loadingState = {
              status: ApiStatus.ERROR,
              error: response.error || 'Failed to create quiz'
            };
          }
        },
        error: (error) => {
          console.error('Quiz creation error:', error);
          
          let errorMessage = 'Unable to connect to server. Please check your connection and try again.';
          
          if (error.originalError) {
            const httpError = error.originalError;
            if (httpError.status === 400) {
              errorMessage = 'Invalid quiz data. Please check all fields are filled correctly.';
              if (httpError.error && typeof httpError.error === 'object') {
                console.log('Detailed error:', httpError.error);
                errorMessage += ` Details: ${JSON.stringify(httpError.error)}`;
              }
            }
          }
          
          this.loadingState = {
            status: ApiStatus.ERROR,
            error: error.message || errorMessage
          };
        }
      });
  }

  goBack(): void {
    this.router.navigate(['/']).catch(err => {
      console.error('Navigation error:', err);
      window.history.back();
    });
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