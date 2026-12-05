import { createPassExportCSV } from '@proton/pass/lib/export/csv';
import browser from '@proton/pass/lib/globals/browser';
import { selectExportData } from '@proton/pass/store/selectors/export';
import { AppStatus } from '@proton/pass/types/worker/state';
import noop from '@proton/utils/noop';

import { canWriteToFolder, getBackupFolder } from '../../../lib/backup/folder';
import {
    BACKUP_COMMAND_KEY,
    BACKUP_SETTINGS_KEY,
    patchBackupStatus,
    readBackupSettings,
    readBackupStatus,
} from '../../../lib/backup/storage';
import { classifyBackupError, listBackups, pruneBackups, writeBackup } from '../../../lib/backup/writer';
import config from '../../config';
import { withContext } from '../context/inject';
import store from '../store';

/** Item changes are batched: editing several items in a row makes one backup. */
const DEBOUNCE_MS = 20_000;
/** The MV3 worker is suspended when idle, which drops pending timers: an alarm
 * wakes it back up so a change is never left without a backup. */
const BACKUP_ALARM = 'sherma:backup';
const ALARM_MIN_MS = 30_000;

const sha256 = async (blob: Blob) => {
    /** Only used to detect changes. `@protontech/crypto` is not a dependency of this app. */
    // eslint-disable-next-line no-restricted-properties
    const digest = await crypto.subtle.digest('SHA-256', await blob.arrayBuffer());
    return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
};

/** Backups need decrypted items: only possible while the session is unlocked. */
const isUnlocked = withContext<() => boolean>((ctx) => {
    const { status } = ctx.getState();
    return status === AppStatus.READY || status === AppStatus.OFFLINE;
});

export const createBackupService = () => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    let running = false;
    let queued: { force: boolean } | null = null;

    let items = store.getState().items.byShareId;
    let shares = store.getState().shares;

    const execute = async (force: boolean) => {
        const settings = await readBackupSettings();
        const status = await readBackupStatus();

        if (!force && (!settings.enabled || !settings.folderName)) return;

        /** After a problem, wait for the user instead of retrying in the background */
        if (!force && status.problem) {
            if (!status.dirty) await patchBackupStatus({ dirty: true });
            return;
        }

        if (!isUnlocked()) {
            if (!status.dirty) await patchBackupStatus({ dirty: true });
            return;
        }

        const folder = await getBackupFolder();
        if (!folder) {
            await patchBackupStatus({ problem: 'missing', message: 'No backup folder is selected.' });
            return;
        }

        try {
            if (!(await canWriteToFolder(folder))) {
                await patchBackupStatus({
                    problem: 'permission',
                    message: 'Sherma needs your permission to write to the backup folder again.',
                });
                return;
            }

            const csv = await createPassExportCSV(selectExportData(config, true)(store.getState())({}));
            const hash = await sha256(csv);
            const existing = await listBackups(folder);

            /** Skip when nothing changed since the last backup (unlocking and syncing
             * rewrite the store without changing items), unless the folder is empty. */
            const write = force || existing.length === 0 || hash !== status.lastHash;
            if (write) await writeBackup(folder, csv);

            const count = await pruneBackups(folder, settings.keep);
            await patchBackupStatus({
                ...(write ? { lastBackup: Date.now(), lastHash: hash } : {}),
                count,
                dirty: undefined,
                problem: undefined,
                message: undefined,
            });
        } catch (error) {
            await patchBackupStatus(classifyBackupError(error));
        }
    };

    const run = async (force: boolean) => {
        if (running) {
            queued = { force: force || (queued?.force ?? false) };
            return;
        }

        /** Cleared before running so a change made meanwhile can arm it again */
        void browser.alarms.clear(BACKUP_ALARM).catch(noop);
        running = true;
        try {
            await execute(force);
        } catch {
            /* a failed status write must not break the next run */
        } finally {
            running = false;
        }

        if (queued) {
            const next = queued;
            queued = null;
            await run(next.force);
        }
    };

    const schedule = (delay = DEBOUNCE_MS) => {
        clearTimeout(timer);
        timer = setTimeout(() => {
            run(false).catch(noop);
        }, delay);
        browser.alarms.create(BACKUP_ALARM, { when: Date.now() + Math.max(delay, ALARM_MIN_MS) });
    };

    store.subscribe(() => {
        const state = store.getState();
        if (state.items.byShareId === items && state.shares === shares) return;
        items = state.items.byShareId;
        shares = state.shares;
        schedule();
    });

    browser.alarms.onAlarm.addListener(({ name }) => {
        if (name === BACKUP_ALARM) void run(false);
    });

    browser.storage.onChanged.addListener((changes, area) => {
        if (area !== 'local') return;

        if (BACKUP_COMMAND_KEY in changes) void run(true);
        else if (BACKUP_SETTINGS_KEY in changes) {
            /** The user changed the folder or options: re-check and try again */
            patchBackupStatus({ problem: undefined, message: undefined })
                .then(() => schedule(1_000))
                .catch(noop);
        }
    });

    schedule(10_000);

    return { run };
};
