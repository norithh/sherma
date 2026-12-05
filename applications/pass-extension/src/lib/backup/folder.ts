/** The chosen backup folder is a `FileSystemDirectoryHandle`. It can only be
 * stored in IndexedDB (not `chrome.storage`), which the settings page and the
 * background worker share because both run on the extension origin. */
type PermissionMode = { mode: 'readwrite' };
export type BackupFolder = FileSystemDirectoryHandle & {
    queryPermission: (descriptor: PermissionMode) => Promise<PermissionState>;
    requestPermission: (descriptor: PermissionMode) => Promise<PermissionState>;
    values: () => AsyncIterable<FileSystemHandle>;
};

const DB_NAME = 'sherma-backup';
const STORE = 'kv';
const KEY = 'folder';

const open = () =>
    new Promise<IDBDatabase>((resolve, reject) => {
        const request = indexedDB.open(DB_NAME, 1);
        request.onupgradeneeded = () => request.result.createObjectStore(STORE);
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });

const run = async <T>(mode: IDBTransactionMode, fn: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> => {
    const db = await open();
    try {
        return await new Promise<T>((resolve, reject) => {
            const request = fn(db.transaction(STORE, mode).objectStore(STORE));
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    } finally {
        db.close();
    }
};

export const getBackupFolder = async (): Promise<BackupFolder | undefined> => {
    try {
        return (await run('readonly', (store) => store.get(KEY))) as BackupFolder | undefined;
    } catch {
        return undefined;
    }
};

export const setBackupFolder = (folder: FileSystemDirectoryHandle) => run('readwrite', (store) => store.put(folder, KEY));

export const clearBackupFolder = () => run('readwrite', (store) => store.delete(KEY));

/** Only works from a page (not the worker), and must follow a user click. */
export const pickBackupFolder = async (): Promise<BackupFolder> => {
    const picker = (window as any).showDirectoryPicker as (options: object) => Promise<FileSystemDirectoryHandle>;
    return (await picker({ id: 'sherma-backup', mode: 'readwrite', startIn: 'documents' })) as BackupFolder;
};

export const hasFolderPicker = () => typeof window !== 'undefined' && 'showDirectoryPicker' in window;

export const canWriteToFolder = async (folder: BackupFolder) =>
    (await folder.queryPermission({ mode: 'readwrite' })) === 'granted';

/** Needs a user click. Resolves `true` when write access was granted. */
export const askFolderPermission = async (folder: BackupFolder) =>
    (await folder.requestPermission({ mode: 'readwrite' })) === 'granted';
