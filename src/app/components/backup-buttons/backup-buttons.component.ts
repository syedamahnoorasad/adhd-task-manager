import { Component, DestroyRef, ElementRef, computed, inject, input, output, signal, viewChild } from '@angular/core';
import { Category } from '../../models/category.model';
import { BackupError, downloadBackup, findNewCards, parseBackup } from '../../utils/backup.util';
import { ConfirmRestoreDialogComponent } from '../confirm-restore-dialog/confirm-restore-dialog.component';

/**
 * "back up board" saves the board to a file; "restore board" loads one back in, after asking,
 * because it replaces what is on the board now.
 */
@Component({
  selector: 'app-backup-buttons',
  imports: [ConfirmRestoreDialogComponent],
  templateUrl: './backup-buttons.component.html',
  styleUrl: './backup-buttons.component.css',
})
export class BackupButtonsComponent {
  /** The board as it is now, for backing up and for telling the user what will be replaced. */
  readonly categories = input.required<Category[]>();

  /** Fires with the cards from the file once the user has confirmed the restore. */
  readonly restored = output<Category[]>();

  /** Fires with only the new cards from the file when the user chose to add them to the board. */
  readonly merged = output<Category[]>();

  /** Only shown when something goes wrong: why a file was refused. */
  readonly message = signal('');
  readonly messageIsError = signal(false);

  /** Cards read from the chosen file, waiting for the user's answer in the prompt. */
  readonly pending = signal<Category[] | null>(null);

  private clearTimer: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.clearTimer));
  }

  private readonly fileInput = viewChild.required<ElementRef<HTMLInputElement>>('fileInput');

  backUp(): void {
    downloadBackup(this.categories());
  }

  chooseFile(): void {
    this.fileInput().nativeElement.click();
  }

  async onFileChosen(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = ''; // so choosing the same file again still counts as a change
    if (!file) {
      return;
    }
    try {
      this.pending.set(parseBackup(await file.text()));
    } catch (error) {
      this.show(error instanceof BackupError ? error.message : "couldn't read that file.", true);
    }
  }

  /** Cards in the waiting file that are not already on the board. */
  readonly newCards = computed(() => findNewCards(this.categories(), this.pending() ?? []));

  /** "add to my board": keep everything here, add the new cards from the file. */
  confirmMerge(): void {
    const cards = this.newCards();
    this.pending.set(null);
    this.merged.emit(cards);
  }

  /** "replace my board": the board becomes exactly the file. */
  confirmRestore(): void {
    const cards = this.pending();
    this.pending.set(null);
    if (cards) {
      this.restored.emit(cards);
    }
  }

  /** Shows a message under the buttons, then lets it go away after a few seconds. */
  private show(text: string, isError: boolean): void {
    this.message.set(text);
    this.messageIsError.set(isError);
    clearTimeout(this.clearTimer);
    // A refusal takes a little longer to read than a success.
    this.clearTimer = setTimeout(() => this.message.set(''), isError ? 6000 : 3500);
  }
}
