import { memo } from 'react';
import { useSelector } from 'react-redux';

import { c, msgid } from 'ttag';

import { Avatar } from '@proton/atoms/Avatar/Avatar';
import {
    selectPlanDisplayName,
    selectTrialDaysRemaining,
    selectUser,
} from '@proton/pass/store/selectors/user';

export const SettingsHeader = memo(() => {
    const user = useSelector(selectUser);
    const planDisplayName = useSelector(selectPlanDisplayName);
    const trialDaysLeft = useSelector(selectTrialDaysRemaining);

    return (
        <div className="mb-8">
            <div className="flex w-full justify-space-between items-start">
                <div className="flex items-start">
                    <Avatar className="mr-2 mt-1" color="weak">
                        {user?.DisplayName?.toUpperCase()?.[0]}
                    </Avatar>
                    <span>
                        <span className="block text-semibold text-ellipsis">{user?.DisplayName}</span>
                        <span className="block text-sm text-ellipsis">{user?.Email}</span>
                        <span className="block color-weak text-sm">
                            {planDisplayName}
                            {trialDaysLeft
                                ? ` · ${c('Info').ngettext(
                                      msgid`${trialDaysLeft} day left`,
                                      `${trialDaysLeft} days left`,
                                      trialDaysLeft
                                  )}`
                                : ''}
                        </span>
                    </span>
                </div>
            </div>
        </div>
    );
});

SettingsHeader.displayName = 'SettingsHeaderMemo';
