import type {
    AgentId,
    Conversation,
    ConversationStatus,
    GraphNode,
    Message,
    WorkspaceFile,
} from './types';
import { CASE_CONVERSATIONS } from './cases';

const T = (value: string): string => `2026-12-05T${value}:00+08:00`;

/** 进行中的会话没有真实起点：按载入时刻往回推，顶栏的「已运行」才不会是几天。 */
const ago = (seconds: number): string => new Date(Date.now() - seconds * 1000).toISOString();

function file(
    id: string,
    category: WorkspaceFile['category'],
    name: string,
    format: string,
    size: string,
    source: WorkspaceFile['source'],
    extra: Partial<WorkspaceFile> = {}
): WorkspaceFile {
    return { id, category, name, format, size, source, createdAt: T('10:24'), ...extra };
}

function node(
    id: string,
    parentId: string | null,
    type: GraphNode['type'],
    summary: string,
    status: GraphNode['status'],
    deps: string[],
    extra: Partial<GraphNode> = {}
): GraphNode {
    return { id, parentId, type, summary, status, deps, ...extra };
}

/* ------------------------------------------------------------------ */
/* 会话零组：任务状态样本（排队 / 完成 / 部分完成）                     */
/*                                                                    */
/* 「提交与排队」「完成或失败」这两段流程在原种子里只有运行中与失败两个   */
/* 点位。这里各补一条真实感的会话，让最近对话里能同时看到               */
/* 排队中 / 运行中 / 已完成 / 部分完成 / 失败五种形态。                 */
/* ------------------------------------------------------------------ */

const cqFiles: WorkspaceFile[] = [
    file('fq-1', 'upload', 'boole-inequality.pdf', 'PDF', '860 KB', 'user', { createdAt: T('15:52') }),
];

const cqMessages: Message[] = [
    {
        id: 'mq-1',
        role: 'user',
        type: 'text',
        status: 'done',
        createdAt: T('15:52'),
        content:
            '用组合方法补全 Boole 不等式的证明：把独立事件版本的证明改写成可逐项核对的形式，并标注每一步用到哪条容斥恒等式。',
        attachments: [cqFiles[0]],
    },
];

const conversationQueued: Conversation = {
    id: 'cq',
    title: 'Boole 不等式的组合证明补全',
    agentId: 'verymath',
    modelId: 'deepseek-v4',
    mode: 'deep',
    status: 'queued',
    createdAt: T('15:52'),
    updatedAt: T('15:52'),
    messages: cqMessages,
    files: cqFiles,
    graph: [],
    /** 排队态只给「等多久、排第几、能不能撤」，不假装有进度。 */
    queue: {
        position: 2,
        running: 3,
        limit: 3,
        reason: '并发已满：3 个任务正在运行，等待算力资源释放',
        etaSeconds: 180,
        cancellable: true,
    },
};

const cdFiles: WorkspaceFile[] = [
    file('fd-1', 'upload', 'sylow-notes.md', 'Markdown', '22 KB', 'user', { createdAt: T('13:05') }),
    file('fd-2', 'output', 'Sylow.lean', 'Lean 4', '9.4 KB', 'agent', {
        agentId: 'sage-turing',
        nodeId: 'd1',
        createdAt: T('13:31'),
        previewKind: 'lean',
        excerpt: `theorem sylow_exists {G : Type*} [Group G] [Fintype G]
    {p : ℕ} [Fact p.Prime] (hp : p ∣ Fintype.card G) :
    ∃ P : Subgroup G, IsPGroup p P ∧ P.index = p ^ (Fintype.card G).factorization p := by
  -- 轨道-稳定子：让 G 作用在自身的 p-子集族上
  classical
  obtain ⟨P, hP⟩ := exists_isPGroup_of_dvd_card hp  -- 已由 Mathlib 提供
  refine ⟨P, hP, ?_⟩
  sorry`,
    }),
    file('fd-3', 'output', 'sylow-check-report.md', 'Markdown', '6.1 KB', 'agent', {
        agentId: 'sage-turing',
        nodeId: 'd1',
        createdAt: T('13:34'),
        previewKind: 'markdown',
        excerpt: `# 内核检查报告

- 编译目标：Mathlib4 @ v4.19，Lean 4.19.0
- 结果：**通过**（0 error / 0 sorry / 无新增公理）
- 耗时：内核 41 s，编译 2 min 12 s

## 依赖补丁

\`Sylow.lean\` 只引入 \`GroupTheory.Sylow\` 与 \`Data.Nat.Factorization\`，
未改动 Mathlib 既有定义。`,
    }),
    file('fd-4', 'output', 'sylow-dag.json', 'JSON', '4.8 KB', 'agent', {
        agentId: 'sage-turing',
        nodeId: 'd2',
        createdAt: T('13:34'),
        previewKind: 'json',
        excerpt: `{
  "root": "sylow_exists",
  "nodes": [
    { "id": "d1", "kind": "main_theorem", "status": "verified" },
    { "id": "d2", "kind": "lemma", "name": "orbit_stabilizer_on_p_subsets", "status": "verified" },
    { "id": "d3", "kind": "lemma", "name": "card_p_subset_mod_p", "status": "verified" }
  ],
  "axioms": []
}`,
    }),
    file('fd-5', 'output', 'sylow-dependency.png', 'PNG', '212 KB', 'agent', {
        agentId: 'sage-turing',
        nodeId: 'd2',
        createdAt: T('13:35'),
        previewKind: 'image',
        excerpt: '证明 DAG 示意图：主定理 ← 轨道-稳定子引理 ← p-子集计数引理',
    }),
];

const cdGraph: GraphNode[] = [
    node('d1', null, 'main_theorem', '主定理：Sylow 第一定理（存在性 + 指数公式）', 'verified', ['d2', 'd3'], {
        messageId: 'md-3',
    }),
    node('d2', 'd1', 'lemma', '引理：G 在 p-子集上的作用，轨道-稳定子给出 p-子群', 'verified', [], {
        messageId: 'md-2',
    }),
    node('d3', 'd1', 'lemma', '引理：p-子集族的基数 ≡ |G| / p^k (mod p)', 'verified', [], {
        messageId: 'md-2',
    }),
];

