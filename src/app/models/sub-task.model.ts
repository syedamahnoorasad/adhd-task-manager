/** One sub-task sub-card inside a category card. */
export interface SubTask {
  id: number;
  text: string;
  /** Due date as yyyy-mm-dd, or null if none was chosen. */
  dueDate: string | null;
}
