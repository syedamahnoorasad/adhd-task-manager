import { Category } from '../models/category.model';

/**
 * Where the board's data is kept. The app only ever talks to this class, so the
 * storage behind it can change (IndexedDB now, an AWS backend later) without
 * touching any component. The choice is made in one place: main.ts.
 */
export abstract class StorageService {
  /** Everything that was saved last time, in the order it was saved. Empty on a first visit. */
  abstract loadCategories(): Promise<Category[]>;

  /** Replaces what is stored with exactly this list. */
  abstract saveCategories(categories: Category[]): Promise<void>;
}
