/** Modal 包装：收口端砚内联弹窗的共同约定与几种固定外观。 */
import React, {
    type CSSProperties,
    type PropsWithChildren,
    type ReactNode,
} from 'react';
import { Modal as AntdModal, type ModalProps } from 'antd';
import clsx from 'clsx';
import { XIcon } from '@inkstone/icons';
import {
    PanelHeader,
    type PanelHeaderProps,
} from '../../composite/panel-header/panel-header';
import classes from './modal.module.css';

type AnyFunction = (...args: never[]) => unknown;
type SlotStyles = Exclude<NonNullable<ModalProps['styles']>, AnyFunction>;
type SlotClassNames = Exclude<
    NonNullable<ModalProps['classNames']>,
    AnyFunction
>;

export interface UiModalProps extends PropsWithChildren<ModalProps> {
    /**
     * - default：antd 默认外观（标题、内边距），供完全自定外观的弹窗做起点；
     * - sectioned：标准弹窗的三段式——页头（标题 + 关闭）、正文、底栏（`ModalFooter`，
     *   左侧提示、右侧按钮），段与段之间只留白、不画分隔线，左右与底部统一留白；
     *   底栏写在正文末尾。正文自带滚动区时通过 `styles.body.padding` 置 0，由滚动内容与
     *   底栏各自留白；
     * - bare：去掉容器与正文内边距、裁掉溢出，内容自带页头（`ModalHeader`）、页脚与分区；
     * - panel：bare 之外再加带模糊的遮罩，正文纵向铺满，高度取 `panelHeight`，默认随窗口
     *   高度收缩。
     *
     * sectioned、bare、panel 的面板都带 1px 浅描边，关闭按钮用正文色。
     */
    readonly chrome?: 'default' | 'sectioned' | 'bare' | 'panel';
    /** panel 外观的面板高度（CSS 长度）。 */
    readonly panelHeight?: string;
    /** 标题只供 aria-labelledby 使用，视觉上隐藏（可见标题由内容自绘）。 */
    readonly titleHidden?: boolean;
}

const VIEWPORT_BOUNDED_HEIGHT = 'calc(100dvh - 48px)';

/**
 * sectioned、bare、panel 共用的面板：1px 浅描边（阴影、圆角、遮罩来自主题），不留内边距、
 * 裁掉溢出；antd 关闭按钮默认是弱化色，这里与自绘页头的关闭按钮一样用正文色。
 */
const SURFACE: SlotStyles = {
    container: {
        border: '1px solid var(--border)',
        padding: 0,
        overflow: 'hidden',
    },
    close: { color: 'var(--foreground)' },
};

function chromeStyles(
    chrome: UiModalProps['chrome'],
    panelHeight: string | undefined
): SlotStyles {
    if (chrome === 'sectioned') {
        return mergeSlots(SURFACE, {
            header: {
                display: 'flex',
                minHeight: 64,
                alignItems: 'center',
                margin: 0,
                // 右侧给关闭按钮留位，长标题不压到按钮下面。
                padding: '0 64px 0 24px',
            },
            // 与 PanelHeader 自绘页头的标题同一字号字重，各类弹窗标题一致。
            title: {
                fontSize: 'var(--font-size-lg)',
                fontWeight: 'var(--font-weight-semibold)',
                lineHeight: '24px',
            },
            // 关闭图标的右缘与正文右缘（24px）对齐。
            close: { top: 14, insetInlineEnd: 14 },
            body: { padding: '0 24px 20px' },
        });
    }
    if (chrome === 'bare') {
        return mergeSlots(SURFACE, { body: { padding: 0 } });
    }
    if (chrome === 'panel') {
        const height = panelHeight ?? VIEWPORT_BOUNDED_HEIGHT;
        return mergeSlots(SURFACE, {
            mask: {
                backdropFilter: 'blur(5px)',
                WebkitBackdropFilter: 'blur(5px)',
            },
            wrapper: { overflow: 'hidden' },
            container: {
                display: 'flex',
                height,
                maxHeight: height,
                flexDirection: 'column',
                background: 'var(--card)',
            },
            body: {
                display: 'flex',
                minHeight: 0,
                flex: '1 1 auto',
                flexDirection: 'column',
                overflow: 'hidden',
                padding: 0,
            },
        });
    }
    return {};
}

