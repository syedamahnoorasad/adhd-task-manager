import { Component, computed, input, output } from '@angular/core';
import { SubTask } from '../../models/sub-task.model';
import { formatDueOn } from '../../utils/date.util';
import { DuePillComponent } from '../due-pill/due-pill.component';

@Component({
  selector: 'app-sub-task-card',
  imports: [DuePillComponent],
  templateUrl: './sub-task-card.component.html',
  styleUrl: './sub-task-card.component.css',
})
export class SubTaskCardComponent {
  readonly subTask = input.required<SubTask>();
  /** Background color, already worked out from the card's position in the list. */
  readonly background = input.required<string>();
  /** Text color that reads well on the background. */
  readonly textColor = input.required<string>();

  /** Fires when the user presses the tick. */
  readonly completed = output<void>();

  readonly dueLabel = computed(() => formatDueOn(this.subTask().dueDate));
}
