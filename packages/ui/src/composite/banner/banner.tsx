import React from 'react';
import clsx from 'clsx';
import { XIcon } from '@inkstone/icons';
import { Button } from '../../primitives/button/button';
import { ToneIconSlot, type SurfaceTone } from '../tones/tone-icon';
import styles from './banner.module.css';

export type BannerTone = Extract<SurfaceTone, 'neutral' | 'warning' | 'error'>;

type BannerCloseProps =
    | { readonly onClose?: undefined; readonly closeLabel?: undefined }
    | { readonly onClose: () => void; readonly closeLabel: string };

export type BannerProps = Omit<React.HTMLAttributes<HTMLDivElement>, 'title'> &
    BannerCloseProps & {
        /** 默认 'neutral'。 */
        readonly tone?: BannerTone;
        /** 同 Callout。 */
        readonly icon?: boolean | React.ReactNode;
        /** 提示文字。 */
        readonly children: React.ReactNode;
        /** 右侧操作，一般传 <Button size="xs" variant="primary">。 */
        readonly action?: React.ReactNode;
    };

export function Banner({
    tone = 'neutral',
    icon = true,
    children,
    action,
    onClose,
    closeLabel,
    className,
    ...rest
}: BannerProps): React.JSX.Element {
    return (
        <div {...rest} className={clsx(styles.root, styles[tone], className)}>
            <div className={styles.main}>
                <ToneIconSlot
                    tone={tone}
                    icon={icon}
                    className={styles.iconSlot}
                />
                <div className={styles.text}>{children}</div>
            </div>
            {action ? <div className={styles.action}>{action}</div> : null}
            {onClose ? (
                <Button
                    variant="ghost"
                    size="xs"
                    aria-label={closeLabel}
                    onClick={onClose}
                    icon={<XIcon size={16} aria-hidden="true" />}
                />
            ) : null}
        </div>
    );
}
