import { AfterViewInit, Component, ElementRef, input, output, viewChild } from '@angular/core';

/**
 * "Replace your board with this backup?" prompt. A native modal dialog, like the "i did it!" one:
 * the page behind is dimmed, and the safe answer is focused first.
 */
@Component({
  selector: 'app-confirm-restore-dialog',
  templateUrl: './confirm-restore-dialog.component.html',
  styleUrl: './confirm-restore-dialog.component.css',
})
export class ConfirmRestoreDialogComponent implements AfterViewInit {
  /** How many cards the backup holds. */
  readonly count = input.required<number>();

  /** How many cards are on the board now (they will be replaced). */
  readonly currentCount = input.required<number>();

  /** "cancel", Escape, or a click outside the prompt. */
  readonly cancelled = output<void>();

  /** How many of the backup's cards are not on the board yet. */
  readonly newCount = input.required<number>();

  /** "add to my board": keep what is here and add the backup's new cards. */
  readonly merged = output<void>();

  /** "replace my board": the board becomes the backup. */
  readonly replaced = output<void>();

  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  ngAfterViewInit(): void {
    this.dialog().nativeElement.showModal();
  }

  onEscape(event: Event): void {
    event.preventDefault();
    this.cancelled.emit();
  }

  onDialogClick(event: MouseEvent): void {
    if (event.target === this.dialog().nativeElement) {
      this.cancelled.emit();
    }
  }
}
