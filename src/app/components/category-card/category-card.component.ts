import { CdkDrag, CdkDragDrop, CdkDropList } from '@angular/cdk/drag-drop';
import { Component, computed, inject, input, output } from '@angular/core';
import { Category } from '../../models/category.model';
import { ColorService } from '../../services/color.service';
import { NewTaskStep } from '../../models/task.model';
import { formatDueInWithDate } from '../../utils/date.util';
import { AddSubTaskComponent } from '../add-sub-task/add-sub-task.component';
import { DuePillComponent } from '../due-pill/due-pill.component';
import { SubTaskCardComponent } from '../sub-task-card/sub-task-card.component';

@Component({
  selector: 'app-category-card',
  imports: [AddSubTaskComponent, CdkDrag, CdkDropList, DuePillComponent, SubTaskCardComponent],
  templateUrl: './category-card.component.html',
  styleUrl: './category-card.component.css',
})
export class CategoryCardComponent {
  readonly category = input.required<Category>();

  /** Fires when the user presses "i did it!". */
  readonly completed = output<void>();

  /** Fires with a sub-task's id when its tick is pressed. */
  readonly subTaskCompleted = output<number>();

  /** Fires with the details of a sub-task added through "+ there's more". */
  readonly subTaskAdded = output<NewTaskStep>();

  /** Fires when a sub-card is dropped in a new spot in this card's list. */
  readonly subTaskMoved = output<{ previousIndex: number; currentIndex: number }>();

  onDrop(event: CdkDragDrop<unknown>): void {
    if (event.previousIndex !== event.currentIndex) {
      this.subTaskMoved.emit({
        previousIndex: event.previousIndex,
        currentIndex: event.currentIndex,
      });
    }
  }

  private readonly colors = inject(ColorService);

  readonly textColor = computed(() => this.colors.getTextColor(this.category().color));
  readonly dueLabel = computed(() => formatDueInWithDate(this.category().dueDate));

  /** Each sub-card with its own shade: lighter the further down the list, so lower = lower priority. */
  readonly subCards = computed(() => {
    const { color, subTasks } = this.category();
    return subTasks.map((subTask, position) => {
      const background = this.colors.getTaskColor(color, position, subTasks.length);
      return { subTask, background, textColor: this.colors.getTextColor(background) };
    });
  });
}
