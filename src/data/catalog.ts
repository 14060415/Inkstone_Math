import type { AgentId } from './types';

/** PRD §3：三个 Harness。默认 VeryMath。 */
export interface AgentOption {
    readonly id: AgentId;
    readonly name: string;
    readonly shortName: string;
    readonly tagline: string;
    readonly caps: readonly string[];
    readonly layer: string;
    /** 下拉选项第二行的使用场景说明：一句话说清「什么时候选它」，13px 灰字。 */
    readonly scenario: string;
    readonly note: string;
    /** 介绍卡片标题（与产品对外展示口径一致）。 */
    readonly introTitle: string;
    /** 介绍卡片正文（上图下文浮层中使用）。 */
    readonly introDescription: string;
}

export const AGENTS: readonly AgentOption[] = [
    {
        id: 'verymath',
        name: 'VeryMath',
        shortName: 'VeryMath',
        tagline: '编排 · 广度｜论文阅读到形式化的全流程闭环',
        caps: ['全流程闭环', '模型无关', 'Skill 装备库'],
        layer: '编排层 · 广度',
        scenario: '读论文、做计算、写成文',
        note: '模型无关，可接任意大模型 API / coding agent；29 个科研 Skill 组成 Frame → Work → Verify 闭环。',
        introTitle: '非常数学 VeryMath',
        introDescription:
            '联合华东师范大学数学科学学院和数学与工程应用教育部重点实验室打造，与 AI 一起推进数学研究，覆盖论文阅读、数学计算、建模、形式化验证与自动化研究。',
    },
    {
        id: 'co-forest',
        name: 'CoForest-agent',
        shortName: 'CoForest',
        tagline: '递归求解 · 树形决策',
        caps: ['递归求解', '树形拆解', 'lemma 沉淀'],
        layer: '递归求解 · 树形决策',
        scenario: '把大问题递归拆成子问题',
        note: '对每轮子问题递归求解与验证，集中到 lemma library；迭代较多时由研究者在树形节点上介入判断。',
        introTitle: '书生·数衍 CoForest',
        introDescription:
            'CoForest 帮助数学家分多轮研究一个证明问题。系统尝试证明、检查论证，并把尚未证出的步骤拆成子问题。数学家可以查看已有结果，指出哪一步需要补证，或提出新的研究方向。',
    },
    {
        id: 'sage-turing',
        name: '书生·灵验',
        shortName: '书生·灵验',
        tagline: '验证引擎 · 深度｜自然语言论证到 Lean 机器可检验证明',
        caps: ['全自动证明', '语义审查', 'DAG 并行验证', 'Lean 内核终审'],
        layer: '验证引擎 · 深度',
        scenario: '把论证变成 Lean 可检验证明',
        note: '定理形式化 + 证明形式化双智能体；陈述冻结后进入 DAG 并行验证，最终由独立 Lean 内核终审。',
        introTitle: '书生·灵验 Turing Agent',
        introDescription:
            '自然语言自动证明智能体面向数学与理论计算机科学研究。给定定理及相关定义，智能体可自主选择证明思路、构造辅助引理，逐步推导结论，生成便于研究者阅读和复核的自然语言证明。',
    },
];

export function agentOf(id: AgentId): AgentOption {
    return AGENTS.find(agent => agent.id === id) ?? AGENTS[0];
}

/**
 * 方案二的「Agent 模式」：入口从输入框挪到大标题下，三个模式与三个 Harness 一一对应，
 * 内部流程不变，所以只提供文案映射，不引入第二套 id，避免会话数据两处口径。
 *
 * 文案依据 PRD「三个任务入口表达意图」：胶囊两行——第一行中文入口名（16px），
 * 第二行 Agent 名（13px）；同一份中文名也用作侧栏行尾 tag，两处口径一致。
 */
export interface AgentModeOption {
    readonly id: AgentId;
    /** 胶囊第一行（16px），也用作侧栏行尾 tag。 */
    readonly title: string;
    /** 胶囊第二行（13px）：对应的 Agent。 */
    readonly agentName: string;
    /** 胶囊下方的一行输入提示。 */
    readonly hint: string;
}

export const AGENT_MODES: readonly AgentModeOption[] = [
    {
        id: 'verymath',
        title: '综合科研',
        agentName: '非常数学',
        hint: '上传论文、数据或描述科研与计算任务',
    },
    {
        id: 'co-forest',
        title: '协同证明',
        agentName: '书生·数衍',
        hint: '拆解复杂命题，人机协同推进证明',
    },
    {
        id: 'sage-turing',
        title: '全自动证明',
        agentName: '书生·灵验',
        hint: '提交命题与已有论证',
    },
];

export function modeOf(id: AgentId): AgentModeOption {
    return AGENT_MODES.find(mode => mode.id === id) ?? AGENT_MODES[0];
}

/** PRD §4：两组模型清单，默认 Default / Auto。 */
export interface ModelOption {
    readonly id: string;
    readonly name: string;
    readonly tag: string;
    readonly group: 'system' | 'base';
}

export const MODELS: readonly ModelOption[] = [
    { id: 'default', name: '默认', tag: '默认配置', group: 'system' },
    { id: 's2-1-flash', name: '书生-S2.1-Flash', tag: '科学多模态', group: 'system' },
    { id: 'atria-dawn', name: '书生-Atria-Dawn', tag: '端到端交付', group: 'system' },
    { id: 's2', name: '书生-S2', tag: '科学推理', group: 'system' },
    { id: 'a1-5', name: '书生-A1.5', tag: '深度调研', group: 'system' },
    { id: 'deepseek-v4', name: 'Deepseek-v4.1-Flash-1017', tag: '极速推理', group: 'base' },
    { id: 'glm-5.3', name: 'GLM-5.3', tag: '工程开发', group: 'base' },
];

/** 各 Agent 对应的默认底座模型。 */
export const DEFAULT_MODEL_BY_AGENT: Readonly<Record<AgentId, string>> = {
    verymath: 'default',
    'co-forest': 's2',
    'sage-turing': 'glm-5.3',
};

/** 各 Agent 限定可选模型；未配置表示不限制，可选全部模型。 */
export const ALLOWED_MODELS_BY_AGENT: Partial<Record<AgentId, readonly string[]>> = {
    'sage-turing': ['glm-5.3', 'deepseek-v4', 's2-1-flash'],
};

export function modelsForAgent(agentId?: AgentId): readonly ModelOption[] {
    const allowed = agentId ? ALLOWED_MODELS_BY_AGENT[agentId] : undefined;
    if (!allowed) return MODELS;
    return MODELS.filter(model => allowed.includes(model.id));
}

export const MODEL_GROUPS = [
    { id: 'system' as const, label: '系统 / Agent 模型' },
    { id: 'base' as const, label: '底座模型' },
];

export function modelOf(id: string): ModelOption {
    return MODELS.find(model => model.id === id) ?? MODELS[0];
}
