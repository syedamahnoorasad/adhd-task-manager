import { CdkDragHandle } from '@angular/cdk/drag-drop';
import { Component, computed, input, output } from '@angular/core';
import { SubTask } from '../../models/sub-task.model';
import { formatDueOn } from '../../utils/date.util';
import { DueDateButtonComponent } from '../due-date-button/due-date-button.component';
import { DuePillComponent } from '../due-pill/due-pill.component';

@Component({
  selector: 'app-sub-task-card',
  imports: [CdkDragHandle, DueDateButtonComponent, DuePillComponent],
  templateUrl: './sub-task-card.component.html',
  styleUrl: './sub-task-card.component.css',
})
export class SubTaskCardComponent {
  readonly subTask = input.required<SubTask>();
  /** Background color, already worked out from the card's position in the list. */
  readonly background = input.required<string>();
  /** Text color that reads well on the background. */
  readonly textColor = input.required<string>();

  /** True while the category card is in edit mode: the text becomes an input. */
  readonly editing = input(false);

  /** Fires when the user presses the tick. */
  readonly completed = output<void>();

  /** Fires with the new text when an edit is kept. */
  readonly textChanged = output<string>();

  /** Fires with the new due date (yyyy-mm-dd), or null when it was cleared. */
  readonly dueDateChanged = output<string | null>();

  /** Clicking out of the field (or pressing Enter) keeps the new text. An empty field is put back. */
  commit(field: HTMLInputElement): void {
    const text = field.value.trim();
    if (text && text !== this.subTask().text) {
      this.textChanged.emit(text);
    }
    field.value = text || this.subTask().text;
  }

  /** Escape puts the old text back. */
  cancel(field: HTMLInputElement): void {
    field.value = this.subTask().text;
    field.blur();
  }

  readonly dueLabel = computed(() => formatDueOn(this.subTask().dueDate));
}
