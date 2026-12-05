import type { FC } from 'react';

import { IcArrowLeft } from '@proton/icons/icons/IcArrowLeft';
import { Localized } from '@proton/pass/components/Core/Localized';
import { ClipboardProvider } from '@proton/pass/components/Settings/Clipboard/ClipboardProvider';

import { ExtensionClient } from '../../../lib/components/Extension/ExtensionClient';
import { ExtensionPermissions } from '../../../lib/components/Extension/ExtensionPermissions';
import { ExtensionStore } from '../../../lib/components/Extension/ExtensionStore';
import { usePageNotificationHandler } from '../../../lib/hooks/usePageNotificationHandler';
import { hasClipboardPermissions } from '../../../lib/utils/permissions';
import { SettingsRouter } from './SettingsRouter';

import './Settings.scss';

export const Settings: FC = () => {
    const handleWorkerMessage = usePageNotificationHandler();

    return (
        <div className="ui-standard w-full bg-weak min-h-custom anime-fade-in" style={{ '--min-h-custom': '100vh' }}>
            <a
                href="/popup.html"
                className="button button-pill button-for-icon button-medium button-ghost-weak m-4"
                aria-label="Back"
            >
                <IcArrowLeft alt="Back" />
            </a>
            <div className="pass-settings flex flex-column w-full p-4 pt-0 mx-auto">
                <ExtensionStore>
                    <ExtensionClient onWorkerMessage={handleWorkerMessage}>
                        {(ready) => (
                            <Localized>
                                <ExtensionPermissions>
                                    <ClipboardProvider checkPermissions={hasClipboardPermissions}>
                                        <SettingsRouter ready={ready} />
                                    </ClipboardProvider>
                                </ExtensionPermissions>
                            </Localized>
                        )}
                    </ExtensionClient>
                </ExtensionStore>
            </div>
        </div>
    );
};
