import React, {
    createContext,
    useContext,
    type ComponentPropsWithRef,
    type CSSProperties,
    type ReactNode,
} from 'react';
import { CSPProvider } from '@base-ui/react/csp-provider';
import { ScrollArea as BaseScrollArea } from '@base-ui/react/scroll-area';
import clsx from 'clsx';
import styles from './scroll-area.module.css';

/**
 * ScrollArea 外框上的稳定类名。测试或宿主需要定位滚动区外框时引用这个常量，不要手写字面量。
 */
export const SCROLL_AREA_CLASS_NAME = 'app-scroll-area';

/** 哪个方向可滚动：决定视口的 overflow 与渲染哪条滚动条；`none` 时视口不裁切也不滚动。 */
export type ScrollAreaOrientation = 'both' | 'vertical' | 'horizontal' | 'none';
/** thumb 何时可见：`hover` 为悬停滚动区或正在滚动时；`always` 为有溢出就常显。 */
export type ScrollAreaThumb = 'hover' | 'always';
type ScrollAreaContentTag = 'div' | 'ol' | 'ul' | 'pre' | 'form' | 'section';

// Base UI 视口默认内联 `overflow: scroll`（双向）；按方向收窄，与原生 overflow-x/overflow-y 一一对应。
const VIEWPORT_OVERFLOW: Readonly<
    Record<ScrollAreaOrientation, CSSProperties | undefined>
> = {
    both: undefined,
    vertical: { overflow: undefined, overflowX: 'hidden', overflowY: 'scroll' },
    horizontal: {
        overflow: undefined,
        overflowX: 'scroll',
        overflowY: 'hidden',
    },
    none: { overflow: 'visible' },
};

const OrientationContext = createContext<ScrollAreaOrientation>('both');

export interface ScrollAreaRootProps extends Omit<
    ComponentPropsWithRef<'div'>,
    'children'
> {
    readonly orientation?: ScrollAreaOrientation;
    readonly thumb?: ScrollAreaThumb;
    readonly children?: ReactNode;
}

/**
 * 外框：参与父布局（flex/grid 子项、尺寸、边框、背景），滚动条叠在它的右缘与底缘。
 * 原生滚动条被隐藏，thumb 悬浮在内容上方，不占内容宽度。
 */
export function ScrollAreaRoot({
    orientation = 'both',
    thumb = 'hover',
    className,
    style,
    children,
    ...props
}: ScrollAreaRootProps): React.JSX.Element {
    return (
        <OrientationContext.Provider value={orientation}>
            {/* 隐藏原生滚动条的规则写在 .viewport 上，不让 Base UI 运行时往页面注入 <style>。 */}
            <CSPProvider disableStyleElements>
                <BaseScrollArea.Root
                    {...props}
                    className={clsx(
                        SCROLL_AREA_CLASS_NAME,
                        styles.root,
                        className
                    )}
                    // Base UI 内联的 position: relative 会压过调用方类名（如 position: fixed），
                    // 改由 .root 以零特异性提供。
                    style={{ position: undefined, ...style }}
                    data-thumb={thumb}
                >
                    {children}
                    {orientation === 'both' || orientation === 'vertical' ? (
                        <Scrollbar orientation="vertical" />
                    ) : null}
                    {orientation === 'both' || orientation === 'horizontal' ? (
                        <Scrollbar orientation="horizontal" />
                    ) : null}
                </BaseScrollArea.Root>
            </CSPProvider>
        </OrientationContext.Provider>
    );
}

function Scrollbar({
    orientation,
}: {
    readonly orientation: 'vertical' | 'horizontal';
}): React.JSX.Element {
    return (
        <BaseScrollArea.Scrollbar
            orientation={orientation}
            className={styles.scrollbar}
        >
            <BaseScrollArea.Thumb className={styles.thumb} />
        </BaseScrollArea.Scrollbar>
    );
}

export type ScrollAreaViewportProps = Omit<
    ComponentPropsWithRef<'div'>,
    'children'
