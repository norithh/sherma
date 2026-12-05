import type { FC } from 'react';
import { useEffect, useState } from 'react';

import { c } from 'ttag';

import { Banner } from '@proton/atoms/Banner/Banner';
import { Button } from '@proton/atoms/Button/Button';
import { usePassCore } from '@proton/pass/components/Core/PassCoreProvider';
import noop from '@proton/utils/noop';

import { hasFolderPicker } from '../../../lib/backup/folder';
import type { BackupSettings, BackupStatus } from '../../../lib/backup/storage';
import {
    patchBackupSettings,
    readBackupSettings,
    readBackupStatus,
    watchBackup,
} from '../../../lib/backup/storage';

/** Asks once to set up automatic backups, and later warns if they need attention.
 * The folder picker closes the popup, so both buttons open the settings page. */
export const BackupPrompt: FC = () => {
    const { openSettings } = usePassCore();
    const [settings, setSettings] = useState<BackupSettings | null>(null);
    const [status, setStatus] = useState<BackupStatus>({});

    useEffect(() => {
        const refresh = () => {
            readBackupSettings().then(setSettings).catch(noop);
            readBackupStatus().then(setStatus).catch(noop);
        };

        refresh();
        return watchBackup(refresh);
    }, []);

    if (!settings || !hasFolderPicker()) return null;

    if (status.problem && settings.folderName && settings.enabled) {
        const message = status.message ?? '';
        return (
            <div className="p-2 shrink-0">
                <Banner variant="danger-outline">
                    <div className="flex flex-column gap-2">
                        <span>{c('Info').t`Automatic backup needs your attention: ${message}`}</span>
                        <div>
                            <Button size="small" color="norm" onClick={() => openSettings('backup')}>{c('Action')
                                .t`Fix backup`}</Button>
                        </div>
                    </div>
                </Banner>
            </div>
        );
    }

    if (settings.folderName || settings.promptDismissed) return null;

    return (
        <div className="p-2 shrink-0">
            <Banner variant="norm-outline">
                <div className="flex flex-column gap-2">
                    <span>{c('Info')
                        .t`Keep a backup of your items? Pick a folder and Sherma saves a copy every time something changes.`}</span>
                    <div className="flex gap-2">
                        <Button size="small" color="norm" onClick={() => openSettings('backup')}>{c('Action')
                            .t`Set up backup`}</Button>
                        <Button size="small" onClick={() => patchBackupSettings({ promptDismissed: true })}>{c('Action')
                            .t`Not now`}</Button>
                    </div>
                </div>
            </Banner>
        </div>
    );
};
