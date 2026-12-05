import type { FC, ReactNode } from 'react';

import { c } from 'ttag';

import { Button } from '@proton/atoms/Button/Button';
import { Scroll } from '@proton/atoms/Scroll/Scroll';

import { IcPlus } from '@proton/icons/icons/IcPlus';

import { useVaultCreationPolicy } from '../../../hooks/organization/useVaultCreationPolicy';

import { UserStorage } from '../../Account/UserStorage';

import { InAppNotificationContainer } from '../../Notifications/InAppNotificationPortal';
import { OrganizationPolicyTooltip } from '../../Organization/OrganizationPolicyTooltip';
import { useVaultActions } from '../../Vault/VaultActionsProvider';

import { SharedMenu } from '../Shared/SharedMenu';

import { VaultMenu } from '../Vault/VaultMenu';
import { AuthActions } from './AuthActions';
import { MenuActions } from './MenuActions';
import { OnboardingActions } from './OnboardingActions';
import { OrganizationActions } from './OrganizationActions';

type Props = {
    onLock: () => void;
    onLogout: (options: { soft: boolean }) => void;
    userPanel: ReactNode;
};

export const MenuSidebar: FC<Props> = ({ onLock, onLogout, userPanel }) => {

    const vaultActions = useVaultActions();
    const { vaultCreationDisabled } = useVaultCreationPolicy();

    return (
        <div className="flex flex-column flex-nowrap justify-space-between flex-1 overflow-auto">
            <Scroll className="flex-1 h-1/2 min-h-custom" style={{ '--min-h-custom': '5em' }}>
                <div className="flex flex-column mx-3 gap-5 pb-2">
                    <div className="flex flex-column w-full">
                        <OrganizationPolicyTooltip
                            enforced={vaultCreationDisabled}
                            text={c('Warning').t`Your organization does not allow creating a vault`}
                            placement="right"
                        >
                            <Button
                                icon
                                size="medium"
                                color="weak"
                                onClick={vaultActions.create}
                                shape="ghost"
                                title={c('Action').t`Create a new vault`}
                                className="flex items-center justify-space-between flex-nowrap py-2 pl-3 px-2 w-full"
                                disabled={vaultCreationDisabled}
                            >
                                <span className="block text-ellipsis text-sm text-semibold color-weak">{c('Label').t`Vaults`}</span>
                                <IcPlus alt={c('Action').t`Create a new vault`} size={3.5} className="shrink-0 color-weak" />
                            </Button>
                        </OrganizationPolicyTooltip>
                        <VaultMenu />
                    </div>

                    <SharedMenu />
                </div>
            </Scroll>

            <div className="flex flex-column flex-nowrap pb-2 shrink-0">
                <hr className="mb-2 mx-4" aria-hidden="true" />

                <OnboardingActions />


                <OrganizationActions />

                <AuthActions onLock={onLock} />


                <div className="shrink-0">
                    <InAppNotificationContainer className="px-4 py-2" />

                    <div className="flex justify-space-between items-center flex-nowrap gap-1 pl-3 pr-2 pt-1">
                        {userPanel}
                        <MenuActions onLogout={onLogout} />
                    </div>

                    <UserStorage />
                </div>
            </div>
        </div>
    );
};
