import { AfterViewInit, Component, ElementRef, output, viewChild } from '@angular/core';

/**
 * The "are you sure?" prompt shown after pressing "i did it!". It is a native modal dialog,
 * so the page behind it is dimmed and keyboard focus stays inside until it is answered.
 * Show it by adding it to the page; remove it again when either button fires.
 */
@Component({
  selector: 'app-confirm-done-dialog',
  templateUrl: './confirm-done-dialog.component.html',
  styleUrl: './confirm-done-dialog.component.css',
})
export class ConfirmDoneDialogComponent implements AfterViewInit {
  /** "i'll double check", Escape, or a click outside the prompt. Nothing is removed. */
  readonly cancelled = output<void>();

  /** "yes, i am done!" */
  readonly confirmed = output<void>();

  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  ngAfterViewInit(): void {
    // Opens as a modal; the browser puts the cursor on the first button, "i'll double check".
    this.dialog().nativeElement.showModal();
  }

  /** Escape closes the prompt. We remove it ourselves, so stop the browser doing it first. */
  onEscape(event: Event): void {
    event.preventDefault();
    this.cancelled.emit();
  }

  /** A click on the dimmed area (the dialog element itself, not its contents) closes the prompt. */
  onDialogClick(event: MouseEvent): void {
    if (event.target === this.dialog().nativeElement) {
      this.cancelled.emit();
    }
  }
}
