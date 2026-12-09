import type React from 'react';
import {
    useCallback,
    useEffect,
    useLayoutEffect,
    useRef,
    useState,
} from 'react';

/**
 * 面板宽度拖拽的共享实现：一个 `role="separator"` 手柄，支持指针拖拽（pointer
 * capture）、键盘步进、双击复位，并把夹紧后的宽度写到 `:root` 的 CSS 变量上。
 *
 * 宽度必须落在 `:root` 变量上而不是面板自身：多个组件（主内容区、标题栏、面板）
 * 都按这个变量排布，所以这里不用 antd Splitter（它要求独占容器，且拖拽条不可
 * 聚焦、没有键盘调整）。
 *
 * 拖拽过程只写 DOM（CSS 变量 + 手柄的 aria-valuenow），不触发 React 渲染；
 * 松手、键盘、双击、窗口 resize 等离散动作才提交到 state。
 */

export interface ResizableWidthBounds {
    readonly min: number;
    readonly max: number;
}

export interface UseResizableWidthOptions {
    /** 写在 `document.documentElement` 上的 CSS 自定义属性名，如 `--panel-width`。 */
    readonly widthProperty: string;
    /** 当前允许的宽度区间；每次夹紧与渲染时都会重新读取，可依赖窗口或容器尺寸。 */
    readonly getBounds: () => ResizableWidthBounds;
    /**
     * 手柄位于面板的哪条边。`right`：面板在手柄左侧，向右拖 / ArrowRight 变宽；
     * `left`：面板在手柄右侧，向左拖 / ArrowLeft 变宽。
     */
    readonly edge: 'left' | 'right';
    /**
     * `delta`（默认）：宽度 = 起始宽度 ± 指针位移。
     * `absolute`：宽度 = 指针 clientX，仅用于贴着视口左边缘、`edge: 'right'` 的面板。
     */
    readonly dragMode?: 'delta' | 'absolute';
    /** 方向键每次调整的像素。 */
    readonly keyboardStep: number;
    /** 按住 Shift 时方向键的步长；不传则 Shift 不改变步长。 */
    readonly shiftKeyboardStep?: number;
    /** 是否支持 Home / End 跳到最小 / 最大宽度。 */
    readonly homeEndKeys?: boolean;
    /** 挂载时立即应用（写入 CSS 变量）的宽度；不传则直到首次交互才写变量。 */
    readonly initialWidth?: number;
    /** 双击手柄复位到的宽度；不传则不响应双击。 */
    readonly resetWidth?: number;
    /** 还没有自定义宽度时的测量回退（如面板实际宽度），返回值会被夹紧。 */
    readonly measureWidth?: () => number;
    /** 拖拽期间加在 `resizingClassTarget` 上的类名（用于光标、禁选等全局样式）。 */
    readonly resizingClassName: string;
    /** 拖拽类名加在 `<html>`（默认）还是 `<body>` 上。 */
    readonly resizingClassTarget?: 'root' | 'body';
    /** 为 false 时忽略新的指针拖拽（面板收起等）；键盘、双击不受影响。 */
    readonly pointerEnabled?: boolean;
    /** 为 true 时监听窗口 resize，把已有的自定义宽度重新夹紧到新区间。 */
    readonly clampOnWindowResize?: boolean;
}

export interface ResizeHandleProps {
    readonly ref: React.RefObject<HTMLDivElement | null>;
    readonly role: 'separator';
    readonly 'aria-orientation': 'vertical';
    readonly 'aria-valuemin': number;
    readonly 'aria-valuemax': number;
    readonly 'aria-valuenow': number | undefined;
    readonly onPointerDown: (event: React.PointerEvent<HTMLDivElement>) => void;
    readonly onPointerMove: (event: React.PointerEvent<HTMLDivElement>) => void;
    readonly onPointerUp: (event: React.PointerEvent<HTMLDivElement>) => void;
    readonly onPointerCancel: (
        event: React.PointerEvent<HTMLDivElement>
    ) => void;
    readonly onKeyDown: (event: React.KeyboardEvent<HTMLDivElement>) => void;
    readonly onDoubleClick?: () => void;
}

