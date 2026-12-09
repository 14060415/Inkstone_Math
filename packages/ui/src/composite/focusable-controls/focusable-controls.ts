/** 容器内可接收 Tab 焦点的控件，按 DOM 顺序；供焦点循环与跨 iframe 焦点桥共用。 */
const FOCUSABLE_SELECTOR =
    'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), iframe, [tabindex]:not([tabindex="-1"])';

export function focusableControls(root: ParentNode | null): HTMLElement[] {
    return root
        ? Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR))
        : [];
}
