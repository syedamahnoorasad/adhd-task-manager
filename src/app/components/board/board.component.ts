import { moveItemInArray } from '@angular/cdk/drag-drop';
import { Component, computed, inject, signal } from '@angular/core';
import { Category } from '../../models/category.model';
import { NewTaskDraft } from '../../models/task.model';
import { ColorService } from '../../services/color.service';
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
  private nextCategoryId = 1;
  private nextSubTaskId = 1;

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
