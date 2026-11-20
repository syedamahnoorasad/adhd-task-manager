import {
  Component,
  ElementRef,
  HostListener,
  effect,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { NewTaskStep } from '../../models/task.model';
import { DueDateButtonComponent } from '../due-date-button/due-date-button.component';

/** The wide "+ there's more" button at the bottom of a category card. It opens a small form for one more sub-task. */
@Component({
  selector: 'app-add-sub-task',
  imports: [DueDateButtonComponent],
  templateUrl: './add-sub-task.component.html',
  styleUrl: './add-sub-task.component.css',
})
export class AddSubTaskComponent {
  /** Background of the open form: the shade the new sub-card would get at the bottom of the list. */
  readonly background = input('transparent');

  /** Text color that reads well on that background. */
  readonly textColor = input('#111111');

  /** Fires with the new sub-task's text and optional due date. */
  readonly added = output<NewTaskStep>();

  readonly isOpen = signal(false);
  readonly text = signal('');
  readonly dueDate = signal('');

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly textInput = viewChild<ElementRef<HTMLInputElement>>('textInput');

  constructor() {
    // Put the cursor in the text field as soon as the form appears.
    effect(() => this.textInput()?.nativeElement.focus());
  }

  open(): void {
    this.isOpen.set(true);
  }

  close(): void {
    this.isOpen.set(false);
  }

  onInput(event: Event): void {
    this.text.set((event.target as HTMLInputElement).value);
  }

  /** Adds the sub-task and stays open, ready for the next one ("there's more"). */
  add(): void {
    const text = this.text().trim();
    if (!text) {
      return;
    }
    this.added.emit({ text, dueDate: this.dueDate() || null });
    this.text.set('');
    this.dueDate.set('');
    this.textInput()?.nativeElement.focus();
  }

  /** A click anywhere outside this button/form closes it. */
  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    if (this.isOpen() && !event.composedPath().includes(this.host.nativeElement)) {
      this.close();
    }
  }
}
