import type { BackupFolder } from './folder';
import type { BackupProblem } from './storage';

/** Only files matching this pattern are ever listed, counted or deleted. */
const BACKUP_FILE = /^sherma-backup-\d{4}-\d{2}-\d{2}-\d{6}\.csv$/;

const pad = (value: number) => String(value).padStart(2, '0');

const getBackupFileName = (date = new Date()) =>
    `sherma-backup-${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}` +
    `-${pad(date.getHours())}${pad(date.getMinutes())}${pad(date.getSeconds())}.csv`;

export const listBackups = async (folder: BackupFolder): Promise<string[]> => {
    const names: string[] = [];
    for await (const entry of folder.values()) {
        if (entry.kind === 'file' && BACKUP_FILE.test(entry.name)) names.push(entry.name);
    }
    /** Names embed the timestamp: alphabetical order is oldest first */
    return names.sort();
};

/** Writes to a temporary swap file that is committed on `close()`: a failed
 * write (disk full, folder removed) leaves no half-written backup behind. */
export const writeBackup = async (folder: BackupFolder, data: Blob) => {
    const name = getBackupFileName();
    const handle = await folder.getFileHandle(name, { create: true });
    let writable: FileSystemWritableFileStream | undefined;

    try {
        writable = await handle.createWritable();
        await writable.write(data);
        await writable.close();
    } catch (error) {
        /** `create: true` already made an empty file: it must not count as a backup */
        await writable?.abort().catch(() => {});
        await folder.removeEntry(name).catch(() => {});
        throw error;
    }
};

/** Removes the oldest backups beyond `keep` (`0` keeps everything). Returns how many are left. */
export const pruneBackups = async (folder: BackupFolder, keep: number): Promise<number> => {
    const names = await listBackups(folder);
    if (keep <= 0 || names.length <= keep) return names.length;
    const stale = names.slice(0, names.length - keep);
    for (const name of stale) await folder.removeEntry(name);
    return names.length - stale.length;
};

export const classifyBackupError = (error: unknown): { problem: BackupProblem; message: string } => {
    const name = (error as { name?: string })?.name;
    const raw = (error as { message?: string })?.message;
    switch (name) {
        case 'NotFoundError':
            return { problem: 'missing', message: 'The backup folder was moved or deleted.' };
        case 'NotAllowedError':
        case 'SecurityError':
            return { problem: 'permission', message: 'Sherma no longer has permission to write to the backup folder.' };
        case 'QuotaExceededError':
            return { problem: 'full', message: 'The disk or backup folder is full.' };
        default:
            return { problem: 'error', message: raw || 'The backup could not be written.' };
    }
};