> &
    Pick<ComponentPropsWithRef<typeof BaseScrollArea.Viewport>, 'render'> & {
        readonly children?: ReactNode;
        /** 内容被视口边缘裁切的一侧渐隐（仅在该侧还有可滚动内容时出现），提示还能继续滚动。 */
        readonly fade?: boolean;
    };

/**
 * 滚动容器：读写 scrollTop、scrollTo、scrollIntoView、onScroll / onWheel 都针对它；
 * 有溢出时 Base UI 让它进入 Tab 顺序（可键盘滚动），调用方显式传 `tabIndex` 时以调用方为准。
 */
export function ScrollAreaViewport({
    className,
    style,
    tabIndex,
    fade = false,
    ...props
}: ScrollAreaViewportProps): React.JSX.Element {
    const orientation = useContext(OrientationContext);
    return (
        <BaseScrollArea.Viewport
            {...props}
            {...(tabIndex !== undefined || orientation === 'none'
                ? { tabIndex }
                : null)}
            data-fade={fade ? orientation : undefined}
            className={clsx(styles.viewport, className)}
            style={{ ...VIEWPORT_OVERFLOW[orientation], ...style }}
        />
    );
}

export type ScrollAreaContentProps = Omit<
    ComponentPropsWithRef<'div'>,
    'children'
> & {
    /** 内容元素的标签：列表用 ol/ul、代码用 pre、表单用 form，子元素直接挂在它下面。 */
    readonly as?: ScrollAreaContentTag;
    readonly children?: ReactNode;
};

/** 内容元素：内部排版（display、gap、padding）写在它的类名上。 */
export function ScrollAreaContent({
    as = 'div',
    role,
    style,
    ...props
}: ScrollAreaContentProps): React.JSX.Element {
    return (
        <BaseScrollArea.Content
            {...props}
            // Base UI 默认 role="presentation"，会抹掉 ol 的列表语义、form 的表单语义；交还给标签本身。
            role={role}
            render={as === 'div' ? undefined : React.createElement(as)}
            // Base UI 默认 min-width: fit-content，会让省略号截断的长文本撑宽内容、变成横向滚动；
            // 改回与原生 overflow: auto 相同的宽度规则，横向溢出仍由视口滚动。
            style={{ minWidth: 0, ...style }}
        />
    );
}

export interface ScrollAreaProps extends Omit<
    ScrollAreaViewportProps,
    'className' | 'style' | 'hidden'
> {
    /** 内容元素的标签（见 ScrollAreaContent）。 */
    readonly as?: ScrollAreaContentTag;
    /** 外框类名：参与父布局的尺寸、边框、背景。 */
    readonly className?: string;
    readonly style?: CSSProperties;
    readonly hidden?: boolean;
    /** 视口（滚动容器）与内容元素的类名。 */
    readonly classNames?: {
        readonly viewport?: string;
        readonly content?: string;
    };
    readonly orientation?: ScrollAreaOrientation;
    readonly thumb?: ScrollAreaThumb;
}

/**
 * 悬浮滚动条的滚动区（基于 Base UI ScrollArea），三层结构：
 * - 外框：`className` / `style` / `hidden`；
 * - 视口（滚动容器）：`ref`、事件、`role` / `aria-*`、`id`、`data-*` 等其余属性；
 * - 内容元素：`as` 与 `classNames.content`。
 *
 * 属性需要落到别的层（如内容元素上的 contentEditable、外框上的 data-*）时，
 * 改用 `ScrollAreaRoot` + `ScrollAreaViewport` + `ScrollAreaContent` 组合。
 */
export function ScrollArea({
    as,
    className,
    style,
    hidden,
    classNames,
    orientation,
    thumb,
    children,
    ...viewportProps
}: ScrollAreaProps): React.JSX.Element {
    return (
        <ScrollAreaRoot
            className={className}
            style={style}
            hidden={hidden}
            orientation={orientation}
            thumb={thumb}
        >
            <ScrollAreaViewport
                {...viewportProps}
                className={classNames?.viewport}
            >
                <ScrollAreaContent as={as} className={classNames?.content}>
                    {children}
                </ScrollAreaContent>
            </ScrollAreaViewport>
        </ScrollAreaRoot>
    );
}