const cdMessages: Message[] = [
    {
        id: 'md-1',
        role: 'user',
        type: 'text',
        status: 'done',
        createdAt: T('13:05'),
        content:
            '把 Sylow 第一定理在 Lean 4 里验证一遍：只要存在性和指数公式，共轭部分先跳过。允许调用 Mathlib 已有引理。',
        attachments: [cdFiles[0]],
    },
    {
        id: 'md-2',
        role: 'agent',
        type: 'text',
        status: 'done',
        agentId: 'sage-turing',
        modelId: 'deepseek-v4',
        createdAt: T('13:14'),
        citations: [
            {
                id: 'cit-d1',
                title: 'Mathlib: GroupTheory.Sylow',
                source: 'Lean 定理库 · Mathlib4 @ v4.19',
                type: 'theorem_library',
                ref: 'Mathlib/GroupTheory/Sylow.lean',
                nodeId: 'd1',
            },
        ],
        graphNodeIds: ['d2', 'd3'],
        content: `### 定义与引理定位

用到两条 Mathlib 既有结果，不需要新增定义：

1. \`exists_isPGroup_of_dvd_card\`：p ∣ |G| 时存在 p-子群；
2. \`card_pSubsets_mod_p\`：p-子集个数在对 p 取模下与 |G|/p^k 同余。

两条引理在 \`GroupTheory.Sylow\` 与 \`Data.Nat.Factorization\` 下均可直接引用，依赖已入图。`,
    },
    {
        id: 'md-3',
        role: 'agent',
        type: 'text',
        status: 'done',
        agentId: 'sage-turing',
        modelId: 'deepseek-v4',
        createdAt: T('13:31'),
        graphNodeIds: ['d1'],
        content: `### 内核检查通过

\`Sylow.lean\` 在 Mathlib4 @ v4.19 上编译通过：**0 error / 0 sorry / 无新增公理**（内核 41 s）。

同时产出三份取用材料：\`sylow-check-report.md\`（检查报告）、\`sylow-dag.json\`（证明 DAG）、\`sylow-dependency.png\`（依赖示意图），都已归档到右侧「输出文件」。`,
    },
];

const conversationDone: Conversation = {
    id: 'cd',
    title: 'Sylow 第一定理的全自动证明',
    agentId: 'sage-turing',
    modelId: 'deepseek-v4',
    mode: 'deep',
    status: 'done',
    createdAt: T('13:05'),
    updatedAt: T('13:35'),
    finishedAt: T('13:35'),
    messages: cdMessages,
    files: cdFiles,
    graph: cdGraph,
    progress: 100,
};

const cpFiles: WorkspaceFile[] = [
    file('fp-1', 'upload', 'treewidth-decomp.md', 'Markdown', '31 KB', 'user', { createdAt: T('14:20') }),
    file('fp-2', 'output', 'hom-count-reduction.md', 'Markdown', '14 KB', 'agent', {
        agentId: 'co-forest',
        nodeId: 'p1',
        createdAt: T('14:48'),
        previewKind: 'markdown',
        excerpt: `# 图同态计数：树宽分解主链

已完成 3 个节点、2 个未闭合。

## 已完成

1. 把同态计数化为因子图的逐个乘积（引理 P1）；
2. 树宽 k 的分解树上，计数可按 bag 归约（引理 P2）；
3. 单 bag 内部计数的复杂度界 O(n^{k+1})（引理 P3）。

## 未闭合

- 引理 P4（多重边情形的重数修正）只有构造没有界；
- 引理 P5（k 随 n 变化的渐近）缺少对照实验。`,
    }),
    file('fp-3', 'output', 'hom-count-tree.json', 'JSON', '8.7 KB', 'agent', {
        agentId: 'co-forest',
        nodeId: 'p1',
        createdAt: T('14:52'),
        previewKind: 'json',
        excerpt: `{
  "root": "hom_count_treewidth",
  "nodes": [
    { "id": "p1", "kind": "main_theorem", "status": "pending" },
    { "id": "p2", "kind": "lemma", "name": "bag_product", "status": "verified" },
    { "id": "p3", "kind": "lemma", "name": "single_bag_bound", "status": "verified" },
    { "id": "p4", "kind": "lemma", "name": "multiedge_correction", "status": "failed" },
    { "id": "p5", "kind": "sub_problem", "name": "varying_treewidth", "status": "pending" }
  ]
}`,
    }),
];

const cpGraph: GraphNode[] = [
    node('p1', null, 'main_theorem', '主命题：固定树宽下同态计数可在 O(n^{k+1}) 内完成', 'pending', ['p2', 'p3'], {
        messageId: 'mp-2',
    }),
    node('p2', 'p1', 'lemma', '引理 P1：同态计数 = 各 bag 局部计数的乘积', 'verified', [], { messageId: 'mp-2' }),
    node('p3', 'p1', 'lemma', '引理 P2：单 bag 内部计数的复杂度界', 'verified', [], { messageId: 'mp-2' }),
    node('p4', 'p1', 'failed_attempt', '尝试：多重边直接按度数修正（缺少重数界）', 'failed', [], { messageId: 'mp-2' }),
    node('p5', 'p1', 'sub_problem', '子问题：树宽随 n 增长时的渐近估计', 'pending', [], {}),
];

const cpMessages: Message[] = [
    {
        id: 'mp-1',
        role: 'user',
        type: 'text',
        status: 'done',
        createdAt: T('14:20'),
        content: '按树宽分解把图同态计数拆开，主链要能落地到复杂度界；多重边和 k 随 n 变化的两处先给我判断。',
        attachments: [cpFiles[0]],
    },
    {
        id: 'mp-2',
        role: 'agent',
        type: 'text',
        status: 'done',
        agentId: 'co-forest',
        modelId: 'qwen-plus',
        createdAt: T('14:52'),
        graphNodeIds: ['p1', 'p2', 'p3', 'p4', 'p5'],
        content: `### 第 6 轮：主链通则成立，两处未闭合

已完成：bag 乘积分解、单 bag 复杂度界、分解树的归约顺序。

未完成：多重边情形的重数修正（尝试按度数直接修正，失败，差一个重数界）、树宽随 n 增长的渐近（缺对照实验）。

已产出 \`hom-count-reduction.md\` 与 \`hom-count-tree.json\`，可以基于现有节点继续。`,
    },
];

