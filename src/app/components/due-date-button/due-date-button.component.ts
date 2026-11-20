import { Component, ElementRef, computed, input, model, viewChild } from '@angular/core';
import { formatShortDate } from '../../utils/date.util';

@Component({
  selector: 'app-due-date-button',
  templateUrl: './due-date-button.component.html',
  styleUrl: './due-date-button.component.css',
})
export class DueDateButtonComponent {
  /** What the button is for, used for screen readers, e.g. "task" or "step 2". */
  readonly label = input('project');

  /** Chosen date as yyyy-mm-dd, or an empty string when none is set. */
  readonly value = model('');

  readonly shortDate = computed(() => formatShortDate(this.value()));

  private readonly picker = viewChild.required<ElementRef<HTMLInputElement>>('picker');

  openCalendar(): void {
    const input = this.picker().nativeElement;
    try {
      input.showPicker();
    } catch {
      // Browsers without showPicker(): focusing the date input is the closest fallback.
      input.focus();
    }
  }

  onPick(event: Event): void {
    this.value.set((event.target as HTMLInputElement).value);
  }
}