/** 按语义插槽合并：调用方给的同名键覆盖预设。 */
function mergeSlots(
    preset: SlotStyles,
    own: SlotStyles | undefined
): SlotStyles {
    if (!own) return preset;
    const merged: Record<string, CSSProperties | undefined> = { ...preset };
    for (const [slot, value] of Object.entries(own)) {
        merged[slot] = { ...merged[slot], ...value };
    }
    return merged as SlotStyles;
}

/** 关闭按钮统一用 icons 包的 X 图标；调用方给的 closable 对象（aria-label、disabled 等）照常生效。 */
function withCloseIcon(
    closable: ModalProps['closable']
): ModalProps['closable'] {
    if (closable === false) return false;
    return {
        closeIcon: <XIcon />,
        ...(typeof closable === 'object' ? closable : {}),
    };
}

/** 预设类名：面板退出窗口拖拽区（与调用方的 container 类名合并）；隐藏标题时页头只留给读屏。 */
function withPresetClassNames(
    own: SlotClassNames | undefined,
    titleHidden: boolean
): SlotClassNames {
    return {
        ...own,
        container: clsx(classes.container, own?.container),
        body: clsx(classes.body, own?.body),
        ...(titleHidden ? { header: 'sr-only' } : {}),
    };
}

/**
 * 收口的不变量：
 * - `footer={null}`：底部动作一律由业务自绘，不用 antd 内置确定/取消按钮；
 * - `centered`：桌面窗口内垂直居中，避免弹窗贴顶；
 * - `destroyOnHidden`：关闭即卸载，防止隐藏内容继续持有 DOM 与订阅；
 * - 关闭按钮用 icons 包的 X 图标，与自绘页头里的关闭按钮一致；
 * - 面板退出 Electron 窗口拖拽区，盖在页头上时按钮照常可点（见 modal.module.css）。
 *
 * 调用方显式传入同名 prop 即可覆盖，宽度一类的尺寸决策留在业务侧；
 * 内边距、面板外框这类重复出现的外观收成 `chrome`，不再在调用点手写 styles。
 */
export function Modal({
    footer = null,
    centered = true,
    destroyOnHidden = true,
    chrome = 'default',
    panelHeight,
    titleHidden = false,
    closable,
    styles,
    classNames,
    ...props
}: UiModalProps): React.JSX.Element {
    const preset = chromeStyles(chrome, panelHeight);
    const mergedStyles =
        typeof styles === 'function'
            ? (info: Parameters<typeof styles>[0]) =>
                  mergeSlots(preset, styles(info) as SlotStyles)
            : mergeSlots(preset, styles);
    const mergedClassNames: ModalProps['classNames'] =
        typeof classNames === 'function'
            ? info =>
                  withPresetClassNames(
                      classNames(info) as SlotClassNames,
                      titleHidden
                  )
            : withPresetClassNames(classNames, titleHidden);
    return (
        <AntdModal
            footer={footer}
            centered={centered}
            destroyOnHidden={destroyOnHidden}
            closable={withCloseIcon(closable)}
            styles={mergedStyles}
            classNames={mergedClassNames}
            {...props}
        />
    );
}

/**
 * bare / panel 外观的自绘页头：与 sectioned 页头同高、同一左边距，不画分隔线；右侧留 16px，
 * 让 sm 图标按钮（关闭）的图标右缘与正文右缘（24px）对齐。
 */
export function ModalHeader({
    className,
    ...props
}: Omit<PanelHeaderProps, 'divider' | 'size'>): React.JSX.Element {
    return (
        <PanelHeader {...props} className={clsx(classes.header, className)} />
    );
}

export interface ModalFooterProps {
    /** 左侧的提示文案（弱化色）；按钮始终靠右。 */
    readonly hint?: ReactNode;
    /** 正文内边距置 0 的滚动布局用它给底栏补上左右与底部留白。 */
    readonly className?: string;
}

/** sectioned 外观的底栏：与正文之间只留白不画线，提示靠左、按钮靠右，写在正文末尾。 */
export function ModalFooter({
    hint,
    className,
    children,
}: PropsWithChildren<ModalFooterProps>): React.JSX.Element {
    return (
        <div className={clsx(classes.footer, className)}>
            {hint ? <div className={classes.hint}>{hint}</div> : null}
            <div className={classes.actions}>{children}</div>
        </div>
    );
}