const conversationPartial: Conversation = {
    id: 'cp',
    title: '图同态计数的树宽分解',
    agentId: 'co-forest',
    modelId: 'qwen-plus',
    mode: 'deep',
    status: 'partial',
    createdAt: T('14:20'),
    updatedAt: T('14:52'),
    finishedAt: T('14:52'),
    messages: cpMessages,
    files: cpFiles,
    graph: cpGraph,
    progress: 68,
    outcome: {
        done: ['bag 乘积分解（引理 P1）', '单 bag 复杂度界（引理 P2）', '分解树归约顺序'],
        pending: ['多重边重数修正（引理 P4）', '树宽随 n 增长的渐近（P5）'],
        note: '本轮资源已用尽，未闭合环节保留为可继续的节点。',
    },
};

/* ------------------------------------------------------------------ */
/* 会话一：VeryMath · 随机 3-SAT 相变阈值（主演示会话）               */
/* ------------------------------------------------------------------ */

const C1_CITATION_1 = {
    id: 'cit-1',
    title: 'Determining computational complexity from characteristic ‘phase transitions’',
    source: 'Nature 406, 1999 · Monasson, Zecchina, Kirkpatrick, Selman, Troyansky',
    type: 'paper' as const,
    ref: 'doi:10.1038/23210',
    nodeId: 'n2',
};

const C1_CITATION_2 = {
    id: 'cit-2',
    title: 'The threshold for random k-SAT is 2^k log 2 − O(k)',
    source: 'J. Amer. Math. Soc. 17, 2004 · Achlioptas & Peres',
    type: 'paper' as const,
    ref: 'arXiv:math/0305005',
    nodeId: 'n3',
};

const C1_CITATION_3 = {
    id: 'cit-3',
    title: 'Mathlib: Combinatorics.SimpleGraph.Basic',
    source: 'Lean 定理库 · Mathlib4 @ v4.19',
    type: 'theorem_library' as const,
    ref: 'Mathlib/Combinatorics/SimpleGraph/Basic.lean',
};

const C1_CITATION_4 = {
    id: 'cit-4',
    title: '引理 1（本次会话冻结）',
    source: '共享引理库 · lemma-sat-upper-bound',
    type: 'lemma' as const,
    ref: 'lemma-library.json#L12',
    nodeId: 'n2',
};

const c1Files: WorkspaceFile[] = [
    file('f1-1', 'upload', 'random-ksat-thresholds.pdf', 'PDF', '2.4 MB', 'user', { createdAt: T('10:02') }),
    file('f1-2', 'upload', 'phase-transition-notes.md', 'Markdown', '18 KB', 'user', {
        createdAt: T('10:03'),
        previewKind: 'markdown',
        excerpt: `# 相变阈值：读书笔记

## 两个经典结论

- Friedgut：随机 \`k\`-SAT 的阈值序列存在（子序列收敛到 $r_k$）；
- Ding–Sly–Sun：$r_3 \\approx 4.2667$，由一阶矩与二阶矩夹出。

## 待核对

1. 二阶矩里 $\\lambda = m/n$ 的截断位置是否影响常数；
2. 与实验值 4.26 的偏差是否只来自有限规模效应。

> 备注：这份笔记是 10 月初读 Ding–Sly–Sun 时整理的，公式写法不统一，仅作参考。`,
    }),
    file('f1-3', 'output', '3sat-threshold-bounds.md', 'Markdown', '12 KB', 'agent', {
        agentId: 'verymath',
        nodeId: 'n1',
        createdAt: T('10:26'),
        previewKind: 'markdown',
        excerpt: `# 3-SAT 相变阈值的双侧界

## 结论

$$4.03 \\;\\le\\; r_3 \\;\\le\\; 4.51$$

## 拆解

1. **上界（不可满足侧）**：一阶矩 + Markov，m/n ≥ 4.51 时 e^{m} · 2^{-m} → 0；
2. **下界（可满足侧）**：二阶矩，常数 4.03 待收紧到 4.10 附近。

## 待办

- [ ] 引理 2 常数收紧（Fourier 基底）
- [x] 失败尝试归档进图谱（已完成）`,
    }),
    file('f1-4', 'output', 'SatThreshold.lean', 'Lean 4', '6.2 KB', 'agent', {
        agentId: 'verymath',
        nodeId: 'n2',
        createdAt: T('10:31'),
        previewKind: 'lean',
        excerpt: `theorem sat_threshold_upper (ε : ℝ) (hε : 0 < ε) :
    ∀ᵐ F ∂(random3SAT ⌊(4.51 + ε) * n⌋), ¬ Satisfiable F := by
  -- 一阶矩：期望不可满足赋值数随 m/n 指数下降
  apply ae_iff.mpr
  exact first_moment_markov (by positivity) (by linarith)`,
    }),
    file('f1-5', 'output', 'lemma-library.json', 'JSON', '3.1 KB', 'agent', {
        agentId: 'verymath',
        nodeId: 'n3',
        createdAt: T('10:33'),
        previewKind: 'json',
        excerpt: `{
  "version": 3,
  "lemmas": [
    { "id": "lemma-sat-upper-bound", "frozen": true, "used_by": ["n1"] },
    { "id": "lemma-sat-lower-bound", "frozen": false, "constant": 4.03, "target": 4.1 }
  ]
}`,
    }),
    file('f1-6', 'output', 'moment-bounds.png', 'PNG', '184 KB', 'agent', {
        agentId: 'verymath',
        nodeId: 'n3',
        createdAt: T('10:35'),
        previewKind: 'image',
        excerpt: '二阶矩估计的常数曲线：4.03 → 4.10 的收紧区间示意',
    }),
];

