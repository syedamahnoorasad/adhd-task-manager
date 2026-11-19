import { SubTask } from './sub-task.model';

/** One category card on the board. */
export interface Category {
  id: number;
  title: string;
  /** Due date as yyyy-mm-dd, or null if none was chosen. */
  dueDate: string | null;
  /** The card's assigned color (hex). Its sub-cards use lighter shades of it. */
  color: string;
  /** Sub-task cards in priority order, highest first. */
  subTasks: SubTask[];
}
