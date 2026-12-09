import React, {
    type CSSProperties,
    type HTMLAttributes,
    type ReactNode,
} from 'react';
import clsx from 'clsx';
import {
    Checkbox,
    Radio,
    type CheckboxProps,
} from '../../primitives/antd-anchors';
import styles from './choice-card.module.css';

interface ChoiceCardBaseProps extends Omit<
    HTMLAttributes<HTMLDivElement>,
    'className' | 'style' | 'children' | 'onChange'
> {
    /** 卡片的可点击说明（选项名、描述等），默认同时是控件的可访问名称。 */
    readonly children: ReactNode;
    /** 控件的可访问名称；卡片内容较长（含描述、插图）时用它给出简短的选项名。 */
    readonly controlLabel?: string;
    /** 标签之外、叠在卡片上的独立控件（如「查看详情」），不属于选项名称。 */
    readonly extra?: ReactNode;
    /** corner：选择框露在右上角；hidden：选择框只保留焦点与语义，整张卡片就是选择。 */
    readonly indicator?: 'corner' | 'hidden';
    readonly disabled?: boolean;
    readonly className?: string;
    /** 标签盒（children 的容器）的类名，用于排版卡片内容。 */
    readonly contentClassName?: string;
    readonly style?: CSSProperties;
}

export type ChoiceCardProps = ChoiceCardBaseProps &
    (
        | {
              readonly kind: 'checkbox';
              readonly value?: string;
              readonly checked?: boolean;
              readonly onChange?: CheckboxProps['onChange'];
          }
        | {
              /** 放在 `Radio.Group` 里使用，选中状态由分组决定。 */
              readonly kind: 'radio';
              readonly value: string;
          }
    );

/**
 * 以整张卡片作为选项的复选 / 单选：卡片外框、悬停、选中与键盘焦点环都在这里，
 * antd 控件铺满卡片承担语义与键盘操作。卡片的尺寸、底纹与动效由调用方的 className 决定。
 */
export function ChoiceCard(props: ChoiceCardProps): React.JSX.Element {
    const {
        children,
        controlLabel,
        extra,
        indicator = 'corner',
        disabled,
        className,
        contentClassName,
        style,
        kind,
        ...rest
    } = props;
    const controlClassNames = {
        icon: indicator === 'corner' ? styles.corner : styles.hidden,
        label: clsx(styles.content, contentClassName),
    };
    const domProps = { ...rest } as Record<string, unknown>;
    delete domProps.value;
    delete domProps.checked;
    delete domProps.onChange;
    return (
        <div
            {...(domProps as HTMLAttributes<HTMLDivElement>)}
            className={clsx(styles.root, className)}
            style={style}
            data-disabled={disabled || undefined}
        >
            {kind === 'checkbox' ? (
                <Checkbox
                    className={styles.control}
                    classNames={controlClassNames}
                    aria-label={controlLabel}
                    value={props.value}
                    checked={props.checked}
                    disabled={disabled}
                    onChange={props.onChange}
                >
                    {children}
                </Checkbox>
            ) : (
                <Radio
                    className={styles.control}
                    classNames={controlClassNames}
                    aria-label={controlLabel}
                    value={props.value}
                    disabled={disabled}
                >
                    {children}
                </Radio>
            )}
            {extra ? <div className={styles.extra}>{extra}</div> : null}
        </div>
    );
}
