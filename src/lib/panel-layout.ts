import { useCallback, useEffect, useMemo } from 'react';
import {
    RESIZE_LOCK_CLASS_NAME,
    useResizableWidth,
    type ResizableWidth,
    type ResizableWidthBounds,
} from '@inkstone/ui';

/**
 * 两侧面板的拖拽调宽。
 *
 * 设计约束：
 * - 宽度默认值、拖拽区间、键盘步进、中间列最小宽度全部以 Layout token 的形式写在
 *   `styles/app-layout.css`，这里只负责把 CSS 变量解析成像素并按视口夹紧，
 *   避免在 JS 里另起一套与 CSS 脱节的裸数值。
 * - 交互复用 `@inkstone/ui` 的 `useResizableWidth` + `ResizeHandle`（pointer capture、
 *   方向键 / Home / End、双击复位、拖拽期锁定光标），不自造分隔条。
 * - 拖拽过程中只写 :root 的 CSS 变量，不触发 React 渲染；松手才提交到 state 并落盘。
 */

const STORAGE_KEY = 'inkstone-math-panel-widths-v1';

/**
 * 响应式断点：宽度不足时右栏隐藏、左栏收成轨道。
 *
 * 这里也参与拖拽上限的计算——夹紧要按「这块面板现在占多宽」来算，而 React state
 * 比窗口尺寸晚一帧更新；只用 state 判断会让窗口临时缩小时把面板误压到最小宽度。
 */
export const LAYOUT_BREAKPOINTS = {
    /** 低于此宽度左栏自动收成 64px 轨道。 */
    sidebarCollapse: 960,
    /** 低于此宽度右栏自动隐藏。 */
    workspaceHide: 1180,
} as const;

const SIDEBAR_WIDTH_PROPERTY = '--app-sidebar-width';
const WORKSPACE_WIDTH_PROPERTY = '--app-workspace-width';

interface PanelMetrics {
    readonly min: number;
    readonly max: number;
    readonly defaultWidth: number;
}

interface PanelMetricsSet {
    readonly sidebar: PanelMetrics;
    readonly workspace: PanelMetrics;
    readonly sidebarRail: number;
    readonly chatMin: number;
    readonly step: number;
    readonly coarseStep: number;
}

let cachedMetrics: PanelMetricsSet | null = null;

/** 把 CSS 变量解析成像素：`calc()` 组合出来的 Token 只有落到实际布局上才有确定值。 */
function readPx(property: string): number {
    const probe = document.createElement('div');
    probe.style.position = 'absolute';
    probe.style.visibility = 'hidden';
    probe.style.pointerEvents = 'none';
    probe.style.width = `var(${property})`;
    document.body.appendChild(probe);
    const width = probe.getBoundingClientRect().width;
    probe.remove();
    return width;
}

function readMetrics(): PanelMetricsSet {
    if (cachedMetrics) return cachedMetrics;
    cachedMetrics = {
        sidebar: {
            min: readPx('--app-sidebar-width-min'),
            max: readPx('--app-sidebar-width-max'),
            defaultWidth: readPx('--app-sidebar-width-default'),
        },
        workspace: {
            min: readPx('--app-workspace-width-min'),
            max: readPx('--app-workspace-width-max'),
            defaultWidth: readPx('--app-workspace-width-default'),
        },
        sidebarRail: readPx('--app-sidebar-rail-width'),
        chatMin: readPx('--app-chat-min-width'),
        step: readPx('--app-panel-resize-step'),
        coarseStep: readPx('--app-panel-resize-step-coarse'),
    };
    return cachedMetrics;
}

/** 当前生效宽度：拖拽后 hook 会以内联变量写回 :root，没有内联值时才回落到默认值。 */
function currentPx(property: string, fallback: number): number {
    const inline = document.documentElement.style.getPropertyValue(property).trim();
    const value = Number.parseFloat(inline);
    return Number.isFinite(value) ? value : fallback;
}

interface StoredWidths {
    readonly sidebar?: number;
    readonly workspace?: number;
}

function readStored(): StoredWidths {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return {};
        const parsed = JSON.parse(raw) as StoredWidths;
        return {
            sidebar: typeof parsed.sidebar === 'number' ? parsed.sidebar : undefined,
            workspace: typeof parsed.workspace === 'number' ? parsed.workspace : undefined,
        };
    } catch {
        return {};
    }
}

