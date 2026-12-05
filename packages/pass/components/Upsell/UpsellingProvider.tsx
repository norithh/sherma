import type { FC, PropsWithChildren } from 'react';
import { createContext, useCallback } from 'react';

import { c } from 'ttag';

import { useNotifications } from '@proton/app-context/useNotifications';

import type { UpsellRef } from '../../constants';
import { createUseContext } from '../../hooks/useContextFactory';
import type { MaybeNull } from '../../types/utils';
import type { UpsellType } from './UpsellingModal';

type UpsellingState = { type: UpsellType; upsellRef: UpsellRef };
type UpsellFn = (value: MaybeNull<UpsellingState>) => void;

export const UpsellingContext = createContext<MaybeNull<UpsellFn>>(null);

/** Upselling is disabled in this build: no upsell modal is mounted, but a
 * gated action still tells the user why nothing happened. */
export const UpsellingProvider: FC<PropsWithChildren> = ({ children }) => {
    const { createNotification } = useNotifications();

    const notify = useCallback<UpsellFn>(
        (value) => {
            if (value) createNotification({ type: 'info', text: c('Info').t`Not available on your current plan` });
        },
        [createNotification]
    );

    return <UpsellingContext.Provider value={notify}>{children}</UpsellingContext.Provider>;
};

export const useUpselling = createUseContext(UpsellingContext);
