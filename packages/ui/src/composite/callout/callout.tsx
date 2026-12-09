import React from 'react';
import clsx from 'clsx';
import { ToneIconSlot, type SurfaceTone } from '../tones/tone-icon';
import styles from './callout.module.css';

export type CalloutTone = Exclude<SurfaceTone, 'neutral'>;

export interface CalloutProps extends Omit<
    React.HTMLAttributes<HTMLDivElement>,
    'title'
> {
    /** 默认 'info'。 */
    readonly tone?: CalloutTone;
    /** true（默认）显示语气图标，false 不显示，也可以传自定义图标。 */
    readonly icon?: boolean | React.ReactNode;
    /** 可选标题，在正文上面一行。 */
    readonly title?: React.ReactNode;
    readonly children?: React.ReactNode;
}

export function Callout({
    tone = 'info',
    icon = true,
    title,
    children,
    className,
    ...rest
}: CalloutProps): React.JSX.Element {
    return (
        <div {...rest} className={clsx(styles.root, styles[tone], className)}>
            <ToneIconSlot tone={tone} icon={icon} className={styles.iconSlot} />
            <div className={clsx(styles.content, styles.text)}>
                {title ? <div className={styles.title}>{title}</div> : null}
                {children}
            </div>
        </div>
    );
}
