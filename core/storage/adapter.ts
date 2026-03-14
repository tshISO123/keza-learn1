
import { StateStorage } from 'zustand/middleware';

/**
 * IndexedDB Storage Adapter
 * Provides high-capacity, asynchronous storage.
 */
export class IndexedDBStorageAdapter implements StateStorage {
    private dbName = 'KezaLearn_DB';
    private storeName = 'zustand_stores';
    private db: IDBDatabase | null = null;

    private async getDB(): Promise<IDBDatabase> {
        if (this.db) return this.db;
        return new Promise((resolve, reject) => {
            const request = indexedDB.open(this.dbName, 1);
            request.onupgradeneeded = () => {
                request.result.createObjectStore(this.storeName);
            };
            request.onsuccess = () => {
                this.db = request.result;
                resolve(request.result);
            };
            request.onerror = () => reject(request.error);
        });
    }

    async getItem(name: string): Promise<string | null> {
        const db = await this.getDB();
        return new Promise((resolve, reject) => {
            const transaction = db.transaction(this.storeName, 'readonly');
            const store = transaction.objectStore(this.storeName);
            const request = store.get(name);
            request.onsuccess = () => resolve(request.result || null);
            request.onerror = () => reject(request.error);
        });
    }

    async setItem(name: string, value: string): Promise<void> {
        const db = await this.getDB();
        return new Promise((resolve, reject) => {
            const transaction = db.transaction(this.storeName, 'readwrite');
            const store = transaction.objectStore(this.storeName);
            const request = store.put(value, name);
            request.onsuccess = () => resolve();
            request.onerror = () => reject(request.error);
        });
    }

    async removeItem(name: string): Promise<void> {
        const db = await this.getDB();
        return new Promise((resolve, reject) => {
            const transaction = db.transaction(this.storeName, 'readwrite');
            const store = transaction.objectStore(this.storeName);
            const request = store.delete(name);
            request.onsuccess = () => resolve();
            request.onerror = () => reject(request.error);
        });
    }
}

/**
 * Refactored: Async Web Storage Adapter
 * Matches the asynchronous contract to prevent blocking calls.
 */
export class WebStorageAdapter implements StateStorage {
    async getItem(name: string): Promise<string | null> {
        return new Promise((resolve) => {
            if (typeof localStorage === 'undefined') return resolve(null);
            const value = localStorage.getItem(name);
            if (!value) return resolve(null);

            try {
                JSON.parse(value);
                resolve(value);
            } catch (e) {
                localStorage.removeItem(name);
                resolve(null);
            }
        });
    }
    
    async setItem(name: string, value: string): Promise<void> {
        return new Promise((resolve) => {
            if (typeof localStorage === 'undefined') return resolve();
            localStorage.setItem(name, value);
            resolve();
        });
    }
    
    async removeItem(name: string): Promise<void> {
        return new Promise((resolve) => {
            if (typeof localStorage === 'undefined') return resolve();
            localStorage.removeItem(name);
            resolve();
        });
    }
}

export const getPlatformStorage = (type: 'large' | 'small' = 'small'): StateStorage => {
    const hasIndexedDB = typeof indexedDB !== 'undefined';
    if (type === 'large' && hasIndexedDB) return new IndexedDBStorageAdapter();
    return new WebStorageAdapter();
};
