import type { CSSProperties, FC } from 'react';

import { c } from 'ttag';

import { Button } from '@proton/atoms/Button/Button';
import type { ButtonLikeSize } from '@proton/atoms/Button/ButtonLike';
import { ButtonLike } from '@proton/atoms/Button/ButtonLike';
import type { PromotionButtonProps } from '@proton/components/components/button/PromotionButton/PromotionButton';
import clsx from '@proton/utils/clsx';

import { UpsellRef } from '../../constants';

type UpgradeButtonProps = PromotionButtonProps<typeof ButtonLike> & {
    buttonSize?: ButtonLikeSize;
    className?: string;
    gradient?: boolean;
    inline?: boolean;
    label?: string;
    onClick?: () => void;
    path?: string;
    plan?: string;
    style?: CSSProperties;
    targetPage?: 'compare';
    upsellRef: UpsellRef;
};

/** Upselling is disabled in this build: instead of an upgrade prompt, a gated
 * spot says the feature is unavailable on the current plan. */
export const UpgradeButton: FC<UpgradeButtonProps> = ({ className, inline, style, upsellRef }) => {
    if (upsellRef === UpsellRef.MENU) return null;
    const text = c('Info').t`Not available on your current plan`;

    return inline ? (
        <span className={clsx('color-weak text-sm', className)} style={style}>
            {text}
        </span>
    ) : (
        <Button color="weak" shape="outline" disabled className={className} style={style}>
            {text}
        </Button>
    );
};
