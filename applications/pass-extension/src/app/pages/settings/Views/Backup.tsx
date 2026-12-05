import type { FC } from 'react';
import { useCallback, useEffect, useState } from 'react';

import { c } from 'ttag';

import { Banner } from '@proton/atoms/Banner/Banner';
import { Button } from '@proton/atoms/Button/Button';
import Option from '@proton/components/components/option/Option';
import SelectTwo from '@proton/components/components/selectTwo/SelectTwo';
import Toggle from '@proton/components/components/toggle/Toggle';
import { SettingsPanel } from '@proton/pass/components/Settings/SettingsPanel';
import noop from '@proton/utils/noop';

import {
    askFolderPermission,
    clearBackupFolder,
    getBackupFolder,
    hasFolderPicker,
    pickBackupFolder,
    setBackupFolder,
} from '../../../../lib/backup/folder';
import type { BackupSettings, BackupStatus } from '../../../../lib/backup/storage';
import {
    DEFAULT_BACKUP_SETTINGS,
    KEEP_OPTIONS,
    patchBackupSettings,
    patchBackupStatus,
    readBackupSettings,
    readBackupStatus,
    requestBackupNow,
    watchBackup,
} from '../../../../lib/backup/storage';

const keepLabel = (keep: number) => (keep === 0 ? c('Option').t`All of them` : c('Option').t`Last ${keep}`);

export const Backup: FC = () => {
    const [settings, setSettings] = useState<BackupSettings>(DEFAULT_BACKUP_SETTINGS);
    const [status, setStatus] = useState<BackupStatus>({});
    const [busy, setBusy] = useState(false);

    const refresh = useCallback(() => {
        readBackupSettings().then(setSettings).catch(noop);
        readBackupStatus().then(setStatus).catch(noop);
    }, []);

    useEffect(() => {
        refresh();
        return watchBackup(refresh);
    }, [refresh]);

    /** The picker must run straight from a click, so it is not wrapped in other awaits first. */
    const chooseFolder = async () => {
        try {
            const folder = await pickBackupFolder();
            setBusy(true);
            await setBackupFolder(folder);
            await patchBackupStatus({ problem: undefined, message: undefined });
            await patchBackupSettings({ folderName: folder.name, enabled: true });
        } catch {
            /* picker dismissed: nothing changes */
        } finally {
            setBusy(false);
        }
    };

    const allowAccess = async () => {
        const folder = await getBackupFolder();
        if (!folder) return chooseFolder();
        if (await askFolderPermission(folder).catch(() => false)) {
            await patchBackupStatus({ problem: undefined, message: undefined });
            await requestBackupNow();
        }
    };

    const stopBackups = async () => {
        await clearBackupFolder().catch(noop);
        await patchBackupStatus({ problem: undefined, message: undefined, dirty: undefined, count: undefined });
        await patchBackupSettings({ folderName: null });
    };

    if (!hasFolderPicker()) {
        return (
            <SettingsPanel title={c('Label').t`Automatic backup`}>
                <span className="color-weak">
                    {c('Info').t`This browser can't save to a folder you choose, so automatic backups are not available.`}
                </span>
            </SettingsPanel>
        );
    }

    const { folderName } = settings;
    const { problem } = status;
    const lastBackup = status.lastBackup ? new Date(status.lastBackup).toLocaleString() : null;

    return (
        <>
            <SettingsPanel
                title={c('Label').t`Automatic backup`}
                subTitle={c('Info')
                    .t`Saves a copy of all your items to a folder you choose, every time something changes. Copies are unencrypted CSV files, so pick a private folder.`}
            >
                {problem && (
                    <Banner variant="danger-outline" className="mb-3">
                        <div className="flex flex-column gap-2">
                            <span>{status.message}</span>
                            <div className="flex gap-2">
                                {problem === 'permission' ? (
                                    <Button size="small" color="norm" onClick={allowAccess}>{c('Action')
                                        .t`Allow access`}</Button>
                                ) : (
                                    <>
                                        <Button size="small" color="norm" onClick={chooseFolder}>{c('Action')
                                            .t`Choose a new folder`}</Button>
                                        <Button size="small" onClick={() => requestBackupNow()}>{c('Action')
                                            .t`Try again`}</Button>
                                    </>
                                )}
                                {settings.enabled && (
                                    <Button size="small" onClick={() => patchBackupSettings({ enabled: false })}>{c(
                                        'Action'
                                    ).t`Pause backups`}</Button>
                                )}
                            </div>
                            {status.dirty && (
                                <span className="text-sm">{c('Info')
                                    .t`Changes made since the last backup will be saved once this is fixed.`}</span>
                            )}
                        </div>
                    </Banner>
                )}

                {!folderName ? (
                    <div className="flex flex-column gap-3 items-start">
                        <span className="color-weak">
                            {c('Info')
                                .t`Pick a folder and Sherma will keep dated copies of your items in it. Your browser will ask you to allow access.`}
                        </span>
                        <Button color="norm" onClick={chooseFolder} disabled={busy}>{c('Action')
                            .t`Choose backup folder`}</Button>
                    </div>
                ) : (
                    <div className="flex flex-column gap-4">
                        <div className="flex items-center justify-space-between gap-2">
                            <span>
                                {c('Label').t`Folder`}: <strong>{folderName}</strong>
                            </span>
                            <div className="flex gap-2">
                                <Button size="small" onClick={chooseFolder} disabled={busy}>{c('Action')
                                    .t`Change folder`}</Button>
                                <Button size="small" onClick={stopBackups}>{c('Action').t`Stop backing up`}</Button>
                            </div>
                        </div>

                        <label className="flex items-center justify-space-between gap-2" htmlFor="backup-enabled">
                            <span>{c('Label').t`Back up automatically when items change`}</span>
                            <Toggle
                                id="backup-enabled"
                                checked={settings.enabled}
                                onChange={(e) => patchBackupSettings({ enabled: e.target.checked })}
                            />
                        </label>

                        <div className="flex items-center justify-space-between gap-2">
                            <span>{c('Label').t`Snapshots to keep`}</span>
                            <SelectTwo<number>
                                value={settings.keep}
                                onValue={(keep) => patchBackupSettings({ keep })}
                                className="max-w-custom"
                                style={{ '--max-w-custom': '10rem' }}
                            >
                                {KEEP_OPTIONS.map((keep) => (
                                    <Option key={keep} value={keep} title={keepLabel(keep)} />
                                ))}
                            </SelectTwo>
                        </div>
                        <span className="color-weak text-sm -mt-2">
                            {c('Info').t`Older snapshots are deleted when there are more than this.`}
                        </span>

                        <div className="flex items-center justify-space-between gap-2">
                            <span className="color-weak text-sm">
                                {lastBackup
                                    ? c('Info').t`Last backup: ${lastBackup}`
                                    : c('Info').t`No backup made yet.`}
                                {status.count !== undefined && ` · ${c('Info').t`${status.count} saved in folder`}`}
                            </span>
                            <Button size="small" color="norm" onClick={() => requestBackupNow()}>{c('Action')
                                .t`Back up now`}</Button>
                        </div>
                    </div>
                )}
            </SettingsPanel>

            <Banner variant="norm-outline">
                {c('Info')
                    .t`Backups are plain CSV files: anyone who can open the folder can read your passwords. Choose a folder only you can access, and be careful if it syncs to the cloud.`}
            </Banner>
        </>
    );
};