const c1Graph: GraphNode[] = [
    node('n1', null, 'main_theorem', '主命题：3-SAT 相变阈值落在 [4.03, 4.51]', 'verified', ['n2', 'n3'], {
        messageId: 'm1-3',
    }),
    node('n2', 'n1', 'lemma', '引理 1（一阶矩）：m/n ≥ 4.51 + ε 时以概率 1-o(1) 不可满足', 'verified', [], {
        messageId: 'm1-2',
    }),
    node('n3', 'n1', 'lemma', '引理 2（二阶矩）：m/n ≤ 4.03 − ε 时以概率 1-o(1) 可满足', 'pending', [], {
        messageId: 'm1-2',
        feedback: '常数需要收紧到 4.10 附近',
    }),
    node('n4', 'n3', 'failed_attempt', '尝试：用 Friedgut 熵方法直接界定阈值（差 0.09）', 'failed', [], {
        messageId: 'm1-5',
    }),
    node('n5', 'n3', 'sub_problem', '子问题：Fourier 基底下的二阶矩估计', 'pending', [], {
        messageId: 'm1-5',
    }),
];

const c1Messages: Message[] = [
    {
        id: 'm1-1',
        role: 'user',
        type: 'text',
        status: 'done',
        createdAt: T('10:04'),
        content:
            '随机 3-SAT 在 $m/n \\approx 4.26$ 附近出现可满足性相变。我们能否给出阈值区间的可证明上下界，并把关键引理整理成可验证的陈述？先读一下我上传的两份材料。',
        attachments: [c1Files[0], c1Files[1]],
    },
    {
        id: 'm1-2',
        role: 'agent',
        type: 'text',
        status: 'done',
        agentId: 'verymath',
        modelId: 'deepseek-v4',
        createdAt: T('10:06'),
        citations: [C1_CITATION_1, C1_CITATION_2],
        graphNodeIds: ['n2', 'n3'],
        content: `### Frame：先拆成可以独立验证的两侧

随机 3-SAT 的可满足性阈值 $r_3$ 目前只有实验值 $4.267$ 与部分严格结果。沿用一阶矩 / 二阶矩的双侧路线，把目标拆成两个可以独立验证的命题：

1. **不可满足侧（上界）**：当 $m/n \\ge 4.51+\\varepsilon$ 时，公式以概率 $1-o(1)$ 不可满足；
2. **可满足侧（下界）**：当 $m/n \\le 4.03-\\varepsilon$ 时，公式以概率 $1-o(1)$ 可满足。

$$
4.03 \\;\\le\\; r_3 \\;\\le\\; 4.51
$$

### Work：把两条引理固定下来

> 引理 1（一阶矩）：对任意 $\\varepsilon>0$，若 $m/n \\ge 4.51+\\varepsilon$，则随机 3-SAT 公式以概率 $1-o(1)$ 不可满足[[1]]。

> 引理 2（二阶矩）：若 $m/n \\le 4.03-\\varepsilon$，则 $\\mathbb{P}[\\mathrm{SAT}] \\to 1$[[2]]。

两条引理的陈述已写入共享 lemma library。下一步是把引理 2 的常数从 $4.03$ 收紧，再交给形式化环节。`,
    },
    {
        id: 'm1-3',
        role: 'agent',
        type: 'reasoning',
        status: 'done',
        agentId: 'verymath',
        modelId: 'deepseek-v4',
        createdAt: T('10:07'),
        /** 执行记录步骤流：思考 + 4 次工具调用，对应 AgentLoop 的展开形态。 */
        activities: [
            {
                id: 'a1-think',
                kind: 'thinking',
                title: '思考',
                status: 'done',
                durationSeconds: 2,
                detail: '按 Frame → Work → Verify 推进：先把目标拆成可独立验证的两侧，再逐步固定引理，共 4 次工具调用。',
            },
            {
                id: 'a1-search',
                kind: 'tool',
                title: '检索文献',
                status: 'done',
                detail: '检索阈值上下界的最新证据，筛出 3 篇二阶矩方法的直接结果',
            },
            {
                id: 'a1-compute',
                kind: 'tool',
                title: '运行符号计算',
                status: 'done',
                detail: '复核 $4.51$ 与 $4.03$ 两个常数的推导',
            },
            {
                id: 'a1-lemma',
                kind: 'tool',
                title: '写入共享引理库',
                status: 'done',
                detail: '两条引理写入 lemma library，并为引理 2 建立依赖边',
            },
            {
                id: 'a1-lean',
                kind: 'tool',
                title: 'Lean 编译检查',
                status: 'done',
                detail: '仅检查类型签名，确认与 Mathlib 定义兼容',
            },
        ],
        content: `按 Frame → Work → Verify 推进，共 4 次工具调用：

1. 检索阈值上下界的最新证据，筛出 3 篇二阶矩方法的直接结果；
2. 用符号计算脚本复核 $4.51$ 与 $4.03$ 两个常数的推导；
3. 将两条引理写入 lemma library，并为引理 2 建立依赖边；
4. 对 Lean 陈述做编译检查（仅类型签名），确认与 Mathlib 定义兼容。`,
    },
    {
        id: 'm1-4',
        role: 'agent',
        type: 'text',
        status: 'done',
        agentId: 'verymath',
        modelId: 'deepseek-v4',
        createdAt: T('10:12'),
        citations: [C1_CITATION_3, C1_CITATION_4],
        graphNodeIds: ['n1', 'n2'],
        content: `### Verify：陈述冻结与 DAG 起点

引理 1 的陈述已经在 \`Finset\` 计数框架下冻结，可以直接进入证明阶段（陈述与支撑定义在后续证明中保持固定）[[3]][[4]]。

\`\`\`lean
theorem sat_threshold_upper (ε : ℝ) (hε : 0 < ε) :
    ∀ᵐ F ∂(random3SAT ⌊(4.51 + ε) * n⌋), ¬ Satisfiable F := by
  -- 一阶矩：一阶矩随 m/n 指数增长，Markov 不等式给出不可满足侧
  sorry
\`\`\`

> 注意：上面的 \`sorry\` 只是原型占位。真实流程要求补丁无 \`sorry\` / \`admit\` / 新公理，Lean 内核检查通过后才算完成。

图谱当前记录 5 个节点（1 个主命题、2 条引理、1 个失败尝试、1 个子问题），DAG 依赖已同步到右侧工作空间。`,
    },
    {
        id: 'm1-5',
        role: 'user',
        type: 'text',
        status: 'done',
        createdAt: T('10:38'),
        content:
            '把引理 2 的常数再紧一些，参考 Friedgut 的 Fourier 分析方法；同时把失败的尝试也记录进图谱，别丢掉。',
    },
    {
        id: 'm1-6',
        role: 'agent',
        type: 'text',
        status: 'running',
        agentId: 'verymath',
        modelId: 'deepseek-v4',
        createdAt: T('10:39'),
        graphNodeIds: ['n4', 'n5'],
        citations: [C1_CITATION_2],
        content: `### 收紧引理 2

正在把二阶矩估计改写到 Fourier 基底上：$\\mathbb{E}[X^2] = \\sum_{S} \\hat{f}(S)^2$，先核对局部引理的独立性条件[[2]]。

- 已记录失败尝试「Friedgut 熵方法直接界定阈值」：常数差 $0.09$，不满足 $m/n \\le 4.10$；
- 新增子问题「Fourier 基底下的二阶矩估计」，等待人工确认后再继续拆解。`,
    },
];

