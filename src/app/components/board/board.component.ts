import { moveItemInArray } from '@angular/cdk/drag-drop';
import { Component, computed, effect, inject, signal } from '@angular/core';
import { Category } from '../../models/category.model';
import { NewTaskDraft, NewTaskStep } from '../../models/task.model';
import { ColorService } from '../../services/color.service';
import { StorageService } from '../../services/storage.service';
import { CategoryCardComponent } from '../category-card/category-card.component';

@Component({
  selector: 'app-board',
  imports: [CategoryCardComponent],
  templateUrl: './board.component.html',
  styleUrl: './board.component.css',
})
export class BoardComponent {
  readonly categories = signal<Category[]>([]);

  /**
   * Cards in display order: earliest due date first, no due date last.
   * Cards due on the same day keep the order they were created in.
   */
  readonly sortedCategories = computed(() =>
    [...this.categories()].sort((a, b) => {
      if (a.dueDate && b.dueDate) {
        return a.dueDate.localeCompare(b.dueDate) || a.id - b.id;
      }
      if (a.dueDate) {
        return -1;
      }
      if (b.dueDate) {
        return 1;
      }
      return a.id - b.id;
    }),
  );

  private readonly colors = inject(ColorService);
  private readonly storage = inject(StorageService);
  private nextCategoryId = 1;
  private nextSubTaskId = 1;

  /**
   * True once the saved board has been read back. Nothing is written before that, so a
   * slow or failed read can never overwrite what is stored with an empty board.
   */
  private readonly loaded = signal(false);

  constructor() {
    void this.loadSavedBoard();

    // Every change to the board (add, remove, drag...) is saved.
    effect(() => {
      const categories = this.categories();
      if (this.loaded()) {
        void this.saveBoard(categories);
      }
    });
  }

  /** Turns what the "new task" form produced into a category card with its sub-cards. */
  addCategory(draft: NewTaskDraft): void {
    const category: Category = {
      id: this.nextCategoryId++,
      title: draft.title,
      dueDate: draft.dueDate,
      color: this.colors.getCategoryColor(this.categories().length).hex,
      subTasks: draft.steps.map((step) => ({
        id: this.nextSubTaskId++,
        text: step.text,
        dueDate: step.dueDate,
      })),
    };
    this.categories.update((categories) => [...categories, category]);
  }

  /** The pencil: a category card's title was edited. */
  renameCategory(categoryId: number, title: string): void {
    this.categories.update((categories) =>
      categories.map((category) => (category.id === categoryId ? { ...category, title } : category)),
    );
  }

  /** The pencil: a category card's due date was changed. The board re-sorts by due date. */
  setCategoryDueDate(categoryId: number, dueDate: string | null): void {
    this.categories.update((categories) =>
      categories.map((category) => (category.id === categoryId ? { ...category, dueDate } : category)),
    );
  }

  /** The pencil: a sub-card's due date was changed. */
  setSubTaskDueDate(categoryId: number, subTaskId: number, dueDate: string | null): void {
    this.categories.update((categories) =>
      categories.map((category) =>
        category.id === categoryId
          ? {
              ...category,
              subTasks: category.subTasks.map((s) => (s.id === subTaskId ? { ...s, dueDate } : s)),
            }
          : category,
      ),
    );
  }

  /** The pencil: a sub-card's text was edited. */
  renameSubTask(categoryId: number, subTaskId: number, text: string): void {
    this.categories.update((categories) =>
      categories.map((category) =>
        category.id === categoryId
          ? {
              ...category,
              subTasks: category.subTasks.map((s) => (s.id === subTaskId ? { ...s, text } : s)),
            }
          : category,
      ),
    );
  }

  /** "+ there's more" - the new sub-card goes to the bottom of the list (lowest priority). */
  addSubTask(categoryId: number, step: NewTaskStep): void {
    const subTask = { id: this.nextSubTaskId++, text: step.text, dueDate: step.dueDate };
    this.categories.update((categories) =>
      categories.map((category) =>
        category.id === categoryId
          ? { ...category, subTasks: [...category.subTasks, subTask] }
          : category,
      ),
    );
  }

  /** A sub-card was dragged to a new spot. Its position is its priority, so its shade follows. */
  moveSubTask(categoryId: number, previousIndex: number, currentIndex: number): void {
    this.categories.update((categories) =>
      categories.map((category) => {
        if (category.id !== categoryId) {
          return category;
        }
        const subTasks = [...category.subTasks];
        moveItemInArray(subTasks, previousIndex, currentIndex);
        return { ...category, subTasks };
      }),
    );
  }

  private async loadSavedBoard(): Promise<void> {
    try {
      const saved = await this.storage.loadCategories();

      // Carry on numbering after the highest ids already stored, so new ids never clash.
      this.nextCategoryId = Math.max(0, ...saved.map((c) => c.id)) + 1;
      this.nextSubTaskId =
        Math.max(0, ...saved.flatMap((c) => c.subTasks.map((s) => s.id))) + 1;

      this.categories.set(saved);
      this.loaded.set(true);
    } catch (error) {
      // The board still works, it just won't be remembered. Saving stays switched off
      // so whatever is stored (and couldn't be read) is left alone.
      console.error('Could not load the saved board; changes will not be saved.', error);
    }
  }

  private async saveBoard(categories: Category[]): Promise<void> {
    try {
      await this.storage.saveCategories(categories);
    } catch (error) {
      console.error('Could not save the board.', error);
    }
  }

  /** "i did it!" - the whole category card goes away. */
  removeCategory(categoryId: number): void {
    this.categories.update((categories) => categories.filter((c) => c.id !== categoryId));
  }

  /** The tick on a sub-card - just that sub-card goes away; the ones below move up. */
  removeSubTask(categoryId: number, subTaskId: number): void {
    this.categories.update((categories) =>
      categories.map((category) =>
        category.id === categoryId
          ? { ...category, subTasks: category.subTasks.filter((s) => s.id !== subTaskId) }
          : category,
      ),
    );
  }
}
