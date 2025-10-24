import { Component } from '@angular/core';
import { Router } from '@angular/router';

@Component({
  selector: 'app-main-menu',
  template: `
    <div class="main-menu">
      <div class="menu-card">
        <h2>Welcome to Quiz Live</h2>
        <p>Create engaging live quizzes or join existing ones!</p>
        
        <div class="menu-buttons">
          <button class="btn btn-primary" (click)="goToCreate()">
            <i class="icon">🎯</i>
            Create Quiz
          </button>
          
          <button class="btn btn-secondary" (click)="goToJoin()">
            <i class="icon">🚀</i>
            Join Quiz
          </button>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .main-menu {
      display: flex;
      justify-content: center;
      align-items: center;
      min-height: 60vh;
    }
    
    .menu-card {
      background: white;
      padding: 3rem;
      border-radius: 20px;
      box-shadow: 0 20px 40px rgba(0, 0, 0, 0.1);
      text-align: center;
      max-width: 400px;
      width: 100%;
    }
    
    .menu-card h2 {
      color: #333;
      margin-bottom: 1rem;
      font-size: 2rem;
    }
    
    .menu-card p {
      color: #666;
      margin-bottom: 2rem;
      font-size: 1.1rem;
    }
    
    .menu-buttons {
      display: flex;
      flex-direction: column;
      gap: 1rem;
    }
    
    .btn {
      padding: 1rem 2rem;
      border: none;
      border-radius: 10px;
      font-size: 1.1rem;
      font-weight: bold;
      cursor: pointer;
      transition: all 0.3s ease;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 0.5rem;
    }
    
    .btn-primary {
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: white;
    }
    
    .btn-secondary {
      background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%);
      color: white;
    }
    
    .btn:hover {
      transform: translateY(-2px);
      box-shadow: 0 10px 20px rgba(0, 0, 0, 0.2);
    }
    
    .icon {
      font-size: 1.5rem;
    }
  `]
})
export class MainMenuComponent {
  constructor(private router: Router) {}

  goToCreate() {
    this.router.navigate(['/create']);
  }

  goToJoin() {
    this.router.navigate(['/join']);
  }
}
