import { Component } from '@angular/core';

/** A round "!" button that opens the problem-report form in a new tab. */
@Component({
  selector: 'app-report-problem-button',
  templateUrl: './report-problem-button.component.html',
  styleUrl: './report-problem-button.component.css',
})
export class ReportProblemButtonComponent {
  readonly formUrl = 'https://forms.gle/NzakqUuvR2pe2zPu6';
}
