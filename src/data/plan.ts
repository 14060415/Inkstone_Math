/**
 * 首页方案切换：原型评审用，不进入会话数据。
 *
 * 方案一是当前交付形态：Agent 三选一放在输入框工具栏里，首页用副标题交代能力范围。
 * 方案二把三个 Agent 收敛成「模式」：胶囊 toggle 提到大标题下，输入区不再切 Agent，
 * 侧栏改按模式与任务状态表达。两套方案共用同一份数据与会话状态机。
 */
export type PlanId = 'one' | 'two';

export interface PlanOption {
    readonly id: PlanId;
    readonly label: string;
}

export const PLANS: readonly PlanOption[] = [
    { id: 'one', label: '方案一' },
    { id: 'two', label: '方案二' },
];

const STORAGE_KEY = 'inkstone-math-plan-v1';

/** 当前交付形态收敛为方案二，不再对外暴露方案一或方案切换。 */
export function loadPlan(): PlanId {
    return 'two';
}

export function savePlan(plan: PlanId): void {
    try {
        localStorage.setItem(STORAGE_KEY, plan);
    } catch {
        /* 隐私模式下忽略写入失败 */
    }
}