export interface ResizableWidth {
    /** 最近一次提交到 state 的宽度；未交互且无 initialWidth 时为 undefined。 */
    readonly width: number | undefined;
    /** 渲染时读取的宽度区间。 */
    readonly bounds: ResizableWidthBounds;
    /** 展开到分隔条 `<div>` 上；className、aria-label、tabIndex 等由调用方补。 */
    readonly handleProps: ResizeHandleProps;
    /** 结束进行中的拖拽（面板关闭/收起时调用），提交拖拽宽度并移除拖拽类名。 */
    readonly finish: () => void;
    /** 把当前宽度（自定义或测量回退）同步到 state，不写 CSS 变量。 */
    readonly sync: () => void;
}

interface ResizeSession {
    readonly pointerId: number;
    readonly startX: number;
    readonly startWidth: number;
    currentWidth: number;
}

function clampWidth(bounds: ResizableWidthBounds, width: number): number {
    return Math.round(Math.min(bounds.max, Math.max(bounds.min, width)));
}

function resizingClassElement(
    target: 'root' | 'body' | undefined
): HTMLElement {
    return target === 'body' ? document.body : document.documentElement;
}

export function useResizableWidth(
    options: UseResizableWidthOptions
): ResizableWidth {
    const optionsRef = useRef(options);
    useLayoutEffect(() => {
        optionsRef.current = options;
    });
    const handleRef = useRef<HTMLDivElement>(null);
    const widthRef = useRef<number | undefined>(undefined);
    const previousInlineWidthRef = useRef<string | undefined>(undefined);
    const sessionRef = useRef<ResizeSession | undefined>(undefined);
    const [width, setWidth] = useState<number | undefined>(
        options.initialWidth
    );
    // 只用来在区间变化（如窗口缩小）但宽度未变时触发重渲染，刷新 aria-valuemax。
    const [, setBoundsSnapshot] = useState(() => options.getBounds().max);

    /** 夹紧并写 DOM（CSS 变量 + aria-valuenow），不触发渲染。 */
    const write = useCallback((nextWidth: number): number => {
        const { widthProperty, getBounds } = optionsRef.current;
        const clamped = clampWidth(getBounds(), nextWidth);
        const rootStyle = document.documentElement.style;
        if (previousInlineWidthRef.current === undefined) {
            previousInlineWidthRef.current =
                rootStyle.getPropertyValue(widthProperty);
        }
        widthRef.current = clamped;
        rootStyle.setProperty(widthProperty, `${clamped}px`);
        handleRef.current?.setAttribute('aria-valuenow', String(clamped));
        return clamped;
    }, []);

    const commit = useCallback((nextWidth: number): void => {
        setWidth(nextWidth);
        setBoundsSnapshot(optionsRef.current.getBounds().max);
    }, []);

    const apply = useCallback(
        (nextWidth: number): void => commit(write(nextWidth)),
        [commit, write]
    );

    const readWidth = useCallback((): number => {
        const current = widthRef.current;
        if (current !== undefined) return current;
        const { getBounds, measureWidth, initialWidth } = optionsRef.current;
        const bounds = getBounds();
        return clampWidth(
            bounds,
            measureWidth?.() ?? initialWidth ?? bounds.min
        );
    }, []);

    const finish = useCallback((): void => {
        const session = sessionRef.current;
        sessionRef.current = undefined;
        const { resizingClassName, resizingClassTarget } = optionsRef.current;
        resizingClassElement(resizingClassTarget).classList.remove(
            resizingClassName
        );
        if (session) commit(session.currentWidth);
    }, [commit]);

    const sync = useCallback(
        (): void => commit(readWidth()),
        [commit, readWidth]
    );

    // 只在挂载时应用一次 initialWidth；之后的宽度由交互决定（apply 引用稳定）。
    useLayoutEffect(() => {
        const mountWidth = optionsRef.current.initialWidth;
        if (mountWidth !== undefined) apply(mountWidth);
    }, [apply]);

    const clampOnWindowResize = options.clampOnWindowResize ?? false;
    useEffect(() => {
        if (!clampOnWindowResize) return;
        const clampCurrentWidth = (): void => {
            const current = widthRef.current;
            if (current === undefined) return;
            apply(current);
        };
        window.addEventListener('resize', clampCurrentWidth);
        return () => window.removeEventListener('resize', clampCurrentWidth);
    }, [apply, clampOnWindowResize]);

    useLayoutEffect(
        () => () => {
            sessionRef.current = undefined;
            const { widthProperty, resizingClassName, resizingClassTarget } =
                optionsRef.current;
            resizingClassElement(resizingClassTarget).classList.remove(
                resizingClassName
            );
            const previousWidth = previousInlineWidthRef.current;
            if (previousWidth === undefined) return;
            const rootStyle = document.documentElement.style;
            if (previousWidth) {
                rootStyle.setProperty(widthProperty, previousWidth);
            } else {
                rootStyle.removeProperty(widthProperty);
            }
        },
        []
    );

    const onPointerDown = useCallback(
        (event: React.PointerEvent<HTMLDivElement>): void => {
            const {
                pointerEnabled = true,
                resizingClassName,
                resizingClassTarget,
            } = optionsRef.current;
            if (event.button !== 0 || !pointerEnabled) return;
            event.preventDefault();
            const startWidth = readWidth();
            sessionRef.current = {
                pointerId: event.pointerId,
                startX: event.clientX,
                startWidth,
                currentWidth: startWidth,
            };
            commit(startWidth);
            resizingClassElement(resizingClassTarget).classList.add(
                resizingClassName
            );
            event.currentTarget.setPointerCapture?.(event.pointerId);
        },
        [commit, readWidth]
    );

    const onPointerMove = useCallback(
        (event: React.PointerEvent<HTMLDivElement>): void => {
            const session = sessionRef.current;
            if (!session || session.pointerId !== event.pointerId) return;
            const { edge, dragMode = 'delta' } = optionsRef.current;
            const delta = event.clientX - session.startX;
            const nextWidth =
                dragMode === 'absolute'
                    ? event.clientX
                    : session.startWidth + (edge === 'right' ? delta : -delta);
            session.currentWidth = write(nextWidth);
            event.preventDefault();
        },
        [write]
    );

    const onPointerEnd = useCallback(
        (event: React.PointerEvent<HTMLDivElement>): void => {
            const session = sessionRef.current;
            if (!session || session.pointerId !== event.pointerId) return;
            if (event.currentTarget.hasPointerCapture?.(event.pointerId)) {
                event.currentTarget.releasePointerCapture?.(event.pointerId);
            }
            finish();
        },
        [finish]
    );

    const onKeyDown = useCallback(
        (event: React.KeyboardEvent<HTMLDivElement>): void => {
            const {
                edge,
                keyboardStep,
                shiftKeyboardStep,
                homeEndKeys = false,
                getBounds,
            } = optionsRef.current;
            let nextWidth: number;
            if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
                const grows =
                    (event.key === 'ArrowRight') === (edge === 'right');
                const step =
                    event.shiftKey && shiftKeyboardStep !== undefined
                        ? shiftKeyboardStep
                        : keyboardStep;
                nextWidth = readWidth() + (grows ? step : -step);
            } else if (homeEndKeys && event.key === 'Home') {
                nextWidth = getBounds().min;
            } else if (homeEndKeys && event.key === 'End') {
                nextWidth = getBounds().max;
            } else {
                return;
            }
            event.preventDefault();
            apply(nextWidth);
        },
        [apply, readWidth]
    );

    const resetWidth = options.resetWidth;
    const onDoubleClick = useCallback((): void => {
        const target = optionsRef.current.resetWidth;
        if (target !== undefined) apply(target);
    }, [apply]);

    const bounds = options.getBounds();
    return {
        width,
        bounds,
        finish,
        sync,
        handleProps: {
            ref: handleRef,
            role: 'separator',
            'aria-orientation': 'vertical',
            'aria-valuemin': bounds.min,
            'aria-valuemax': bounds.max,
            'aria-valuenow': width,
            onPointerDown,
            onPointerMove,
            onPointerUp: onPointerEnd,
            onPointerCancel: onPointerEnd,
            onKeyDown,
            ...(resetWidth !== undefined ? { onDoubleClick } : {}),
        },
    };
}
