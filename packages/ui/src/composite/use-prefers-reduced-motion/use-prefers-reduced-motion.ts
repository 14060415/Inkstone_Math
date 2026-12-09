import { useSyncExternalStore } from 'react';

const QUERY = '(prefers-reduced-motion: reduce)';

function mediaQuery(): MediaQueryList | undefined {
    return typeof window !== 'undefined' &&
        typeof window.matchMedia === 'function'
        ? window.matchMedia(QUERY)
        : undefined;
}

function subscribe(onChange: () => void): () => void {
    const query = mediaQuery();
    if (!query) return () => undefined;
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
}

const snapshot = (): boolean => mediaQuery()?.matches ?? false;

/**
 * 系统「减弱动态效果」偏好，随系统设置实时更新。只给需要在 JS 里决定动效
 * （跳过入场编排、缩短计时）的组件使用；纯 CSS 动画直接写 `@media (prefers-reduced-motion)`。
 */
export function usePrefersReducedMotion(): boolean {
    return useSyncExternalStore(subscribe, snapshot, () => false);
}
