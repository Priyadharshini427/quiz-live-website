
import { NgModule } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { ReactiveFormsModule } from '@angular/forms';
import { RouterModule, Routes } from '@angular/router';
import { CommonModule } from '@angular/common';
import { HttpClientModule } from '@angular/common/http';

import { AppComponent } from './app.component';
import { MainMenuComponent } from './components/main-menu/main-menu.component';
import { QuizCreatorComponent } from './components/quiz-creator/quiz-creator.component';
import { QuizHostComponent } from './components/quiz-host/quiz-host.component';
import { QuizJoinComponent } from './components/quiz-join/quiz-join.component';
import { ParticipantWaitingComponent } from './components/participant-waiting/participant-waiting.component';
import { QuizPlayComponent } from './components/quiz-play/quiz-play.component';
import { QuizResultsComponent } from './components/quiz-results/quiz-results.component'; // FIXED: Added import

// Import your services
import { QuizService } from './services/quiz.service';
import { WebSocketService } from './services/websocket.service';
import { ParticipantService } from './services/participant.service';

// Define your routes
const routes: Routes = [
  { path: '', component: MainMenuComponent },
  { path: 'main-menu', redirectTo: '', pathMatch: 'full' },
  { path: 'create', component: QuizCreatorComponent },
  { path: 'join', component: QuizJoinComponent }, 
  { path: 'host/:code', component: QuizHostComponent },
  { path: 'waiting/:code', component: ParticipantWaitingComponent },
  { path: 'play/:code', component: QuizPlayComponent },
  { path: 'results/:code', component: QuizResultsComponent }, // FIXED: Moved before wildcard
  { path: '**', redirectTo: '' } // Wildcard route - must be last
];

@NgModule({
  declarations: [
    AppComponent,
    MainMenuComponent,
    QuizCreatorComponent,
    QuizHostComponent,
    QuizJoinComponent,
    ParticipantWaitingComponent,
    QuizPlayComponent,
    QuizResultsComponent // FIXED: Added to declarations
  ],
  imports: [
    BrowserModule,
    CommonModule,
    ReactiveFormsModule,
    HttpClientModule,
    RouterModule.forRoot(routes, { 
      enableTracing: false,
      useHash: false 
    })
  ],
  providers: [
    QuizService,
    WebSocketService,
    ParticipantService
  ],
  bootstrap: [AppComponent]
})
export class AppModule { }