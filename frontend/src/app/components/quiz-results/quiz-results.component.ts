
import { Component, OnInit, OnDestroy } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { QuizService } from '../../services/quiz.service';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';

@Component({
  selector: 'app-quiz-results',
  templateUrl: './quiz-results.component.html',
  styleUrls: ['./quiz-results.component.scss']
})
export class QuizResultsComponent implements OnInit, OnDestroy {
  quiz: any = null;
  participants: any[] = [];
  loading = true;
  error: string | null = null;
  quizCode: string = '';
  
  private destroy$ = new Subject<void>();

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private quizService: QuizService
  ) {
    console.log('QuizResultsComponent constructor called');
  }

  ngOnInit() {
    console.log('=== QUIZ RESULTS COMPONENT INITIALIZED ===');
    console.log('Current URL:', window.location.href);
    console.log('Route params:', this.route.snapshot.params);
    console.log('Route data:', this.route.snapshot.data);
    
    // Get the quiz code from route params
    this.quizCode = this.route.snapshot.params['code'] || this.route.snapshot.params['id'];
    
    console.log('Extracted quiz code:', this.quizCode);
    
    if (!this.quizCode) {
      console.error('ERROR: No quiz code found in route params!');
      this.error = 'Invalid quiz code - No code provided in URL';
      this.loading = false;
      return;
    }

    console.log('Loading results for quiz code:', this.quizCode);
    this.loadResults(this.quizCode);
  }

  ngOnDestroy() {
    this.destroy$.next();
    this.destroy$.complete();
  }

  loadResults(quizCode: string) {
    console.log('loadResults() called with code:', quizCode);
    this.loading = true;
    this.error = null;

    console.log('Making API call to:', `http://localhost:5000/api/quiz/${quizCode}/results`);

    this.quizService.getResultsByCode(quizCode)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (response) => {
          console.log('===== API RESPONSE RECEIVED =====');
          console.log('Full response:', response);
          console.log('Response type:', typeof response);
          console.log('Response keys:', Object.keys(response));
          
          // Try multiple ways to extract data
          if (response.success !== false) {
            // Try different possible response structures
            this.quiz = response.quiz || response.data?.quiz || response;
            this.participants = response.participants || 
                              response.data?.participants || 
                              response.results || 
                              response.data?.results ||
                              [];
            
            console.log('Extracted quiz:', this.quiz);
            console.log('Extracted participants:', this.participants);
            
            // Sort participants by score (highest first)
            if (Array.isArray(this.participants)) {
              this.participants.sort((a, b) => (b.score || 0) - (a.score || 0));
              console.log('Sorted participants:', this.participants);
            } else {
              console.warn('Participants is not an array:', this.participants);
              this.participants = [];
            }
            
            this.loading = false;
            console.log('Loading complete - showing results');
          } else {
            throw new Error(response.message || 'Failed to load results');
          }
        },
        error: (error) => {
          console.error('===== API ERROR =====');
          console.error('Error object:', error);
          console.error('Error status:', error.status);
          console.error('Error message:', error.message);
          console.error('Error details:', error.error);
          
          let errorMessage = 'Failed to load quiz results';
          
          if (error.status === 0) {
            errorMessage = 'Cannot connect to server. Please check if backend is running.';
          } else if (error.status === 404) {
            errorMessage = 'Quiz not found or results not available yet.';
          } else if (error.error?.message) {
            errorMessage = error.error.message;
          } else if (error.message) {
            errorMessage = error.message;
          }
          
          this.error = errorMessage;
          this.loading = false;
          
          console.log('Error state set:', {
            error: this.error,
            loading: this.loading
          });
        }
      });
  }

  getPercentage(score: number): number {
    if (!this.quiz || !this.quiz.questions || this.quiz.questions.length === 0) {
      return 0;
    }
    const totalQuestions = this.quiz.questions.length;
    return Math.round((score / totalQuestions) * 100);
  }

  goHome() {
    console.log('Navigating to home...');
    this.router.navigate(['/']);
  }

  downloadResults() {
    if (!this.quiz || !this.participants.length) {
      console.log('No results to download');
      return;
    }

    console.log('Downloading results...');
    const csvContent = this.generateCSV();
    
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${this.quiz.title || 'quiz'}-results-${this.quizCode}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);
    
    console.log('Results downloaded successfully');
  }

  private generateCSV(): string {
    const headers = ['Rank', 'Name', 'Score', 'Total Questions', 'Percentage'];
    const rows = this.participants.map((p, index) => {
      return [
        index + 1,
        `"${p.name || 'Anonymous'}"`,
        p.score || 0,
        this.quiz.questions?.length || 0,
        `${this.getPercentage(p.score)}%`
      ].join(',');
    });
    
    return [headers.join(','), ...rows].join('\n');
  }
}