function writeStored(patch: StoredWidths): void {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...readStored(), ...patch }));
    } catch {
        /* 隐私模式下忽略写入失败 */
    }
}

export interface PanelLayoutOptions {
    readonly sidebarCollapsed: boolean;
    readonly workspaceOpen: boolean;
}

export interface PanelLayout {
    readonly sidebar: ResizableWidth;
    readonly workspace: ResizableWidth;
}

export function usePanelLayout({ sidebarCollapsed, workspaceOpen }: PanelLayoutOptions): PanelLayout {
    const metrics = useMemo(readMetrics, []);
    const stored = useMemo(readStored, []);

    // 侧栏上限还要受「中间列 + 右侧面板」占用影响：窗口越窄，可拖宽的上限越低。
    const sidebarBounds = useCallback((): ResizableWidthBounds => {
        const workspaceVisible = workspaceOpen && window.innerWidth >= LAYOUT_BREAKPOINTS.workspaceHide;
        const workspaceWidth = workspaceVisible
            ? currentPx(WORKSPACE_WIDTH_PROPERTY, metrics.workspace.defaultWidth)
            : 0;
        const limit = window.innerWidth - metrics.chatMin - workspaceWidth;
        return {
            min: metrics.sidebar.min,
            max: Math.max(metrics.sidebar.min, Math.min(metrics.sidebar.max, limit)),
        };
    }, [metrics, workspaceOpen]);

    const workspaceBounds = useCallback((): ResizableWidthBounds => {
        const collapsed = sidebarCollapsed || window.innerWidth < LAYOUT_BREAKPOINTS.sidebarCollapse;
        const sidebarWidth = collapsed
            ? metrics.sidebarRail
            : currentPx(SIDEBAR_WIDTH_PROPERTY, metrics.sidebar.defaultWidth);
        const limit = window.innerWidth - metrics.chatMin - sidebarWidth;
        return {
            min: metrics.workspace.min,
            max: Math.max(metrics.workspace.min, Math.min(metrics.workspace.max, limit)),
        };
    }, [metrics, sidebarCollapsed]);

    const sidebar = useResizableWidth({
        widthProperty: SIDEBAR_WIDTH_PROPERTY,
        edge: 'right',
        getBounds: sidebarBounds,
        keyboardStep: metrics.step,
        shiftKeyboardStep: metrics.coarseStep,
        homeEndKeys: true,
        // 始终给出初值：手柄一上屏就带 aria-valuenow，读屏能读出当前宽度。
        initialWidth: stored.sidebar ?? metrics.sidebar.defaultWidth,
        resetWidth: metrics.sidebar.defaultWidth,
        measureWidth: () => metrics.sidebar.defaultWidth,
        resizingClassName: RESIZE_LOCK_CLASS_NAME,
        resizingClassTarget: 'body',
        pointerEnabled: !sidebarCollapsed,
        clampOnWindowResize: true,
    });

    const workspace = useResizableWidth({
        widthProperty: WORKSPACE_WIDTH_PROPERTY,
        edge: 'left',
        getBounds: workspaceBounds,
        keyboardStep: metrics.step,
        shiftKeyboardStep: metrics.coarseStep,
        homeEndKeys: true,
        initialWidth: stored.workspace ?? metrics.workspace.defaultWidth,
        resetWidth: metrics.workspace.defaultWidth,
        measureWidth: () => metrics.workspace.defaultWidth,
        resizingClassName: RESIZE_LOCK_CLASS_NAME,
        resizingClassTarget: 'body',
        pointerEnabled: workspaceOpen,
        clampOnWindowResize: true,
    });

    const sidebarWidth = sidebar.width;
    const workspaceWidth = workspace.width;

    useEffect(() => {
        if (sidebarWidth !== undefined) writeStored({ sidebar: sidebarWidth });
    }, [sidebarWidth]);

    useEffect(() => {
        if (workspaceWidth !== undefined) writeStored({ workspace: workspaceWidth });
    }, [workspaceWidth]);

    return { sidebar, workspace };
}
