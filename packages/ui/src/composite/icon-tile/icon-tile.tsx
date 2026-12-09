import React, { type PropsWithChildren } from 'react';
import clsx from 'clsx';
import type { Tone } from '../tones/tones';
import styles from './icon-tile.module.css';
export interface IconTileProps extends React.HTMLAttributes<HTMLSpanElement> {
    readonly size?: 'sm' | 'md' | 'lg';
    readonly tone?: Tone;
    readonly shape?: 'square' | 'round';
    readonly bordered?: boolean;
}
export function IconTile({
    size = 'md',
    tone = 'neutral',
    shape = 'square',
    bordered = true,
    children,
    className,
    ...props
}: PropsWithChildren<IconTileProps>): React.JSX.Element {
    return (
        <span
            {...props}
            className={clsx(styles.root, className)}
            data-size={size}
            data-tone={tone}
            data-shape={shape}
            data-bordered={bordered}
            aria-hidden="true"
        >
            {children}
        </span>
    );
}
