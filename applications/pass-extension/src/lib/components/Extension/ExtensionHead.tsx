import { type FC, useEffect } from 'react';

export const ExtensionHead: FC<{ title: string }> = ({ title }) => {
    useEffect(() => {
        document.title = title;

        const link = document.createElement('link');
        link.rel = 'icon';
        link.type = 'image/svg+xml';
        link.href = '/assets/sherma-icon.svg';
        document.head.appendChild(link);

        return () => link.remove();
    }, [title]);

    return null;
};
