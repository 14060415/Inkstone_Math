import type {
    Activity,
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

function think(
    id: string,
    durationSeconds: number,
    detail: string,
    status: Activity['status'] = 'done'
): Activity {
    return { id, kind: 'thinking', title: '思考', status, durationSeconds, detail };
}

function tool(
    id: string,
    title: string,
    detail: string,
    status: Activity['status'] = 'done'
): Activity {
    return { id, kind: 'tool', title, status, detail };
}

/* ------------------------------------------------------------------ */
/* 会话零组：任务状态样本（排队 / 完成 / 部分完成）                     */
/*                                                                    */
/* 「提交与排队」「完成或失败」这两段流程在原种子里只有运行中与失败两个   */
/* 点位。这里各补一条真实感的会话，让最近对话里能同时看到               */
/* 排队中 / 运行中 / 已完成 / 部分完成 / 失败五种形态。                 */
/* ------------------------------------------------------------------ */

const cqFiles: WorkspaceFile[] = [
    file('fq-1', 'upload', 'boole-inequality.pdf', 'PDF', '860 KB', 'user', {
        createdAt: T('15:52'),
        previewKind: 'pdf',
        previewUrl: '/samples/boole-inequality.pdf',
    }),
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
        previewUrl: '/samples/sylow-dependency.svg',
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
        id: 'md-1b',
        role: 'agent',
        type: 'reasoning',
        status: 'done',
        agentId: 'sage-turing',
        modelId: 'deepseek-v4',
        createdAt: T('13:09'),
        activities: [
            think(
                'cd-a-1',
                2.8,
                '按用户约束锁定范围为 Sylow 第一定理（存在性与指数公式），跳过共轭性；优先检索 Mathlib4 中 `GroupTheory.Sylow` 与素因子幂次分解引理，避免重复构造群作用框架。'
            ),
            tool(
                'cd-a-2',
                '检索 Mathlib 定义',
                'lean.search() · 定位 `exists_isPGroup_of_dvd_card` 与 `card_pSubsets_mod_p`'
            ),
            tool(
                'cd-a-3',
                '拆解依赖引理',
                'dag.build() · 将轨道-稳定子（d2）与 p-子集计数（d3）挂入证明 DAG'
            ),
        ],
        content: '已定位 Mathlib4 既有定义并完成证明 DAG 拆解。',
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
        id: 'md-2b',
        role: 'agent',
        type: 'reasoning',
        status: 'done',
        agentId: 'sage-turing',
        modelId: 'deepseek-v4',
        createdAt: T('13:26'),
        activities: [
            think(
                'cd-a-4',
                3.6,
                '由 `exists_isPGroup_of_dvd_card` 取到极小/最大 p-子群后，用 `IsPGroup.card_eq_or_dvd` 与 `Nat.factorization` 闭合指数公式 `P.index = p ^ ...`，随后交由独立 Lean 内核终审。'
            ),
            tool(
                'cd-a-5',
                '生成 Lean 4 证明',
                'prover.emit() · 补全 `Sylow.lean` 轨道-稳定子与指数分解证明体'
            ),
            tool(
                'cd-a-6',
                'Lean 内核终审',
                'lean.check() · Mathlib4 @ v4.19 编译通过（0 error / 0 sorry / 无新增公理，41 s）'
            ),
            tool(
                'cd-a-7',
                '归档检查报告与 DAG',
                'artifacts.save() · 输出 `sylow-check-report.md`、`sylow-dag.json`、`sylow-dependency.png`'
            ),
        ],
        content: 'Lean 4 证明已通过内核终审并归档全部产物。',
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
        id: 'mp-1b',
        role: 'agent',
        type: 'reasoning',
        status: 'done',
        agentId: 'co-forest',
        modelId: 's2',
        createdAt: T('14:46'),
        activities: [
            think(
                'cp-a-1',
                4.2,
                '沿着树宽 k 分解树把全局同态计数拆为相邻 bag 交集上的条件乘积，优先打通主链 O(n^{k+1}) 复杂度界，再单独检验多重边修正与 k(n) 渐近两条分支。'
            ),
            tool(
                'cp-a-2',
                '组织研究方向',
                '建立主命题 p1，确定「因子图乘积 → bag 归约 → 单 bag 上界」主链'
            ),
            tool(
                'cp-a-3',
                '分解待解决问题',
                '拆出引理 P1/P2（已闭合）、多重边重数修正（P4）与变树宽渐近（P5）'
            ),
            tool(
                'cp-a-4',
                '校验中间结论',
                '按度数直接修正多重边失败：缺少一般重数上界（写入节点 p4）',
                'failed'
            ),
            tool(
                'cp-a-5',
                '审阅研究结果',
                '第 6 轮资源耗尽，标为部分完成并保留 P4 / P5 待续推节点'
            ),
        ],
        content: '第 6 轮协同展开完成：主链 P1–P3 闭合，P4 否决原因与 P5 待办已落图。',
    },
    {
        id: 'mp-2',
        role: 'agent',
        type: 'text',
        status: 'done',
        agentId: 'co-forest',
        modelId: 's2',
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
    modelId: 's2',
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
    file('f1-1', 'upload', 'random-ksat-thresholds.pdf', 'PDF', '2.4 MB', 'user', {
        createdAt: T('10:02'),
        previewKind: 'pdf',
        previewUrl: '/samples/random-ksat-thresholds.pdf',
    }),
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
        previewUrl: '/samples/moment-bounds.svg',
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
        id: 'm1-1b',
        role: 'agent',
        type: 'reasoning',
        status: 'done',
        agentId: 'verymath',
        modelId: 'deepseek-v4',
        createdAt: T('10:05'),
        activities: [
            think(
                'c1-a-0',
                2.4,
                '先读取上传的 3-SAT 相变笔记与阈值文献，按 Frame 阶段把不可满足侧（一阶矩上界）与可满足侧（二阶矩下界）拆成两条独立引理。'
            ),
            tool(
                'c1-a-0b',
                '检索相变阈值文献',
                'paper.read() · 对齐 Monasson 1999 退火边界与 Achlioptas–Moore 二阶矩常数'
            ),
            tool(
                'c1-a-0c',
                '整理初始引理陈述',
                'lemma.frame() · 生成引理 1（m/n ≥ 4.51）与引理 2（m/n ≤ 4.03）'
            ),
        ],
        content: '已读取附件并完成 Frame 阶段的双向引理拆解。',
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
        id: 'm1-5b',
        role: 'agent',
        type: 'reasoning',
        status: 'done',
        agentId: 'verymath',
        modelId: 'deepseek-v4',
        createdAt: T('10:39'),
        activities: [
            think(
                'c1-a-6',
                3.1,
                '先检验 Friedgut 熵方法直接界定阈值是否能将下界推过 4.10；若常数差过大则留存失败节点 n4，立即改写为 Fourier 基底上的二阶矩估计。'
            ),
            tool(
                'c1-a-7',
                '尝试 Friedgut 熵方法',
                '数值核对常数差 0.09，未满足 m/n ≤ 4.10 目标，记入节点 n4',
                'failed'
            ),
            tool(
                'c1-a-8',
                '切换 Fourier 基底二阶矩估计',
                '正在核对局部引理独立性条件并写入子问题节点 n5',
                'running'
            ),
        ],
        content: '已记录 Friedgut 熵方法失败尝试（n4），正在推进 Fourier 基底二阶矩收紧（n5）。',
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
    file('f2-1', 'upload', 'ekr-survey.pdf', 'PDF', '1.1 MB', 'user', {
        createdAt: T('09:12'),
        previewKind: 'pdf',
        previewUrl: '/samples/ekr-survey.pdf',
    }),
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
        id: 'm2-1b',
        role: 'agent',
        type: 'reasoning',
        status: 'done',
        agentId: 'sage-turing',
        modelId: 'deepseek-v4',
        createdAt: T('09:16'),
        activities: [
            think(
                'c2-a-1',
                3.4,
                '需确保形式化陈述严格忠实于自然语言命题：用 `Finset (Fin n)` 表达 [n] 的子集，优先用含固定元素 0 的滤子基数替代直接写组合数，降低后续归纳与双射证明摩擦，并在检查点请求人工确认。'
            ),
            tool(
                'c2-a-2',
                '检索 Mathlib4 定义',
                'lean.search() · 确认 `Finset.card` 与 `(s ∩ t).Nonempty` 在 Mathlib4 可直接复用'
            ),
            tool(
                'c2-a-3',
                '生成 Lean 4 陈述',
                'formalize.statement() · 输出 `ekr_bound` 并写入 `EKR.lean`'
            ),
            tool(
                'c2-a-4',
                'Lean 类型检查',
                'lean.typecheck() · 陈述签名编译通过，零隐式类型转换告警'
            ),
            tool(
                'c2-a-5',
                '生成语义审查清单',
                'checkpoint.prepare() · 整理研究对象、假设、量词依赖与结论项核对表（待签字）'
            ),
        ],
        content: '已完成陈述形式化与类型检查，生成语义审查检查点等待确认。',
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
/* 会话三：CoForest · Y 型河网正稳态的存在与唯一性（运行中，问题森林）  */
/* ------------------------------------------------------------------ */

const c3Files: WorkspaceFile[] = [
    file('f3-1', 'upload', 'river-steady-state.md', 'Markdown', '2.7 KB', 'user', {
        createdAt: T('08:40'),
        previewKind: 'markdown',
        excerpt: `# Y 型河网正稳态的存在与唯一性（zsy-20260605-p27-s01）

考虑 Y 型河网上的单物种反应—扩散—平流（RDA）模型，上游支流 $I_1, I_2$ 汇入下游干流 $I_0$，截面权重满足 $A_0 = A_1 + A_2$。
记零解处线性化特征值问题的主特征值为 $\\lambda_1$（对应正特征函数 $\\psi = (\\psi_0, \\psi_1, \\psi_2)$）。

1. 证明正稳态 $U = (U_0, U_1, U_2)$ 存在的充要条件：正稳态存在 $\\Longleftrightarrow \\lambda_1 > 0$；
2. 证明当正稳态存在时必**唯一**。`,
    }),
    file('f3-2', 'output', 'proof/river-steady-state-draft.md', 'Markdown', '11.4 KB', 'agent', {
        agentId: 'co-forest',
        nodeId: 'rs1',
        createdAt: T('08:58'),
        previewKind: 'markdown',
        excerpt: `# Y 型河网正稳态存在与唯一性 · 协同求解草稿（第 3 轮）

## 1. 自伴变量代换（节点 RS2 · 已验证）
令 $u_i(x) = e^{\\beta x} v_i(x)$（$\\beta = \\frac{q}{2d}$，$\\gamma = r - \\frac{q^2}{4d}$），$A_0 = A_1 + A_2$ 消去对流项后化为 Y 型网络上的半线性 Robin–Kirchhoff 问题：
$$d v_i'' + \\gamma v_i - r e^{\\beta x} v_i^2 = 0.$$

## 2. 存在性充要条件（节点 RS3 / RS4 · 已验证）
- **必要性**：正稳态方程对主特征函数 $\\Phi$ 作内积，得 $\\lambda_1 \\int_\\Gamma A_i v_i \\Phi_i = r \\int_\\Gamma A_i e^{\\beta x} v_i^2 \\Phi_i > 0$，故 $\\lambda_1 > 0$。
- **充分性**：当 $\\lambda_1 > 0$ 时，取足够小的 $\\varepsilon \\Phi$ 与足够大的 $M \\Phi$（或大常数）构造有序上下解，经单调迭代即得正稳态。

## 3. 唯一性收口（节点 RS6 · 正在校验）
对任意两个正解 $v, w$，考察比值 $z = v / w$ 的散度型方程，并以 $(z - 1)^+$ 为检验函数证明 $v \\le w$，对称互换即得唯一性。`,
    }),
    file('f3-3', 'output', 'forest/river-steady-state-forest.json', 'JSON', '3.1 KB', 'agent', {
        agentId: 'co-forest',
        nodeId: 'rs1',
        createdAt: T('09:02'),
        previewKind: 'json',
        excerpt: `{
  "sampleId": "zsy-20260605-p27-s01",
  "domain": "偏微分方程 · 非线性网络边值问题",
  "round": 3,
  "nodes": [
    { "id": "rs1", "kind": "main_theorem", "status": "pending" },
    { "id": "rs2", "kind": "lemma", "status": "verified" },
    { "id": "rs3", "kind": "lemma", "status": "verified" },
    { "id": "rs4", "kind": "lemma", "status": "verified" },
    { "id": "rs5", "kind": "failed_attempt", "status": "failed", "reason": "第1-2轮唯一性论证在半途截断" },
    { "id": "rs6", "kind": "sub_problem", "status": "waiting_confirm" }
  ]
}`,
    }),
];

const c3Graph: GraphNode[] = [
    node('rs1', null, 'main_theorem', '主命题：正稳态存在 ⟺ λ₁ > 0，且存在时唯一', 'partial', ['rs2', 'rs3', 'rs4'], {
        messageId: 'm3-2',
        body: '结合题目给定的生物持久性等价条件，确立单物种持久性 ⟺ 正稳态存在 ⟺ λ₁ > 0 的三向等价与正解唯一性。',
        formula: '\\text{正稳态存在} \\Longleftrightarrow \\lambda_1 > 0',
        why: '存在性双向已验证，第 3 轮正在校验唯一性商比收口（rs6）。',
    }),
    node('rs2', 'rs1', 'lemma', '引理 L1：指数变换 uᵢ = e^(βx)vᵢ 化为自伴 Robin–Kirchhoff 半线性方程', 'resolved', [], {
        messageId: 'm3-2',
        inherited: true,
        body: '取 β = q/(2d) 消去一阶平流项；由于 A₀ = A₁ + A₂，交汇处通量自动抵消多余项，变为纯 Kirchhoff 条件，使线性化算子自伴。',
        formula: 'd v_i\'\' + \\gamma v_i - r e^{\\beta x} v_i^2 = 0,\\quad \\gamma = r - \\frac{q^2}{4d}',
        why: '与「Y 型河网主特征函数分类」共用同款自伴变量代换，作为继承记忆复用。',
    }),
    node('rs3', 'rs1', 'lemma', '引理 L2：必要性——与主特征函数 Φ 内积推得 λ₁ > 0', 'resolved', ['rs2'], {
        messageId: 'm3-2',
        body: '将正稳态 vᵢ 满足的方程乘以 Aᵢ Φᵢ 并在三条边上积分，分部积分后边界与交汇项全部相消，余下 λ₁ ∫ Aᵢ vᵢ Φᵢ = r ∫ Aᵢ e^(βx) vᵢ² Φᵢ > 0，直接迫使 λ₁ > 0。',
        formula: '\\lambda_1 \\sum_{i=0}^2 A_i \\int_{I_i} v_i \\Phi_i\\,dx = r \\sum_{i=0}^2 A_i \\int_{I_i} e^{\\beta x} v_i^2 \\Phi_i\\,dx > 0',
        why: '严格依赖 Φ > 0 与非线性项严格正性。',
    }),
    node('rs4', 'rs1', 'lemma', '引理 L3：充分性——εΦ 与 MΦ 构造上下解单调迭代得正稳态', 'resolved', ['rs2'], {
        messageId: 'm3-2',
        body: '当 λ₁ > 0 时，足够小的下解 v₋ = εΦ 满足 dv₋\'\' + γv₋ - re^(βx)v₋² > 0，大上解取正常数（原变量中对应 u₊ ≡ C ≥ 1），由极大值原理与单调迭代构造严格正稳态。',
        why: '第 1–2 轮审阅已确认存在性双向推理可靠。',
    }),
    node('rs5', 'rs1', 'failed_attempt', '第 1–2 轮截断缺口：唯一性商比论证未写完（partial）', 'abandoned', [], {
        messageId: 'm3-3',
        feedback: '前两轮均在导出 z=v/w 微分方程时截断，审阅判定为 partial',
        body: '前两轮草稿在推出“But the differential equation gives”附近截断，未完成散度形式整合与 (z-1)⁺ 检验。该失败记录保留，第 3 轮定向补全。',
        why: '来自历史审阅反馈，明确标注缺口边界。',
    }),
    node('rs6', 'rs1', 'sub_problem', '子问题：第 3 轮补全 z = v/w 散度形式与 (z-1)⁺ 检验唯一性', 'open', ['rs5'], {
        messageId: 'm3-3',
        body: '设 v, w 为两个正稳态，记 z = v/w。验证 (Aᵢ wᵢ² zᵢ\')\' = (r/d) Aᵢ e^(βx) wᵢ² vᵢ (zᵢ - 1) 在交汇点满足通量平衡，以 (z-1)⁺ 测试得 ∫ wᵢ² |(z-1)⁺\'|² ≤ 0，从而 v ≤ w；互换角色即得 v ≡ w。',
        formula: 'z = \\frac{v}{w},\\quad (z-1)^+ \\equiv 0 \\implies v \\le w',
        why: '补齐后将交由专家核验完整证明链。',
    }),
];

const c3Messages: Message[] = [
    {
        id: 'm3-1',
        role: 'user',
        type: 'text',
        status: 'done',
        createdAt: T('08:40'),
        attachments: [c3Files[0]],
        content:
            '用 CoForest 协同证明 Y 型河网单物种反应—扩散—平流模型正稳态的存在性与唯一性：证明正稳态存在当且仅当 $\\lambda_1 > 0$，且存在时必唯一。',
    },
    {
        id: 'm3-1b',
        role: 'agent',
        type: 'reasoning',
        status: 'done',
        agentId: 'co-forest',
        modelId: 's2',
        createdAt: T('08:49'),
        activities: [
            think(
                'c3-a-0',
                4.1,
                '先继承「Y 型河网特征函数分类」中的自伴变量代换 uᵢ = e^(βx)vᵢ（节点 rs2），将存在性拆为与主特征函数 Φ 作内积（必要性 rs3）和 εΦ / MΦ 上下解单调迭代（充分性 rs4），再推演唯一性商比估计。'
            ),
            tool(
                'c3-a-0b',
                '组织研究方向',
                '复用继承记忆 rs2，拆出存在性双向引理（rs3 / rs4）与唯一性收口'
            ),
            tool(
                'c3-a-0c',
                '整理中间结论',
                '完成存在性充要条件（正稳态 ⟺ λ₁ > 0）全部推导步骤'
            ),
            tool(
                'c3-a-0d',
                '审阅研究结果',
                '第 1–2 轮审阅 verdict: partial · 指出末尾 z=v/w 唯一性论证截断（节点 rs5）',
                'failed'
            ),
        ],
        content: '前两轮已完成存在性双向论证，并锁定唯一性商比截断缺口（rs5）。',
    },
    {
        id: 'm3-2',
        role: 'agent',
        type: 'text',
        status: 'done',
        agentId: 'co-forest',
        modelId: 's2',
        createdAt: T('08:52'),
        graphNodeIds: ['rs1', 'rs2', 'rs3', 'rs4'],
        content: `### 第 2 轮进展：存在性双向已闭合，正在补齐唯一性

1. **自伴化（节点 RS2）**：经指数代换 $u_i(x) = e^{\\beta x}v_i(x)$（$\\beta = \\frac{q}{2d}$），交汇条件 $A_0 = A_1 + A_2$ 消去对流项，化归为自伴 Robin–Kirchhoff 半线性系统；
2. **必要性（节点 RS3）**：与主特征函数 $\\Phi$ 作内积，正非线性项直接迫使 $\\lambda_1 > 0$；
3. **充分性（节点 RS4）**：在 $\\lambda_1 > 0$ 时以 $\\varepsilon \\Phi$ 与大上解构造有序上下解，单调迭代得出正稳态。

第 1–2 轮审阅指出**唯一性证明在末尾截断**（标为 \`partial\`，记入节点 RS5），第 3 轮正在补全商比 $z = v/w$ 的检验步骤。`,
    },
    {
        id: 'm3-3',
        role: 'agent',
        type: 'reasoning',
        status: 'running',
        agentId: 'co-forest',
        modelId: 's2',
        createdAt: T('09:04'),
        activities: [
            {
                id: 'a3-think',
                kind: 'thinking',
                title: '思考',
                status: 'done',
                durationSeconds: 3.2,
                detail: '第 1–2 轮已将存在性（正稳态 ⟺ λ₁ > 0）完整证出，唯一性在“z=v/w 满足的微分方程”处截断。第 3 轮需显式写出散度形式并检验交汇处的 Kirchhoff 边界项全部相消。',
            },
            {
                id: 'a3-review',
                kind: 'tool',
                title: '审阅研究结果',
                status: 'done',
                detail: '已回溯第 1–2 轮 partial 意见（节点 rs5），锁定唯一性收口为唯一未闭合项',
            },
            {
                id: 'a3-verify',
                kind: 'tool',
                title: '校验研究结果',
                status: 'running',
                detail: '正在校验 z = v/w 的散度型方程与 (z-1)⁺ 测试在交汇处与外端点的符号',
            },
        ],
        content: `第 3 轮协同校验中：正在补全并校验商比 $z = v/w$ 的散度形式与 $(z-1)^+$ 检验步骤，闭合唯一性证明（节点 rs6）。`,
    },
];

const conversation3: Conversation = {
    id: 'c3',
    title: 'Y 型河网正稳态的存在与唯一性',
    agentId: 'co-forest',
    modelId: 's2',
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
            id: 'm4-1b',
            role: 'agent',
            type: 'reasoning',
            status: 'done',
            agentId: 'verymath',
            modelId: 's2',
            createdAt: T('08:11'),
            activities: [
                think(
                    'c4-a-1',
                    3.9,
                    '尝试避开度理论与同调群，将 Sⁿ → ℝⁿ 连续对径映射离散化为单纯剖分与 Tucker 引理等价组合覆盖问题，并测试关键维数依赖不等式能否自动闭合。'
                ),
                tool(
                    'c4-a-2',
                    '检索初等组合覆盖路线',
                    'literature.search() · 匹配八面体剖分与 Ky Fan 组合引理替代路线'
                ),
                tool(
                    'c4-a-3',
                    '运行符号计算核验',
                    'symbolic.solve() · 覆盖引理维数依赖不等式求解超时（600 s），保留 3 次尝试记录',
                    'failed'
                ),
            ],
            content: '初等组合覆盖路线在维数依赖不等式核验时内核超时（600 s）。',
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
    modelId: 's2',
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
            id: 'm5-1b',
            role: 'agent',
            type: 'reasoning',
            status: 'done',
            agentId: 'co-forest',
            modelId: 's2',
            createdAt: T('07:41'),
            activities: [
                think(
                    'c5-a-1',
                    2.1,
                    '遵循用户指令只给求解方向不跑完整搜索：先用 G(n,p) 一阶矩删除法给出基准下界 (k / log k)^(3/2)，再标出随机过程（Kim / Bohman）局部修正方向。'
                ),
                tool(
                    'c5-a-2',
                    '组织研究方向',
                    '建立主命题节点 r1：G(n,p) 一阶矩基准 + 局部修正支线'
                ),
                tool(
                    'c5-a-3',
                    '分解待解决问题',
                    '产出方向摘要后按用户手动中止停止深层展开'
                ),
            ],
            content: '已确立一阶矩与局部修正方向，任务随后手动中止。',
        },
        {
            id: 'm5-2',
            role: 'agent',
            type: 'text',
            status: 'done',
            agentId: 'co-forest',
            modelId: 's2',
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
    readonly creditsVariant?: 'balance' | 'limit';
    readonly createdAt: string;
    readonly updatedAt: string;
    readonly prompt: string;
    readonly reasoningSummary: string;
    readonly activities: readonly Activity[];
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
        reasoningSummary: '已检索 5 篇三维 Kakeya 核心文献，对齐不同工作对 δ-管状集交叠估计的记号差异。',
        activities: [
            think(
                'c6-a-1',
                3.5,
                '先按时间线锚定 Fefferman 反例、Wolff 刷子论证、Katz–Tao 多项式方法与 Wang–Zahl 三维突破，再重点对比后续把维数下界推过 2.5 的两条技术路径。'
            ),
            tool('c6-a-2', '检索文献', 'arxiv.search() · 筛出 5 篇三维 Kakeya 与管状集交叠估计关键论文'),
            tool('c6-a-3', '交叉核对记号', 'notes.align() · 统一各篇关于 δ-管状集覆盖数与重数条件的写法'),
            tool('c6-a-4', '整理研究报告', 'report.write() · 汇总路线脉络与当前瓶颈'),
        ],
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
        reasoningSummary: '绕开筛法主项估计，采用最小素因子分类计数推导显式常数 480。',
        activities: [
            think(
                'c7-a-1',
                2.9,
                '不使用 Selberg/Brun 筛法时，可将区间 (x, x+y] 中的合数按最小素因子 p ≤ √(x+y) 划分，并结合 Chebyshev 阶估计控制余项得到显式常数。'
            ),
            tool('c7-a-2', '初等计数推导', 'work.derive() · 按最小素因子上界化简区间内合数覆盖密度'),
            tool('c7-a-3', '常数复核计算', 'python.check() · 数值检验小素数区间阈值，确定显式系数 480'),
        ],
        summary:
            '得到相邻素数间隙不超过 480 倍对数平方的显式估计。关键步骤是把区间内的合数按最小素因子分类计数，绕开筛法里的主项估计；常数还有很大压缩空间。',
    },
    {
        id: 'c8',
        title: 'Ghys 猜想与圆周映射的刚性',
        agentId: 'verymath',
        modelId: 's2',
        status: 'insufficient_credits',
        creditsVariant: 'balance',
        createdAt: day('2026-12-03', '14:30'),
        updatedAt: day('2026-12-03', '15:20'),
        prompt: 'Ghys 猜想现在有哪些可验证的特殊情形？想把结论整理成一条清晰的推理链。',
        reasoningSummary: '已拆出共轭性与临界点有限两类可验证特殊情形，因墨点不足在深度验证前暂停。',
        activities: [
            think(
                'c8-a-1',
                3.2,
                '围绕圆周微分同胚的解析扰动与旋转数稳定性，把 Ghys 猜想拆成「解析共轭性」与「有限临界点刚性」两个可独立核查的分支。'
            ),
            tool('c8-a-2', '检索动力系统文献', 'arxiv.search() · 定位旋转数局部稳定性引理与已发表特殊情形'),
            tool('c8-a-3', '梳理推理链', 'lemma.chain() · 整理初步推导链，等待补充算力后继续展开'),
        ],
        summary:
            '把猜想拆成两个相对独立的命题：圆周映射在解析扰动下的共轭性，以及临界点有限时的刚性。已发表的特殊情形都依赖同一个引理——旋转数在解析扰动下局部稳定。',
    },
    {
        id: 'c9',
        title: 'Ramsey 数 R(3,9) 的下界改进',
        agentId: 'co-forest',
        modelId: 's2',
        status: 'done',
        createdAt: day('2026-12-02', '09:10'),
        updatedAt: day('2026-12-02', '09:48'),
        prompt: '用 CoForest 递归搜索 R(3,9) 的构造下界，每一轮保留失败分支的原因。',
        reasoningSummary: '在 4 条构造分支上完成协同搜索，2 条命中 R(3,9) ≥ 36，2 条记为独立数超限失败。',
        activities: [
            think(
                'c9-a-1',
                4.0,
                '在 35 阶循环/局部对称图族上构造无三角形图，并行检验最大独立集是否严格小于 9；不满足条件的分支保留反例独立集并写入节点原因。'
            ),
            tool('c9-a-2', '组织研究方向', '拆解为 4 条循环差集构造分支并挂入问题森林'),
            tool('c9-a-3', '校验中间结论', '其中 2 条分支出现 9 元独立集，已记录反例并标记放弃', 'failed'),
            tool('c9-a-4', '审阅研究结果', '其余 2 条分支验证无三角形且 α(G) < 9，确立 R(3,9) ≥ 36'),
        ],
        summary:
            '递归搜索在 4 条构造分支上给出 R(3,9) ≥ 36 的显式图，其中 2 条分支因临界图不满足独立数条件判为失败。失败原因已写入节点，下一轮可换随机种子重试。',
    },
    {
        id: 'c10',
        title: 'Finset 上的双计数恒等式形式化',
        agentId: 'sage-turing',
        modelId: 'deepseek-v4',
        status: 'insufficient_credits',
        creditsVariant: 'limit',
        createdAt: day('2026-11-28', '19:20'),
        updatedAt: day('2026-11-28', '20:06'),
        prompt: '把双计数恒等式形式化：先对 x 计数再对 y 计数，两种求和顺序结果相同。',
        reasoningSummary: '已完成 `Finset.sum_comm` 与 `Finset.card_filter` 组合陈述并编译通过，进入证明前因墨点不足暂停。',
        activities: [
            think(
                'c10-a-1',
                2.5,
                '将双计数谓词 `R : α → β → Prop` 直接落在 `Finset.product` 与 `Finset.sum_comm` 上，避免手写重集计数引理。'
            ),
            tool('c10-a-2', '检索 Mathlib4 定义', 'lean.search() · 匹配 `Finset.sum_comm` 与 `Finset.card_filter`'),
            tool('c10-a-3', 'Lean 陈述编译检查', 'lean.typecheck() · 语义审查与量词顺序校验通过'),
        ],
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
        reasoningSummary: '已完成 Smith 标准形复杂度判断与边界矩阵规模分析，第 2 轮文献核对时手动中止。',
        activities: [
            think(
                'c11-a-1',
                2.2,
                '按整数系数链复形边界矩阵 ∂_k 给出 Smith 标准形可计算性结论与 O(m^3) 量级代价，先不生成稀疏消元代码。'
            ),
            tool('c11-a-2', '分析算法复杂度', 'complexity.check() · 核对整数矩阵 Smith 标准形三次复杂度界'),
            tool('c11-a-3', '第二轮文献核对', '已整理参考笔记，随后按用户操作手动中止任务'),
        ],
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
        reasoningSummary: '重构在主证明模算术闭合步骤失败，`omega` 无法直接消去模幂中间引理。',
        activities: [
            think(
                'c12-a-1',
                3.0,
                '尝试内联原证明中的 3 条辅助引理并改写为单定理结构，观察 `omega` 与 `simp` 能否自动闭合剩余目标。'
            ),
            tool('c12-a-2', '重构 Lean 证明脚本', 'prover.refactor() · 移除 3 条临时引理，合并主证明分支'),
            tool(
                'c12-a-3',
                'Lean 内核编译检查',
                'lean.check() · `omega` 在模幂步超时未闭合，需补手工模幂引理',
                'failed'
            ),
        ],
        summary:
            '重构在中间引理处失败：删掉临时引理后，主证明里的模算术步骤无法由 omega 自动闭合，需要补一个关于模幂的手工引理。失败位置与依赖已记录，可从断点继续。',
    },
];

/** 轻量会话补齐模型思考与工具调用记录，保证列表打开每条历史对话都能展开执行过程。 */
const archivedConversations: readonly Conversation[] = ARCHIVE_SEEDS.map(item => ({
    id: item.id,
    title: item.title,
    agentId: item.agentId,
    modelId: item.modelId,
    mode: 'deep' as const,
    status: item.status,
    creditsVariant: item.creditsVariant,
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
            id: `${item.id}-m1b`,
            role: 'agent' as const,
            type: 'reasoning' as const,
            status: 'done' as const,
            agentId: item.agentId,
            modelId: item.modelId,
            createdAt: item.updatedAt,
            activities: item.activities,
            content: item.reasoningSummary,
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

/* ------------------------------------------------------------------ */
/* 并行多智能体回放样本：双曲空间极小子流形的 Ricci 曲率（GLM-5.3）      */
/* ------------------------------------------------------------------ */

const conversationRicciParallel: Conversation = {
    id: 'c-ricci-parallel',
    title: '双曲空间极小子流形的 Ricci 曲率',
    agentId: 'sage-turing',
    modelId: 'glm-5.3',
    mode: 'deep',
    status: 'done',
    createdAt: day('2026-12-05', '15:40'),
    updatedAt: day('2026-12-05', '15:54'),
    finishedAt: day('2026-12-05', '15:54'),
    progress: 100,
    messages: [
        {
            id: 'rc-m-1',
            role: 'user',
            type: 'text',
            status: 'done',
            createdAt: day('2026-12-05', '15:40'),
            attachments: [
                {
                    id: 'rc-up-1',
                    category: 'upload',
                    name: 'problem.md',
                    format: 'Markdown',
                    size: 1840,
                    source: 'user',
                    createdAt: day('2026-12-05', '15:40'),
                    previewKind: 'markdown',
                    excerpt: `# AdvancedMathBench · amb-p-cfcbd8150f5db7da

Let $M^n \\hookrightarrow \\mathbb{H}^{n+p}$ be an $n$-dimensional minimal submanifold immersed in the $(n+p)$-dimensional hyperbolic space of constant sectional curvature $-1$.
Prove that for every unit tangent vector $X \\in T_x M$, the Ricci curvature satisfies
$$\\operatorname{Ric}_M(X, X) \\le -(n - 1),$$
with equality at $x$ for all unit $X$ if and only if $M$ is totally geodesic at $x$.`,
                },
            ],
            content:
                '设 $M^n \\hookrightarrow \\mathbb{H}^{n+p}$ 为常截面曲率 $-1$ 的双曲空间中的 $n$ 维极小子流形。请全自动证明：对任意单位切向量 $X \\in T_x M$，其 Ricci 曲率满足 $\\operatorname{Ric}_M(X, X) \\le -(n-1)$，并给出等号成立的充要条件。',
        },
        {
            id: 'rc-m-2',
            role: 'agent',
            type: 'reasoning',
            status: 'done',
            agentId: 'sage-turing',
            modelId: 'glm-5.3',
            createdAt: day('2026-12-05', '15:41'),
            graphNodeIds: ['rc1', 'rc2', 'rc3', 'rc4'],
            content: '',
            activities: [
                {
                    id: 'rc-pre-1',
                    kind: 'tool',
                    title: '任务初始化与 Sandbox 环境准备',
                    status: 'done',
                    detail: 'init_sandbox · 校验任务配置，创建隔离 Sandbox 并准备符号计算与联网环境',
                },
                {
                    id: 'rc-pre-2',
                    kind: 'tool',
                    title: '模型可用性检查与账本初始化',
                    status: 'done',
                    detail: 'init_ledger · 检查 GLM-5.3 可用性，初始化任务账本（ledger）与共享经验库',
                },
                {
                    id: 'rc-g1-1',
                    kind: 'thinking',
                    title: '分析问题、制定策略与拆解子任务',
                    status: 'done',
                    durationSeconds: 14,
                    parallelGroupId: 'stage-1',
                    attemptId: 'g1-attempt-01-main',
                    actorRole: 'main',
                    attemptLabel: '主控调度 · 策略制定与整合',
                    parallelNote: '与 Explorer 并行 131.2s',
                    detail: '将目标分解为两条可并行攻关的子链：(1) 由 Gauss 方程推导双曲空间中子流形的 Ricci 曲率恒等式；(2) 利用极小性 $H = \\operatorname{tr} B = 0$ 消去平均曲率项并验证等号刚性。',
                },
                {
                    id: 'rc-g1-2',
                    kind: 'tool',
                    title: '动态创建子 Agent 并整合提交答案',
                    status: 'done',
                    parallelGroupId: 'stage-1',
                    attemptId: 'g1-attempt-01-main',
                    actorRole: 'main',
                    attemptLabel: '主控调度 · 策略制定与整合',
                    detail: 'spawn(explorer, prover, reviewer) · 汇合各分支结论并提交最终证明稿',
                },
                {
                    id: 'rc-g1-3',
                    kind: 'thinking',
                    title: '验证 Gauss 方程缩并项符号',
                    status: 'done',
                    durationSeconds: 11,
                    parallelGroupId: 'stage-1',
                    attemptId: 'g1-attempt-02-explorer',
                    actorRole: 'explorer',
                    attemptLabel: '探索分支 · 曲率张量缩并',
                    parallelNote: '与 Main 并行 131.2s',
                    detail: '在切空间标准正交基 $\\{e_1=X, e_2, \\dots, e_n\\}$ 下对 Gauss 方程关于 $i=1\\dots n$ 求和，核对常曲率 $-1$ 项给出 $-(n-1)$，并检查第二基本形式缩并项 $\\langle B(X,X), H\\rangle - \\sum_i \\|B(X,e_i)\\|^2$ 的符号约定。',
                },
                {
                    id: 'rc-g1-4',
                    kind: 'tool',
                    title: '符号探针核验',
                    status: 'done',
                    parallelGroupId: 'stage-1',
                    attemptId: 'g1-attempt-02-explorer',
                    actorRole: 'explorer',
                    attemptLabel: '探索分支 · 曲率张量缩并',
                    detail: '低维样本（n=2,3; p=1,2）张量缩并校验通过，确认负半定项无符号反转',
                },
                {
                    id: 'rc-g1-5',
                    kind: 'thinking',
                    title: '形式化全称等号刚性推演',
                    status: 'done',
                    durationSeconds: 9,
                    parallelGroupId: 'stage-1',
                    attemptId: 'g1-attempt-05-prover',
                    actorRole: 'prover',
                    attemptLabel: '证明执笔 · 刚性条件闭合',
                    detail: '若对所有单位 $X$ 等号成立，则 $\\sum_i \\|B(X,e_i)\\|^2 = 0 \\Rightarrow B(X, Y) = 0$ 对任意切向量 $X,Y$ 成立，即 $M$ 在 $x$ 点全测地。',
                },
                {
                    id: 'rc-g1-6',
                    kind: 'tool',
                    title: '独立全文审阅（PASS）',
                    status: 'done',
                    parallelGroupId: 'stage-1',
                    attemptId: 'g1-attempt-03-reviewer',
                    actorRole: 'reviewer',
                    attemptLabel: '独立审阅 · 终审校验',
                    parallelNote: '与 Prover 接力复核',
                    detail: 'review_verdict = PASS · 确认不依赖余维数 p=1 限制，极小性与全测地充要条件严密无缺口',
                },
                {
                    id: 'rc-post-1',
                    kind: 'tool',
                    title: '整理并导出证明文稿与求解进展',
                    status: 'done',
                    detail: 'export_delivery · 导出 proof/proof.md 与 4 节点证明蓝图进展',
                },
                {
                    id: 'rc-post-2',
                    kind: 'tool',
                    title: '保存求解轨迹并回收 Sandbox 资源',
                    status: 'done',
                    detail: 'archive_and_cleanup · 保存 logs/parallel-summary.json、经验记录与资源统计，释放容器',
                },
            ],
        },
        {
            id: 'rc-m-3',
            role: 'agent',
            type: 'text',
            status: 'done',
            agentId: 'sage-turing',
            modelId: 'glm-5.3',
            createdAt: day('2026-12-05', '15:54'),
            graphNodeIds: ['rc4'],
            content: `已完成 **AdvancedMathBench · amb-p-cfcbd8150f5db7da**（双曲空间极小子流形的 Ricci 曲率）的全自动证明并通过独立审阅（PASS，纯求解 13.58 分钟，含 4 个子智能体并行协作）。

### 核心证明

在点 $x \\in M$ 处取 $T_x M$ 的标准正交基 $\\{e_1, \\dots, e_n\\}$ 使 $e_1 = X$。由于环境空间 $\\mathbb{H}^{n+p}$ 具有常截面曲率 $-1$，由 Gauss 方程对任意 $i \\in \\{1, \\dots, n\\}$ 有
$$
\\langle R^M(X, e_i) e_i, X \\rangle = -\\bigl(1 - \\delta_{1i}\\bigr) + \\langle B(X, X), B(e_i, e_i) \\rangle - \\|B(X, e_i)\\|^2.
$$

1. **求迹得 Ricci 曲率**：对 $i = 1, \\dots, n$ 求和，记平均曲率向量 $H = \\sum_{i=1}^n B(e_i, e_i)$，得到
$$
\\operatorname{Ric}_M(X, X) = -(n - 1) + \\langle B(X, X), H \\rangle - \\sum_{i=1}^n \\|B(X, e_i)\\|^2.
$$
2. **代入极小性条件**：因 $M$ 为极小子流形，故 $H = 0$，从而
$$
\\operatorname{Ric}_M(X, X) = -(n - 1) - \\sum_{i=1}^n \\|B(X, e_i)\\|^2 \\le -(n - 1).
$$
3. **等号成立充要条件**：对一切单位切向量 $X \\in T_x M$ 取等，当且仅当 $\\sum_{i=1}^n \\|B(X, e_i)\\|^2 = 0$，即对所有 $X, Y \\in T_x M$ 恒有 $B(X, Y) = 0$，等价于 $M$ 在点 $x$ 处全测地。

完整证明稿与并行执行日志已归档至右侧工作空间。`,
        },
    ],
    files: [
        {
            id: 'rc-up-1',
            category: 'upload',
            name: 'problem.md',
            format: 'Markdown',
            size: 1840,
            source: 'user',
            createdAt: day('2026-12-05', '15:40'),
            previewKind: 'markdown',
            excerpt: `# AdvancedMathBench · amb-p-cfcbd8150f5db7da

Let $M^n \\hookrightarrow \\mathbb{H}^{n+p}$ be an $n$-dimensional minimal submanifold in $\\mathbb{H}^{n+p}(-1)$.
Prove $\\operatorname{Ric}_M(X, X) \\le -(n-1)$ for every unit $X \\in T_x M$, and characterize equality.`,
        },
        {
            id: 'rc-f-1',
            category: 'output',
            name: 'proof/proof.md',
            format: 'Markdown',
            size: 5120,
            source: 'agent',
            agentId: 'sage-turing',
            nodeId: 'rc4',
            taskId: 'task-ricci-parallel',
            artifactId: 'art-ricci-proof',
            mediaType: 'text/markdown',
            createdAt: day('2026-12-05', '15:54'),
            previewKind: 'markdown',
            excerpt: `# 双曲空间极小子流形的 Ricci 曲率上界与刚性证明

- **基准**：AdvancedMathBench · \`amb-p-cfcbd8150f5db7da\`
- **模型**：GLM-5.3（6 次执行，80 个上游请求，Main × Explorer 最长并行重叠 131.24 秒）
- **终审结论**：\`PASS\`

## 证明摘要
在标准正交标架下缩并 Gauss 方程并代入极小性 $H=0$，即得
$$\\operatorname{Ric}_M(X, X) = -(n-1) - \\sum_{i=1}^n \\|B(X, e_i)\\|^2 \\le -(n-1).$$
全称取等当且仅当第二基本形式 $B \\equiv 0$（点 $x$ 处全测地）。`,
        },
        {
            id: 'rc-f-2',
            category: 'output',
            name: 'logs/parallel-summary.json',
            format: 'JSON',
            size: 1460,
            source: 'agent',
            agentId: 'sage-turing',
            taskId: 'task-ricci-parallel',
            artifactId: 'art-ricci-logs',
            mediaType: 'application/json',
            createdAt: day('2026-12-05', '15:54'),
            previewKind: 'json',
            excerpt: `{
  "case": "01_ricci",
  "model": "glm-5.3",
  "solve_seconds": 814.62,
  "attempt_count": 6,
  "completed_requests": 80,
  "overlapping_request_pairs": 66,
  "max_overlap": { "roles": ["main", "explorer"], "seconds": 131.24 },
  "review_verdict": "PASS"
}`,
        },
    ],
    graph: [
        {
            id: 'rc4',
            parentId: null,
            type: 'main_theorem',
            summary: 'N4 · 双曲空间极小子流形 Ricci 曲率上界与全测地刚性闭合',
            status: 'verified',
            deps: ['rc2', 'rc3'],
            messageId: 'rc-m-3',
            body: '结合极小性消去平均曲率项与负半定项分析，完成 Ricci 曲率上界 -(n-1) 及全测地充要条件证明。',
            formula: '\\operatorname{Ric}_M(X, X) = -(n-1) - \\sum_{i=1}^n \\|B(X, e_i)\\|^2 \\le -(n-1)',
            why: '独立审阅 PASS，适用任意余维数 p ≥ 1。',
        },
        {
            id: 'rc2',
            parentId: 'rc4',
            type: 'lemma',
            summary: 'N2 · 常量曲率 −1 下 Gauss 方程求迹恒等式',
            status: 'verified',
            deps: ['rc1'],
            messageId: 'rc-m-3',
            body: '在正交切标架下对 Gauss 方程缩并，分离常曲率贡献 -(n-1) 与第二基本形式二次项。',
            formula: '\\operatorname{Ric}_M(X, X) = -(n-1) + \\langle B(X,X), H\\rangle - \\sum_i \\|B(X,e_i)\\|^2',
            why: '由 Explorer 子智能体与 Main 并行核验符号约定。',
        },
        {
            id: 'rc3',
            parentId: 'rc4',
            type: 'lemma',
            summary: 'N3 · 极小性 H=0 代入与全测地刚性刻画',
            status: 'verified',
            deps: [],
            messageId: 'rc-m-3',
            body: '由 H=0 推出上界，并证明对所有单位 X 取等等价于 B ≡ 0。',
            formula: '\\forall X,\\; \\sum_i \\|B(X,e_i)\\|^2 = 0 \\iff B_x \\equiv 0',
            why: 'Prover 完成等号充要推导，Reviewer 终审通过。',
        },
        {
            id: 'rc1',
            parentId: 'rc2',
            type: 'lemma',
            summary: 'N1 · 正交标架选取与第二基本形式低维符号探针',
            status: 'verified',
            deps: [],
            messageId: 'rc-m-2',
            body: '选取含 e₁=X 的局部标准正交基，在低维样本（n=2,3; p=1,2）上交叉验证张量缩并符号。',
            why: 'Explorer 并行探针核验无误。',
        },
    ],
};

const conversationTimeout: Conversation = {
    id: 'ct',
    title: '高维球面装球密度的线性规划上界搜索',
    agentId: 'verymath',
    modelId: 's2',
    mode: 'deep',
    status: 'timeout',
    createdAt: day('2026-12-04', '09:40'),
    updatedAt: day('2026-12-04', '14:40'),
    finishedAt: day('2026-12-04', '14:40'),
    failure: {
        reason: '单轮执行超时（5 小时）',
        detail: '在构造 24 维 Cohn–Elkies 辅助函数的半定规划高精度求解阶段达到单轮时限，已自动挂起。',
        retryable: true,
        recovery: '前 2 轮已完成的特征根定位与低阶多项式基已写入断点快照，可从断点继续，不必重算。',
    },
    files: [
        file('ft-1', 'upload', 'cohn-elkies-setup.md', 'Markdown', '6.4 KB', 'user', {
            createdAt: day('2026-12-04', '09:40'),
            previewKind: 'markdown',
            excerpt: `# 24 维球面装球线性规划上界配置

- 目标：在 $d = 24$ 下构造径向 Schwartz 函数 $f$，满足 $f(0) = \\hat{f}(0) > 0$、$f(x) \\le 0$（$|x| \\ge r$）且 $\\hat{f}(t) \\ge 0$。
- 数值要求：双精度以上求解器精度 $\\ge 10^{-12}$，保留中间系数断点快照。`,
        }),
        file('ft-2', 'output', 'experiments/cohn-elkies-checkpoint.json', 'JSON', '18.2 KB', 'agent', {
            agentId: 'verymath',
            nodeId: 'to2',
            createdAt: day('2026-12-04', '14:38'),
            previewKind: 'json',
            excerpt: `{
  "dimension": 24,
  "status": "timeout_checkpoint",
  "completedDegree": 28,
  "targetDegree": 42,
  "forcedRoots": [1.41421356, 2.0, 2.44948974],
  "bestUpperBound": 1.0000184,
  "resumable": true
}`,
        }),
    ],
    messages: [
        {
            id: 'mt-1',
            role: 'user',
            type: 'text',
            status: 'done',
            createdAt: day('2026-12-04', '09:40'),
            content:
                '在 $d = 24$ 维下用 Cohn–Elkies 线性规划法构造辅助径向 Schwartz 函数并收敛到精确装球上界；如果高精度求解耗时长，请保留中间断点。',
        },
        {
            id: 'mt-1b',
            role: 'agent',
            type: 'reasoning',
            status: 'done',
            agentId: 'verymath',
            modelId: 's2',
            createdAt: day('2026-12-04', '14:39'),
            activities: [
                think(
                    'ct-a-1',
                    3.8,
                    '将辅助函数按 Laguerre 正交多项式基截断至 42 阶并转化为半定规划约束，先在 28 阶固定 Leech 格特征根位置，再升级高精度求解器收紧上界。'
                ),
                tool(
                    'ct-a-2',
                    '构造正交多项式基',
                    'basis.build() · 生成 24 维径向 Laguerre 截断基（1–28 阶）并锚定强制双根'
                ),
                tool(
                    'ct-a-3',
                    '保存阶段断点快照',
                    'checkpoint.save() · 已归档 28 阶上界 1.0000184 至 experiments/cohn-elkies-checkpoint.json'
                ),
                tool(
                    'ct-a-4',
                    '高精度半定规划求解',
                    'sdp.solve(deg=42, prec=1e-12) · 单轮执行超时（5 小时），已保存断点快照',
                    'failed'
                ),
            ],
            content: '已完成前 28 阶基函数与特征根断点保存，42 阶高精度求解达到单轮时限后自动挂起。',
        },
        {
            id: 'mt-2',
            role: 'agent',
            type: 'text',
            status: 'done',
            agentId: 'verymath',
            modelId: 's2',
            createdAt: day('2026-12-04', '14:40'),
            graphNodeIds: ['to1', 'to2', 'to3'],
            content: `### 单轮执行超时 · 已保留断点快照

前两阶段已完成：24 维 Laguerre 多项式基（截断至 28 阶）与 Leech 格特征根分布已定位，当前得到过渡上界 $\\Delta_{24} \\le 1.0000184 \\cdot \\Delta_{\\mathrm{Leech}}$。

在将截断阶数提升至 $42$ 阶并启用 $10^{-12}$ 高精度半定规划求解时触发了 **5 小时单轮时限**。中间多项式系数与强制根断点已保存至 \`experiments/cohn-elkies-checkpoint.json\`，可直接从断点重试继续收敛。`,
        },
    ],
    graph: [
        node('to1', null, 'main_theorem', '主命题：d=24 球面装球 Cohn–Elkies 上界', 'pending', ['to2'], {
            messageId: 'mt-2',
        }),
        node('to2', 'to1', 'lemma', '引理：28 阶多项式基与强制双根定位（已保存断点）', 'verified', [], {
            messageId: 'mt-2',
        }),
        node('to3', 'to1', 'sub_problem', '子问题：42 阶高精度 SDP 求解（单轮超时挂起）', 'failed', ['to2'], {
            messageId: 'mt-2',
        }),
    ],
};

export const SEED_CONVERSATIONS: readonly Conversation[] = [
    /* 状态样本排在前面：最近对话首屏就能看到并行多智能体 / 资源繁忙 / 完成 / 部分完成 / 失败。 */
    conversationRicciParallel,
    conversationQueued,
    conversationDone,
    conversationPartial,
    conversation1,
    conversation2,
    conversation3,
    conversation4,
    conversation5,
    conversationTimeout,
    /* 九个产物类型的样例（同一道 Mantel 定理的完整研究线）：时间落在 12-04，
       不抢「今天」的最近对话，从「查看全部」或深链 ?c=case-reading 进入。 */
    ...CASE_CONVERSATIONS,
    ...archivedConversations,
];
