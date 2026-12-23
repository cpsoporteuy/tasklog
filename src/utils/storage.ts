import {AppDataPayload, BackupSnapshot} from '../types/tasks';

const DB_NAME = 'tareas_app_db';
const DB_VERSION = 1;
const STORE_STATE = 'app_state';
const STORE_BACKUPS = 'auto_backups';
const STATE_KEY = 'primary';
const LS_FALLBACK_KEY = 'tareas_app_fallback_v1';
const THEME_KEY = 'tareas_theme_mode';
const MAX_SNAPSHOTS = 12;

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB no disponible'));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_STATE)) {
        db.createObjectStore(STORE_STATE);
      }
      if (!db.objectStoreNames.contains(STORE_BACKUPS)) {
        db.createObjectStore(STORE_BACKUPS, {keyPath: 'id'});
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function loadAppData(): Promise<AppDataPayload | null> {
  try {
    const db = await openDB();
    const data = await new Promise<AppDataPayload | null>((resolve, reject) => {
      const tx = db.transaction(STORE_STATE, 'readonly');
      const store = tx.objectStore(STORE_STATE);
      const req = store.get(STATE_KEY);
      req.onsuccess = () => resolve((req.result as AppDataPayload) || null);
      req.onerror = () => reject(req.error);
    });
    if (data) return data;
  } catch {
    // Fallback to localStorage below
  }

  try {
    const raw = localStorage.getItem(LS_FALLBACK_KEY);
    if (raw) {
      return JSON.parse(raw) as AppDataPayload;
    }
  } catch {
    // Ignore parse error
  }
  return null;
}

export async function saveAppData(payload: AppDataPayload): Promise<void> {
  try {
    localStorage.setItem(THEME_KEY, payload.settings.theme);
    localStorage.setItem(LS_FALLBACK_KEY, JSON.stringify(payload));
  } catch {
    // localStorage quota exceeded (e.g., large custom wallpaper) - IndexedDB handles it
  }

  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_STATE, 'readwrite');
      const store = tx.objectStore(STORE_STATE);
      const req = store.put(payload, STATE_KEY);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch {
    // IndexedDB unavailable
  }
}

export async function createBackupSnapshot(
  payload: AppDataPayload,
  reason: 'auto' | 'manual'
): Promise<BackupSnapshot> {
  const snapshot: BackupSnapshot = {
    id: `snap-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    createdAt: Date.now(),
    reason,
    taskCount: payload.tasks.length,
    completedCount: payload.tasks.filter((t) => t.completed).length,
    listCount: payload.lists.length,
    payload: {
      ...payload,
      exportedAt: Date.now(),
    },
  };

  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_BACKUPS, 'readwrite');
      const store = tx.objectStore(STORE_BACKUPS);
      store.put(snapshot);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });

    const all = await listBackupSnapshots();
    if (all.length > MAX_SNAPSHOTS) {
      const toDelete = all.slice(MAX_SNAPSHOTS);
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(STORE_BACKUPS, 'readwrite');
        const store = tx.objectStore(STORE_BACKUPS);
        for (const item of toDelete) {
          store.delete(item.id);
        }
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
    }
  } catch {
    // Ignore IDB errors
  }

  return snapshot;
}

export async function listBackupSnapshots(): Promise<BackupSnapshot[]> {
  try {
    const db = await openDB();
    const items = await new Promise<BackupSnapshot[]>((resolve, reject) => {
      const tx = db.transaction(STORE_BACKUPS, 'readonly');
      const store = tx.objectStore(STORE_BACKUPS);
      const req = store.getAll();
      req.onsuccess = () => resolve((req.result as BackupSnapshot[]) || []);
      req.onerror = () => reject(req.error);
    });
    return items.sort((a, b) => b.createdAt - a.createdAt);
  } catch {
    return [];
  }
}

export async function deleteBackupSnapshot(id: string): Promise<void> {
  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_BACKUPS, 'readwrite');
      const store = tx.objectStore(STORE_BACKUPS);
      store.delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // Ignore
  }
}

export function downloadBackupFile(payload: AppDataPayload): void {
  const json = JSON.stringify(payload, null, 2);
  const blob = new Blob([json], {type: 'application/json'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const dateStr = new Date().toISOString().slice(0, 10);
  a.href = url;
  a.download = `tasklog-respaldo-${dateStr}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

// Optional File System Access API support (Chromium desktop/Android)
export interface FileSystemFileHandleLike {
  name: string;
  createWritable: () => Promise<{
    write: (data: string) => Promise<void>;
    close: () => Promise<void>;
  }>;
}

export function supportsFileSystemBackup(): boolean {
  return typeof window !== 'undefined' && 'showSaveFilePicker' in window;
}

export async function pickDeviceBackupFile(): Promise<FileSystemFileHandleLike | null> {
  const picker = (
    window as unknown as {
      showSaveFilePicker?: (opts: unknown) => Promise<FileSystemFileHandleLike>;
    }
  ).showSaveFilePicker;
  if (!picker) return null;

  try {
    const dateStr = new Date().toISOString().slice(0, 10);
    const handle = await picker({
      suggestedName: `tasklog-respaldo-automatico-${dateStr}.json`,
      types: [
        {
          description: 'Archivo de respaldo JSON',
          accept: {'application/json': ['.json']},
        },
      ],
    });
    return handle;
  } catch {
    return null;
  }
}

export async function writeToDeviceBackupFile(
  handle: FileSystemFileHandleLike,
  payload: AppDataPayload
): Promise<boolean> {
  try {
    const writable = await handle.createWritable();
    await writable.write(JSON.stringify(payload, null, 2));
    await writable.close();
    return true;
  } catch {
    return false;
  }
}
