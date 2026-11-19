/** A smaller piece of a task. */
export interface NewTaskStep {
  text: string;
  /** Due date as yyyy-mm-dd, or null if none was chosen. */
  dueDate: string | null;
}

/** What the "new task" form hands over when the user saves. */
export interface NewTaskDraft {
  title: string;
  /** Due date as yyyy-mm-dd, or null if none was chosen. */
  dueDate: string | null;
  /** Smaller steps the task was broken into, in order. Empty if the task wasn't broken down. */
  steps: NewTaskStep[];
}
