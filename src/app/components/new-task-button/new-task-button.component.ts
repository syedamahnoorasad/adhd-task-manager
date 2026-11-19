import {
  Component,
  ElementRef,
  HostListener,
  Injector,
  afterNextRender,
  effect,
  inject,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { NewTaskDraft } from '../../models/task.model';
import { DueDateButtonComponent } from '../due-date-button/due-date-button.component';

interface StepField {
  id: number;
  text: string;
  dueDate: string;
}

@Component({
  selector: 'app-new-task-button',
  imports: [DueDateButtonComponent],
  templateUrl: './new-task-button.component.html',
  styleUrl: './new-task-button.component.css',
})
export class NewTaskButtonComponent {
  /** Emits the new task (title plus any steps) when the user saves. */
  readonly saved = output<NewTaskDraft>();

  readonly isOpen = signal(false);
  readonly title = signal('');
  readonly titleDueDate = signal('');
  readonly steps = signal<StepField[]>([]);

  private nextStepId = 1;
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);
  private readonly titleInput = viewChild<ElementRef<HTMLInputElement>>('titleInput');

  constructor() {
    // Put the cursor in the title field as soon as the panel appears.
    effect(() => this.titleInput()?.nativeElement.focus());
  }

  toggle(): void {
    this.isOpen.update((open) => !open);
  }

  close(): void {
    this.isOpen.set(false);
  }

  /** A click anywhere outside the button and its form retracts the form. The draft is kept. */
  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    if (this.isOpen() && !event.composedPath().includes(this.host.nativeElement)) {
      this.close();
    }
  }

  onTitleInput(event: Event): void {
    this.title.set((event.target as HTMLInputElement).value);
  }

  /** Clicking out of the title field keeps its text, tidied up. */
  onTitleBlur(): void {
    this.title.update((value) => value.trim());
  }

  /** "+ break task?" adds one more step field and moves the cursor into it. */
  addStep(): void {
    this.steps.update((steps) => [...steps, { id: this.nextStepId++, text: '', dueDate: '' }]);
    afterNextRender(
      () => {
        const fields = this.host.nativeElement.querySelectorAll<HTMLInputElement>('.step-field');
        fields[fields.length - 1]?.focus();
      },
      { injector: this.injector },
    );
  }

  onStepInput(id: number, event: Event): void {
    this.setStepText(id, (event.target as HTMLInputElement).value);
  }

  /** Clicking out of a step field keeps its text, tidied up. */
  onStepBlur(id: number): void {
    const step = this.steps().find((s) => s.id === id);
    if (step) {
      this.setStepText(id, step.text.trim());
    }
  }

  onStepDueDate(id: number, dueDate: string): void {
    this.steps.update((steps) => steps.map((step) => (step.id === id ? { ...step, dueDate } : step)));
  }

  /** Enter inside a step jumps to a fresh step instead of saving the whole form. */
  onStepEnter(event: Event, id: number): void {
    event.preventDefault();
    const step = this.steps().find((s) => s.id === id);
    if (step?.text.trim()) {
      this.addStep();
    }
  }

  save(): void {
    const title = this.title().trim();
    if (!title) {
      return;
    }
    const steps = this.steps()
      .map((step) => ({ text: step.text.trim(), dueDate: step.dueDate || null }))
      .filter((step) => step.text.length > 0);

    this.saved.emit({ title, dueDate: this.titleDueDate() || null, steps });
    this.title.set('');
    this.titleDueDate.set('');
    this.steps.set([]);
    this.close();
  }

  private setStepText(id: number, text: string): void {
    this.steps.update((steps) => steps.map((step) => (step.id === id ? { ...step, text } : step)));
  }
}