const conversation1: Conversation = {
    id: 'c1',
    title: '随机 3-SAT 相变阈值的可证明上下界',
    agentId: 'verymath',
    modelId: 'deepseek-v4',
    mode: 'deep',
    status: 'active',
    createdAt: T('10:02'),
    updatedAt: T('10:39'),
    messages: c1Messages,
    files: c1Files,
    graph: c1Graph,
    progress: 62,
    runStartedAt: ago(742),
};

/* ------------------------------------------------------------------ */
/* 会话二：书生·灵验 · EKR 定理形式化（等待人工确认）                 */
/* ------------------------------------------------------------------ */

const c2Files: WorkspaceFile[] = [
    file('f2-1', 'upload', 'ekr-survey.pdf', 'PDF', '1.1 MB', 'user', { createdAt: T('09:12') }),
    file('f2-2', 'output', 'EKR.lean', 'Lean 4', '4.8 KB', 'agent', {
        agentId: 'sage-turing',
        nodeId: 'q1',
        createdAt: T('09:31'),
        previewKind: 'lean',
        excerpt: `theorem ekr_bound {n k : ℕ} (hk : 0 < k) (hn : 2 * k ≤ n)
    (A : Finset (Finset (Fin n)))
    (hcard : ∀ s ∈ A, s.card = k)
    (hint : ∀ s ∈ A, ∀ t ∈ A, s ≠ t → (s ∩ t).Nonempty) :
    A.card ≤ (Finset.univ.filter
      (fun s : Finset (Fin n) => s.card = k ∧ (0 : Fin n) ∈ s)).card := by
  sorry`,
    }),
    file('f2-3', 'output', 'semantic-review.md', 'Markdown', '2.2 KB', 'agent', {
        agentId: 'sage-turing',
        nodeId: 'q1',
        createdAt: T('09:33'),
        previewKind: 'markdown',
        excerpt: `# 语义审查（待签字）

- **研究对象**：k-元子集族 ↔ \`Finset (Finset (Fin n))\` ✅
- **假设**：n ≥ 2k ↔ \`2 * k ≤ n\` ✅
- **量词依赖**：任意两集合相交 ✅
- **结论**：C(n−1,k−1) 用「含 0 的 k-元子集」计数，**待确认**

结论项需确认与组合数定义的一致性后才能冻结陈述。`,
    }),
];

const c2Graph: GraphNode[] = [
    node('q1', null, 'main_theorem', '主定理：EKR 上界 |A| ≤ C(n−1, k−1)（陈述已生成，待冻结）', 'waiting_confirm', [], {
        messageId: 'm2-2',
    }),
    node('q2', 'q1', 'sub_problem', '定义补齐：Finset 上的 k-元子集族与相交谓词', 'verified', [], {
        messageId: 'm2-1',
    }),
    node('q3', 'q1', 'sub_problem', '证明 DAG 占位（陈述冻结后展开）', 'pending', [], {}),
];

