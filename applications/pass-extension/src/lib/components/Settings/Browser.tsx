import { type FC, useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';

import { c } from 'ttag';

import { Button } from '@proton/atoms/Button/Button';
import Checkbox from '@proton/components/components/input/Checkbox';
import { SettingsPanel } from '@proton/pass/components/Settings/SettingsPanel';
import { settingsEditIntent } from '@proton/pass/store/actions/creators/settings';
import { selectPendingBrowserAutofill } from '@proton/pass/store/selectors/settings';
import browser from '@proton/pass/lib/globals/browser';
import { getEpoch } from '@proton/pass/utils/time/epoch';
import { PASS_APP_NAME } from '@proton/shared/lib/constants';

import {
    AUTOFILL_CONTROLLABLE,
    checkBrowserAutofillCapabilities,
    setBrowserAutofillCapabilities,
} from '../../utils/privacy';
import { BADGE_KEY } from '../../utils/popup';

export const Browser: FC = () => {
    const dispatch = useDispatch();
    const pendingBrowserAutofill = useSelector(selectPendingBrowserAutofill);
    const [browserAutofill, setBrowserAutofill] = useState<boolean>(AUTOFILL_CONTROLLABLE);

    const storePending = () => dispatch(settingsEditIntent('browser', { pendingBrowserAutofill: getEpoch() }));

    useEffect(() => {
        const pending = pendingBrowserAutofill ? getEpoch() - pendingBrowserAutofill <= 1 : false;
        void checkBrowserAutofillCapabilities(pending).then(setBrowserAutofill);
    }, []);

    const [badge, setBadge] = useState(false);

    useEffect(() => {
        browser.storage.local
            .get(BADGE_KEY)
            .then((items) => setBadge(items[BADGE_KEY] === true))
            .catch(() => {});
    }, []);

    const handleBadge = async () => {
        const next = !badge;
        setBadge(next);
        await browser.storage.local.set({ [BADGE_KEY]: next });
        if (!next) {
            const tabs = await browser.tabs.query({});
            tabs.forEach(({ id: tabId }) => tabId && browser.action.setBadgeText({ tabId, text: '' }).catch(() => {}));
        }
    };

    const handleChange = () => setBrowserAutofillCapabilities(!browserAutofill, storePending).then(setBrowserAutofill);

    return (
        <SettingsPanel key={`settings-section-browser`} title={c('Label').t`Browser settings`}>
            <Checkbox checked={browserAutofill} onChange={handleChange}>
                <span>
                    {c('Label').t`Use ${PASS_APP_NAME} as your browser's default password manager`}
                    <span className="block color-weak text-sm">{c('Label')
                        .t`Your browser will stop using its built-in password manager.`}</span>
                </span>
            </Checkbox>
            <Checkbox className="mt-4" checked={badge} onChange={handleBadge}>
                <span>
                    {c('Label').t`Show login count on the toolbar icon`}
                    <span className="block color-weak text-sm">{c('Label')
                        .t`A badge on the ${PASS_APP_NAME} icon shows how many logins match the current site.`}</span>
                </span>
            </Checkbox>
            <Button
                className="mt-4"
                shape="outline"
                onClick={() => browser.tabs.create({ url: browser.runtime.getURL('popup.html#') }).catch(() => {})}
            >{c('Action').t`Open in a larger window`}</Button>
        </SettingsPanel>
    );
};
