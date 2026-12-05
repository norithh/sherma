import type { IconComponentProps } from '@proton/icons/component';

export const IcShermaAll = ({ alt, title, size = 4, className = '', viewBox = '0 0 16 16' }: IconComponentProps) => (
    <>
        <svg
            viewBox={viewBox}
            className={`icon-size-${size} ${className}`}
            role="img"
            focusable="false"
            aria-hidden="true"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.25"
            strokeLinejoin="round"
        >
            {title ? <title>{title}</title> : null}
            <path d="M3 13V8a5 5 0 0 1 10 0v5l-1.67-1.25L9.67 13 8 11.75 6.33 13l-1.66-1.25L3 13Z" />
            <circle cx="6.25" cy="8" r=".6" fill="currentColor" stroke="none" />
            <circle cx="9.75" cy="8" r=".6" fill="currentColor" stroke="none" />
        </svg>
        {alt ? <span className="sr-only">{alt}</span> : null}
    </>
);
