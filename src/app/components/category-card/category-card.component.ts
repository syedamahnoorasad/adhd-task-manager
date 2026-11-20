import { CdkDrag, CdkDragDrop, CdkDropList } from '@angular/cdk/drag-drop';
import {
  Component,
  ElementRef,
  HostListener,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { Category } from '../../models/category.model';
import { ColorService } from '../../services/color.service';
import { NewTaskStep } from '../../models/task.model';
import {
  downloadIcs,
  getCalendarEvents,
  googleCalendarUrl,
  outlookCalendarUrl,
} from '../../utils/calendar.util';
import { formatDueInWithDate } from '../../utils/date.util';
import { AddSubTaskComponent } from '../add-sub-task/add-sub-task.component';
import { ConfirmDoneDialogComponent } from '../confirm-done-dialog/confirm-done-dialog.component';
import { DueDateButtonComponent } from '../due-date-button/due-date-button.component';
import { DuePillComponent } from '../due-pill/due-pill.component';
import { SubTaskCardComponent } from '../sub-task-card/sub-task-card.component';

@Component({
  selector: 'app-category-card',
  imports: [
    AddSubTaskComponent,
    CdkDrag,
    CdkDropList,
    ConfirmDoneDialogComponent,
    DueDateButtonComponent,
    DuePillComponent,
    SubTaskCardComponent,
  ],
  templateUrl: './category-card.component.html',
  styleUrl: './category-card.component.css',
})
export class CategoryCardComponent {
  readonly category = input.required<Category>();

  /** Fires only once the user has answered "yes, i am done!" in the prompt. */
  readonly completed = output<void>();

  /** True while the "are you sure?" prompt is showing. */
  readonly confirming = signal(false);

  /** "yes, i am done!" - close the prompt and let the board remove the card. */
  finish(): void {
    this.confirming.set(false);
    this.completed.emit();
  }

  /** Fires with a sub-task's id when its tick is pressed. */
  readonly subTaskCompleted = output<number>();

  /** Fires with the details of a sub-task added through "+ there's more". */
  readonly subTaskAdded = output<NewTaskStep>();

  /** Fires when a sub-card is dropped in a new spot in this card's list. */
  readonly subTaskMoved = output<{ previousIndex: number; currentIndex: number }>();

  /** Fires with the new title when a title edit is kept. */
  readonly titleChanged = output<string>();

  /** Fires with a sub-task's id and its new text when an edit is kept. */
  readonly subTaskRenamed = output<{ id: number; text: string }>();

  /** Fires with the card's new due date (yyyy-mm-dd), or null when it was cleared. */
  readonly dueDateChanged = output<string | null>();

  /** Fires with a sub-task's id and its new due date, or null when it was cleared. */
  readonly subTaskDueDateChanged = output<{ id: number; dueDate: string | null }>();

  /** True while the pencil is switched on: the title and sub-task texts can be edited. */
  readonly editing = signal(false);

  private readonly titleField = viewChild<ElementRef<HTMLInputElement>>('titleInput');

  constructor() {
    // As soon as edit mode starts, put the cursor in the title with its text selected.
    effect(() => {
      const field = this.titleField()?.nativeElement;
      field?.focus();
      field?.select();
    });
  }

  /** True when the card or one of its sub-tasks has a due date to put in a calendar. */
  readonly canAddToCalendar = computed(() => getCalendarEvents(this.category()).length > 0);

  /** True while the "Add to Calendar" menu is showing. */
  readonly calendarOpen = signal(false);

  /** One row per due date (the card itself, then each dated sub-task), with its Google and Outlook links. */
  readonly calendarEvents = computed(() =>
    getCalendarEvents(this.category()).map((event) => ({
      ...event,
      google: googleCalendarUrl(event),
      outlook: outlookCalendarUrl(event),
    })),
  );

  /** Downloads one calendar file with every due date (and reminders) in it. */
  downloadCalendarFile(): void {
    downloadIcs(this.category());
    this.calendarOpen.set(false);
  }

  /** Clicking anywhere outside the menu closes it. */
  @HostListener('document:click', ['$event'])
  closeCalendarOnOutsideClick(event: MouseEvent): void {
    if (this.calendarOpen() && !(event.target as Element).closest('.calendar-wrap')) {
      this.calendarOpen.set(false);
    }
  }

  @HostListener('document:keydown.escape')
  closeCalendarOnEscape(): void {
    this.calendarOpen.set(false);
  }

  toggleEdit(): void {
    this.editing.update((on) => !on);
  }

  /** Clicking out of the title field (or pressing Enter) keeps the new title. An empty field is put back. */
  commitTitle(field: HTMLInputElement): void {
    const title = field.value.trim();
    if (title && title !== this.category().title) {
      this.titleChanged.emit(title);
    }
    field.value = title || this.category().title;
  }

  /** Escape puts the old title back. */
  cancelTitle(field: HTMLInputElement): void {
    field.value = this.category().title;
    field.blur();
  }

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

  /** The shade a sub-card added now would get (the bottom of the list), for the "+ there's more" form. */
  readonly newSubCard = computed(() => {
    const { color, subTasks } = this.category();
    const background = this.colors.getTaskColor(color, subTasks.length, subTasks.length + 1);
    return { background, textColor: this.colors.getTextColor(background) };
  });

  /** Each sub-card with its own shade: lighter the further down the list, so lower = lower priority. */
  readonly subCards = computed(() => {
    const { color, subTasks } = this.category();
    return subTasks.map((subTask, position) => {
      const background = this.colors.getTaskColor(color, position, subTasks.length);
      return { subTask, background, textColor: this.colors.getTextColor(background) };
    });
  });
}