const c2Messages: Message[] = [
    {
        id: 'm2-1',
        role: 'user',
        type: 'text',
        status: 'done',
        createdAt: T('09:12'),
        content:
            '请把 Erdős–Ko–Rado 定理形式化：$\\mathcal{A} \\subseteq \\binom{[n]}{k}$ 为相交族且 $n \\ge 2k$，则 $|\\mathcal{A}| \\le \\binom{n-1}{k-1}$。先给我 Lean 陈述，等我核对后再证明。',
        attachments: [c2Files[0]],
    },
    {
        id: 'm2-2',
        role: 'agent',
        type: 'text',
        status: 'done',
        agentId: 'sage-turing',
        modelId: 'deepseek-v4',
        createdAt: T('09:20'),
        graphNodeIds: ['q2'],
        content: `### 定理形式化智能体

已在 Mathlib4 中定位以下既有定义，无需新增概念：

- \`Finset (Fin n)\` 表达 $[n]$ 的子集，\`Finset.card\` 表达基数；
- 相交性用 \`(s ∩ t).Nonempty\`，避免引入额外的自定义谓词；
- $\\binom{n-1}{k-1}$ 用「过滤出含固定元素 $0$ 的 $k$-元子集」计数表达，与组合数定义等价。

陈述已通过编译检查，现进入 **陈述冻结 · 语义审查** 检查点，等待你的签字确认。`,
    },
    {
        id: 'm2-3',
        role: 'agent',
        type: 'checkpoint',
        status: 'waiting',
        agentId: 'sage-turing',
        modelId: 'deepseek-v4',
        createdAt: T('09:22'),
        graphNodeIds: ['q1'],
        content: '陈述冻结 · 语义审查',
        checkpoint: {
            id: 'cp-1',
            signed: false,
            proposition:
                '设 $\\mathcal{A} \\subseteq \\binom{[n]}{k}$ 为相交族，且 $n \\ge 2k$，则 $|\\mathcal{A}| \\le \\binom{n-1}{k-1}$。',
            leanStatement: `theorem ekr_bound {n k : ℕ} (hk : 0 < k) (hn : 2 * k ≤ n)
    (A : Finset (Finset (Fin n)))
    (hcard : ∀ s ∈ A, s.card = k)
    (hint : ∀ s ∈ A, ∀ t ∈ A, s ≠ t → (s ∩ t).Nonempty) :
    A.card ≤ (Finset.univ.filter
      (fun s : Finset (Fin n) => s.card = k ∧ (0 : Fin n) ∈ s)).card`,
            items: [
                {
                    id: 'ck-1',
                    label: '研究对象',
                    detail: 'k-元子集族 ↔ Finset (Finset (Fin n)) 且每个元素 card = k',
                    state: 'ok',
                },
                {
                    id: 'ck-2',
                    label: '假设',
                    detail: 'n ≥ 2k ↔ 2 * k ≤ n；k > 0 为组合数非退化条件',
                    state: 'ok',
                },
                {
                    id: 'ck-3',
                    label: '量词依赖',
                    detail: '任意两集合相交 ↔ ∀ s t ∈ A, s ≠ t → (s ∩ t).Nonempty',
                    state: 'ok',
                },
                {
                    id: 'ck-4',
                    label: '结论',
                    detail: 'C(n−1, k−1) 用「含 0 的 k-元子集」计数替代，需确认与组合数定义的一致性',
                    state: 'review',
                },
            ],
        },
    },
];

const conversation2: Conversation = {
    id: 'c2',
    title: 'Erdős–Ko–Rado 定理的全自动证明',
    agentId: 'sage-turing',
    modelId: 'deepseek-v4',
    mode: 'deep',
    status: 'waiting',
    createdAt: T('09:12'),
    updatedAt: T('09:22'),
    messages: c2Messages,
    files: c2Files,
    graph: c2Graph,
    progress: 28,
};

/* ------------------------------------------------------------------ */
/* 会话三：Co Forest · Karamata 不等式（运行中，树形拆解）            */
/* ------------------------------------------------------------------ */

const c3Files: WorkspaceFile[] = [
    file('f3-1', 'upload', 'majorization-notes.md', 'Markdown', '9 KB', 'user', { createdAt: T('08:40') }),
    file('f3-2', 'output', 'karamata-tree.json', 'JSON', '11 KB', 'agent', {
        agentId: 'co-forest',
        nodeId: 'k1',
        createdAt: T('08:58'),
        previewKind: 'json',
        excerpt: `{
  "root": "karamata",
  "rounds": 3,
  "nodes": [
    { "id": "k1", "kind": "main_theorem", "status": "verified" },
    { "id": "k2", "kind": "lemma", "name": "doubly_stochastic", "status": "verified" },
    { "id": "k3", "kind": "lemma", "name": "convex_under_average", "status": "verified" },
    { "id": "k5", "kind": "failed_attempt", "reason": "缺少 T-变换的凸性论证" },
    { "id": "k7", "kind": "sub_problem", "status": "waiting_confirm" }
  ]
}`,
    }),
    file('f3-3', 'output', 'lemma-library.json', 'JSON', '5.4 KB', 'agent', {
        agentId: 'co-forest',
        nodeId: 'k3',
        createdAt: T('09:01'),
        previewKind: 'json',
        excerpt: `{
  "version": 2,
  "lemmas": [
    { "id": "lemma-doubly-stochastic", "source": "k2", "verified": true },
    { "id": "lemma-convex-average", "source": "k3", "verified": true },
    { "id": "lemma-t-transform", "source": "k6", "verified": true }
  ]
}`,
    }),
];

const c3Graph: GraphNode[] = [
    node('k1', null, 'main_theorem', '主命题：x ≻ y 且 f 凸 ⇒ Σf(xᵢ) ≥ Σf(yᵢ)', 'verified', ['k2', 'k3'], {}),
    node('k2', 'k1', 'lemma', '引理 A：存在双随机矩阵 P 使 x = Py', 'verified', [], {}),
    node('k3', 'k1', 'lemma', '引理 B：凸函数在双随机平均下不增（Jensen 逐点）', 'verified', [], {}),
    node('k4', 'k1', 'sub_problem', '子问题：把 P 分解为有限个 T-变换的乘积', 'verified', [], {}),
    node('k5', 'k4', 'failed_attempt', '尝试：直接用 Birkhoff–von Neumann 一步到底（缺少 T-变换的凸性论证）', 'failed', [], {}),
    node('k6', 'k4', 'lemma', '引理 C：二点 T-变换上的凸性不等式', 'verified', [], {}),
    node('k7', 'k1', 'sub_problem', '子问题：无限维情形的紧性补充', 'waiting_confirm', [], {}),
];

