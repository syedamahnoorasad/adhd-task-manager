import { Injectable } from '@angular/core';
import { Category } from '../models/category.model';
import { StorageService } from './storage.service';

const DB_NAME = 'adhd-task-manager';
const DB_VERSION = 1;
const CATEGORY_STORE = 'categories';

/** Keeps the board in the browser's IndexedDB. One record per category card, sub-cards inside it. */
@Injectable()
export class IndexedDbStorageService extends StorageService {
  private dbPromise: Promise<IDBDatabase> | null = null;

  async loadCategories(): Promise<Category[]> {
    const db = await this.open();
    return new Promise<Category[]>((resolve, reject) => {
      const request = db.transaction(CATEGORY_STORE, 'readonly').objectStore(CATEGORY_STORE).getAll();
      request.onsuccess = () => resolve(request.result as Category[]);
      request.onerror = () => reject(request.error);
    });
  }

  async saveCategories(categories: Category[]): Promise<void> {
    const db = await this.open();
    return new Promise<void>((resolve, reject) => {
      const transaction = db.transaction(CATEGORY_STORE, 'readwrite');
      const store = transaction.objectStore(CATEGORY_STORE);

      // One transaction: either the whole new list is stored, or nothing changes.
      store.clear();
      for (const category of categories) {
        store.put(category);
      }

      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
      transaction.onabort = () => reject(transaction.error);
    });
  }

  /**
   * Asks the browser to treat the board as permanent, so it won't clear it by itself when the disk
   * is low or the site hasn't been visited for a while. The browser decides (Chrome and Safari
   * usually decide quietly, Firefox asks). This never blocks saving, and it can't stop you
   * clearing the site's data by hand.
   */
  private async requestPersistence(): Promise<void> {
    try {
      if (navigator.storage?.persist && !(await navigator.storage.persisted())) {
        await navigator.storage.persist();
      }
    } catch {
      // Not supported here; the board is still saved as before.
    }
  }

  private open(): Promise<IDBDatabase> {
    this.dbPromise ??= new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);

      request.onupgradeneeded = () => {
        request.result.createObjectStore(CATEGORY_STORE, { keyPath: 'id' });
      };
      request.onsuccess = () => {
        const db = request.result;
        // If another tab upgrades the database, step aside instead of blocking it.
        db.onversionchange = () => {
          db.close();
          this.dbPromise = null;
        };
        resolve(db);
        void this.requestPersistence();
      };
      request.onerror = () => {
        this.dbPromise = null;
        reject(request.error);
      };
    });
    return this.dbPromise;
  }
}
