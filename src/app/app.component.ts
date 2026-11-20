import { Component } from '@angular/core';
import { BackupButtonsComponent } from './components/backup-buttons/backup-buttons.component';
import { ReportProblemButtonComponent } from './components/report-problem-button/report-problem-button.component';
import { BoardComponent } from './components/board/board.component';
import { NewTaskButtonComponent } from './components/new-task-button/new-task-button.component';

@Component({
  selector: 'app-root',
  imports: [ReportProblemButtonComponent, BackupButtonsComponent, BoardComponent, NewTaskButtonComponent],
  templateUrl: './app.component.html',
  styleUrl: './app.component.css',
})
export class AppComponent {
  title = "my anti-time-blindness board";
}