const c3Messages: Message[] = [
    {
        id: 'm3-1',
        role: 'user',
        type: 'text',
        status: 'done',
        createdAt: T('08:40'),
        content:
            '证明 Karamata 不等式。希望每一轮都保留节点摘要，我要在关键分叉上给判断。',
        attachments: [c3Files[0]],
    },
    {
        id: 'm3-2',
        role: 'agent',
        type: 'text',
        status: 'done',
        agentId: 'co-forest',
        modelId: 'qwen-plus',
        createdAt: T('08:52'),
        graphNodeIds: ['k1', 'k2', 'k3'],
        content: `### 第 3 轮：主链已闭合

递归求解按「主命题 → 引理 A / B → 子问题」展开，当前 7 个节点中 5 个已验证：

1. **引理 A**：由 majorization 的定义，存在双随机矩阵 $P$ 使 $x = Py$；
2. **引理 B**：对凸函数 $f$，$f\\left(\\sum_j p_{ij} y_j\\right) \\le \\sum_j p_{ij} f(y_j)$，求和后即得；
3. 主命题由 A、B 直接推出，节点状态置为已验证。

还剩一个开放性分支：无限维情形是否需要额外紧性假设。`,
    },
    {
        id: 'm3-3',
        role: 'agent',
        type: 'reasoning',
        status: 'running',
        agentId: 'co-forest',
        modelId: 'qwen-plus',
        createdAt: T('09:04'),
        activities: [
            {
                id: 'a3-think',
                kind: 'thinking',
                title: '思考',
                status: 'done',
                durationSeconds: 2,
                detail: '上一条「一步到底」的尝试已判为失败，失败原因写入节点 k5；本轮改走逐步 T-变换分解。',
            },
            {
                id: 'a3-decompose',
                kind: 'tool',
                title: '递归拆解',
                status: 'running',
                detail: '正在把双随机矩阵分解为有限个 T-变换的乘积',
            },
        ],
        content: `第 4 轮迭代中：正在尝试把双随机矩阵分解为有限个 T-变换的乘积。上一条「一步到底」的尝试已判为失败，失败原因写入节点 k5。`,
    },
];

const conversation3: Conversation = {
    id: 'c3',
    title: 'Karamata 不等式的递归证明搜索',
    agentId: 'co-forest',
    modelId: 'qwen-plus',
    mode: 'deep',
    status: 'active',
    createdAt: T('08:40'),
    updatedAt: T('09:04'),
    messages: c3Messages,
    files: c3Files,
    graph: c3Graph,
    progress: 74,
    runStartedAt: ago(128),
};

/* ------------------------------------------------------------------ */
/* 会话四 / 五：失败与中止，用于覆盖状态徽章                          */
/* ------------------------------------------------------------------ */

const conversation4: Conversation = {
    id: 'c4',
    title: 'Borsuk–Ulam 定理的初等证明探索',
    agentId: 'verymath',
    modelId: 's2',
    mode: 'quick',
    status: 'failed',
    createdAt: T('08:10'),
    updatedAt: T('08:22'),
    finishedAt: T('08:22'),
    /** 失败要说清楚三件事：什么错了、还有没有救、重来从哪开始。 */
    failure: {
        reason: '符号计算内核超时（600 s）',
        detail: '把 Sⁿ → ℝⁿ 的连续性论证改写为组合覆盖论证时，覆盖引理的维数依赖缺少可用的已知结果，关键不等式无法闭合。',
        retryable: true,
        recovery: '已保留 3 次失败尝试与中间不等式，可从第 2 轮断点继续，不必从头再来。',
    },
    messages: [
        {
            id: 'm4-1',
            role: 'user',
            type: 'text',
            status: 'done',
            createdAt: T('08:10'),
            content: '找一条不依赖代数拓扑的初等证明路线，允许分多轮。',
        },
        {
            id: 'm4-2',
            role: 'agent',
            type: 'text',
            status: 'failed',
            agentId: 'verymath',
            modelId: 's2',
            createdAt: T('08:11'),
            content: `### 失败：符号计算内核超时

尝试把 $S^n \\to \\mathbb{R}^n$ 的连续性论证改写为组合覆盖论证时，符号计算任务在 600 秒后超时，无法确认关键不等式。

**失败原因**：覆盖引理的维数依赖缺少可用的已知结果；已保留 3 次失败尝试记录，可从断点重新发起。`,
        },
    ],
    files: [],
    graph: [
        node('b1', null, 'main_theorem', '主命题：Borsuk–Ulam（初等路线）', 'failed', [], { messageId: 'm4-2' }),
    ],
};

const conversation5: Conversation = {
    id: 'c5',
    title: '稀疏图的 Ramsey 数下界估计',
    agentId: 'co-forest',
    modelId: 'qwen-flash',
    mode: 'deep',
    status: 'stopped',
    createdAt: T('07:40'),
    updatedAt: T('07:55'),
    messages: [
        {
            id: 'm5-1',
            role: 'user',
            type: 'text',
            status: 'done',
            createdAt: T('07:40'),
            content: '估计稀疏图上的 $R(3, k)$ 下界，先不要跑完整搜索，给方向即可。',
        },
        {
            id: 'm5-2',
            role: 'agent',
            type: 'text',
            status: 'done',
            agentId: 'co-forest',
            modelId: 'qwen-flash',
            createdAt: T('07:41'),
            content: `### 方向：随机图 + 局部修正

先用 $G(n, p)$ 的一阶矩给出 $R(3,k) \\ge c\\,(k/\\log k)^{3/2}$ 的常数区间，再考虑局部修正项。任务已被手动中止。`,
        },
    ],
    files: [],
    graph: [node('r1', null, 'main_theorem', '主命题：R(3,k) 下界常数', 'pending', [], {})],
};

/* ------------------------------------------------------------------ */
/* 会话六 ~ 十二：历史库存                                           */
/*                                                                    */
/* 「最近对话超过 8 条才有查看全部」是需求里明确的分支，而前五条只够       */
/* 覆盖状态机。这里补一批只有一轮问答的轻量会话：不铺图谱与文件，只保留   */
/* 标题、方向、时间和一段摘要，用来撑起筛选、排序与列表密度。            */
/* ------------------------------------------------------------------ */

const day = (date: string, time: string): string => `${date}T${time}:00+08:00`;

interface ArchiveSeed {
    readonly id: string;
    readonly title: string;
    readonly agentId: AgentId;
    readonly modelId: string;
    readonly status: ConversationStatus;
    readonly createdAt: string;
    readonly updatedAt: string;
    readonly prompt: string;
    readonly summary: string;
}

