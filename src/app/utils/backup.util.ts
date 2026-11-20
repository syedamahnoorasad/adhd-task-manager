import { Category } from '../models/category.model';

/** Marks a file as one of this app's backups, so other JSON files are turned away. */
const BACKUP_KIND = 'anti-time-blindness-board';
const BACKUP_VERSION = 1;

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const HEX_COLOR = /^#[0-9a-f]{6}$/i;

/** The whole board as the text of a backup file. */
export function buildBackup(categories: Category[]): string {
  return JSON.stringify(
    { kind: BACKUP_KIND, version: BACKUP_VERSION, exportedAt: new Date().toISOString(), categories },
    null,
    2,
  );
}

/** Downloads the backup as a .json file named with today's date. */
export function downloadBackup(categories: Category[]): void {
  const blob = new Blob([buildBackup(categories)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const now = new Date();
  const day = [now.getFullYear(), now.getMonth() + 1, now.getDate()]
    .map((part) => String(part).padStart(2, '0'))
    .join('-');
  const link = document.createElement('a');
  link.href = url;
  link.download = `anti-time-blindness-board-${day}.json`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Thrown with a message that is fine to show the user. */
export class BackupError extends Error {}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function readDate(value: unknown): string | null {
  if (value === null || value === undefined || value === '') {
    return null;
  }
  if (typeof value === 'string' && ISO_DATE.test(value)) {
    return value;
  }
  throw new BackupError('a due date in the file is not in a form this app understands.');
}

function readId(value: unknown): number {
  if (typeof value === 'number' && Number.isInteger(value) && value > 0) {
    return value;
  }
  throw new BackupError('a card in the file has no valid id.');
}

function readText(value: unknown, what: string): string {
  if (typeof value === 'string' && value.trim() && value.length <= 500) {
    return value;
  }
  throw new BackupError(`a ${what} in the file has no usable text.`);
}

/**
 * Reads the text of a backup file back into cards. Checks every piece, and throws a BackupError
 * (never half-loads) if anything is off, so a bad file can't damage the board.
 */
export function parseBackup(text: string): Category[] {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new BackupError("that file isn't a board backup (it can't be read as JSON).");
  }
  if (!isRecord(data) || data['kind'] !== BACKUP_KIND || !Array.isArray(data['categories'])) {
    throw new BackupError("that file isn't a backup made by this board.");
  }
  if (typeof data['version'] === 'number' && data['version'] > BACKUP_VERSION) {
    throw new BackupError('that backup comes from a newer version of this app.');
  }

  const categoryIds = new Set<number>();
  const subTaskIds = new Set<number>();
  return data['categories'].map((raw: unknown): Category => {
    if (!isRecord(raw) || !Array.isArray(raw['subTasks'])) {
      throw new BackupError('a card in the file is incomplete.');
    }
    const id = readId(raw['id']);
    if (categoryIds.has(id)) {
      throw new BackupError('the file has two cards with the same id.');
    }
    categoryIds.add(id);

    if (typeof raw['color'] !== 'string' || !HEX_COLOR.test(raw['color'])) {
      throw new BackupError('a card in the file has no valid color.');
    }

    return {
      id,
      title: readText(raw['title'], 'card title'),
      dueDate: readDate(raw['dueDate']),
      color: raw['color'],
      subTasks: raw['subTasks'].map((rawSub: unknown) => {
        if (!isRecord(rawSub)) {
          throw new BackupError('a sub-task in the file is incomplete.');
        }
        const subId = readId(rawSub['id']);
        if (subTaskIds.has(subId)) {
          throw new BackupError('the file has two sub-tasks with the same id.');
        }
        subTaskIds.add(subId);
        return {
          id: subId,
          text: readText(rawSub['text'], 'sub-task'),
          dueDate: readDate(rawSub['dueDate']),
        };
      }),
    };
  });
}

/** The same card, ignoring ids: same title, date, color and the same sub-tasks in the same order. */
function sameCard(a: Category, b: Category): boolean {
  return (
    a.title === b.title &&
    a.dueDate === b.dueDate &&
    a.color === b.color &&
    a.subTasks.length === b.subTasks.length &&
    a.subTasks.every((s, i) => s.text === b.subTasks[i].text && s.dueDate === b.subTasks[i].dueDate)
  );
}

/** The cards from a backup that are not already on the board (so restoring twice adds nothing twice). */
export function findNewCards(existing: Category[], incoming: Category[]): Category[] {
  return incoming.filter((card) => !existing.some((current) => sameCard(current, card)));
}
