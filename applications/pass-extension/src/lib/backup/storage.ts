import browser from '@proton/pass/lib/globals/browser';

/** Backup settings are written by the settings page, the status by the
 * background worker, and the command key is a "back up now" nudge. Keeping
 * them in separate keys means two writers never overwrite each other. */
export const BACKUP_SETTINGS_KEY = 'sherma:backup:settings';
const BACKUP_STATUS_KEY = 'sherma:backup:status';
export const BACKUP_COMMAND_KEY = 'sherma:backup:cmd';

/** `keep: 0` means keep every snapshot. */
export const KEEP_OPTIONS = [5, 10, 25, 50, 0] as const;

export type BackupSettings = {
    /** Automatic backups on item changes (a folder must also be chosen) */
    enabled: boolean;
    keep: number;
    folderName: string | null;
    /** The first-login prompt was answered with "not now" */
    promptDismissed: boolean;
};

export type BackupProblem = 'permission' | 'missing' | 'full' | 'error';

export type BackupStatus = {
    lastBackup?: number;
    lastHash?: string;
    count?: number;
    /** Changes happened that are not in the latest backup yet */
    dirty?: boolean;
    problem?: BackupProblem;
    message?: string;
};

export const DEFAULT_BACKUP_SETTINGS: BackupSettings = {
    enabled: true,
    keep: 10,
    folderName: null,
    promptDismissed: false,
};

export const readBackupSettings = async (): Promise<BackupSettings> => {
    const items = await browser.storage.local.get(BACKUP_SETTINGS_KEY);
    return { ...DEFAULT_BACKUP_SETTINGS, ...(items[BACKUP_SETTINGS_KEY] as Partial<BackupSettings> | undefined) };
};

export const patchBackupSettings = async (patch: Partial<BackupSettings>): Promise<BackupSettings> => {
    const next = { ...(await readBackupSettings()), ...patch };
    await browser.storage.local.set({ [BACKUP_SETTINGS_KEY]: next });
    return next;
};

export const readBackupStatus = async (): Promise<BackupStatus> => {
    const items = await browser.storage.local.get(BACKUP_STATUS_KEY);
    return (items[BACKUP_STATUS_KEY] as BackupStatus | undefined) ?? {};
};

/** Pass `undefined` for a key to clear it. */
export const patchBackupStatus = async (patch: Partial<Record<keyof BackupStatus, unknown>>): Promise<BackupStatus> => {
    const next = { ...(await readBackupStatus()), ...patch } as BackupStatus;
    (Object.keys(next) as (keyof BackupStatus)[]).forEach((key) => next[key] === undefined && delete next[key]);
    await browser.storage.local.set({ [BACKUP_STATUS_KEY]: next });
    return next;
};

export const requestBackupNow = () => browser.storage.local.set({ [BACKUP_COMMAND_KEY]: Date.now() });

export const watchBackup = (listener: (changed: Set<string>) => void) => {
    const onChanged = (changes: Record<string, unknown>, area: string) => {
        if (area !== 'local') return;
        const keys = [BACKUP_SETTINGS_KEY, BACKUP_STATUS_KEY, BACKUP_COMMAND_KEY].filter((key) => key in changes);
        if (keys.length) listener(new Set(keys));
    };

    browser.storage.onChanged.addListener(onChanged as any);
    return () => browser.storage.onChanged.removeListener(onChanged as any);
};