const ARCHIVE_SEEDS: readonly ArchiveSeed[] = [
    {
        id: 'c6',
        title: 'Kakeya 猜想的三维进展梳理',
        agentId: 'verymath',
        modelId: 'deepseek-v4',
        status: 'done',
        createdAt: day('2026-12-04', '16:40'),
        updatedAt: day('2026-12-04', '17:12'),
        prompt: '梳理 Kakeya 猜想在三维的最新进展，重点看 Wang–Zahl 之后的改进方向。',
        summary:
            '已整理 5 篇关键工作的时间线：从 Fefferman 的管状集方法，到 Wang–Zahl 的三维反例，再到后续把维数下界推到 2.5 以上的两条技术路线。当前瓶颈集中在管状集的交叠估计，各篇对 δ 的依赖写法并不统一。',
    },
    {
        id: 'c7',
        title: '素数间隙的初等上界估计',
        agentId: 'verymath',
        modelId: 's2',
        status: 'done',
        createdAt: day('2026-12-04', '09:50'),
        updatedAt: day('2026-12-04', '10:35'),
        prompt: '不用筛法，只用初等计数给出相邻素数间隙的一个显式上界，允许常数很松。',
        summary:
            '得到相邻素数间隙不超过 480 倍对数平方的显式估计。关键步骤是把区间内的合数按最小素因子分类计数，绕开筛法里的主项估计；常数还有很大压缩空间。',
    },
    {
        id: 'c8',
        title: 'Ghys 猜想与圆周映射的刚性',
        agentId: 'verymath',
        modelId: 's2',
        status: 'done',
        createdAt: day('2026-12-03', '14:30'),
        updatedAt: day('2026-12-03', '15:20'),
        prompt: 'Ghys 猜想现在有哪些可验证的特殊情形？想把结论整理成一条清晰的推理链。',
        summary:
            '把猜想拆成两个相对独立的命题：圆周映射在解析扰动下的共轭性，以及临界点有限时的刚性。已发表的特殊情形都依赖同一个引理——旋转数在解析扰动下局部稳定。',
    },
    {
        id: 'c9',
        title: 'Ramsey 数 R(3,9) 的下界改进',
        agentId: 'co-forest',
        modelId: 'qwen-plus',
        status: 'done',
        createdAt: day('2026-12-02', '09:10'),
        updatedAt: day('2026-12-02', '09:48'),
        prompt: '用 CoForest 递归搜索 R(3,9) 的构造下界，每一轮保留失败分支的原因。',
        summary:
            '递归搜索在 4 条构造分支上给出 R(3,9) ≥ 36 的显式图，其中 2 条分支因临界图不满足独立数条件判为失败。失败原因已写入节点，下一轮可换随机种子重试。',
    },
    {
        id: 'c10',
        title: 'Finset 上的双计数恒等式形式化',
        agentId: 'sage-turing',
        modelId: 'deepseek-v4',
        status: 'done',
        createdAt: day('2026-11-28', '19:20'),
        updatedAt: day('2026-11-28', '20:06'),
        prompt: '把双计数恒等式形式化：先对 x 计数再对 y 计数，两种求和顺序结果相同。',
        summary:
            '陈述已通过编译：用 Finset.sum_comm 与 Finset.card_filter 组合，避免引入额外的多重集定义。语义审查确认量词顺序与原命题一致，可直接进入证明阶段。',
    },
    {
        id: 'c11',
        title: '同调群的可计算性讨论',
        agentId: 'verymath',
        modelId: 'a1-5',
        status: 'stopped',
        createdAt: day('2026-11-24', '13:30'),
        updatedAt: day('2026-11-24', '14:02'),
        prompt: '讨论有限单纯复形上同调群的可计算性，先不跑代码，只给判断。',
        summary:
            '结论是整数系数下同调群可计算但代价高：Smith 标准形的时间复杂度对边界矩阵规模是三次量级。任务在第二轮文献核对时被手动中止，已产出的笔记保留在工作空间。',
    },
    {
        id: 'c12',
        title: 'Schur 定理的 Lean 证明重构',
        agentId: 'sage-turing',
        modelId: 'kimi-code',
        status: 'failed',
        createdAt: day('2026-11-18', '10:40'),
        updatedAt: day('2026-11-18', '11:30'),
        prompt: '把 Schur 定理现有的 Lean 证明重构成更短的版本，去掉临时引理。',
        summary:
            '重构在中间引理处失败：删掉临时引理后，主证明里的模算术步骤无法由 omega 自动闭合，需要补一个关于模幂的手工引理。失败位置与依赖已记录，可从断点继续。',
    },
];

/** 轻量会话只保留一轮问答：摘要就是列表页的预览文案来源。 */
const archivedConversations: readonly Conversation[] = ARCHIVE_SEEDS.map(item => ({
    id: item.id,
    title: item.title,
    agentId: item.agentId,
    modelId: item.modelId,
    mode: 'deep' as const,
    status: item.status,
    createdAt: item.createdAt,
    updatedAt: item.updatedAt,
    messages: [
        {
            id: `${item.id}-m1`,
            role: 'user' as const,
            type: 'text' as const,
            status: 'done' as const,
            createdAt: item.createdAt,
            content: item.prompt,
        },
        {
            id: `${item.id}-m2`,
            role: 'agent' as const,
            type: 'text' as const,
            status: item.status === 'failed' ? ('failed' as const) : ('done' as const),
            agentId: item.agentId,
            modelId: item.modelId,
            createdAt: item.updatedAt,
            content: item.summary,
        },
    ],
    files: [],
    graph: [],
    progress: item.status === 'done' ? 100 : undefined,
}));

export const SEED_CONVERSATIONS: readonly Conversation[] = [
    /* 状态样本排在前面：最近对话首屏就能看到排队 / 运行 / 完成 / 部分完成 / 失败。 */
    conversationQueued,
    conversationDone,
    conversationPartial,
    conversation1,
    conversation2,
    conversation3,
    conversation4,
    conversation5,
    /* 九个产物类型的样例（同一道 Mantel 定理的完整研究线）：时间落在 12-04，
       不抢「今天」的最近对话，从「查看全部」或深链 ?c=case-reading 进入。 */
    ...CASE_CONVERSATIONS,
    ...archivedConversations,
];
