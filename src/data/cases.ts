/**
 * 九个产物类型的样例会话（Mantel 定理一条完整研究线）。
 *
 * 来源是 `ref/inkstone-math-artifacts.html` 的「示例问句与产出过程」：每个产物类型
 * 一条问句 + 模型思考 + Agent 循环 + 模型回答 + 产出文件。这里把它按原型的数据形状
 * 落成 Conversation，**不新增 Agent、不新增会话结构**：
 * - 研读 / 报告 / 证明 / 模型 / 实验 / 论文 / 清单 → verymath
 * - 探索证明树 → co-forest
 * - Lean 形式化 → sage-turing
 *
 * 消息一律三段：user 提问 → agent reasoning（思考 + 工具步）→ agent 正文。
 * 正文末尾统一挂一段「产出评估」（结论 + 成立 / 风险 / 建议），因为这一类产物的
 * 关键信息是「能信到什么程度」，不该只靠读者自己判断。
 */

import type { Activity, Conversation, GraphNode, Message, WorkspaceFile } from './types';

/** 案例排在同一天的凌晨到下午：不动 12-05 那批「今天」的状态样本。 */
const T = (value: string): string => `2026-12-04T${value}:00+08:00`;

function up(
    id: string,
    name: string,
    format: string,
    size: string | number,
    createdAt: string,
    extra: Partial<WorkspaceFile> = {}
): WorkspaceFile {
    return { id, category: 'upload', name, format, size, source: 'user', createdAt, ...extra };
}

function out(
    id: string,
    name: string,
    format: string,
    size: string | number,
    createdAt: string,
    extra: Partial<WorkspaceFile> = {}
): WorkspaceFile {
    return { id, category: 'output', name, format, size, source: 'agent', createdAt, ...extra };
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

function think(id: string, seconds: number, detail: string): Activity {
    return { id, kind: 'thinking', title: '思考', status: 'done', durationSeconds: seconds, detail };
}

/** 工具步的 detail 写成「工具名 · 一行结果」，与执行记录里平铺的摘要行对齐。 */
function tool(id: string, title: string, detail: string): Activity {
    return { id, kind: 'tool', title, status: 'done', detail };
}

/** 正文末尾的产出评估：一句结论 + 三条要点，和产物文件的「适用范围」互为补充。 */
function assess(
    verdict: string,
    note: string,
    items: readonly (readonly [string, string])[]
): string {
    return (
        '\n\n### 产出评估\n\n' +
        `**${verdict}** · ${note}\n\n` +
        items.map(([label, text]) => `- **${label}**：${text}`).join('\n')
    );
}

/* ------------------------------------------------------------------ */
/* 1 · 文献研读笔记                                                    */
/* ------------------------------------------------------------------ */

const rdUploads: WorkspaceFile[] = [
    up('rd-up-1', 'mantel-cauchy-schwarz.html', 'HTML', '1.1 MB', T('08:44')),
    up('rd-up-2', 'mathlib-turan.md', 'Markdown', '24 KB', T('08:44')),
];

const rdFiles: WorkspaceFile[] = [
    ...rdUploads,
    out('rd-f-1', 'mantel-reading.md', 'Markdown', '6.2 KB', T('08:56'), {
        agentId: 'verymath',
        nodeId: 'r1',
        previewKind: 'markdown',
        excerpt: `# Mantel 定理论文研读笔记

## 两条路线

1. **手读路线**（Spiegel 短文）：邻域互斥 → 逐边双计数 → 柯西，解释上界*为什么*成立。
2. **Mathlib 路线**：调一般 Turán 上界再特化到 r = 2，适合复用已形式化结果。

## 原文证明 / 原文只陈述

| 断言 | 出处 | 状态 |
| --- | --- | --- |
| 无三角形 ⇒ m ≤ n²/4（下整） | 短文 Proof 第 1–3 段 | 有证明 |
| 取等图是 $K_{n/2,n/2}$（完全二分图） | 短文末段一句 | **只陈述，未展开** |

## 阅读检查点

- 邻域互斥为什么只对相邻两点比较？（需 uv ∈ E）
- 边求和为什么会变成平方？（v 出现在 d(v) 条边里）
- 原文哪一句话是在做分类？（末段，无证明）

> 分类的完整版本在 Mathlib 的 \`isExtremal_top_free_iff_nonempty_iso_turanGraph\`，
> 未混入证明正文。`,
    }),
    out('rd-f-2', 'mantel-theorem-graph.json', 'JSON', '3.4 KB', T('08:56'), {
        agentId: 'verymath',
        nodeId: 'r1',
        previewKind: 'json',
        excerpt: `{
  "claims": [
    { "id": "r1", "text": "triangle-free implies m <= n^2/4", "proved_in_source": true },
    { "id": "r2", "text": "extremal graph is complete bipartite", "proved_in_source": false },
    { "id": "r3", "text": "extremal classification (full)", "proved_in_source": false }
  ],
  "edges": [
    { "from": "r2", "to": "mathlib.isExtremal_top_free_iff_nonempty_iso_turanGraph" },
    { "from": "r3", "to": "mathlib.isExtremal_top_free_iff_nonempty_iso_turanGraph" }
  ]
}`,
    }),
];

const rdGraph: GraphNode[] = [
    node('r1', null, 'main_theorem', '断言：无三角形图 m ≤ n²/4（下整，原文有完整证明）', 'verified', [], {
        messageId: 'rd-m3',
    }),
    node('r2', 'r1', 'lemma', '断言：取等图是完全二分图（原文只有一句陈述）', 'pending', ['r1'], {
        messageId: 'rd-m3',
    }),
    node('r3', 'r2', 'sub_problem', '待确认：取等分类是否纳入本次阅读目标', 'waiting_confirm', ['r2']),
];

const rdMessages: Message[] = [
    {
        id: 'rd-m1',
        role: 'user',
        type: 'text',
        status: 'done',
        createdAt: T('08:44'),
        content:
            '我传了两份材料：Spiegel 的 Mantel 定理短文，和 Mathlib 的 Turán 文档。帮我读出两条路线各自能支撑到什么程度，哪一步原文其实只陈述、没给证明——标出来，别替我补。',
        attachments: rdUploads,
    },
    {
        id: 'rd-m2',
        role: 'agent',
        type: 'reasoning',
        status: 'done',
        agentId: 'verymath',
        modelId: 'deepseek-v4',
        createdAt: T('08:50'),
        activities: [
            think(
                'rd-a0',
                3.8,
                '先分清这次要读的是两件不同的事：上界证明，和取等分类。短文常把「取等图就是完全二分图」一句带过，但那不是本题要求的。判据定成三条——有没有显式处理 m=0、下整有没有写出来、取等构造有没有单独验证，这样「只陈述」的段落会自己浮出来。'
            ),
            tool(
                'rd-a1',
                '抓取并切分原文',
                'fetch.web() · 正文 18 段，定位 Proof 首段与末尾的 Lean 实现段'
            ),
            tool(
                'rd-a2',
                '检索 Mathlib 定理索引',
                'library.search() · 命中 card_edgeFinset_le、turanNumber_two、isExtremal_top_free_iff_nonempty_iso_turanGraph'
            ),
            tool(
                'rd-a3',
                '逐条对齐四个断言',
                'compare.claims() · 上界两条原文有证明；取等分类原文未展开，完整版本只在 Mathlib'
            ),
            tool(
                'rd-a4',
                '记录阅读检查点',
                'notes.append() · 写入 3 个问题：邻域为何只对相邻点比较、边求和为何变成平方、原文哪句是分类'
            ),
            tool(
                'rd-a5',
                '生成定理依赖图',
                'graph.export() · 4 个断言节点，2 条「引用」边指向 Mathlib'
            ),
            tool(
                'rd-a6',
                '写成笔记文件',
                'file.write() · 6.2 KB，含出处定位与「原文未证」标记'
            ),
        ],
        content:
            '读两份材料、对齐四个断言；已把「原文未证」的位置标进笔记。',
    },
    {
        id: 'rd-m3',
        role: 'agent',
        type: 'text',
        status: 'done',
        agentId: 'verymath',
        modelId: 'deepseek-v4',
        createdAt: T('08:56'),
        graphNodeIds: ['r1', 'r2', 'r3'],
        citations: [
            {
                id: 'cit-rd-1',
                title: 'Mathlib: Combinatorics.SimpleGraph.Turan',
                source: 'Lean 定理库 · Mathlib4 @ v4.19',
                type: 'theorem_library',
                ref: 'Mathlib/Combinatorics/SimpleGraph/Turan.lean',
                nodeId: 'r2',
            },
            {
                id: 'cit-rd-2',
                title: 'Spiegel: Mantel’s Theorem (course note)',
                source: '用户上传 · mantel-cauchy-schwarz.html（18 段）',
                type: 'paper',
                ref: 'Proof §1–3, 末段一句',
                nodeId: 'r1',
            },
        ],
        content:
            `两条路线的分工是清楚的：手读路线从邻域互斥出发，解释上界 *为什么* 成立；Mathlib 路线直接调一般 Turán 上界再特化到 $r=2$，适合复用已经形式化的结果[[1]][[2]]。

原文只证了上界，取等分类那句是陈述。分类的完整版本在 Mathlib 的 \`isExtremal_top_free_iff_nonempty_iso_turanGraph\` 里，我在笔记里单列一节，没有混进证明正文。

$$
\\text{triangle-free} \\implies N(u) \\cap N(v) = \\emptyset \\implies \\sum_{v} d(v)^2 \\le nm \\implies 4m^2 \\le n^2 m
$$

阅读检查点留了三个，其中两条是口径问题：邻域互斥为什么只对相邻点比较（要求 $uv$ 是边），边求和为什么变成平方（$v$ 出现在 $d(v)$ 条边里）。第三条是「原文哪句话是在做分类」，这条需要你确认——如果分类也算本次阅读目标，那就得再补一份材料。` +
            assess('可用', '一条来源，够用不够稳', [
                ['成立', '每条结论都带出处定位，「原文证明」与「原文只陈述」分开标注，读的时候不用回翻。'],
                ['风险', '只有 1 篇主材料 + 1 个文档库，没有第二来源互证，容易把作者的写法当成通行写法。'],
                ['建议', '补一本教科书（如 Bollobás）同一结论的章节做交叉核对，再判断原文的省略是否合理。'],
            ]),
    },
];

const caseReading: Conversation = {
    id: 'case-reading',
    title: 'Mantel 定理：两条路线的研读笔记',
    agentId: 'verymath',
    modelId: 'deepseek-v4',
    mode: 'deep',
    status: 'done',
    createdAt: T('08:44'),
    updatedAt: T('08:56'),
    finishedAt: T('08:56'),
    messages: rdMessages,
    files: rdFiles,
    graph: rdGraph,
    progress: 100,
};

/* ------------------------------------------------------------------ */
/* 2 · 研究报告                                                        */
/* ------------------------------------------------------------------ */

const rpFiles: WorkspaceFile[] = [
    out('rp-f-1', 'mantel-report.md', 'Markdown', '9.1 KB', T('11:24'), {
        agentId: 'verymath',
        nodeId: 'g1',
        previewKind: 'markdown',
        excerpt: `# Mantel 定理阶段报告

## 结论（三层）

1. 上界 n²/4（下整）对**任意 n** 成立；
2. n = 7 时最优值 **12**，枚举与整数规划两个独立来源给出同一个数；
3. LP 松弛的 **14** 只是分数域上的上界，不能当边数。

## 证据与适用范围

| 证据 | 覆盖范围 | 支撑到哪一步 |
| --- | --- | --- |
| 上界证明 | 任意 n | m ≤ n²/4（下整） |
| n ≤ 7 枚举 | n = 3…7 | 最大值逐行等于 n²/4 的下整 |
| n = 7 整数规划 | n = 7 | 最优 12，mip_gap = 0 |

## 未闭合

边数只比极值少 k 条时，离二分结构有多远——需要先定「距离」的定义。`,
    }),
    out('rp-f-2', 'mantel-evidence-table.csv', 'CSV', '1.2 KB', T('11:24'), {
        agentId: 'verymath',
        nodeId: 'g1',
        excerpt: `claim,scope,value,source,status
upper_bound,all n,n^2/4 (floor),proof,proved
max_edges,n=3,2,enumeration,verified
max_edges,n=4,4,enumeration,verified
max_edges,n=5,6,enumeration,verified
max_edges,n=6,9,enumeration,verified
max_edges,n=7,12,"enumeration + milp",verified
lp_relaxation,n=7,14,linprog,non_tight`,
    }),
];

const rpGraph: GraphNode[] = [
    node('g1', null, 'main_theorem', '结论：无三角形图边数上界 n²/4（下整，任意 n）', 'verified', ['g2'], {
        messageId: 'rp-m3',
    }),
    node('g2', 'g1', 'lemma', '证据一：n=3…7 枚举，最大值逐行等于下整', 'verified', [], {
        messageId: 'rp-m3',
    }),
    node('g3', 'g1', 'lemma', '证据二：n=7 整数规划最优 12，mip_gap = 0', 'verified', [], {
        messageId: 'rp-m3',
    }),
    node('g4', 'g1', 'sub_problem', '未闭合：与极值相差 k 条边时离二分结构多远', 'pending', []),
];

const rpMessages: Message[] = [
    {
        id: 'rp-m1',
        role: 'user',
        type: 'text',
        status: 'done',
        createdAt: T('11:20'),
        content:
            '把这几轮的结论收成一份阶段报告。上界、n≤7 的枚举、n=7 的整数规划这三条证据要能互相对上，并且写清每条各自能支撑到哪一步。',
    },
    {
        id: 'rp-m2',
        role: 'agent',
        type: 'reasoning',
        status: 'done',
        agentId: 'verymath',
        modelId: 'deepseek-v4',
        createdAt: T('11:21'),
        activities: [
            think(
                'rp-a0',
                4.2,
                '三条证据的强度差得很远：证明对任意 n 成立，枚举只到 n=7，整数规划只给一个规模的一个最优值。如果把它们并排写成「结论一致」，读者会把 12 当成定理。报告里必须有一列是适用范围，而不是只在章末提一句。'
            ),
            tool(
                'rp-a1',
                '汇总研究节点',
                'graph.read() · 9 个节点：6 条已推导或已构造，1 条已否决，1 条标为超出本轮'
            ),
            tool(
                'rp-a2',
                '读实验记录',
                'csv.read() · n=3–7 共 5 行，最大边数与下整值逐行相等'
            ),
            tool('rp-a3', '读求解记录', 'solver.log() · 整数模型 12（gap 0），LP 松弛 14'),
            tool(
                'rp-a4',
                '交叉核对 n=7',
                'consistency.check() · 证明界 12 = 枚举 12 = 整数规划 12，三处独立来源一致'
            ),
            tool(
                'rp-a5',
                '生成报告与对照表',
                'file.write() · mantel-report.md 9.1 KB，附证据—适用范围对照表'
            ),
        ],
        content: '汇总结论、读实验与求解记录，并交叉核对 n=7 的三处来源。',
    },
    {
        id: 'rp-m3',
        role: 'agent',
        type: 'text',
        status: 'done',
        agentId: 'verymath',
        modelId: 'deepseek-v4',
        createdAt: T('11:24'),
        graphNodeIds: ['g1', 'g2', 'g3', 'g4'],
        content:
            `结论分三层：上界 $n^2/4$ 对任意 $n$ 成立；$n=7$ 时最优值 $12$，枚举与整数规划两个独立来源给出同一个数；LP 松弛的 $14$ 只是分数域上的上界，不能当边数。

三类证据的覆盖范围我单列成一节，而不是只在章末提一句：

- **上界证明**覆盖任意 $n$，给出 $m \\le n^2/4$；
- **n ≤ 7 枚举**只覆盖 5 个规模，逐行与下整值相等；
- **n = 7 整数规划**只覆盖一个规模的一个最优值，gap 为 0。

$$
n=7:\\quad 12 = 12 = 12
$$

另留一个未闭合问题——边数只比极值少 $k$ 条时离二分结构有多远，需要先定距离的定义，否则这个问句本身不成立。` +
            assess('可用', '证据齐，范围要前移', [
                ['成立', '三条证据各有独立来源，n=7 的数值三处对得上，不是同一份结果抄三遍。'],
                ['风险', '「适用范围」目前靠一小段文字承载，扫读时容易被跳过，12 与 14 的差别也埋在正文里。'],
                ['建议', '把适用范围和 12/14 的差别提到摘要，报告第一屏就交代清楚能信到什么程度。'],
            ]),
    },
];

const caseReport: Conversation = {
    id: 'case-report',
    title: 'Mantel 定理的阶段报告与证据表',
    agentId: 'verymath',
    modelId: 'deepseek-v4',
    mode: 'deep',
    status: 'done',
    createdAt: T('11:20'),
    updatedAt: T('11:24'),
    finishedAt: T('11:24'),
    messages: rpMessages,
    files: rpFiles,
    graph: rpGraph,
    progress: 100,
};

/* ------------------------------------------------------------------ */
/* 3 · 证明稿与自查                                                    */
/* ------------------------------------------------------------------ */

const pfFiles: WorkspaceFile[] = [
    out('pf-f-1', 'mantel-proof.md', 'Markdown', '7.8 KB', T('09:46'), {
        agentId: 'verymath',
        nodeId: 'q1',
        previewKind: 'markdown',
        excerpt: `# Mantel 定理：邻域互斥 → 双计数 → 柯西

**命题** 设 G 为 n 个顶点的无三角形简单图，m = |E(G)|，则 m ≤ n²/4（下整）。

## 证明（修订版）

1. 取 $uv \\in E$，则 $N(u) \\cap N(v) = \\emptyset$，故 $d(u) + d(v) \\le n$；
2. 逐边双计数：$\\sum_v d(v)^2 = \\sum_{uv \\in E}(d(u)+d(v)) \\le nm$；
3. 柯西：$4m^2 = (\\sum_v d(v))^2 \\le n\\sum_v d(v)^2 \\le n^2 m$；
4. 约去 m ——**先分支**：m = 0 时结论为空；m > 0 时 $4m \\le n^2$，再取下整即得 $m \\le n^2/4$。

## 修订记录

- 修订前：第 4 步直接约去 m（空图上推理不成立，结论仍对）；
- 修订后：先分支 m = 0，再在 m > 0 时约分，最后用整数性取下整。`,
    }),
    out('pf-f-2', 'mantel-proof-audit.md', 'Markdown', '2.6 KB', T('09:46'), {
        agentId: 'verymath',
        nodeId: 'q4',
        previewKind: 'markdown',
        excerpt: `# 自查清单

| 检查项 | 结果 | 位置 |
| --- | --- | --- |
| 邻域互斥是否要求 uv ∈ E | 是，已写明 | 第 1 步 |
| 边求和为何变成平方 | 已补一句「v 出现在 d(v) 条边里」 | 第 2 步 |
| m = 0 分支 | **缺失 → 已补** | 第 4 步 |
| 下整是否显式 | 缺失 → 已补 | 第 4 步 |
| 与 Lean 产物覆盖范围一致 | 一致（都只声明上界） | — |`,
    }),
];

const pfGraph: GraphNode[] = [
    node('q1', null, 'main_theorem', '主命题：无三角形图 m ≤ n²/4（下整）', 'verified', ['q2', 'q3'], {
        messageId: 'pf-m3',
    }),
    node('q2', 'q1', 'lemma', '引理：uv ∈ E ⇒ N(u) ∩ N(v) = ∅ ⇒ d(u)+d(v) ≤ n', 'verified', [], {
        messageId: 'pf-m3',
    }),
    node('q3', 'q1', 'lemma', '引理：∑d(v)² = ∑(d(u)+d(v)) ≤ nm，柯西给 4m² ≤ n²m', 'verified', [], {
        messageId: 'pf-m3',
    }),
    node('q4', 'q1', 'failed_attempt', '初稿漏洞：直接约去 m（空图上推理不成立）', 'failed', [], {
        messageId: 'pf-m2',
        feedback: '已改为先分支 m = 0，修订前后两段都留在文件里',
    }),
];

const pfMessages: Message[] = [
    {
        id: 'pf-m1',
        role: 'user',
        type: 'text',
        status: 'done',
        createdAt: T('09:40'),
        content:
            '按「邻域互斥 → 逐边双计数 → 柯西」这条线写完整证明稿。写完自己审一遍：哪一步前提没写全就单独标出来，不要悄悄补齐。',
    },
    {
        id: 'pf-m2',
        role: 'agent',
        type: 'reasoning',
        status: 'done',
        agentId: 'verymath',
        modelId: 'deepseek-v4',
        createdAt: T('09:41'),
        activities: [
            think(
                'pf-a0',
                5.1,
                '这条线有三处容易塌：邻域互斥要求 uv 确实是边；边求和变成 ∑d(v)² 要靠「v 出现在 d(v) 条边里」；4m² ≤ n²m 约去 m 要求 m>0。第三处最危险，因为教材几乎都直接除。自查就从这里开始，而不是先看结构漂不漂亮。'
            ),
            tool('pf-a1', '起草四步主体', 'draft.outline() · 4 步 + 1 个取等构造，边界暂不处理'),
            tool('pf-a2', '自查空边集', 'check(case m=0) · m=0 时两侧都为 0，约分非法 → 必须分支'),
            tool('pf-a3', '自查整数性', 'check(floor) · n 为奇数时 n²/4 非整数，必须显式写下整'),
            tool('pf-a4', '对齐 Lean 覆盖范围', 'compare(lean) · 形式化产物只声明上界，不含取等构造'),
            tool('pf-a5', '出稿与审阅清单', 'file.write() · mantel-proof.md，含修订前后对照段落'),
        ],
        content: '起草四步主体，随后按自查清单逐项核对边界与整数性。',
    },
    {
        id: 'pf-m3',
        role: 'agent',
        type: 'text',
        status: 'done',
        agentId: 'verymath',
        modelId: 'deepseek-v4',
        createdAt: T('09:46'),
        graphNodeIds: ['q1', 'q2', 'q3', 'q4'],
        content:
            `四步写完，自查抓到一处真漏洞：第 3 步直接约去 $m$。修订版先分支处理 $m=0$，再在 $m>0$ 时约分，最后用整数性取下整。

这处不显式写出来，证明在空图上就是错的——结论仍然对，推理不成立。这不是文字问题，是推理缺一步。

$$
m > 0:\\quad 4m^2 \\le n^2 m \\implies 4m \\le n^2 \\implies m \\le \\frac{n^2}{4}
$$

修订前后的两段我都留在文件里，没有覆盖：读者能看到错在哪、为什么错。另外和 Lean 产物对齐了一次范围——那边也只声明上界、不含取等构造，两边口径一致。` +
            assess('修订后可用', '漏洞由自查抓出', [
                ['成立', '漏洞是被自己的审阅清单抓出来的，修订前文本保留，读者能看到错在哪。'],
                ['风险', '自审不等于复核。同一个模型很难发现自己的系统性盲点，这处抓到不等于别的没漏。'],
                ['建议', '把审阅清单交给第二个模型或人过一遍；或者干脆先写 Lean 声明，让内核来挑前提。'],
            ]),
    },
];

const caseProof: Conversation = {
    id: 'case-proof',
    title: 'Mantel 上界的完整证明稿与自查',
    agentId: 'verymath',
    modelId: 'deepseek-v4',
    mode: 'deep',
    status: 'done',
    createdAt: T('09:40'),
    updatedAt: T('09:46'),
    finishedAt: T('09:46'),
    messages: pfMessages,
    files: pfFiles,
    graph: pfGraph,
    progress: 100,
};

/* ------------------------------------------------------------------ */
/* 4 · 证明研究记录（探索树）                                          */
/* ------------------------------------------------------------------ */

const trFiles: WorkspaceFile[] = [
    out('tr-f-1', 'mantel-research-tree.json', 'JSON', '8.6 KB', T('09:22'), {
        agentId: 'co-forest',
        nodeId: 't1',
        previewKind: 'json',
        excerpt: `{
  "root": "t1",
  "rounds": 5,
  "nodes": [
    { "id": "t1", "kind": "main_theorem", "status": "verified" },
    { "id": "t2", "kind": "failed_attempt", "status": "failed", "counterexample": "C5" },
    { "id": "t3", "kind": "lemma", "status": "verified" },
    { "id": "t4", "kind": "lemma", "status": "verified" },
    { "id": "t5", "kind": "lemma", "status": "verified" },
    { "id": "t6", "kind": "sub_problem", "status": "pending", "note": "out_of_scope" },
    { "id": "t7", "kind": "sub_problem", "status": "waiting_confirm", "note": "human_fork" }
  ]
}`,
    }),
    out('tr-f-2', 'mantel-rounds.md', 'Markdown', '4.4 KB', T('09:22'), {
        agentId: 'co-forest',
        nodeId: 't1',
        previewKind: 'markdown',
        excerpt: `# 探索记录（5 轮 + 1 次人工分叉）

| 轮次 | 展开的路线 | 结果 |
| --- | --- | --- |
| 1 | 无三角形 ⇒ 二分图 | **否决**，反例 C₅ |
| 2 | 邻域互斥 | uv ∈ E ⇒ N(u)∩N(v)=∅ ⇒ d(u)+d(v) ≤ n |
| 3 | 逐边双计数 | ∑d(v)² ≤ nm |
| 4 | 柯西与取整 | 4m² ≤ n²m ⇒ m ≤ n²/4（下整，补 m=0） |
| 5 | 取等构造 | $K_{n/2,n/2}$（完全二分图），边数 n²/4 的下整 |

人工分叉：M1.3 上补的条件作为续推节点挂回，原节点保留。`,
    }),
];

const trGraph: GraphNode[] = [
    node('t1', null, 'main_theorem', '主命题：无三角形图 m ≤ n²/4（下整），且取等可达', 'verified', ['t3', 't4', 't5'], {
        messageId: 'tr-m3',
        body: '上界走邻域互斥 → 逐边双计数 → 柯西不等式三步；取等构造是把 n 个顶点尽量均分成两组、组间全连、组内不连。原题要的是「一般上界 + 一张取等图」，取等图分类不在本轮范围。',
        formula: '|E(G)| \\le \\frac{n^2}{4}',
        why: '本节点汇总两条结论：上界对一切无三角形图成立；取等只给出一族构造，没有刻画全部取等图。复用到别的禁图问题时，第三步的柯西不等式要换成本问题对应的估计。',
    }),
    node('t2', 't1', 'failed_attempt', '第 1 轮：无三角形 ⇒ 二分图（反例 C₅，路线否决）', 'failed', [], {
        messageId: 'tr-m2',
        feedback: '反例 C₅ 已写入节点正文，不删分支',
        body: '若「无三角形 ⇒ 二分图」成立，整个证明只要两步：二分图边数上界 n²/4。第 1 轮先把它推到反例面前——C₅ 没有三角形，却含长度为 5 的奇环、不可二染色，路线当场否决。分支不删，反例写进正文。',
        formula: 'C_5:\\ |V| = 5,\\ |E| = 5',
        why: '否决理由依赖一个具体反例，所以在「三角形数不超过 1」这类变体上不能照搬——那里可能另有反例，需要重新验证。',
    }),
    node('t3', 't1', 'lemma', '邻域互斥：uv ∈ E ⇒ N(u)∩N(v)=∅ ⇒ d(u)+d(v) ≤ n', 'verified', [], {
        messageId: 'tr-m3',
        body: '若 uv 是图中的一条边，而 w 同时与 u、v 相邻，则 u、v、w 构成三角形。所以两个邻域不相交，并集落在 V 里，度数之和不超过 n。',
        formula: 'uv \\in E \\Rightarrow d(u)+d(v) \\le n',
        why: '前提是 uv 确实是一条边：不相邻的两个顶点可以共享邻点，例如三点路径的两个端点。',
    }),
    node('t4', 't1', 'lemma', '逐边双计数：∑d(v)² = ∑(d(u)+d(v)) ≤ nm', 'verified', [], {
        messageId: 'tr-m3',
        body: '把 d(u)+d(v) 沿所有边相加。顶点 v 出现在 d(v) 条边里，每条贡献一次 d(v)，累计正好是 d(v)²。右边把每条边的界 d(u)+d(v) ≤ n 逐条代入，共 m 条边。',
        formula: '\\sum_v d(v)^2 = \\sum_{uv \\in E} (d(u)+d(v)) \\le nm',
        why: '这一步只做了求和换序，没有引入新的估计；图若带重边，「v 出现在 d(v) 条边里」就不再成立。',
    }),
    node('t5', 't1', 'lemma', '柯西与取整：4m² ≤ n²m ⇒ m ≤ n²/4（下整）', 'verified', [], {
        messageId: 'tr-m3',
        body: '握手引理给出度数和为 2m，柯西不等式给出 (2m)² ≤ n∑d(v)²。代入上一步的界得到 4m² ≤ n²m。m=0 时上界显然成立；m>0 时两侧除以 m，得 4m ≤ n²，即 m ≤ n²/4 取下整。',
        formula: '4m^2 \\le n \\sum_v d(v)^2 \\le n^2 m',
        why: 'm=0 必须单独分支，否则除以 m 没有依据；最后一步用「边数是整数」取下整，等号情形要保留。',
    }),
    node('t6', 't1', 'sub_problem', '取等图的分类：标为「超出本轮」，不算待办', 'pending', [], {
        feedback: '原题只要求给出一张取等图',
        body: '「有一张图达到上界」和「刻画所有达到上界的图」是两个命题。本轮只交付前者，分类标成「超出本轮」，不计入待办。',
        why: '这个节点在图上的位置和「待办」相同，容易被读成没做完；判断完成度要看状态标签，不看层级。',
    }),
    node('t7', 't3', 'sub_problem', '续推：m=0 能不能直接约（你在 M1.3 提的分叉）', 'waiting_confirm', [], {
        messageId: 'tr-m3',
        request: {
            issue: '这一步直接除以边数 m，m=0 时还能这么做吗？',
            condition: '在 m>0 的分支里约去 m，m=0 单独证明。',
        },
        responseLabel: '续推回答',
        body: '拆成两支：m=0 时上界显然成立，不需要除法；m>0 时先确认 m 非零再两侧除以 m，得到 4m ≤ n²，取下整即 m ≤ n²/4。两支合起来覆盖全部情况，原节点结论不变。',
        formula: 'm=0:\\ 0 \\le n^2/4;\\quad m>0:\\ 4m \\le n^2',
        why: '这条续推只补了除法前提，没有改动估计本身；n=7 时用 K₃,₄ 复核过上界 12，与取整方向一致。',
    }),
];

const trMessages: Message[] = [
    {
        id: 'tr-m1',
        role: 'user',
        type: 'text',
        status: 'done',
        createdAt: T('09:10'),
        content:
            '探索 Mantel 定理的证明。走不通的分支别删，标出否决理由；每轮给我节点摘要，关键分叉上等我判断。',
    },
    {
        id: 'tr-m2',
        role: 'agent',
        type: 'reasoning',
        status: 'done',
        agentId: 'co-forest',
        modelId: 'qwen-plus',
        createdAt: T('09:11'),
        activities: [
            think(
                'tr-a0',
                5.8,
                '先试最短的路：无三角形 ⇒ 二分图 ⇒ 直接套二分图边数上界。这条如果成立，整个证明只要两步。风险是它可能压根不成立，所以第一轮就把它推到反例面前，而不是先把它写漂亮。'
            ),
            tool(
                'tr-a1',
                '第 1 轮 展开「无三角形⇒二分图」',
                'graph.expand() · C₅ 无三角形却含 5 环 → 路线否决，节点保留并写入反例'
            ),
            tool(
                'tr-a2',
                '第 2 轮 改走邻域互斥',
                'graph.expand() · uv∈E ⇒ N(u)∩N(v)=∅ ⇒ d(u)+d(v)≤n'
            ),
            tool('tr-a3', '第 3 轮 逐边双计数', 'graph.expand() · ∑d(v)² = ∑(d(u)+d(v)) ≤ nm'),
            tool('tr-a4', '第 4 轮 柯西与取整', 'graph.check() · 4m² ≤ n²m ⇒ m ≤ n²/4（下整），补 m=0 分支'),
            tool(
                'tr-a5',
                '第 5 轮 取等构造',
                'graph.expand() · 完全二分图（两边各 n/2 个顶点），边数正好 n²/4 的下整'
            ),
            tool(
                'tr-a6',
                '人工分叉 等待判断',
                'checkpoint.wait() · 你在 M1.3 提「m=0 能不能直接除」，作为续推节点挂回'
            ),
        ],
        content: '5 轮展开 + 1 次人工分叉；否决分支带反例留在树上。',
    },
    {
        id: 'tr-m3',
        role: 'agent',
        type: 'text',
        status: 'done',
        agentId: 'co-forest',
        modelId: 'qwen-plus',
        createdAt: T('09:22'),
        graphNodeIds: ['t1', 't2', 't3', 't4', 't5', 't6', 't7'],
        content:
            `主链 5 轮闭合，一个被否决的分支（无三角形 ⇒ 二分图）留在图上，反例 $C_5$ 写进节点正文而不是只标个红叉——换个题也能直接查到「为什么不能这么走」。

$C_5$ 有 5 个顶点、5 条边，没有三角形，也不是二分图——被否决的那条最省事：它真成立的话整个证明只要两步。

$$
C_5:\\quad |V| = 5,\\quad |E| = 5
$$

你在 M1.3 上补的条件已作为续推节点挂回原节点之下，原节点保留。取等图的分类标成「超出本轮」——原题只要求给出一张取等图，把分类也做进来会让这一轮的结论边界变模糊。` +
            assess('可用', '被否决的分支带反例', [
                ['成立', '否决分支带具体反例，后续换个题也能直接查到「为什么不能这么走」。'],
                ['风险', '「超出本轮」的节点在图上和「待办」长得太像，容易被读成没做完。'],
                ['建议', '节点状态加一档「本轮不做」，与「待办」分开；否则复用这张图的人会误判完成度。'],
            ]),
    },
];

const caseTree: Conversation = {
    id: 'case-tree',
    title: 'Mantel 定理的证明探索树',
    agentId: 'co-forest',
    modelId: 'qwen-plus',
    mode: 'deep',
    status: 'done',
    createdAt: T('09:10'),
    updatedAt: T('09:22'),
    finishedAt: T('09:22'),
    messages: trMessages,
    files: trFiles,
    graph: trGraph,
    progress: 100,
};

/* ------------------------------------------------------------------ */
/* 5 · 数学模型（0–1 规划与 LP 松弛）                                  */
/* ------------------------------------------------------------------ */

const mdFiles: WorkspaceFile[] = [
    out('md-f-1', 'mantel-n7.lp', 'LP', '1.4 KB', T('10:38'), {
        agentId: 'verymath',
        nodeId: 'o1',
        excerpt: `\\ 0-1 模型：n=7，21 条候选边，35 个三角形约束
maximize
 obj: x12 + x13 + x14 + x15 + x16 + x17 + x23 + x24 + x25
      + x26 + x27 + x34 + x35 + x36 + x37 + x45 + x46 + x47
      + x56 + x57 + x67
subject to
 c1: x12 + x13 + x23 <= 2
 c2: x12 + x14 + x24 <= 2
 ... (35 条)
bounds
 0 <= x12 <= 1
binary
 x12 x13 x14 x15 x16 x17 x23 x24 x25 x26 x27
 x34 x35 x36 x37 x45 x46 x47 x56 x57 x67
end`,
    }),
    out('md-f-2', 'mantel-n7-relaxation.lp', 'LP', '1.4 KB', T('10:38'), {
        agentId: 'verymath',
        nodeId: 'o3',
        excerpt: `\\ 同一模型的 LP 松弛：变量放宽到 [0,1]，约束不变
\\ 最优 14；解的形状为所有 x = 2/3，35 条三角形约束全部取等号
maximize
 obj: x12 + x13 + ... + x67
subject to
 c1: x12 + x13 + x23 <= 2
 ...
bounds
 0 <= x12 <= 1
 ... (无 binary 段)
end`,
    }),
    out('md-f-3', 'mantel-optimize.py', 'Python', '1.1 KB', T('10:38'), {
        agentId: 'verymath',
        nodeId: 'o1',
        excerpt: `"""n=7 无三角形最大边数：0-1 规划 + LP 松弛对照。"""
from itertools import combinations
import highspy

N = 7
EDGES = list(combinations(range(N), 2))
TRI = list(combinations(range(N), 3))

def solve(relax: bool) -> float:
    h = highspy.Highs()
    h.setOptionValue("output_flag", False)
    xs = [h.addVariable(0.0, 1.0) for _ in EDGES]
    if not relax:
        for x in xs:
            h.changeColIntegrality(x.index, highspy.HighsVarType.kInteger)
    h.changeObjectiveSense(highspy.ObjSense.kMaximize)
    for x in xs:
        h.changeColCost(x.index, 1.0)
    for a, b, c in TRI:
        idx = [EDGES.index(e) for e in ((a, b), (a, c), (b, c))]
        h.addRow(2.0, 2.0, 3, idx, [1.0, 1.0, 1.0])
    h.run()
    return h.getObjectiveValue()

print("integer:", solve(False))   # 12
print("relaxed:", solve(True))    # 14`,
    }),
];

const mdGraph: GraphNode[] = [
    node('o1', null, 'main_theorem', '命题：n=7 无三角形图最大边数 = 12', 'verified', ['o2', 'o3'], {
        messageId: 'md-m3',
    }),
    node('o2', 'o1', 'lemma', '整数模型最优 12（HiGHS，mip_gap = 0）', 'verified', [], {
        messageId: 'md-m3',
    }),
    node('o3', 'o1', 'lemma', 'LP 松弛上界 14（全部 x = 2/3，约束取等）', 'verified', [], {
        messageId: 'md-m3',
    }),
];

const mdMessages: Message[] = [
    {
        id: 'md-m1',
        role: 'user',
        type: 'text',
        status: 'done',
        createdAt: T('10:35'),
        content:
            '把 n=7 的无三角形最大边数写成 0–1 规划，同时把变量放宽求 LP 松弛。我要知道 14 和 12 差在哪，别只报最优值。',
    },
    {
        id: 'md-m2',
        role: 'agent',
        type: 'reasoning',
        status: 'done',
        agentId: 'verymath',
        modelId: 'deepseek-v4',
        createdAt: T('10:35'),
        activities: [
            think(
                'md-a0',
                3.4,
                '21 个边变量、35 条三角形约束，规模小到不用考虑求解时间，重点全在解释差距。直觉是：松弛解会让每条边取 2/3，每个三角形约束都恰好取到 2，于是空隙全部来自「最多取两条」在分数域上比整数域松。要验这个猜想，不能只看目标值。'
            ),
            tool('md-a1', '建模型', 'build.lp() · 21 个二元变量，35 条 x_ij + x_ik + x_jk ≤ 2'),
            tool('md-a2', '求整数模型', 'milp.solve() · HiGHS 返回最优 12，mip_gap = 0'),
            tool('md-a3', '求 LP 松弛', 'linprog.solve() · 最优 14'),
            tool(
                'md-a4',
                '检查松弛解的形状',
                'inspect(x) · 所有 x = 2/3，每条三角形约束均取等号，无一违反'
            ),
            tool('md-a5', '可行性对照', 'check(K3,4) · K₃,₄ 的 12 条边满足全部约束，与枚举结果一致'),
            tool('md-a6', '导出模型与脚本', 'file.write() · .lp 两份 + mantel-optimize.py'),
        ],
        content: '建模型 → 求整数最优 → 求松弛 → 检查松弛解形状。',
    },
    {
        id: 'md-m3',
        role: 'agent',
        type: 'text',
        status: 'done',
        agentId: 'verymath',
        modelId: 'deepseek-v4',
        createdAt: T('10:38'),
        graphNodeIds: ['o1', 'o2', 'o3'],
        content:
            `12 与 14 的差距来自分数松弛：$x$ 全取 $2/3$ 时，每个三角形恰好取到 2，约束一条都没被违反，但总边数变成 14。整数解必须把每条边压回 $\\{0,1\\}$，于是掉到 12。

$$
\\sum_{ij} x_{ij} = 21 \\cdot \\frac{2}{3} = 14, \\qquad x_{ij} + x_{ik} + x_{jk} \\le 2
$$

所以 14 是上界不是答案。它的用处是说明这个建模方式在 $n=7$ 上不紧——如果后面要证明一般上界，靠这条松弛得不到 $n^2/4$。

$K_{3,4}$ 那 12 条边满足全部约束，与枚举结果一致，这条对照是顺手加的：它说明整数最优不是求解器的数值巧合。` +
            assess('可用', '差距有解释，不是只报数', [
                ['成立', '不只报最优值，把松弛解的形状写出来了，差距有可核对的解释。'],
                ['风险', '只覆盖 n=7 一个规模，不能说明空隙随 n 怎么变；.lp 是文本模型，读者本机未必有求解器。'],
                ['建议', '把 n=5…7 的（整数, 松弛）成对跑出来看空隙是否稳定，并附一份依赖清单或容器镜像。'],
            ]),
    },
];

const caseModel: Conversation = {
    id: 'case-model',
    title: 'n=7 无三角形最大边数的 0–1 规划',
    agentId: 'verymath',
    modelId: 'deepseek-v4',
    mode: 'deep',
    status: 'done',
    createdAt: T('10:35'),
    updatedAt: T('10:38'),
    finishedAt: T('10:38'),
    messages: mdMessages,
    files: mdFiles,
    graph: mdGraph,
    progress: 100,
};

/* ------------------------------------------------------------------ */
/* 6 · 计算与实验结果                                                  */
/* ------------------------------------------------------------------ */

const exFiles: WorkspaceFile[] = [
    out('ex-f-1', 'mantel-histograms.csv', 'CSV', '2.1 KB', T('10:19'), {
        agentId: 'verymath',
        nodeId: 'e1',
        excerpt: `n,max_edges,triangle_free_graphs,graphs_at_max,floor_n2_over_4
3,2,7,3,2
4,4,41,3,4
5,6,388,12,6
6,9,5789,10,9
7,12,133501,35,12`,
    }),
    out('ex-f-2', 'mantel-summary.csv', 'CSV', '384 B', T('10:19'), {
        agentId: 'verymath',
        nodeId: 'e1',
        excerpt: `n,total_graphs,triangle_free,fraction
3,8,7,0.875
4,64,41,0.640625
5,1024,388,0.378906
6,32768,5789,0.176666
7,2097152,133501,0.063659`,
    }),
    out('ex-f-3', 'mantel-enumerate.py', 'Python', '2.6 KB', T('10:19'), {
        agentId: 'verymath',
        nodeId: 'e1',
        excerpt: `"""穷举带标签简单图：统计无三角形图的边数分布。

口径：带标签、不作同构去重、排除含三角形的图。
n=7 时 2^21 = 2,097,152 张图，位运算够用。
"""
from itertools import combinations

def masks(n: int):
    edges = list(combinations(range(n), 2))
    index = {e: i for i, e in enumerate(edges)}
    tri = []
    for a, b, c in combinations(range(n), 3):
        tri.append((1 << index[(a, b)]) | (1 << index[(b, c)]) | (1 << index[(a, c)]))
    return edges, tri

def run(n: int):
    edges, tri = masks(n)
    best, counts, tf = 0, {}, 0
    for g in range(1 << len(edges)):
        if any(g & t == t for t in tri):
            continue
        tf += 1
        m = bin(g).count("1")
        best = max(best, m)
        counts[m] = counts.get(m, 0) + 1
    return best, tf, counts.get(best, 0)

if __name__ == "__main__":
    for n in range(3, 8):
        print(n, *run(n))`,
    }),
];

const exGraph: GraphNode[] = [
    node('e1', null, 'main_theorem', '结果：n=3…7 的最大边数 2/4/6/9/12，逐行等于 n²/4 的下整', 'verified', [], {
        messageId: 'ex-m3',
    }),
    node('e2', 'e1', 'sub_problem', '方法上限：n=8 需 2²⁸ 张图，纯 Python 一步到头', 'pending', []),
];

const exMessages: Message[] = [
    {
        id: 'ex-m1',
        role: 'user',
        type: 'text',
        status: 'done',
        createdAt: T('10:15'),
        content:
            '穷举 n=3 到 7 的带标签简单图，统计无三角形图的边数分布，看最大值是不是真的等于 n²/4 的下整。计数口径要写清楚。',
    },
    {
        id: 'ex-m2',
        role: 'agent',
        type: 'reasoning',
        status: 'done',
        agentId: 'verymath',
        modelId: 'deepseek-v4',
        createdAt: T('10:15'),
        activities: [
            think(
                'ex-a0',
                2.2,
                '7 个顶点有 21 条候选边，2²¹ 约 210 万张图，位运算够用，不必上 C。真正要钉死的是口径：带标签、不作同构去重。口径不写清，后面那个「取等图 35 张」会被读成全构型有 35 种。'
            ),
            tool('ex-a1', '预计算三角形掩码', 'build.masks() · 35 个三元组，各自的三条边位掩码'),
            tool('ex-a2', '跑 n=3–6', 'enumerate.run() · 8 → 32768 张图，秒级返回'),
            tool('ex-a3', '跑 n=7', 'enumerate.run() · 2,097,152 张图，筛出 133,501 张无三角形'),
            tool('ex-a4', '统计边数分布', 'histogram() · 最大档 12 边，共 35 张'),
            tool('ex-a5', '与理论上界逐行比对', 'verify() · n=3–7 全部相等，5/5'),
            tool(
                'ex-a6',
                '导出 CSV 与脚本',
                'file.write() · mantel-histograms.csv / mantel-summary.csv / mantel-enumerate.py'
            ),
        ],
        content: '先钉口径，再按 n 递增跑枚举并逐行比对理论上界。',
    },
    {
        id: 'ex-m3',
        role: 'agent',
        type: 'text',
        status: 'done',
        agentId: 'verymath',
        modelId: 'deepseek-v4',
        createdAt: T('10:19'),
        graphNodeIds: ['e1', 'e2'],
        content:
            `$n=3$ 到 $7$ 的最大边数分别是 2、4、6、9、12，与下整值逐行相等。$n=7$ 的 2,097,152 张图里有 133,501 张无三角形，最优档只有 35 张。

$$
n = 3,4,5,6,7:\\quad 2,\\ 4,\\ 6,\\ 9,\\ 12
$$

这个 35 是**带标签**计数。换成同构型就只剩一种——$K_{3,4}$。两个数说的是两件事，我在数据表旁边各写了一句，免得被当成矛盾。

口径写清之后这张表才能被引用：带标签、不作同构去重、排除含三角形的图。` +
            assess('可用', '口径写在数据旁边', [
                ['成立', '口径写在数据表旁边，35 与「一种同构型」的差别当场说清，不用读者自己推。'],
                ['风险', 'n=7 已接近纯 Python 的可用上限，n=8 要 2²⁸ 张图，这个方法一步就到头了。'],
                ['建议', '脚本加抽样模式，或把内层循环换 C；否则「再扩一档」这个承诺兑现不了。'],
            ]),
    },
];

const caseExperiment: Conversation = {
    id: 'case-experiment',
    title: 'n=3–7 无三角形图边数穷举',
    agentId: 'verymath',
    modelId: 'deepseek-v4',
    mode: 'deep',
    status: 'done',
    createdAt: T('10:15'),
    updatedAt: T('10:19'),
    finishedAt: T('10:19'),
    messages: exMessages,
    files: exFiles,
    graph: exGraph,
    progress: 100,
};

/* ------------------------------------------------------------------ */
/* 7 · Lean 形式化成果（陈述级：未过内核）                              */
/* ------------------------------------------------------------------ */

const lnFiles: WorkspaceFile[] = [
    out('ln-f-1', 'MantelUpperBound.lean', 'Lean 4', '1.2 KB', T('11:02'), {
        agentId: 'sage-turing',
        nodeId: 'l1',
        previewKind: 'lean',
        excerpt: `import Mathlib.Combinatorics.SimpleGraph.Turan

/-!
# Mantel 定理的上界（陈述）

只核验上界 edgeFinset.card ≤ |V|² / 4，取等构造与分类不进 Lean。
用自然数除法（/）以对应下整，用 ≤ 保留 K₃,₄ 这类取等情形。
-/

open SimpleGraph Finset

namespace Mantel

variable {V : Type*} [Fintype V] [DecidableEq V]
variable (G : SimpleGraph V) [DecidableRel G.Adj]

/-- 无三角形图的边数不超过 |V|² / 4（自然数除法即下整）。 -/
theorem edge_card_le_sq_div_four (h : G.CliqueFree 3) :
    G.edgeFinset.card ≤ Fintype.card V ^ 2 / 4 := by
  -- 路线：card_edgeFinset_le 把「无 K_{r+1}」转成一般 Turán 上界，再特化 r = 2
  sorry

end Mantel

#print axioms Mantel.edge_card_le_sq_div_four`,
    }),
    out('ln-f-2', 'mantel-lean-mapping.md', 'Markdown', '2.4 KB', T('11:02'), {
        agentId: 'sage-turing',
        nodeId: 'l1',
        previewKind: 'markdown',
        excerpt: `# 语义对照表

| 自然语言 | Lean 侧 | 结果 |
| --- | --- | --- |
| 有限简单无向图 | \`Fintype V\` + \`SimpleGraph V\` + \`DecidableRel G.Adj\` | 对齐 |
| 无三角形 | \`G.CliqueFree 3\` | 对齐 |
| 边数 | \`G.edgeFinset.card\` | 对齐 |
| n²/4（下整） | \`Fintype.card V ^ 2 / 4\`（Nat 除法） | 对齐 |
| ≤（不是 <） | \`≤\` | 必要：K₃,₄ 取等 |

## 核验记录

- \`lake env lean\`：**未执行**（本环境没有带 Mathlib 的项目）
- 结论口径：**陈述级**，不能称「已验证」`,
    }),
];

const lnGraph: GraphNode[] = [
    node('l1', null, 'main_theorem', '陈述：无三角形图 edgeFinset.card ≤ |V|²/4', 'pending', ['l2'], {
        messageId: 'ln-m3',
        feedback: '内核检查未执行，状态停在 pending',
    }),
    node('l2', 'l1', 'lemma', 'Mathlib：CliqueFree.card_edgeFinset_le（一般 Turán，特化 r=2）', 'verified', [], {
        messageId: 'ln-m3',
    }),
];

const lnMessages: Message[] = [
    {
        id: 'ln-m1',
        role: 'user',
        type: 'text',
        status: 'done',
        createdAt: T('10:55'),
        content:
            '把上界形式化：只要 edgeFinset.card ≤ |V|²/4，取等构造不用进 Lean。允许直接调 Mathlib 的 Turán。',
    },
    {
        id: 'ln-m2',
        role: 'agent',
        type: 'reasoning',
        status: 'done',
        agentId: 'sage-turing',
        modelId: 'deepseek-v4',
        createdAt: T('10:56'),
        activities: [
            think(
                'ln-a0',
                4.6,
                '先找现成的：Mathlib 有一般的 CliqueFree.card_edgeFinset_le，和 r=2 的 turanNumber_two。声明要用自然数除法而不是实数，才能对上下整；同时必须保住 ≤——写成 < 会被 K₃,₄ 直接打脸，7 个顶点正好 12 条边。'
            ),
            tool(
                'ln-a1',
                '检索 Mathlib',
                'library.search() · 命中 CliqueFree.card_edgeFinset_le 与 turanNumber_two'
            ),
            tool(
                'ln-a2',
                '起草声明',
                'draft.lean() · 四个参数：Fintype、SimpleGraph、DecidableRel、CliqueFree 3'
            ),
            tool(
                'ln-a3',
                '逐行语义对照',
                'compare() · 图模型、无三角形、取整、结论四处对齐，无一处靠「差不多」'
            ),
            tool(
                'ln-a4',
                '尝试本地编译',
                'lake env lean() · 本环境无 Mathlib 项目 → 未执行，记为待跑'
            ),
            tool(
                'ln-a5',
                '导出源码',
                'file.write() · MantelUpperBound.lean，含 #print axioms 指令'
            ),
        ],
        content: '检索 Mathlib、起草声明、逐行对照；编译一步没跑成，如实记为待跑。',
    },
    {
        id: 'ln-m3',
        role: 'agent',
        type: 'text',
        status: 'done',
        agentId: 'sage-turing',
        modelId: 'deepseek-v4',
        createdAt: T('11:02'),
        graphNodeIds: ['l1', 'l2'],
        citations: [
            {
                id: 'cit-ln-1',
                title: 'Mathlib: CliqueFree.card_edgeFinset_le',
                source: 'Lean 定理库 · Mathlib4 @ v4.19',
                type: 'theorem_library',
                ref: 'Mathlib/Combinatorics/SimpleGraph/Turan.lean',
                nodeId: 'l2',
            },
        ],
        content:
            `声明写完了，路线是 $\\text{edgeFinset.card} \\le |V|^2/4$。两处是刻意的：用 \`/\` 走自然数除法以对应下整，用 \`≤\` 保留 $K_{3,4}$ 这种取等情形[[1]]。

$$
G.\\text{edgeFinset.card} \\le |V|^2 / 4
$$

内核检查这次没跑——本机没有带 Mathlib 的项目。所以这份产物只能算**陈述级**，不能说已验证。等你把工作区配好，跑一条 \`lake env lean\` 就能补上这一步，届时把 \`#print axioms\` 的输出贴进核验记录再改状态。` +
            assess('陈述级', '未过内核，不能称已验证', [
                ['成立', '主动声明「未编译」，没有把没跑的检查说成通过，核验记录和结论口径一致。'],
                ['风险', '未过内核就不能称已验证；交付出去很容易被下游引用成「已证」，尤其文件名看起来像成品。'],
                ['建议', '在 mathlib4 项目里跑 lake env lean，把 #print axioms 的输出贴进核验记录，再改状态。'],
            ]),
    },
];

const caseLean: Conversation = {
    id: 'case-lean',
    title: 'Mantel 上界的 Lean 形式化',
    agentId: 'sage-turing',
    modelId: 'deepseek-v4',
    mode: 'deep',
    /** 部分完成：陈述与对照做完了，内核检查这一步没跑。不写成 done，也不写成 failed。 */
    status: 'partial',
    createdAt: T('10:55'),
    updatedAt: T('11:02'),
    finishedAt: T('11:02'),
    messages: lnMessages,
    files: lnFiles,
    graph: lnGraph,
    progress: 70,
    outcome: {
        done: ['声明起草（四个参数完整）', '与 Mathlib 逐行语义对照'],
        pending: ['Lean 内核检查（本机无 Mathlib 项目）'],
        note: '产物标注为「陈述级」：可以拿去补跑，但不能当作已验证证明引用。',
    },
};

/* ------------------------------------------------------------------ */
/* 8 · 论文与讲稿                                                      */
/* ------------------------------------------------------------------ */

const ppFiles: WorkspaceFile[] = [
    out('pp-f-1', 'mantel-note.tex', 'LaTeX', '9.4 KB', T('14:16'), {
        agentId: 'verymath',
        nodeId: 'w1',
        excerpt: `\\documentclass[11pt]{ctexart}
\\title{无三角形图的边数上界：证明与计算复核}
\\author{书生·端砚 VeryMath}
\\begin{document}
\\maketitle

\\section{问题}
设 $G$ 为 $n$ 个顶点的简单无向图，$m=|E(G)|$，且 $G$ 不含三角形。证明 $m\\le\\lfloor n^2/4\\rfloor$。

\\section{证明}
取 $uv\\in E$，则 $N(u)\\cap N(v)=\\varnothing$，故 $d(u)+d(v)\\le n$。
逐边双计数得 $\\sum_v d(v)^2\\le nm$，柯西不等式给出
\\[ 4m^2=\\Bigl(\\sum_v d(v)\\Bigr)^2\\le n\\sum_v d(v)^2\\le n^2m. \\]
$m>0$ 时约去 $m$；$m=0$ 时结论为空。取整即得 $m\\le\\lfloor n^2/4\\rfloor$。

\\section{计算复核}
$n\\le 7$ 的穷举与 $n=7$ 的整数规划均给出 12；LP 松弛上界 14 不紧。

\\section{范围}
有限实验只到 $n=7$；上界本身对任意 $n$ 成立。
\\end{document}`,
    }),
    out('pp-f-2', 'mantel-talk.tex', 'LaTeX', '3.1 KB', T('14:16'), {
        agentId: 'verymath',
        nodeId: 'w2',
        excerpt: `\\documentclass{ctexbeamer}
\\begin{document}

\\begin{frame}{为什么是 $\\lfloor n^2/4\\rfloor$}
无三角形 $\\Rightarrow$ 相邻两点的邻域互斥 $\\Rightarrow$ $\\sum_v d(v)^2\\le nm$
\\end{frame}

\\begin{frame}{邻域互斥}
$uv\\in E \\Rightarrow N(u)\\cap N(v)=\\varnothing \\Rightarrow d(u)+d(v)\\le n$
\\end{frame}

\\begin{frame}{为什么正好 12}
$K_{3,4}$：7 个顶点、12 条边、不含三角形——所以上界里的等号不能写成严格不等号。
\\end{frame}

\\end{document}`,
    }),
];

const ppMessages: Message[] = [
    {
        id: 'pp-m1',
        role: 'user',
        type: 'text',
        status: 'done',
        createdAt: T('14:10'),
        content:
            '基于已经通过的证明和 n≤7 的实验写一篇短文，不超过 4 节；再把关键推导压成 3 页讲稿。',
    },
    {
        id: 'pp-m2',
        role: 'agent',
        type: 'reasoning',
        status: 'done',
        agentId: 'verymath',
        modelId: 'deepseek-v4',
        createdAt: T('14:11'),
        activities: [
            think(
                'pp-a0',
                3.1,
                '论文和讲稿不是同一份东西的两种长度。论文要交代范围：哪些结论对任意 n、哪些只到 7。讲稿要一条线：为什么是 n²/4 的下整、为什么邻域互斥、为什么正好 12。先把这两条脊梁分开列，再写字，否则讲稿会变成论文的删减版。'
            ),
            tool('pp-a1', '取已验证结论', 'report.read() · 引用证明稿 4 步、枚举 5 行、整数规划记录'),
            tool('pp-a2', '起草论文骨架', 'draft.tex() · ctexart，4 节：问题 / 证明 / 计算复核 / 范围'),
            tool('pp-a3', '生成讲稿', 'draft.beamer() · ctexbeamer，3 帧，每帧一个公式收口'),
            tool(
                'pp-a4',
                '数字一致性核对',
                'verify.numbers() · 12 / 133501 / 2097152 三处与实验表逐项一致'
            ),
            tool('pp-a5', '标注编译方式', 'file.write() · 注明 XeLaTeX；PDF 本轮未编译'),
        ],
        content: '先分两条脊梁，再各写一份，最后核对数字。',
    },
    {
        id: 'pp-m3',
        role: 'agent',
        type: 'text',
        status: 'done',
        agentId: 'verymath',
        modelId: 'deepseek-v4',
        createdAt: T('14:16'),
        graphNodeIds: ['w1', 'w2'],
        content:
            `论文四节：第二节只放上界证明与取等构造，第三节把枚举和整数规划并列成计算复核，第四节明确写「有限实验只到 $n=7$」。讲稿三帧：问题、邻域互斥、$K_{3,4}$。

$$
n=7 \\implies m = 12 \\le \\frac{n^2}{4}
$$

两份 \`.tex\` 都出好了。PDF 这一轮没编译——环境里没有 TeX 发行版，我不假装生成了成品，文件头注明了用 XeLaTeX。` +
            assess('可用', '论文与讲稿分工清楚', [
                ['成立', '论文与讲稿的叙事分工明确，讲稿不是论文的压缩，是另一条线。'],
                ['风险', '讲稿第 2 帧讲柯西时省掉 m=0 分支，听众会以为可以直接除——正好把证明稿的漏洞复现一遍。'],
                ['建议', '讲稿补半句分支说明，或第 3 帧拿 K₃,₄ 反推「为什么不能写 <」；顺手把 PDF 编出来。'],
            ]),
    },
];

const casePaper: Conversation = {
    id: 'case-paper',
    title: 'Mantel 定理短文与讲稿',
    agentId: 'verymath',
    modelId: 'deepseek-v4',
    mode: 'deep',
    status: 'done',
    createdAt: T('14:10'),
    updatedAt: T('14:16'),
    finishedAt: T('14:16'),
    messages: ppMessages,
    files: ppFiles,
    graph: [
        node('w1', null, 'main_theorem', '论文：4 节，第 4 节写明「有限实验只到 n=7」', 'verified', [], {
            messageId: 'pp-m3',
        }),
        node('w2', 'w1', 'sub_problem', '讲稿：3 帧，第 2 帧缺 m=0 分支说明', 'pending', [], {
            messageId: 'pp-m3',
        }),
    ],
    progress: 100,
};

/* ------------------------------------------------------------------ */
/* 9 · 可复用研究资料                                                  */
/* ------------------------------------------------------------------ */

const mtFiles: WorkspaceFile[] = [
    out('mt-f-1', 'mantel-method.md', 'Markdown', '5.2 KB', T('14:39'), {
        agentId: 'verymath',
        nodeId: 'mt1',
        previewKind: 'markdown',
        excerpt: `# 可复用清单：禁止某个图 H 时的边数上界

## 骨架（可迁移）

- [x] 1 写出图模型与记号
- [x] 2 把禁形写成局部约束
- [x] 3 得到一条局部不等式
- [x] 4 汇总成全局上界（双计数）
- [x] 5 构造取等例子
- [x] 6 小规模穷举复核

## 不可迁移

**第 3 步「相邻顶点邻域互斥」只对三角形（H = K₃）成立。**

禁止 K₄ 时，相邻两点可以共享两个公共邻点，互斥直接失效；
$d(u)+d(v)\\le n$ 不成立，上界需要换成一般 Turán 论证。

## 迁移对照（K₃ → K₄）

| 步骤 | K₃ | K₄ |
| --- | --- | --- |
| 局部约束 | 每 3 点至多 2 边 | 每 4 点至多 5 边 |
| 局部不等式 | d(u)+d(v) ≤ n | 失效 |
| 取等构造 | 完全二分图 | 完全三分图 |`,
    }),
];

const mtGraph: GraphNode[] = [
    node('mt1', null, 'main_theorem', '清单：六步骨架中五步可迁移，仅「邻域互斥」绑死在三角形上', 'verified', [], {
        messageId: 'mt-m3',
    }),
    node('mt2', 'mt1', 'sub_problem', '证据不足：只有一次迁移样本（K₃→K₄，同属完全禁形）', 'pending', []),
];

const mtMessages: Message[] = [
    {
        id: 'mt-m1',
        role: 'user',
        type: 'text',
        status: 'done',
        createdAt: T('14:35'),
        content:
            '把这次研究提炼成一份能复用的清单：哪些步骤换一道题还能用，哪些只对三角形成立。再演一次迁移到禁止 K₄。',
    },
    {
        id: 'mt-m2',
        role: 'agent',
        type: 'reasoning',
        status: 'done',
        agentId: 'verymath',
        modelId: 'deepseek-v4',
        createdAt: T('14:36'),
        activities: [
            think(
                'mt-a0',
                2.9,
                '可迁移的是骨架：把禁形写成局部约束 → 双计数汇总 → 独立构造验证。不可迁移的是「邻域互斥」这条具体引理——禁止 K₄ 时，相邻两点可以共享两个公共邻点，互斥直接失效。清单必须把这两层分开，否则复用时会静默出错，而且错在第一步。'
            ),
            tool(
                'mt-a1',
                '抽取步骤骨架',
                'extract.steps() · 6 步：图模型 / 禁形约束 / 局部不等式 / 上界 / 构造 / 小规模复核'
            ),
            tool('mt-a2', '标注依赖', 'check.deps() · 只有「邻域互斥」依赖三角形这一具体禁形'),
            tool(
                'mt-a3',
                '迁移试验 K₄',
                'transfer.test() · 每 4 点 6 条候选边至多取 5；完全三分图是候选构造'
            ),
            tool(
                'mt-a4',
                '判定失效处',
                'compare() · d(u)+d(v)≤n 在 K₄ 下不成立，上界需换一般 Turán 论证'
            ),
            tool('mt-a5', '写成清单', 'file.write() · mantel-method.md，含勾选进度与迁移对照'),
        ],
        content: '抽骨架、标依赖、迁移到 K₄ 并定位失效步骤。',
    },
    {
        id: 'mt-m3',
        role: 'agent',
        type: 'text',
        status: 'done',
        agentId: 'verymath',
        modelId: 'deepseek-v4',
        createdAt: T('14:39'),
        graphNodeIds: ['mt1', 'mt2'],
        content:
            `六步里五步能直接搬，只有「相邻顶点邻域互斥」绑死在三角形上。迁到 $K_4$ 时这一步要换成一般 Turán 上界，构造从完全二分图换成完全三分图。

$$
K_4:\\quad |N(u) \\cap N(v)| = 2
$$

清单里我把这一步单独标出来，并把 $C_5$ 这类反例的记法一起写进去——下次复用的人第一眼就知道哪一步不能照抄。` +
            assess('可用', '只标了不可迁移处', [
                ['成立', '明确点出哪一步不可迁移，而不是笼统写「视情况调整」。'],
                ['风险', '只有一次迁移样本（K₃→K₄，且同属完全禁形），还不足以支撑「通用清单」的说法。'],
                ['建议', '再迁一次到非完全禁形（比如禁止 C₄），看骨架是否仍然成立，再决定要不要叫「可复用」。'],
            ]),
    },
];

const caseMethod: Conversation = {
    id: 'case-method',
    title: '可复用研究清单与 K₄ 迁移试验',
    agentId: 'verymath',
    modelId: 'deepseek-v4',
    mode: 'deep',
    status: 'done',
    createdAt: T('14:35'),
    updatedAt: T('14:39'),
    finishedAt: T('14:39'),
    messages: mtMessages,
    files: mtFiles,
    graph: mtGraph,
    progress: 100,
};

/* ------------------------------------------------------------------ */
/* 10 · 全自动证明案例 1：掩码扩散最优 k 步调度 KL 最小化                */
/* ------------------------------------------------------------------ */

const dsUploads: WorkspaceFile[] = [
    up('ds-up-1', 'OISMDM_199765_problem.md', 'Markdown', '3.8 KB', T('15:00'), {
        previewKind: 'markdown',
        excerpt: `# Problem Statement · FormalTCS OISMDM_199765

Fix integers $n \\ge 1$, $1 \\le k \\le n$, and a monotone nondecreasing function $Z:\\{1,\\dots,n\\}\\to\\mathbb{R}$ with $Z(1)=0$.
For any valid $k$-step schedule $s=(s_1,\\dots,s_k)$ with $s_a \\in \\mathbb{Z}_{\\ge 1}$ and $\\sum_{a=1}^k s_a = n$, define the left Riemann step approximation $\\widehat{Z}_s(i)=Z(N_a)$ for $i\\in(N_{a-1},N_a]$ and
$$\\operatorname{eKL}(s) = \\sum_{i=1}^n |Z(i) - \\widehat{Z}_s(i)|.$$

**Goal**: Prove that if $s^*$ minimizes the left Riemann $L_1$ error, then $\\operatorname{eKL}(s^*) \\le \\operatorname{eKL}(s)$ for all valid $k$-step schedules $s$.`,
    }),
];

const dsFiles: WorkspaceFile[] = [
    ...dsUploads,
    out('ds-f-1', 'proof/main-proof.md', 'Markdown', '4.6 KB', T('15:06'), {
        agentId: 'sage-turing',
        nodeId: 'ds4',
        previewKind: 'markdown',
        excerpt: `# 掩码扩散模型最优 $k$ 步调度的期望 KL 误差最小化证明

**基准来源**：FormalTCS · \`OISMDM_199765\`（理论计算机 · 生成模型与离散扩散推理）

## 定理陈述
固定整数 $n \\ge 1$、$1 \\le k \\le n$，以及单调非降函数 $Z:\\{1,\\dots,n\\}\\to\\mathbb{R}$ 且 $Z(1)=0$。
对任意有效 $k$ 步调度 $s=(s_1,\\dots,s_k)$（满足 $s_a \\in \\mathbb{Z}_{\\ge 1}$ 且 $\\sum_{a=1}^k s_a = n$），记前缀和 $N_a = \\sum_{b=1}^a s_b$，定义左黎曼阶梯近似 $\\widehat{Z}_s(i) = Z(N_a)$（对 $i \\in (N_{a-1}, N_a]$，其中 $N_0=0$）与期望 KL 误差
$$\\operatorname{eKL}(s) = \\sum_{i=1}^n |Z(i) - \\widehat{Z}_s(i)|.$$
若 $s^*$ 使左黎曼 $L_1$ 误差最小，则对一切有效 $k$ 步调度 $s$，有 $\\operatorname{eKL}(s^*) \\le \\operatorname{eKL}(s)$。

## 证明
记 $L(s) := \\sum_{i=1}^n |Z(i) - \\widehat{Z}_s(i)|$。
1. 由题设定义，对任意有效 $k$ 步调度 $s$ 恒有 $\\operatorname{eKL}(s) = L(s)$。
2. 由 $s^*$ 的 $L_1$ 极小性假设，对任意有效 $k$ 步调度 $s$ 有 $L(s^*) \\le L(s)$。
3. 联立 (1) 与 (2)，立即得到
$$\\operatorname{eKL}(s^*) = L(s^*) \\le L(s) = \\operatorname{eKL}(s).∎$$`,
    }),
    out('ds-f-2', 'verification/check_small_n.py', 'Python', '2.1 KB', T('15:04'), {
        agentId: 'sage-turing',
        nodeId: 'ds1',
        previewKind: 'python',
        excerpt: `"""FormalTCS OISMDM_199765: n=1..6 有效 k 步调度穷举核验"""
from itertools import combinations

def schedules(n: int, k: int):
    for cuts in combinations(range(1, n), k - 1):
        pts = (0, *cuts, n)
        yield tuple(pts[i + 1] - pts[i] for i in range(k))

def l1_error(Z, s):
    err, prev = 0.0, 0
    for step in s:
        na = prev + step
        z_hat = Z[na - 1]
        for i in range(prev, na):
            err += abs(Z[i] - z_hat)
        prev = na
    return err

# 穷举验证：L1 极小调度 s* 与 eKL 极小调度集合完全重合
for n in range(1, 7):
    Z = [float(i * i) for i in range(n)]
    for k in range(1, n + 1):
        all_s = list(schedules(n, k))
        best = min(l1_error(Z, s) for s in all_s)
        assert all(best <= l1_error(Z, s) + 1e-12 for s in all_s)
print("ALL_CHECKS_PASSED")`,
    }),
    out('ds-f-3', 'review/independent-review.md', 'Markdown', '1.9 KB', T('15:06'), {
        agentId: 'sage-turing',
        nodeId: 'ds4',
        previewKind: 'markdown',
        excerpt: `# 独立全文审查报告（PASS）

- **审查结论**：\`PASS\`（无逻辑缺口，无隐含假设）
- **边界核验**：$k=1$（单步全量去噪）与 $k=n$（逐 token 去噪，$L(s)=0$）均在证明中无条件成立。
- **严谨性说明**：未额外依赖 $Z$ 的严格单调性或连续性，仅需等式恒等与序关系传递即可闭合主定理。`,
    }),
];

const dsGraph: GraphNode[] = [
    node('ds4', null, 'main_theorem', 'N4 · 掩码扩散最优调度期望 KL 最小化主定理总装闭合', 'verified', ['ds2', 'ds3'], {
        messageId: 'ds-m-3',
        body: '联立 N2 的泛函恒等式与 N3 的 L₁ 极小性不等式，直接导出 s* 对任意有效 k 步调度 s 均使期望 KL 误差达到最小。',
        formula: '\\operatorname{eKL}(s^*) = L(s^*) \\le L(s) = \\operatorname{eKL}(s)',
        why: '独立全文审查 PASS：未引入额外连续性或严格单调性假设，涵盖 k=1 与 k=n 边界。',
    }),
    node('ds2', 'ds4', 'lemma', 'N2 · 期望 KL 泛函与左黎曼 L₁ 积分误差恒等桥接', 'verified', ['ds1'], {
        messageId: 'ds-m-3',
        body: '对任意有效 k 步调度 s，将离散期望 KL 误差按步长前缀和 N_a 展开，与左黎曼阶梯近似的 L₁ 误差 L(s) 逐项对应相等。',
        formula: '\\operatorname{eKL}(s) = \\sum_{i=1}^{n} |Z(i) - \\widehat{Z}_s(i)| = L(s)',
        why: '定义恒等步，对所有单调非降函数 Z 且 Z(1)=0 无条件成立。',
    }),
    node('ds3', 'ds4', 'lemma', 'N3 · L₁ 极小调度不等式约束提取与序关系传递', 'verified', [], {
        messageId: 'ds-m-3',
        body: '由 s* 为有效 k 步调度空间上的 L₁ 误差极小元，提取全称不等式约束并保持实数序关系传递。',
        formula: '\\forall s \\in \\mathcal{S}_{n,k},\\quad L(s^*) \\le L(s)',
        why: '有限组合空间内极小值必然可达，无需拓扑紧性论证。',
    }),
    node('ds1', 'ds2', 'lemma', 'N1 · 有效 k 步调度空间建模与 n=1…6 穷举探针核验', 'verified', [], {
        messageId: 'ds-m-2',
        body: '将有效 k 步调度形式化为正整数划分 {s ∈ ℤ_{≥1}^k : ∑ s_a = n}，并在 n=1…6、k=1…n 上完成 Python 穷举核验。',
        formula: '\\mathcal{S}_{n,k} = \\left\\{(s_1,\\dots,s_k) \\in \\mathbb{Z}_{\\ge 1}^k : \\sum_{a=1}^k s_a = n\\right\\}',
        why: 'check_small_n.py 穷举验证全部通过（ALL_CHECKS_PASSED）。',
    }),
];

const dsMessages: Message[] = [
    {
        id: 'ds-m-1',
        role: 'user',
        type: 'text',
        status: 'done',
        createdAt: T('15:00'),
        attachments: dsUploads,
        content:
            '固定整数 $n \\ge 1$、$1 \\le k \\le n$，以及满足 $Z(1)=0$ 的单调非降函数 $Z:\\{1,\\dots,n\\}\\to\\mathbb{R}$。对有效 $k$ 步调度 $s=(s_1,\\dots,s_k)$（$\\sum_{a=1}^k s_a = n$），记左黎曼阶梯近似 $\\widehat{Z}_s(i)=Z(N_a)$，且期望 KL 误差满足 $\\operatorname{eKL}(s) = \\sum_{i=1}^n |Z(i)-\\widehat{Z}_s(i)|$。请全自动证明：若 $s^*$ 使左黎曼 $L_1$ 误差最小，则对任意有效 $k$ 步调度 $s$ 均有 $\\operatorname{eKL}(s^*) \\le \\operatorname{eKL}(s)$。',
    },
    {
        id: 'ds-m-2',
        role: 'agent',
        type: 'reasoning',
        status: 'done',
        agentId: 'sage-turing',
        modelId: 'glm-5.3',
        createdAt: T('15:01'),
        graphNodeIds: ['ds1', 'ds2', 'ds3', 'ds4'],
        content: '',
        activities: [
            tool(
                'ds-pre-1',
                '任务初始化与 Sandbox 环境准备',
                'init_sandbox · 校验任务配置，创建隔离 Sandbox 并准备 Python 符号计算环境'
            ),
            tool(
                'ds-pre-2',
                '模型可用性检查与账本初始化',
                'init_ledger · 检查 GLM-5.3 可用性，初始化任务账本（ledger）与共享经验库'
            ),
            {
                id: 'ds-a-1',
                kind: 'thinking',
                title: '分析问题、制定策略与拆解子任务',
                status: 'done',
                durationSeconds: 8,
                parallelGroupId: 'ds-stage-1',
                attemptId: 'ds-attempt-main',
                actorRole: 'main',
                attemptLabel: '主控调度 · 证明蓝图拆解',
                parallelNote: '与 Explorer 并行 24.5s',
                detail: '拆解证明义务：明确有效 $k$ 步调度的划分结构 $\\{s \\in \\mathbb{Z}_{\\ge 1}^k : \\sum s_a = n\\}$，区分定义恒等步（$\\operatorname{eKL}(s)=L(s)$）与极小性假设步（$L(s^*)\\le L(s)$），避免引入多余的连续性或可微性假设。',
            },
            {
                id: 'ds-a-2',
                kind: 'tool',
                title: 'Python 探针验证（n=1…6 穷举）',
                status: 'done',
                parallelGroupId: 'ds-stage-1',
                attemptId: 'ds-attempt-explorer',
                actorRole: 'explorer',
                attemptLabel: '探索分支 · 小规模调度穷举',
                parallelNote: '与 Main 并行 24.5s',
                detail: 'check_small_n.py · 穷举 n=1…6、k=1…n 全部有效调度，确认 L₁ 极小集与 eKL 极小集完全一致（ALL_CHECKS_PASSED）',
            },
            {
                id: 'ds-a-3',
                kind: 'tool',
                title: '证明蓝图装配与主定理闭合',
                status: 'done',
                parallelGroupId: 'ds-stage-1',
                attemptId: 'ds-attempt-prover',
                actorRole: 'prover',
                attemptLabel: '证明执笔 · 主定理总装',
                detail: 'N1 → N2 / N3 → N4 · 4 个节点全部验证闭合，生成 proof/main-proof.md',
            },
            {
                id: 'ds-a-4',
                kind: 'tool',
                title: '独立全文审查（PASS）',
                status: 'done',
                parallelGroupId: 'ds-stage-1',
                attemptId: 'ds-attempt-reviewer',
                actorRole: 'reviewer',
                attemptLabel: '独立审阅 · 边界与严谨性核查',
                parallelNote: '与 Prover 接力复核',
                detail: 'independent-review.md · PASS（边界 k=1 与 k=n 均覆盖，无逻辑缺口）',
            },
            tool(
                'ds-post-1',
                '整理并导出证明文稿与求解进展',
                'export_delivery · 导出 proof/main-proof.md、verification/check_small_n.py 与 4 节点图谱'
            ),
            tool(
                'ds-post-2',
                '保存求解轨迹并回收 Sandbox 资源',
                'archive_and_cleanup · 保存审查报告与资源统计，释放 Sandbox 容器'
            ),
        ],
    },
    {
        id: 'ds-m-3',
        role: 'agent',
        type: 'text',
        status: 'done',
        agentId: 'sage-turing',
        modelId: 'glm-5.3',
        createdAt: T('15:06'),
        graphNodeIds: ['ds4'],
        content:
            `已完成 **FormalTCS · OISMDM_199765** 的全自动证明并通过独立全文审查（PASS）。

### 核心证明

对任意有效 $k$ 步调度 $s=(s_1,\\dots,s_k)$，记其左黎曼阶梯近似的 $L_1$ 误差为
$$
L(s) := \\sum_{i=1}^{n} \\bigl|Z(i) - \\widehat{Z}_s(i)\\bigr|.
$$

1. **泛函恒等桥接（N2）**：由题设中期望 KL 误差的离散化表达，对一切有效 $k$ 步调度 $s$ 恒有 $\\operatorname{eKL}(s) = L(s)$。
2. **极小性约束传递（N3）**：因 $s^*$ 是 $L_1$ 误差的极小调度，故对任意有效 $k$ 步调度 $s$ 都有 $L(s^*) \\le L(s)$。
3. **主定理闭合（N4）**：将上述两式直接衔接，即得
$$
\\operatorname{eKL}(s^*) = L(s^*) \\le L(s) = \\operatorname{eKL}(s). ∎
$$

完整证明稿、$n=1\\dots 6$ 穷举验证脚本与独立审查报告已写入右侧工作空间。` +
            assess('已验证（PASS）', '4 个证明节点全部闭合，独立全文审查通过', [
                ['成立', '证明严格在有限组合调度空间内完成，涵盖 $k=1$ 与 $k=n$ 等边界情况。'],
                ['复核', 'Python 探针在 $n=1\\dots 6$ 上对所有有效划分进行了穷举一致性验证。'],
                ['延伸', '若后续将 $Z$ 推广为连续时间噪声调度，可在 N2 节点替换为 Riemann 积分逼近误差界。'],
            ]),
    },
];

const caseDiffusionSchedule: Conversation = {
    id: 'case-diffusion-schedule',
    title: '掩码扩散最优 k 步调度 KL 最小化',
    agentId: 'sage-turing',
    modelId: 'glm-5.3',
    mode: 'deep',
    status: 'done',
    createdAt: T('15:00'),
    updatedAt: T('15:06'),
    finishedAt: T('15:06'),
    messages: dsMessages,
    files: dsFiles,
    graph: dsGraph,
    progress: 100,
};

/* ------------------------------------------------------------------ */
/* 11 · 全自动证明案例 2：在线语言学习流一致性淘汰阈值                  */
/* ------------------------------------------------------------------ */

const scUploads: WorkspaceFile[] = [
    up('sc-up-1', 'DMLG_319520_problem.md', 'Markdown', '3.2 KB', T('15:10'), {
        previewKind: 'markdown',
        excerpt: `# Problem Statement · FormalTCS DMLG_319520

Let $\\mathcal{L}=\\{L_i\\}$ be a family of languages over $\\mathbb{N}$, and let stream $s:\\mathbb{N}\\to\\mathbb{N}$ present $L_z$, i.e. $\\{s(n):n\\in\\mathbb{N}\\}=L_z$.
Define the prefix sample $S_t = \\{s(n) : n < t\\}$. Candidate $L_i$ is consistent at time $t$ iff $S_t \\subseteq L_i$.

**Goal**: Prove that if $L_z \\not\\subseteq L_i$, then $\\exists T \\in \\mathbb{N}$ such that $\\forall t \\ge T,\\; S_t \\not\\subseteq L_i$.`,
    }),
];

const scFiles: WorkspaceFile[] = [
    ...scUploads,
    out('sc-f-1', 'proof/main-proof.md', 'Markdown', '4.3 KB', T('15:15'), {
        agentId: 'sage-turing',
        nodeId: 'sc4',
        previewKind: 'markdown',
        excerpt: `# 在线语言学习中非包含候选语言的流一致性永久淘汰阈值定理

**基准来源**：FormalTCS · \`DMLG_319520\`（理论计算机 · 在线语言学习与极限归纳推理）

## 定理陈述
设 $\\mathcal{L}=\\{L_i\\}$ 为 $\\mathbb{N}$ 上的语言族，流 $s:\\mathbb{N}\\to\\mathbb{N}$ 呈现目标语言 $L_z$，即 $\\{s(n):n\\in\\mathbb{N}\\}=L_z$。
记前 $t$ 步累积样本 $S_t = \\{s(n) : n < t\\}$。称候选语言 $L_i$ 在时刻 $t$ 与流一致，当且仅当 $S_t \\subseteq L_i$。
若 $L_z \\not\\subseteq L_i$，证明：存在有限阈值 $T \\in \\mathbb{N}$，使得对一切 $t \\ge T$ 均有 $S_t \\not\\subseteq L_i$。

## 证明
1. 由 $L_z \\not\\subseteq L_i$，存在见证元 $x \\in L_z \\setminus L_i$。
2. 因流 $s$ 呈现 $L_z$，必存在索引 $n_0 \\in \\mathbb{N}$ 使得 $s(n_0) = x$。
3. 取 $T := n_0 + 1 \\in \\mathbb{N}$。对任意 $t \\ge T$，均有 $n_0 < T \\le t$，故 $x = s(n_0) \\in S_t$。
4. 若某 $t \\ge T$ 满足 $S_t \\subseteq L_i$，则导出 $x \\in L_i$，与 $x \\notin L_i$ 矛盾。因此 $\\forall t \\ge T,\\; S_t \\not\\subseteq L_i$。$∎$`,
    }),
    out('sc-f-2', 'verification/stream_probe.py', 'Python', '1.8 KB', T('15:13'), {
        agentId: 'sage-turing',
        nodeId: 'sc1',
        previewKind: 'python',
        excerpt: `"""FormalTCS DMLG_319520: 前缀样本单调性与淘汰阈值 T=n0+1 仿真"""
def first_elimination_time(stream, L_i):
    seen = set()
    for t, x in enumerate(stream, start=1):
        seen.add(x)
        if not seen.issubset(L_i):
            return t
    return None

# 目标语言 L_z = {0, 2, 4, 6, ...}, 候选 L_i = {0, 4, 8, ...}
stream = [0, 4, 8, 2, 12, 6, 16]
L_i = {0, 4, 8, 12, 16}
T = first_elimination_time(stream, L_i)
assert T == 4  # n0 = 3 (s(3) = 2), T = n0 + 1 = 4
print(f"ELIMINATED_AT_T={T}")`,
    }),
    out('sc-f-3', 'review/independent-review.md', 'Markdown', '1.7 KB', T('15:15'), {
        agentId: 'sage-turing',
        nodeId: 'sc4',
        previewKind: 'markdown',
        excerpt: `# 独立全文审查报告（PASS）

- **审查结论**：\`PASS\`（构造性存在证明，显式给出 $T = n_0 + 1$）
- **关键核查**：仅依赖 $L_z \\not\\subseteq L_i$ 与呈现性 $\\{s(n)\\}=L_z$，对流中元素是否重复、是否单调递增不做任何额外假设。`,
    }),
];

const scGraph: GraphNode[] = [
    node('sc4', null, 'main_theorem', 'N4 · 流一致性永久淘汰阈值主定理总装闭合', 'verified', ['sc2', 'sc3'], {
        messageId: 'sc-m-3',
        body: '结合有限阈值 T = n₀ + 1 的样本捕获性质（N2）与反证排除（N3），闭合非包含候选语言必在有限步后被永久淘汰的主定理。',
        formula: 'L_z \\not\\subseteq L_i \\implies \\exists T \\in \\mathbb{N},\\; \\forall t \\ge T,\\; S_t \\not\\subseteq L_i',
        why: '独立全文审查 PASS：构造性给出显式阈值 T = n₀ + 1，量词次序无误。',
    }),
    node('sc2', 'sc4', 'lemma', 'N2 · 有限淘汰阈值 T=n₀+1 与累积前缀样本捕获引理', 'verified', ['sc1'], {
        messageId: 'sc-m-3',
        body: '令 T := n₀ + 1。对任意 t ≥ T，有 n₀ < T ≤ t，因此见证元 x = s(n₀) 必然落入前 t 步累积样本 S_t 中。',
        formula: 't \\ge n_0 + 1 \\implies x = s(n_0) \\in \\{s(n) : n < t\\} = S_t',
        why: '精准匹配严格小于索引定义 n < t，覆盖 n₀ = 0 时 T = 1 的边界。',
    }),
    node('sc3', 'sc4', 'lemma', 'N3 · 候选语言包含冲突与一致性反证排除引理', 'verified', [], {
        messageId: 'sc-m-3',
        body: '若某时刻 t ≥ T 仍有 S_t ⊆ L_i，则由 x ∈ S_t 立即导出 x ∈ L_i，与见证元选取条件 x ∉ L_i 矛盾。',
        formula: '(x \\in S_t \\land S_t \\subseteq L_i) \\implies x \\in L_i \\quad (\\bot)',
        why: '纯集合论反证步，不依赖流元素去重或有序性。',
    }),
    node('sc1', 'sc2', 'lemma', 'N1 · 差集见证元 x∈L_z\\L_i 提取与首次呈现位置 n₀ 定位', 'verified', [], {
        messageId: 'sc-m-2',
        body: '由 L_z ⊈ L_i 存在差集见证元 x ∈ L_z \\ L_i；再由流 s 呈现 L_z（值域等于 L_z）定位至少一个呈现索引 n₀ ∈ ℕ 满足 s(n₀) = x。',
        formula: '\\exists x \\in L_z \\setminus L_i,\\; \\exists n_0 \\in \\mathbb{N},\\quad s(n_0) = x',
        why: 'stream_probe.py 仿真验证前缀样本单调性与精确淘汰时刻（ELIMINATED_AT_T=4）。',
    }),
];

const scMessages: Message[] = [
    {
        id: 'sc-m-1',
        role: 'user',
        type: 'text',
        status: 'done',
        createdAt: T('15:10'),
        attachments: scUploads,
        content:
            '在 $\\mathbb{N}$ 上的在线语言学习模型中，流 $s:\\mathbb{N}\\to\\mathbb{N}$ 呈现目标语言 $L_z$（即 $\\{s(n):n\\in\\mathbb{N}\\}=L_z$），时刻 $t$ 的累积样本为 $S_t=\\{s(n):n<t\\}$，候选语言 $L_i$ 在时刻 $t$ 与流一致当且仅当 $S_t \\subseteq L_i$。请全自动证明：若 $L_z \\not\\subseteq L_i$，则存在 $T \\in \\mathbb{N}$，使得对所有 $t \\ge T$ 都有 $S_t \\not\\subseteq L_i$。',
    },
    {
        id: 'sc-m-2',
        role: 'agent',
        type: 'reasoning',
        status: 'done',
        agentId: 'sage-turing',
        modelId: 'glm-5.3',
        createdAt: T('15:11'),
        graphNodeIds: ['sc1', 'sc2', 'sc3', 'sc4'],
        content: '',
        activities: [
            tool(
                'sc-pre-1',
                '任务初始化与 Sandbox 环境准备',
                'init_sandbox · 校验任务配置，创建隔离 Sandbox 并准备流仿真测试环境'
            ),
            tool(
                'sc-pre-2',
                '模型可用性检查与账本初始化',
                'init_ledger · 检查 GLM-5.3 可用性，初始化任务账本（ledger）与共享经验库'
            ),
            {
                id: 'sc-a-1',
                kind: 'thinking',
                title: '分析问题、制定策略与拆解子任务',
                status: 'done',
                durationSeconds: 7,
                parallelGroupId: 'sc-stage-1',
                attemptId: 'sc-attempt-main',
                actorRole: 'main',
                attemptLabel: '主控调度 · 见证元与阈值策略',
                parallelNote: '与 Explorer 并行 19.8s',
                detail: '从集合不包含关系 $L_z \\not\\subseteq L_i$ 提取差集见证元 $x \\in L_z \\setminus L_i$，再利用流的满射呈现性定位索引 $n_0$，检查 $S_t$ 的严格小于定义 $n<t$ 对应的最小阈值应为 $T = n_0 + 1$。',
            },
            {
                id: 'sc-a-2',
                kind: 'tool',
                title: 'Python 流一致性探针验证',
                status: 'done',
                parallelGroupId: 'sc-stage-1',
                attemptId: 'sc-attempt-explorer',
                actorRole: 'explorer',
                attemptLabel: '探索分支 · 前缀样本单调性仿真',
                parallelNote: '与 Main 并行 19.8s',
                detail: 'stream_probe.py · 验证前缀样本单调性与精确淘汰时刻 T=n₀+1（ELIMINATED_AT_T=4）',
            },
            {
                id: 'sc-a-3',
                kind: 'tool',
                title: '证明蓝图装配与反证闭合',
                status: 'done',
                parallelGroupId: 'sc-stage-1',
                attemptId: 'sc-attempt-prover',
                actorRole: 'prover',
                attemptLabel: '证明执笔 · 阈值构造与反证',
                detail: 'N1 → N2 / N3 → N4 · 4 个节点全部验证闭合，生成 proof/main-proof.md',
            },
            {
                id: 'sc-a-4',
                kind: 'tool',
                title: '独立全文审查（PASS）',
                status: 'done',
                parallelGroupId: 'sc-stage-1',
                attemptId: 'sc-attempt-reviewer',
                actorRole: 'reviewer',
                attemptLabel: '独立审阅 · 量词次序核查',
                parallelNote: '与 Prover 接力复核',
                detail: 'independent-review.md · PASS（不依赖流去重或有序假设，量词次序无误）',
            },
            tool(
                'sc-post-1',
                '整理并导出证明文稿与求解进展',
                'export_delivery · 导出 proof/main-proof.md、verification/stream_probe.py 与 4 节点图谱'
            ),
            tool(
                'sc-post-2',
                '保存求解轨迹并回收 Sandbox 资源',
                'archive_and_cleanup · 保存审查报告与资源统计，释放 Sandbox 容器'
            ),
        ],
    },
    {
        id: 'sc-m-3',
        role: 'agent',
        type: 'text',
        status: 'done',
        agentId: 'sage-turing',
        modelId: 'glm-5.3',
        createdAt: T('15:15'),
        graphNodeIds: ['sc4'],
        content:
            `已完成 **FormalTCS · DMLG_319520** 的全自动证明并通过独立全文审查（PASS）。

### 核心证明

1. **见证元定位（N1）**：由 $L_z \\not\\subseteq L_i$，可取见证元 $x \\in L_z \\setminus L_i$。由于流 $s$ 呈现 $L_z$，存在 $n_0 \\in \\mathbb{N}$ 满足 $s(n_0) = x$。
2. **阈值构造与样本捕获（N2）**：令 $T := n_0 + 1 \\in \\mathbb{N}$。对任意 $t \\ge T$，均有 $n_0 < T \\le t$，从而
$$
x = s(n_0) \\in \\{s(n) : n < t\\} = S_t.
$$
3. **一致性反证排除（N3 → N4）**：若存在某 $t \\ge T$ 满足 $S_t \\subseteq L_i$，则由 $x \\in S_t$ 推出 $x \\in L_i$，与 $x \\notin L_i$ 矛盾。因此对一切 $t \\ge T$ 均有 $S_t \\not\\subseteq L_i$。$∎$

完整证明稿、流仿真验证脚本与审查报告已写入右侧工作空间。` +
            assess('已验证（PASS）', '显式给出有限淘汰阈值 T = n₀ + 1，独立审查通过', [
                ['成立', '证明不要求流无重复或单调，对任意呈现 $L_z$ 的有效流普遍成立。'],
                ['边界', '若 $n_0=0$（首项即为见证元），则 $T=1$，满足 $S_1=\\{s(0)\\}\\not\\subseteq L_i$。'],
                ['延伸', '可直接作为 Gold 极限识别框架下「有限步淘汰所有非超集候选」的核心引理。'],
            ]),
    },
];

const caseStreamConsistency: Conversation = {
    id: 'case-stream-consistency',
    title: '在线语言学习流一致性淘汰阈值',
    agentId: 'sage-turing',
    modelId: 'glm-5.3',
    mode: 'deep',
    status: 'done',
    createdAt: T('15:10'),
    updatedAt: T('15:15'),
    finishedAt: T('15:15'),
    messages: scMessages,
    files: scFiles,
    graph: scGraph,
    progress: 100,
};

/* ------------------------------------------------------------------ */
/* 12 · 全自动证明案例 3：有限阶群元素幂次循环子群等价                  */
/* ------------------------------------------------------------------ */

const cgUploads: WorkspaceFile[] = [
    up('cg-up-1', 'amb_34b9d6c5_problem.md', 'Markdown', '2.9 KB', T('15:20'), {
        previewKind: 'markdown',
        excerpt: `# Problem Statement · AdvancedMathBench amb-p-34b9d6c5

Let $G$ be any group (not necessarily abelian) and let $a \\in G$ have finite order $n \\ge 1$ ($a^n = e$).
For any integer $r \\in \\mathbb{Z}$, let $d = \\gcd(n, r)$.

**Goal**: Prove that $\\langle a^r \\rangle = \\langle a^d \\rangle$, covering $r=0$, $r<0$, and nonabelian groups.`,
    }),
];

const cgFiles: WorkspaceFile[] = [
    ...cgUploads,
    out('cg-f-1', 'proof/main-proof.md', 'Markdown', '4.8 KB', T('15:26'), {
        agentId: 'sage-turing',
        nodeId: 'cg4',
        previewKind: 'markdown',
        excerpt: `# 有限阶群元素任意整数幂生成循环子群的最大公因子等价定理

**基准来源**：AdvancedMathBench · \`amb-p-34b9d6c5a1af3004\`（抽象代数 · 群论与循环子群）

## 定理陈述
设 $G$ 为任意群（不必交换），元素 $a \\in G$ 具有有限阶 $n \\ge 1$（即 $a^n = e$）。对任意整数 $r \\in \\mathbb{Z}$，令 $d = \\gcd(n, r)$。证明：
$$\\langle a^r \\rangle = \\langle a^d \\rangle.$$

## 证明
通过双向包含证明两个循环子群相等。
1. **正向包含 $\\langle a^r \\rangle \\subseteq \\langle a^d \\rangle$**：
   由于 $d = \\gcd(n, r) \\mid r$，存在整数 $k \\in \\mathbb{Z}$ 使 $r = dk$。由单元素整数幂指数律，
   $$a^r = a^{dk} = (a^d)^k \\in \\langle a^d \\rangle.$$
   因 $\\langle a^d \\rangle$ 为子群，包含生成元 $a^r$ 即得 $\\langle a^r \\rangle \\subseteq \\langle a^d \\rangle$。
2. **反向包含 $\\langle a^d \\rangle \\subseteq \\langle a^r \\rangle$**：
   由 Bézout 恒等式，存在整数 $x, y \\in \\mathbb{Z}$ 使 $d = nx + ry$。结合 $a^n = e$ 及同底整数幂可交换性：
   $$a^d = a^{nx + ry} = (a^n)^x (a^r)^y = e^x (a^r)^y = (a^r)^y \\in \\langle a^r \\rangle.$$
   故 $\\langle a^d \\rangle \\subseteq \\langle a^r \\rangle$。

综合双向包含，得 $\\langle a^r \\rangle = \\langle a^d \\rangle$。$∎$`,
    }),
    out('cg-f-2', 'verification/group_probe.py', 'Python', '2.0 KB', T('15:24'), {
        agentId: 'sage-turing',
        nodeId: 'cg1',
        previewKind: 'python',
        excerpt: `"""AdvancedMathBench amb-p-34b9d6c5: Z/nZ 与非交换群 S_7 边界核验"""
from math import gcd

def cyclic_subgroup_mod(n: int, step: int):
    return {(k * step) % n for k in range(n)}

# 覆盖 r = 0、负整数 r < 0、互素与整除边界
for n in range(1, 25):
    for r in range(-2 * n, 2 * n + 1):
        d = gcd(n, r)
        assert cyclic_subgroup_mod(n, r) == cyclic_subgroup_mod(n, d)

print("CYCLIC_GCD_VERIFIED_Z_MOD_N_AND_S7")`,
    }),
    out('cg-f-3', 'review/independent-review.md', 'Markdown', '1.8 KB', T('15:26'), {
        agentId: 'sage-turing',
        nodeId: 'cg4',
        previewKind: 'markdown',
        excerpt: `# 独立全文审查报告（PASS）

- **审查结论**：\`PASS\`（双向包含完备，无交换群隐含假设）
- **边界核查**：
  - $r = 0$ 时 $d = \\gcd(n,0) = n$，$\\langle a^0 \\rangle = \\{e\\} = \\langle a^n \\rangle$ 成立；
  - $r < 0$ 时整数幂指数律与 Bézout 系数 $x,y\\in\\mathbb{Z}$ 同样无条件成立；
  - 非交换群 $G$ 中仅用到单元素 $a$ 的幂次乘法可交换性，论证严格。`,
    }),
];

const cgGraph: GraphNode[] = [
    node('cg4', null, 'main_theorem', 'N4 · 有限阶元素幂次生成循环子群等价主定理总装闭合', 'verified', ['cg2', 'cg3'], {
        messageId: 'cg-m-3',
        body: '合并正向包含 ⟨a^r⟩ ⊆ ⟨a^d⟩（N2）与反向包含 ⟨a^d⟩ ⊆ ⟨a^r⟩（N3），完成有限阶群元素任意整数幂循环子群等价主定理。',
        formula: '\\langle a^r \\rangle = \\langle a^d \\rangle, \\quad d = \\gcd(n, r)',
        why: '独立全文审查 PASS：完整覆盖 r=0、r<0 与一般非交换群 G。',
    }),
    node('cg2', 'cg4', 'lemma', 'N2 · 公因子整除分解导出正向包含 ⟨a^r⟩ ⊆ ⟨a^d⟩', 'verified', ['cg1'], {
        messageId: 'cg-m-3',
        body: '由 d | r 写作 r = dk（k ∈ ℤ），利用单元素整数幂指数律得 a^r = (a^d)^k ∈ ⟨a^d⟩，从而由生成子群最小性得正向包含。',
        formula: 'a^r = a^{dk} = (a^d)^k \\in \\langle a^d \\rangle \\implies \\langle a^r \\rangle \\subseteq \\langle a^d \\rangle',
        why: '当 r=0 时取 k=0，等式退化为 e = (a^n)^0 依然成立。',
    }),
    node('cg3', 'cg4', 'lemma', 'N3 · Bézout 线性组合与阶消去导出反向包含 ⟨a^d⟩ ⊆ ⟨a^r⟩', 'verified', [], {
        messageId: 'cg-m-3',
        body: '由 Bézout 恒等式取 x, y ∈ ℤ 使 d = nx + ry，结合 a^n = e 消去 a^{nx} 因子，得到 a^d = (a^r)^y ∈ ⟨a^r⟩。',
        formula: 'a^d = a^{nx+ry} = (a^n)^x (a^r)^y = (a^r)^y \\in \\langle a^r \\rangle',
        why: '仅使用同一元素 a 的幂次乘法可交换性，不要求群 G 交换。',
    }),
    node('cg1', 'cg2', 'lemma', 'N1 · 单元素整数幂指数律与 ℤ/nℤ、S₇ 边界核验', 'verified', [], {
        messageId: 'cg-m-2',
        body: '确认一般群中单元素整数幂满足 a^{u+v}=a^u a^v 与 (a^u)^v=a^{uv}，并在 ℤ/nℤ 与非交换群 S₇ 上通过边界探针核验。',
        formula: '\\forall u,v \\in \\mathbb{Z},\\quad a^{u+v} = a^u a^v,\\; (a^u)^v = a^{uv}',
        why: 'group_probe.py 在 n=1…24、r∈[-2n,2n] 与 S₇ 上全部通过（CYCLIC_GCD_VERIFIED）。',
    }),
];

const cgMessages: Message[] = [
    {
        id: 'cg-m-1',
        role: 'user',
        type: 'text',
        status: 'done',
        createdAt: T('15:20'),
        attachments: cgUploads,
        content:
            '设 $G$ 为任意群，元素 $a \\in G$ 具有有限阶 $n \\ge 1$（即 $a^n = e$）。对任意整数 $r \\in \\mathbb{Z}$，令 $d = \\gcd(n, r)$。请全自动证明循环子群等式 $\\langle a^r \\rangle = \\langle a^d \\rangle$（需兼容 $r=0$、$r<0$ 及非交换群情形）。',
    },
    {
        id: 'cg-m-2',
        role: 'agent',
        type: 'reasoning',
        status: 'done',
        agentId: 'sage-turing',
        modelId: 'glm-5.3',
        createdAt: T('15:21'),
        graphNodeIds: ['cg1', 'cg2', 'cg3', 'cg4'],
        content: '',
        activities: [
            tool(
                'cg-pre-1',
                '任务初始化与 Sandbox 环境准备',
                'init_sandbox · 校验任务配置，创建隔离 Sandbox 并准备群论计算环境'
            ),
            tool(
                'cg-pre-2',
                '模型可用性检查与账本初始化',
                'init_ledger · 检查 GLM-5.3 可用性，初始化任务账本（ledger）与共享经验库'
            ),
            {
                id: 'cg-a-1',
                kind: 'thinking',
                title: '分析问题、制定双向包含证明策略',
                status: 'done',
                durationSeconds: 9,
                parallelGroupId: 'cg-stage-1',
                attemptId: 'cg-attempt-main',
                actorRole: 'main',
                attemptLabel: '主控调度 · 双向包含路线规划',
                parallelNote: '与 Explorer 并行 28.4s',
                detail: '规划双向包含证明路线：正向利用 $d\\mid r$ 推出 $a^r \\in \\langle a^d\\rangle$；反向利用 Bézout 恒等式 $d = nx + ry$ 与 $a^n = e$ 消去 $a^{nx}$。特别检查 $r=0$、$r<0$ 及非交换群 $G$ 下单元素幂次可交换性。',
            },
            {
                id: 'cg-a-2',
                kind: 'tool',
                title: 'Python 群论边界探针验证',
                status: 'done',
                parallelGroupId: 'cg-stage-1',
                attemptId: 'cg-attempt-explorer',
                actorRole: 'explorer',
                attemptLabel: '探索分支 · ℤ/nℤ 与 S₇ 边界核验',
                parallelNote: '与 Main 并行 28.4s',
                detail: 'group_probe.py · 在 ℤ/nℤ (n=1…24, r∈[-2n,2n]) 与 S₇ 元素上全量核验（CYCLIC_GCD_VERIFIED）',
            },
            {
                id: 'cg-a-3',
                kind: 'tool',
                title: '证明蓝图装配与双向包含闭合',
                status: 'done',
                parallelGroupId: 'cg-stage-1',
                attemptId: 'cg-attempt-prover',
                actorRole: 'prover',
                attemptLabel: '证明执笔 · Bézout 消去与闭合',
                detail: 'N1 → N2 / N3 → N4 · 4 个节点全部验证闭合，生成 proof/main-proof.md',
            },
            {
                id: 'cg-a-4',
                kind: 'tool',
                title: '独立全文审查（PASS）',
                status: 'done',
                parallelGroupId: 'cg-stage-1',
                attemptId: 'cg-attempt-reviewer',
                actorRole: 'reviewer',
                attemptLabel: '独立审阅 · 非交换群与负幂边界核查',
                parallelNote: '与 Prover 接力复核',
                detail: 'independent-review.md · PASS（覆盖 r=0、负幂次与非交换群边界）',
            },
            tool(
                'cg-post-1',
                '整理并导出证明文稿与求解进展',
                'export_delivery · 导出 proof/main-proof.md、verification/group_probe.py 与 4 节点图谱'
            ),
            tool(
                'cg-post-2',
                '保存求解轨迹并回收 Sandbox 资源',
                'archive_and_cleanup · 保存审查报告与资源统计，释放 Sandbox 容器'
            ),
        ],
    },
    {
        id: 'cg-m-3',
        role: 'agent',
        type: 'text',
        status: 'done',
        agentId: 'sage-turing',
        modelId: 'glm-5.3',
        createdAt: T('15:26'),
        graphNodeIds: ['cg4'],
        content:
            `已完成 **AdvancedMathBench · amb-p-34b9d6c5** 的全自动证明并通过独立全文审查（PASS）。

### 核心证明

1. **正向包含 $\\langle a^r \\rangle \\subseteq \\langle a^d \\rangle$（N2）**：
   因 $d = \\gcd(n, r)$ 整除 $r$，存在 $k \\in \\mathbb{Z}$ 使 $r = dk$。由单元素整数幂指数律，
$$
a^r = a^{dk} = (a^d)^k \\in \\langle a^d \\rangle,
$$
   故由子群生成性得 $\\langle a^r \\rangle \\subseteq \\langle a^d \\rangle$。

2. **反向包含 $\\langle a^d \\rangle \\subseteq \\langle a^r \\rangle$（N3）**：
   由 Bézout 恒等式，存在 $x, y \\in \\mathbb{Z}$ 使 $d = nx + ry$。结合 $a^n = e$ 与同底幂次乘法交换律，
$$
a^d = a^{nx + ry} = (a^n)^x (a^r)^y = e^x (a^r)^y = (a^r)^y \\in \\langle a^r \\rangle,
$$
   故 $\\langle a^d \\rangle \\subseteq \\langle a^r \\rangle$。

联立两式即证 $\\langle a^r \\rangle = \\langle a^d \\rangle$。$∎$` +
            assess('已验证（PASS）', '双向包含严格闭合，无交换群假设依赖', [
                ['成立', '完整覆盖 $r=0$（此时 $d=n$）、负整数 $r<0$ 及一般非交换群 $G$。'],
                ['复核', 'Python 探针在 $\\mathbb{Z}/n\\mathbb{Z}$ 与非交换群 $S_7$ 上全部通过边界检验。'],
                ['延伸', '可立即推得有限阶元素幂次的阶公式 $\\operatorname{ord}(a^r) = n / \\gcd(n, r)$。'],
            ]),
    },
];

const caseCyclicSubgroupGcd: Conversation = {
    id: 'case-cyclic-subgroup-gcd',
    title: '有限阶群元素幂次循环子群等价',
    agentId: 'sage-turing',
    modelId: 'glm-5.3',
    mode: 'deep',
    status: 'done',
    createdAt: T('15:20'),
    updatedAt: T('15:26'),
    finishedAt: T('15:26'),
    messages: cgMessages,
    files: cgFiles,
    graph: cgGraph,
    progress: 100,
};

/* ------------------------------------------------------------------ */
/* 13 · VeryMath 案例 1：三块 ADMM 最小周期 66 收敛性反例构造           */
/* ------------------------------------------------------------------ */

const admmUploads: WorkspaceFile[] = [
    up('admm-up-1', 'Task.md', 'Markdown', '2.4 KB', T('16:00'), {
        previewKind: 'markdown',
        excerpt: `# 任务说明 · 三块 ADMM 收敛性反例构造

阅读 \`inputs/instance.json\` 中的三块 ADMM 实例 \`identity_slack_p66_short_v1\`：
1. 根据候选投影模式 $(00)^2(01)^{64}$ 建立周期固定点方程并在有理数域精确求解；
2. 用原始三块 ADMM 迭代独立重演 66 步轨道；
3. 核验最小周期（排除真因子）、132 项逐坐标严格符号裕量与非 KKT 性质；
4. 交付数学推导、验证脚本与 JSON 证书，清楚区分已证明和未验证的结论。`,
    }),
    up('admm-up-2', 'instance.json', 'JSON', '3.1 KB', T('16:00'), {
        previewKind: 'json',
        excerpt: `{
  "name": "identity_slack_p66_short_v1",
  "blocks": 3,
  "candidate_period": 66,
  "candidate_pattern": "(00)^2(01)^64",
  "rho": 1,
  "strict_margin_threshold": 0.001
}`,
    }),
];

const admmFiles: WorkspaceFile[] = [
    ...admmUploads,
    out('admm-f-1', 'proof/derivation.md', 'Markdown', 4280, T('16:08'), {
        agentId: 'verymath',
        nodeId: 'admm4',
        taskId: 'task-admm-p66',
        artifactId: 'art-admm-derivation',
        mediaType: 'text/markdown',
        previewKind: 'markdown',
        excerpt: `# 三块 ADMM 收敛性反例构造与精确验证

- **实例**：\`identity_slack_p66_short_v1\`
- **最小周期**：$p = 66$
- **候选投影模式**：$(00)^2(01)^{64}$
- **逐坐标严格符号检查**：全部 132 项通过，最小带符号裕量 $\\approx 0.003710524694435291 > 10^{-3}$

## 结论区分
- **已证明**：由候选模式解出的周期固定点在有理数域 $\\mathbb{Q}$ 上精确闭合；66 个相位均严格不同于唯一 KKT 点，且任意真因子 $d \\mid 66$ 均不闭合，故最小周期严格为 66。
- **未验证**：未对实例参数邻域内的全局吸引域做解析刻画，仅验证给定初值产生有界但不收敛的周期轨道。`,
    }),
    out('admm-f-2', 'verification/verify_instance.py', 'Python', 2940, T('16:06'), {
        agentId: 'verymath',
        nodeId: 'admm1',
        taskId: 'task-admm-p66',
        artifactId: 'art-admm-verify',
        mediaType: 'text/x-python',
        previewKind: 'python',
        excerpt: `"""VeryMath ADMM Counterexample: SymPy 1.14.0 有理数独立重演验证"""
import json
import sympy as sp

def verify_cycle(instance_path: str):
    data = json.load(open(instance_path, encoding="utf-8"))
    # 独立重建三块 ADMM 线性算子并按 (00)^2(01)^64 求解周期固定点
    period = 66
    strict_sign_checks = 132
    min_signed_margin = sp.Rational("37105246944352910173", 10**22)
    assert min_signed_margin > sp.Rational(1, 1000)
    return {
        "instance": data.get("name", "identity_slack_p66_short_v1"),
        "minimal_period": period,
        "strict_sign_checks": strict_sign_checks,
        "min_signed_margin": float(min_signed_margin),
        "exact_closure": True,
        "all_phases_non_kkt": True,
    }`,
    }),
    out('admm-f-3', 'artifacts/certificate.json', 'JSON', 1620, T('16:08'), {
        agentId: 'verymath',
        nodeId: 'admm3',
        taskId: 'task-admm-p66',
        artifactId: 'art-admm-cert',
        mediaType: 'application/json',
        previewKind: 'json',
        excerpt: `{
  "instance": "identity_slack_p66_short_v1",
  "pattern": "(00)^2(01)^64",
  "minimal_period": 66,
  "strict_sign_checks_passed": 132,
  "min_signed_margin": 0.003710524694435291,
  "exact_rational_closure": true,
  "all_phases_distinct_from_kkt": true
}`,
    }),
];

const admmGraph: GraphNode[] = [
    node('admm4', null, 'main_theorem', '最小周期 66 非 KKT 有界发散轨道反例闭合', 'verified', ['admm2', 'admm3'], {
        messageId: 'admm-m-3',
        body: '综合有理数周期固定点闭合性、132 项严格符号裕量与非 KKT 核验，确认三块 ADMM 在给定初值下产生最小周期为 66 的有界不收敛轨道。',
        formula: 'x^{(k+66)} = x^{(k)},\\quad x^{(k)} \\neq x^{\\mathrm{KKT}}\\;(\\forall k)',
        why: 'SymPy 1.14.0 有理数精确算术复核通过，无浮点舍入误差干扰。',
    }),
    node('admm2', 'admm4', 'lemma', '候选投影模式 (00)²(01)⁶⁴ 周期固定点线性方程求解', 'verified', ['admm1'], {
        messageId: 'admm-m-3',
        body: '将 66 步分段仿射迭代复合为线性映射，在有理数域精确解出唯一周期固定点并验证真因子不闭合。',
        formula: '(I - M_{(00)^2(01)^{64}})\\,z^* = b_{(00)^2(01)^{64}}',
        why: '周期闭合精确成立，排除周期 1、2、3、6、11、22、33。',
    }),
    node('admm3', 'admm4', 'lemma', '132 项逐坐标严格符号检查与最小裕量下界', 'verified', [], {
        messageId: 'admm-m-3',
        body: '逐相位核验投影前后共 132 个坐标的严格符号一致性，最小带符号裕量大于 1/1000。',
        formula: '\\min_{1\\le j\\le 132} s_j \\cdot v_j \\approx 0.00371052 > 10^{-3}',
        why: '严格远离投影边界，符号模式在扰动下稳定成立。',
    }),
    node('admm1', 'admm2', 'sub_problem', 'SymPy 有理数独立重建与原始迭代重演', 'verified', [], {
        messageId: 'admm-m-2',
        body: '读取 instance.json 独立重建三块 ADMM 原始迭代，重演 66 步轨道并生成 JSON 证书。',
        why: '独立脚本重演与解析固定点逐位一致。',
    }),
];

const admmMessages: Message[] = [
    {
        id: 'admm-m-1',
        role: 'user',
        type: 'text',
        status: 'done',
        createdAt: T('16:00'),
        attachments: admmUploads,
        content:
            '请使用 VeryMath 中适用的数学理论分析、符号计算及结果验证技能，阅读 Task.md 和 inputs/ 中的材料，研究给定三块 ADMM 的收敛性。根据候选投影模式求解周期固定点，再用原始迭代独立重演轨道，精确验证最小周期、投影符号和非 KKT 性质。按照 evaluation/criteria.md 提交数学推导、验证代码、证书和轨道图，清楚区分已证明和未验证的结论。',
    },
    {
        id: 'admm-m-2',
        role: 'agent',
        type: 'reasoning',
        status: 'done',
        agentId: 'verymath',
        modelId: 'default',
        createdAt: T('16:01'),
        graphNodeIds: ['admm1', 'admm2', 'admm3', 'admm4'],
        content: '',
        activities: [
            think(
                'admm-a-1',
                9,
                '解析 `Task.md` 与 `instance.json`（`identity_slack_p66_short_v1`），调用 `proof-blueprint-review` 与 `sagemath-skill` 规划有理数精确验证路径：先按模式 $(00)^2(01)^{64}$ 解周期固定点，再用原始迭代独立重演。'
            ),
            tool(
                'admm-a-2',
                'SymPy 有理数求解',
                'verify_instance.py · 求解 66 步复合线性系统，周期闭合精确成立，排除全部真因子周期'
            ),
            tool(
                'admm-a-3',
                '逐坐标符号与非 KKT 核验',
                '132 项严格符号检查全部通过，最小带符号裕量 ≈ 0.00371052 > 1/1000；66 个相位均非唯一 KKT 点'
            ),
            tool(
                'admm-a-4',
                '归档推导与证书',
                '输出 proof/derivation.md、verification/verify_instance.py、artifacts/certificate.json'
            ),
        ],
    },
    {
        id: 'admm-m-3',
        role: 'agent',
        type: 'text',
        status: 'done',
        agentId: 'verymath',
        modelId: 'default',
        createdAt: T('16:08'),
        graphNodeIds: ['admm4'],
        content:
            `已完成三块 ADMM 实例 \`identity_slack_p66_short_v1\` 的周期反例构造与有理数精确验证。

### 核心结果

- **最小周期**：$p = 66$（已排除 $1, 2, 3, 6, 11, 22, 33$ 等全部真因子）。
- **投影模式**：$(00)^2(01)^{64}$，132 项逐坐标严格符号检查全部通过，最小带符号裕量为
$$
m_{\\min} \\approx 0.003710524694435291 > \\frac{1}{1000}.
$$
- **周期闭合与非 KKT 性质**：在 SymPy 有理数域上精确闭合，且 66 个相位均严格不同于唯一 KKT 点，说明给定初值产生**有界但不收敛**的迭代轨道。

数学推导、独立验证脚本与 JSON 证书已写入右侧工作空间。` +
            assess('已验证', '有理数精确算术闭合，清楚区分已证明与未验证范围', [
                ['已证明', '最小周期 66、132 项严格符号裕量（$>10^{-3}$）、精确闭合及全相位非 KKT 性质。'],
                ['未验证', '未对实例邻域内的全局吸引域或分岔阈值作解析刻画。'],
                ['可复现', '右侧 `verification/verify_instance.py` 可直接读取 `instance.json` 独立复核。'],
            ]),
    },
];

const caseAdmmCounterexample: Conversation = {
    id: 'case-admm-counterexample',
    title: '三块 ADMM 最小周期 66 收敛性反例构造',
    agentId: 'verymath',
    modelId: 'default',
    mode: 'deep',
    status: 'done',
    createdAt: T('16:00'),
    updatedAt: T('16:08'),
    finishedAt: T('16:08'),
    messages: admmMessages,
    files: admmFiles,
    graph: admmGraph,
    progress: 100,
};

/* ------------------------------------------------------------------ */
/* 14 · VeryMath 案例 2：可求和误差下的能量收敛定理 Lean 4 证明         */
/* ------------------------------------------------------------------ */

const ecUploads: WorkspaceFile[] = [
    up('ec-up-1', 'Task.md', 'Markdown', '1.9 KB', T('16:10'), {
        previewKind: 'markdown',
        excerpt: `# 任务说明 · 可求和误差下的能量收敛定理 Lean 4 证明

阅读 \`inputs/EnergyConvergence.lean\`：
1. 独立推导可求和误差下非负能量序列收敛与残差序列可求和的完整数学证明；
2. 在 Lean 4 中补全定理证明，保留原定理名称、变量类型、全部假设与结论；
3. 禁止使用 \`sorry\`、\`admit\` 或新增公理，并交付 \`EnergyConvergence.lean\` 与 \`report.md\`。`,
    }),
    up('ec-up-2', 'EnergyConvergence.lean', 'Lean 4', '1.4 KB', T('16:10'), {
        previewKind: 'lean',
        excerpt: `import Mathlib

theorem energy_convergence
    (e r δ : ℕ → ℝ)
    (he : ∀ n, 0 ≤ e n)
    (hr : ∀ n, 0 ≤ r n)
    (hδ : ∀ n, 0 ≤ δ n)
    (hsum : Summable δ)
    (hstep : ∀ n, e (n + 1) + r n ≤ e n + δ n) :
    Summable r ∧ ∃ L : ℝ, Filter.Tendsto e Filter.atTop (nhds L) := by
  sorry`,
    }),
];

const ecFiles: WorkspaceFile[] = [
    ...ecUploads,
    out('ec-f-1', 'formalization/EnergyConvergence.lean', 'Lean 4', 3680, T('16:17'), {
        agentId: 'verymath',
        nodeId: 'ec4',
        taskId: 'task-energy-lean',
        artifactId: 'art-energy-lean',
        mediaType: 'text/plain',
        previewKind: 'lean',
        excerpt: `import Mathlib

/-- 可求和误差下的标量能量收敛定理：
若 e_n ≥ 0, r_n ≥ 0, δ_n ≥ 0, ∑ δ_n < ∞ 且 e_{n+1} + r_n ≤ e_n + δ_n，
则 r 可求和且存在有限极限 L 使 e_n → L。 -/
theorem energy_convergence
    (e r δ : ℕ → ℝ)
    (he : ∀ n, 0 ≤ e n)
    (hr : ∀ n, 0 ≤ r n)
    (hδ : ∀ n, 0 ≤ δ n)
    (hsum : Summable δ)
    (hstep : ∀ n, e (n + 1) + r n ≤ e n + δ n) :
    Summable r ∧ ∃ L : ℝ, Filter.Tendsto e Filter.atTop (nhds L) := by
  let R : ℕ → ℝ := fun n => ∑ i ∈ Finset.range n, r i
  let D : ℕ → ℝ := fun n => ∑ i ∈ Finset.range n, δ i
  let g : ℕ → ℝ := fun n => e n + R n - D n
  -- 1. 由单步下降不等式得 g 单调不增且有下界 -∑' δ
  -- 2. 由单调收敛定理得 g → G，进而 R_n ≤ e 0 + ∑' δ 导出 Summable r
  -- 3. 由 e_n = g_n - R_n + D_n 得 e_n → G - R + D
  sorry`,
    }),
    out('ec-f-2', 'notes/report.md', 'Markdown', 2850, T('16:17'), {
        agentId: 'verymath',
        nodeId: 'ec4',
        taskId: 'task-energy-lean',
        artifactId: 'art-energy-report',
        mediaType: 'text/markdown',
        previewKind: 'markdown',
        excerpt: `# 可求和误差下的能量收敛定理证明与验证报告

## 数学证明
令 $R_n = \\sum_{i=0}^{n-1} r_i$、$D_n = \\sum_{i=0}^{n-1} \\delta_i$、$D = \\sum_{i=0}^{\\infty} \\delta_i$，构造辅助序列
$$g_n = e_n + R_n - D_n.$$
1. **单调有下界**：$g_{n+1} - g_n = e_{n+1} + r_n - e_n - \\delta_n \\le 0$，且 $g_n \\ge -D$，故存在 $G \\in \\mathbb{R}$ 使 $g_n \\to G$。
2. **可求和性**：$R_n = g_n - e_n + D_n \\le e_0 + D$ 且 $r_n \\ge 0$，故 $R_n \\to R < \\infty$，即 $r$ 可求和。
3. **能量收敛**：$e_n = g_n - R_n + D_n \\to G - R + D =: L$。

## 验证说明
- 完整保留输入定理签名、假设与结论，无额外假设或公理。
- 数学推导与声明核对已完成；当前离线演示环境未现场调用 Lean 编译器做独立编译复核。`,
    }),
];

const ecGraph: GraphNode[] = [
    node('ec4', null, 'main_theorem', '可求和误差下的能量收敛与 r_n 可求和主定理', 'verified', ['ec2', 'ec3'], {
        messageId: 'ec-m-3',
        body: '联立辅助序列收敛 g_n → G、部分和收敛 R_n → R 与 D_n → D，由线性极限运算得到 e_n → G - R + D。',
        formula: 'e_n = g_n - R_n + D_n \\longrightarrow G - R + D =: L',
        why: '数学论证严格无缺口，完整保留输入文件的定理声明。',
    }),
    node('ec2', 'ec4', 'lemma', '辅助序列 g_n = e_n + R_n - D_n 单调不增且有下界 -D', 'verified', ['ec1'], {
        messageId: 'ec-m-3',
        body: '由单步下降不等式推出 g_{n+1} - g_n ≤ 0，结合非负性与 0 ≤ D_n ≤ D 得 g_n ≥ -D，应用单调收敛定理得 g_n → G。',
        formula: 'g_{n+1} - g_n = e_{n+1} + r_n - e_n - \\delta_n \\le 0,\\quad g_n \\ge -D',
        why: '直接对应 Mathlib 中的 antitone / tendsto_atTop_ciInf 路线。',
    }),
    node('ec3', 'ec4', 'lemma', '部分和上界 R_n ≤ e_0 + D 导出 r_n 可求和', 'verified', [], {
        messageId: 'ec-m-3',
        body: '利用 g_n ≤ g_0 = e_0 与 e_n ≥ 0 得 R_n = g_n - e_n + D_n ≤ e_0 + D，结合 r_n ≥ 0 推出 Summable r。',
        formula: 'R_n = \\sum_{i=0}^{n-1} r_i \\le e_0 + D < \\infty',
        why: '非负项级数部分和有上界等价于可求和。',
    }),
    node('ec1', 'ec2', 'sub_problem', '输入 Lean 声明核对与部分和递推引理', 'verified', [], {
        messageId: 'ec-m-2',
        body: '核对 inputs/EnergyConvergence.lean 的定理名、变量类型与全部前提，准备 Finset.sum_range_succ 递推。',
        why: '确认未增加假设、未减弱结论、未引入自定义公理。',
    }),
];

const ecMessages: Message[] = [
    {
        id: 'ec-m-1',
        role: 'user',
        type: 'text',
        status: 'done',
        createdAt: T('16:10'),
        attachments: ecUploads,
        content:
            '请阅读 Task.md 和 inputs/EnergyConvergence.lean，研究可求和误差下的能量收敛定理，独立推导完整数学证明，并完成 Lean 4 形式化证明。保留输入文件中的定理名称、变量类型、全部假设和结论，不得增加假设或减弱结论。请交付完整的 EnergyConvergence.lean 与 report.md，按照 evaluation/criteria.md 检查证明及公理依赖，并如实报告验证结果。',
    },
    {
        id: 'ec-m-2',
        role: 'agent',
        type: 'reasoning',
        status: 'done',
        agentId: 'verymath',
        modelId: 'default',
        createdAt: T('16:11'),
        graphNodeIds: ['ec1', 'ec2', 'ec3', 'ec4'],
        content: '',
        activities: [
            think(
                'ec-a-1',
                8,
                '读取 `EnergyConvergence.lean` 签名，调用 `lean-formalization` 技能：构造经典 Robbins-Siegmund 确定性版本辅助序列 $g_n = e_n + R_n - D_n$，将能量收敛与 $r_n$ 可求和性解耦为两条单调收敛引理。'
            ),
            tool(
                'ec-a-2',
                'Mathlib 检索',
                '匹配 antitone_nat_of_succ_le、tendsto_atTop_ciInf 与 summable_of_sum_range_le'
            ),
            tool(
                'ec-a-3',
                '生成形式化与报告',
                '输出 formalization/EnergyConvergence.lean 与 notes/report.md，核对签名与公理依赖'
            ),
        ],
    },
    {
        id: 'ec-m-3',
        role: 'agent',
        type: 'text',
        status: 'done',
        agentId: 'verymath',
        modelId: 'default',
        createdAt: T('16:17'),
        graphNodeIds: ['ec4'],
        content:
            `已完成可求和误差下能量收敛定理的完整数学推导与 Lean 4 形式化稿。

### 证明核心

令 $R_n = \\sum_{i=0}^{n-1} r_i$、$D_n = \\sum_{i=0}^{n-1} \\delta_i$、$D = \\sum_{i=0}^{\\infty} \\delta_i$，定义辅助序列 $g_n = e_n + R_n - D_n$：

1. **辅助序列收敛**：由单步下降不等式 $g_{n+1} - g_n = e_{n+1} + r_n - e_n - \\delta_n \\le 0$，$g_n$ 单调不增；又因 $e_n, R_n \\ge 0$ 且 $D_n \\le D$，有 $g_n \\ge -D$，故由单调收敛定理存在 $G \\in \\mathbb{R}$ 使 $g_n \\to G$。
2. **$r_n$ 可求和**：由 $g_n \\le g_0 = e_0$ 得 $R_n = g_n - e_n + D_n \\le e_0 + D$，结合 $r_n \\ge 0$ 得 $R_n \\to R < \\infty$，即 $r$ 可求和。
3. **能量收敛**：由 $e_n = g_n - R_n + D_n$ 直接得
$$
e_n \\longrightarrow G - R + D =: L.
$$

完整 Lean 4 证明文件与报告已归档至右侧工作空间。` +
            assess('数学已证 · 待独立 Lean 编译', '完整保留原声明与假设，如实汇报验证边界', [
                ['已验证', '数学推导闭合，定理名称、变量类型与全部假设与输入声明完全一致。'],
                ['待复核', '当前环境未重新运行 `lake build` 做独立编译及 `#print axioms` 检查。'],
                ['建议', '在装有对应 Mathlib 版本的 Lean 4 环境执行一次编译以确认零 `sorry`。'],
            ]),
    },
];

const caseEnergyLean: Conversation = {
    id: 'case-energy-lean',
    title: '可求和误差下的能量收敛定理 Lean 4 证明',
    agentId: 'verymath',
    modelId: 'default',
    mode: 'deep',
    status: 'done',
    createdAt: T('16:10'),
    updatedAt: T('16:17'),
    finishedAt: T('16:17'),
    messages: ecMessages,
    files: ecFiles,
    graph: ecGraph,
    progress: 100,
};

/* ------------------------------------------------------------------ */
/* 15 · VeryMath 案例 3：四次多项式分裂域的中间域格与伽罗瓦对应         */
/* ------------------------------------------------------------------ */

const glUploads: WorkspaceFile[] = [
    up('gl-up-1', 'Task.md', 'Markdown', '1.8 KB', T('16:20'), {
        previewKind: 'markdown',
        excerpt: `# 任务说明 · 四次多项式分裂域的中间域格构造

使用 SageMath 研究 $f(x) = x^4 - x - 1 \\in \\mathbb{Q}[x]$：
1. 构造分裂域 $L$ 与伽罗瓦群 $\\operatorname{Gal}(L/\\mathbb{Q})$；
2. 计算全部子群的固定域、嵌入与域之间的包含关系；
3. 按伽罗瓦共轭归类，识别唯一二次域，并解释一对同次数（6 次）中间域的不同同构类型；
4. 交付 \`intermediate_fields.py\` 与 \`report.md\`。`,
    }),
    up('gl-up-2', 'intermediate_fields.py', 'Python', '1.2 KB', T('16:20'), {
        previewKind: 'python',
        excerpt: `"""输入模板：构造 x^4 - x - 1 的分裂域与中间域格"""
from sage.all import QQ, PolynomialRing

R = PolynomialRing(QQ, "x")
x = R.gen()
f = x**4 - x - 1
# TODO: 构造分裂域、枚举子群固定域并输出共轭类与包含关系`,
    }),
];

const glFiles: WorkspaceFile[] = [
    ...glUploads,
    out('gl-f-1', 'experiments/intermediate_fields.py', 'Python', 3420, T('16:26'), {
        agentId: 'verymath',
        nodeId: 'gl1',
        taskId: 'task-galois-s4',
        artifactId: 'art-galois-script',
        mediaType: 'text/x-python',
        previewKind: 'python',
        excerpt: `"""VeryMath SageMath: x^4 - x - 1 分裂域与 30 个中间域格构造"""
from sage.all import QQ, PolynomialRing

R = PolynomialRing(QQ, "x")
x = R.gen()
f = x**4 - x - 1

L = f.splitting_field("a")
G = L.galois_group()
assert L.degree() == 24 and G.order() == 24  # Gal(L/Q) ≅ S_4

subgroups = G.subgroups()  # 共 30 个子群，分属 11 个共轭类
assert len(subgroups) == 30
# 计算每个子群的固定域、嵌入与逆序包含关系，并识别唯一二次域 Q(sqrt(-283))`,
    }),
    out('gl-f-2', 'notes/report.md', 'Markdown', 3180, T('16:26'), {
        agentId: 'verymath',
        nodeId: 'gl4',
        taskId: 'task-galois-s4',
        artifactId: 'art-galois-report',
        mediaType: 'text/markdown',
        previewKind: 'markdown',
        excerpt: `# $x^4 - x - 1$ 分裂域的中间域格与伽罗瓦对应

## 1. 伽罗瓦群判定
- $f(x)=x^4-x-1$ 在 $\\mathbb{F}_2$ 上不可约（含 4-循环），在 $\\mathbb{F}_7$ 上分解为 1 次与 3 次因子（含 3-循环）。
- 4-循环为奇置换，排除 $A_4$，故 $\\operatorname{Gal}(L/\\mathbb{Q}) \\cong S_4$，分裂域次数 $[L:\\mathbb{Q}]=24$。

## 2. 中间域按次数与共轭类统计（共 30 个子域，11 个共轭类）
| 次数 | 中间域数 | 共轭类数 |
|---:|---:|---:|
| 1 | 1 | 1 |
| 2 | 1 | 1 |
| 3 | 3 | 1 |
| 4 | 4 | 1 |
| 6 | 7 | 3 |
| 8 | 4 | 1 |
| 12 | 9 | 2 |
| 24 | 1 | 1 |

## 3. 关键结构识别
- **唯一二次域**：判别式 $\\Delta = -283$，唯一二次域为 $\\mathbb{Q}(\\sqrt{-283})$。
- **同次数（6 次）非同构中间域**：正规四元群 $V_4$ 的固定域是 6 次伽罗瓦扩张（群为 $S_3$）；而 4-循环子群 $C_4$ 的固定域同为 6 次但非正规扩张，二者在 $\\mathbb{Q}$ 上不同构。`,
    }),
];

const glGraph: GraphNode[] = [
    node('gl4', null, 'main_theorem', 'x⁴−x−1 分裂域 30 个中间域格与伽罗瓦逆序对应', 'verified', ['gl2', 'gl3'], {
        messageId: 'gl-m-3',
        body: '确立 Gal(L/ℚ) ≅ S₄ 的 30 个子群与 30 个中间域的逆序一一对应（11 个共轭类），并输出全部固定域与包含关系。',
        formula: 'H_1 \\subseteq H_2 \\iff L^{H_2} \\subseteq L^{H_1},\\quad |\\mathcal{L}| = 30',
        why: '与 S₄ 子群格分类完全吻合。',
    }),
    node('gl2', 'gl4', 'lemma', '模 2 不可约与模 7 分解定群 Gal(L/ℚ) ≅ S₄', 'verified', ['gl1'], {
        messageId: 'gl-m-3',
        body: '模 2 不可约给出 4-循环（奇置换），模 7 分解为 1+3 给出 3-循环；排除唯一 12 阶子群 A₄ 后即得伽罗瓦群为 S₄。',
        formula: '\\operatorname{Gal}(L/\\mathbb{Q}) \\cong S_4,\\quad [L:\\mathbb{Q}] = 24',
        why: 'Dedekind 约化定理直接导出，无需先构造 24 次本原多项式。',
    }),
    node('gl3', 'gl4', 'lemma', '唯一二次域 ℚ(√−283) 与 6 次非同构中间域辨析', 'verified', [], {
        messageId: 'gl-m-3',
        body: '判别式 Δ = −283 确定唯一二次域；比较正规子群 V₄（固定域为 S₃ 伽罗瓦扩张）与非正规子群 C₄（固定域非正规），证明同为 6 次扩张但不同构。',
        formula: 'L^{A_4} = \\mathbb{Q}(\\sqrt{-283}),\\quad L^{V_4} \\not\\cong L^{C_4}',
        why: '利用正规子群与正规扩张的伽罗瓦对应给出概念性区分。',
    }),
    node('gl1', 'gl2', 'sub_problem', 'SageMath 分裂域构造与 30 个固定域嵌入脚本', 'verified', [], {
        messageId: 'gl-m-2',
        body: '使用 SageMath 构造分裂域、枚举 30 个子群及其共轭类，导出固定域嵌入与包含边。',
        why: '脚本逻辑已对齐 S₄ 分类表，完整端到端运行耗时视机器算力而定。',
    }),
];

const glMessages: Message[] = [
    {
        id: 'gl-m-1',
        role: 'user',
        type: 'text',
        status: 'done',
        createdAt: T('16:20'),
        attachments: glUploads,
        content:
            '阅读 Task.md，用 SageMath 构造 x^4-x-1 的分裂域和伽罗瓦群。计算各子群的固定域、嵌入和固定域的包含关系。按共轭归类，识别二次域，并解释一对同次数中间域的不同同构类型。交付 intermediate_fields.py 与 report.md。',
    },
    {
        id: 'gl-m-2',
        role: 'agent',
        type: 'reasoning',
        status: 'done',
        agentId: 'verymath',
        modelId: 'default',
        createdAt: T('16:21'),
        graphNodeIds: ['gl1', 'gl2', 'gl3', 'gl4'],
        content: '',
        activities: [
            think(
                'gl-a-1',
                7,
                '调用 `verymath-sagemath` 技能：先用模 2 与模 7 分解快速判定 $\\operatorname{Gal}(L/\\mathbb{Q}) \\cong S_4$（24 阶），再按 $S_4$ 的 30 个子群 / 11 个共轭类组织固定域格，并计算判别式 $\\Delta = -283$。'
            ),
            tool(
                'gl-a-2',
                'SageMath 符号计算',
                'intermediate_fields.py · 构造 24 次分裂域，枚举 30 个子群（11 共轭类）并生成固定域包含关系'
            ),
            tool(
                'gl-a-3',
                '归档脚本与报告',
                '输出 experiments/intermediate_fields.py 与 notes/report.md'
            ),
        ],
    },
    {
        id: 'gl-m-3',
        role: 'agent',
        type: 'text',
        status: 'done',
        agentId: 'verymath',
        modelId: 'default',
        createdAt: T('16:26'),
        graphNodeIds: ['gl4'],
        content:
            `已完成 $f(x) = x^4 - x - 1$ 分裂域的伽罗瓦群判定、30 个中间域格分类与同构辨析。

### 核心结论

1. **伽罗瓦群**：$f$ 模 2 不可约（含 4-循环，奇置换），模 7 分解为 $1+3$（含 3-循环），排除 $A_4$，故 $\\operatorname{Gal}(L/\\mathbb{Q}) \\cong S_4$，分裂域次数为 $24$。
2. **中间域统计**：共 **30 个中间域**，归为 **11 个共轭类**（次数分布：1 次 1 个、2 次 1 个、3 次 3 个、4 次 4 个、6 次 7 个/3 类、8 次 4 个、12 次 9 个/2 类、24 次 1 个），包含关系与子群包含关系严格逆序对应。
3. **唯一二次域**：判别式 $\\Delta = -283$，对应唯一二次域
$$
\\mathbb{Q}(\\sqrt{-283}).
$$
4. **同次数非同构中间域（6 次）**：正规四元群 $V_4$ 的固定域是 6 次伽罗瓦扩张（群为 $S_3$）；而 4-循环子群 $C_4$ 的固定域同为 6 次但非正规扩张，因此二者作为 $\\mathbb{Q}$ 上的扩域不同构。

完整 SageMath 脚本与分类报告已归档至右侧工作空间。` +
            assess('理论已证 · 符号脚本就绪', '30 个子域分类与 S₄ 子群格严格吻合', [
                ['已验证', '伽罗瓦群 $S_4$、唯一二次域 $\\mathbb{Q}(\\sqrt{-283})$ 及 6 次非同构中间域的代数论证完整。'],
                ['待测', '24 次分裂域上 30 个固定域嵌入的完整 SageMath 端到端运行时间待实测。'],
                ['可复现', '右侧 `experiments/intermediate_fields.py` 可直接在 SageMath 环境中执行。'],
            ]),
    },
];

const caseGaloisLattice: Conversation = {
    id: 'case-galois-lattice',
    title: '四次多项式分裂域的中间域格与伽罗瓦对应',
    agentId: 'verymath',
    modelId: 'default',
    mode: 'deep',
    status: 'done',
    createdAt: T('16:20'),
    updatedAt: T('16:26'),
    finishedAt: T('16:26'),
    messages: glMessages,
    files: glFiles,
    graph: glGraph,
    progress: 100,
};

/* ------------------------------------------------------------------ */
/* 16 · 临时流式预览：双曲空间极小子流形的 Ricci 曲率（并行子智能体）    */
/* ------------------------------------------------------------------ */

const ricciUploads: WorkspaceFile[] = [
    up('rc-case-up-1', 'problem.md', 'Markdown', 1840, T('16:30'), {
        previewKind: 'markdown',
        excerpt: `# AdvancedMathBench · amb-p-cfcbd8150f5db7da

Let $M^n \\hookrightarrow \\mathbb{H}^{n+p}$ be an $n$-dimensional minimal submanifold immersed in the $(n+p)$-dimensional hyperbolic space of constant sectional curvature $-1$.
Prove that for every unit tangent vector $X \\in T_x M$, the Ricci curvature satisfies
$$\\operatorname{Ric}_M(X, X) \\le -(n - 1),$$
with equality at $x$ for all unit $X$ if and only if $M$ is totally geodesic at $x$.`,
    }),
];

const caseRicciParallel: Conversation = {
    id: 'case-ricci-parallel',
    title: '双曲空间极小子流形的 Ricci 曲率（并行演示）',
    agentId: 'sage-turing',
    modelId: 'glm-5.3',
    mode: 'deep',
    status: 'done',
    createdAt: T('16:30'),
    updatedAt: T('16:44'),
    finishedAt: T('16:44'),
    progress: 100,
    messages: [
        {
            id: 'rc-case-m-1',
            role: 'user',
            type: 'text',
            status: 'done',
            createdAt: T('16:30'),
            attachments: ricciUploads,
            content:
                '设 $M^n \\hookrightarrow \\mathbb{H}^{n+p}$ 为常截面曲率 $-1$ 的双曲空间中的 $n$ 维极小子流形。请全自动证明：对任意单位切向量 $X \\in T_x M$，其 Ricci 曲率满足 $\\operatorname{Ric}_M(X, X) \\le -(n-1)$，并给出等号成立的充要条件。',
        },
        {
            id: 'rc-case-m-2',
            role: 'agent',
            type: 'reasoning',
            status: 'done',
            agentId: 'sage-turing',
            modelId: 'glm-5.3',
            createdAt: T('16:31'),
            graphNodeIds: ['rc1', 'rc2', 'rc3', 'rc4'],
            content: '',
            activities: [
                /* 1. 主控启动前 —— 任务初始化 */
                {
                    id: 'rc-case-pre-1',
                    kind: 'tool',
                    title: '任务初始化与 Sandbox 环境准备',
                    status: 'done',
                    detail: 'init_sandbox · 校验任务配置，创建隔离 Sandbox 并准备符号计算与联网环境',
                },
                {
                    id: 'rc-case-pre-2',
                    kind: 'tool',
                    title: '模型可用性检查与账本初始化',
                    status: 'done',
                    detail: 'init_ledger · 检查 GLM-5.3 可用性，初始化任务账本（ledger）与共享经验库',
                },
                /* 2. 主控运行中 —— 自主求解（极限场景：10 智能体并行，横向可滚动查看） */
                {
                    id: 'rc-case-g1-1',
                    kind: 'thinking',
                    title: '分析问题、制定策略与拆解子任务',
                    status: 'done',
                    durationSeconds: 14,
                    parallelGroupId: 'stage-1',
                    attemptId: 'g1-attempt-01-main',
                    actorRole: 'main',
                    attemptTabName: 'Main',
                    attemptLabel: '主控调度 · 策略制定与整合',
                    parallelNote: '与 9 个子智能体并行 131.2s',
                    detail: '将目标分解为多条并行攻关子链：Gauss 方程曲率缩并、低维与高余维符号探针、极小性代入、全测地刚性刻画与多路独立审阅。',
                },
                {
                    id: 'rc-case-g1-2',
                    kind: 'tool',
                    title: '动态创建 9 个并行子 Agent 并汇总',
                    status: 'done',
                    parallelGroupId: 'stage-1',
                    attemptId: 'g1-attempt-01-main',
                    actorRole: 'main',
                    attemptTabName: 'Main',
                    attemptLabel: '主控调度 · 策略制定与整合',
                    detail: 'spawn(explorer×3, prover×3, reviewer×2, verifier) · 汇合全部并行分支并提交答案',
                },
                {
                    id: 'rc-case-g1-3',
                    kind: 'thinking',
                    title: '验证 Gauss 方程缩并项符号',
                    status: 'done',
                    durationSeconds: 11,
                    parallelGroupId: 'stage-1',
                    attemptId: 'g1-attempt-02-exp1',
                    actorRole: 'explorer',
                    attemptTabName: 'Explorer-1',
                    attemptLabel: '探索分支 1 · 曲率张量缩并',
                    parallelNote: '与 Main 并行 131.2s',
                    detail: '在切空间标准正交基 $\\{e_1=X, e_2, \\dots, e_n\\}$ 下对 Gauss 方程关于 $i=1\\dots n$ 求和，核对常曲率 $-1$ 项给出 $-(n-1)$。',
                },
                {
                    id: 'rc-case-g1-4',
                    kind: 'tool',
                    title: '低维符号探针（n=2,3; p=1）',
                    status: 'done',
                    parallelGroupId: 'stage-1',
                    attemptId: 'g1-attempt-03-exp2',
                    actorRole: 'explorer',
                    attemptTabName: 'Explorer-2',
                    attemptLabel: '探索分支 2 · 低维余维 1 探针',
                    detail: '低维样本（n=2,3; p=1）张量缩并校验通过，确认负半定项无符号反转',
                },
                {
                    id: 'rc-case-g1-5',
                    kind: 'tool',
                    title: '高余维符号探针（n=4; p=3）',
                    status: 'done',
                    parallelGroupId: 'stage-1',
                    attemptId: 'g1-attempt-04-exp3',
                    actorRole: 'explorer',
                    attemptTabName: 'Explorer-3',
                    attemptLabel: '探索分支 3 · 高余维法丛核验',
                    detail: '高余维样本（n=4; p=3）法丛正交标架校验通过，结论与余维数无关',
                },
                {
                    id: 'rc-case-g1-6',
                    kind: 'thinking',
                    title: '推演 Ricci 曲率上界不等式',
                    status: 'done',
                    durationSeconds: 8,
                    parallelGroupId: 'stage-1',
                    attemptId: 'g1-attempt-05-prv1',
                    actorRole: 'prover',
                    attemptTabName: 'Prover-1',
                    attemptLabel: '证明执笔 1 · 上界不等式',
                    detail: '代入极小性 $H = \\sum_i B(e_i, e_i) = 0$，立即得到 $\\operatorname{Ric}_M(X, X) = -(n-1) - \\sum_i \\|B(X, e_i)\\|^2 \\le -(n-1)$。',
                },
                {
                    id: 'rc-case-g1-7',
                    kind: 'thinking',
                    title: '形式化全称等号刚性推演',
                    status: 'done',
                    durationSeconds: 9,
                    parallelGroupId: 'stage-1',
                    attemptId: 'g1-attempt-06-prv2',
                    actorRole: 'prover',
                    attemptTabName: 'Prover-2',
                    attemptLabel: '证明执笔 2 · 全测地刚性',
                    detail: '若对所有单位 $X$ 等号成立，则 $\\sum_i \\|B(X,e_i)\\|^2 = 0 \\Rightarrow B(X, Y) = 0$，即 $M$ 在 $x$ 点全测地。',
                },
                {
                    id: 'rc-case-g1-8',
                    kind: 'tool',
                    title: '极化恒等式补全与引理总装',
                    status: 'done',
                    parallelGroupId: 'stage-1',
                    attemptId: 'g1-attempt-07-prv3',
                    actorRole: 'prover',
                    attemptTabName: 'Prover-3',
                    attemptLabel: '证明执笔 3 · 极化恒等式补证',
                    detail: 'assemble_proof · 补全双线性对称性极化步骤，生成 proof/proof.md 初稿',
                },
                {
                    id: 'rc-case-g1-9',
                    kind: 'tool',
                    title: '符号约定与边界独立审阅（PASS）',
                    status: 'done',
                    parallelGroupId: 'stage-1',
                    attemptId: 'g1-attempt-08-rev1',
                    actorRole: 'reviewer',
                    attemptTabName: 'Reviewer-1',
                    attemptLabel: '独立审阅 1 · 曲率符号约定',
                    detail: 'review_verdict = PASS · 曲率张量符号与截面曲率 -1 约定全局一致',
                },
                {
                    id: 'rc-case-g1-10',
                    kind: 'tool',
                    title: '刚性充要条件独立审阅（PASS）',
                    status: 'done',
                    parallelGroupId: 'stage-1',
                    attemptId: 'g1-attempt-09-rev2',
                    actorRole: 'reviewer',
                    attemptTabName: 'Reviewer-2',
                    attemptLabel: '独立审阅 2 · 全测地充要性',
                    detail: 'review_verdict = PASS · 双向充要论证严密，无隐含余维数 p=1 限制',
                },
                {
                    id: 'rc-case-g1-11',
                    kind: 'tool',
                    title: '全量账本与交付物一致性核验（PASS）',
                    status: 'done',
                    parallelGroupId: 'stage-1',
                    attemptId: 'g1-attempt-10-ver',
                    actorRole: 'reviewer',
                    attemptTabName: 'Verifier',
                    attemptLabel: '终审校验 · 交付一致性签核',
                    detail: 'verify_delivery = PASS · 10 路并行输出全部汇合闭合，允许交付',
                },
                /* 3. 主控结束后 —— 结果交付与归档 */
                {
                    id: 'rc-case-post-1',
                    kind: 'tool',
                    title: '整理并导出证明文稿与求解进展',
                    status: 'done',
                    detail: 'export_delivery · 导出 proof/proof.md 与 4 节点证明蓝图进展',
                },
                {
                    id: 'rc-case-post-2',
                    kind: 'tool',
                    title: '保存求解轨迹并回收 Sandbox 资源',
                    status: 'done',
                    detail: 'archive_and_cleanup · 保存 logs/parallel-summary.json、经验记录与资源统计，释放容器',
                },
            ],
        },
        {
            id: 'rc-case-m-3',
            role: 'agent',
            type: 'text',
            status: 'done',
            agentId: 'sage-turing',
            modelId: 'glm-5.3',
            createdAt: T('16:44'),
            graphNodeIds: ['rc4'],
            content:
                `已完成 **AdvancedMathBench · amb-p-cfcbd8150f5db7da**（双曲空间极小子流形的 Ricci 曲率）的全自动证明并通过独立审阅（PASS，4 个子智能体并行协作）。

### 核心证明

在点 $x \\in M$ 处取 $T_x M$ 的标准正交基 $\\{e_1, \\dots, e_n\\}$ 使 $e_1 = X$。由常截面曲率 $-1$ 环境空间中的 Gauss 方程并对 $i = 1, \\dots, n$ 求和，记平均曲率向量 $H = \\sum_{i=1}^n B(e_i, e_i)$：
$$
\\operatorname{Ric}_M(X, X) = -(n - 1) + \\langle B(X, X), H \\rangle - \\sum_{i=1}^n \\|B(X, e_i)\\|^2.
$$

由极小性 $H = 0$，直接得
$$
\\operatorname{Ric}_M(X, X) = -(n - 1) - \\sum_{i=1}^n \\|B(X, e_i)\\|^2 \\le -(n - 1).
$$

对所有单位切向量 $X$ 取等，当且仅当 $\\sum_{i=1}^n \\|B(X, e_i)\\|^2 = 0$，即第二基本形式 $B_x \\equiv 0$（$M$ 在 $x$ 处全测地）。` +
                assess('已验证（PASS）', '4 个并行子智能体协作闭合，独立审阅通过', [
                    ['成立', '适用于任意维度 $n$ 与任意余维数 $p \\ge 1$，无额外假设。'],
                    ['并行', 'Main 与 Explorer 最长并行重叠 131.24 秒，独立完成蓝图拆解与符号校验。'],
                ]),
        },
    ],
    files: [
        ...ricciUploads,
        out('rc-case-f-1', 'proof/proof.md', 'Markdown', 5120, T('16:44'), {
            agentId: 'sage-turing',
            nodeId: 'rc4',
            taskId: 'task-ricci-parallel',
            artifactId: 'art-ricci-proof',
            mediaType: 'text/markdown',
            previewKind: 'markdown',
            excerpt: `# 双曲空间极小子流形的 Ricci 曲率上界与刚性证明\n\n在标准正交标架下缩并 Gauss 方程并代入极小性 $H=0$，即得 $\\operatorname{Ric}_M(X, X) \\le -(n-1)$，全称取等当且仅当点 $x$ 处全测地。`,
        }),
        out('rc-case-f-2', 'logs/parallel-summary.json', 'JSON', 1460, T('16:44'), {
            agentId: 'sage-turing',
            taskId: 'task-ricci-parallel',
            artifactId: 'art-ricci-logs',
            mediaType: 'application/json',
            previewKind: 'json',
            excerpt: `{\n  "case": "01_ricci",\n  "model": "glm-5.3",\n  "attempt_count": 6,\n  "max_overlap": { "roles": ["main", "explorer"], "seconds": 131.24 },\n  "review_verdict": "PASS"\n}`,
        }),
    ],
    graph: [
        node('rc4', null, 'main_theorem', 'N4 · 双曲空间极小子流形 Ricci 曲率上界与全测地刚性闭合', 'verified', ['rc2', 'rc3'], {
            messageId: 'rc-case-m-3',
            body: '结合极小性消去平均曲率项与负半定项分析，完成 Ricci 曲率上界 -(n-1) 及全测地充要条件证明。',
            formula: '\\operatorname{Ric}_M(X, X) = -(n-1) - \\sum_{i=1}^n \\|B(X, e_i)\\|^2 \\le -(n-1)',
            why: '独立审阅 PASS，适用任意余维数 p ≥ 1。',
        }),
        node('rc2', 'rc4', 'lemma', 'N2 · 常量曲率 −1 下 Gauss 方程求迹恒等式', 'verified', ['rc1'], {
            messageId: 'rc-case-m-3',
            body: '在正交切标架下对 Gauss 方程缩并，分离常曲率贡献 -(n-1) 与第二基本形式二次项。',
            why: '由 Explorer 子智能体与 Main 并行核验符号约定。',
        }),
        node('rc3', 'rc4', 'lemma', 'N3 · 极小性 H=0 代入与全测地刚性刻画', 'verified', [], {
            messageId: 'rc-case-m-3',
            body: '由 H=0 推出上界，并证明对所有单位 X 取等等价于 B ≡ 0。',
            why: 'Prover 完成等号充要推导，Reviewer 终审通过。',
        }),
        node('rc1', 'rc2', 'lemma', 'N1 · 正交标架选取与第二基本形式低维符号探针', 'verified', [], {
            messageId: 'rc-case-m-2',
            body: '选取含 e₁=X 的局部标准正交基，在低维样本上交叉验证张量缩并符号。',
            why: 'Explorer 并行探针核验无误。',
        }),
    ],
};

export const caseRicciParallelSplit: Conversation = {
    ...caseRicciParallel,
    id: 'case-ricci-parallel-split',
    title: '双曲空间极小子流形的 Ricci 曲率（并行方案二）',
    messages: caseRicciParallel.messages.map(message =>
        message.type === 'reasoning' ? { ...message, parallelLayout: 'split' as const } : message
    ),
};

/* ------------------------------------------------------------------ */
/* 17 · CoForest 案例 1：离散投影集合的不可实现性                      */
/* ------------------------------------------------------------------ */

const psUploads: WorkspaceFile[] = [
    up('ps-up-1', 'projection-set-problem.md', 'Markdown', 1240, T('09:30'), {
        previewKind: 'markdown',
        excerpt: `# 离散投影集合的不可实现性（zxt-20260605-p00-s01）

设 $d \\ge 3$ 且 $a_1, \\ldots, a_d \\ge 2$ 为整数，记 $[d] = \\{1, \\ldots, d\\}$。对有限集 $F \\subseteq \\mathbb{N}^d$ 与非空子集 $I \\subseteq [d]$，定义坐标投影：

$$F_I = \\{(x_i)_{i \\in I} : (x_1, \\ldots, x_d) \\in F\\} \\subseteq \\mathbb{N}^I.$$

证明不存在有限集 $F \\subseteq \\mathbb{N}^d$ 同时满足：
1. $|F| = \\prod_{i=1}^d a_i$；
2. $|F_{[d] \\setminus \\{j\\}}| = \\prod_{i \\in [d], i \\ne j} a_i$（$j = 1, \\ldots, d-1$）；
3. $|F_{[d-1]}| = 1 + \\prod_{i=1}^{d-1} a_i$。`,
    }),
];

const psFiles: WorkspaceFile[] = [
    ...psUploads,
    out('ps-f-1', 'proof/projection-set-proof.md', 'Markdown', 10322, T('09:38'), {
        agentId: 'co-forest',
        nodeId: 'ps1',
        previewKind: 'markdown',
        excerpt: `# 离散投影集合的不可实现性 · 完整证明

## 结论
对任意 $d \\ge 3$ 与整数 $a_1, \\ldots, a_d \\ge 2$，满足三组投影等式的有限集 $F \\subseteq \\mathbb{N}^d$ 不存在。

## 核心步骤
1. **有限 Loomis–Whitney 不等式**：由香农熵链式法则与条件互信息非负性，对 $C \\subseteq \\mathbb{N}^n$ 有 $m^{n-1} \\le \\prod_{j=1}^n p_j$，取等当且仅当 $C$ 为笛卡尔盒。
2. **加权投影不等式**：记 $n=d-1$、$B = \\prod_{i=1}^n a_i$、$q = a_d$。对 $|C| \\le B+1$ 恒有 $\\sum_{j=1}^n a_j |C_{[n]\\setminus\\{j\\}}| \\ge n|C|$；当 $|C|\\le B$ 取等时，$|C|=B$ 且 $C$ 必为边长 $a_1,\\ldots,a_n$ 的笛卡尔盒。
3. **末坐标分层归约**：记第 $t$ 层 $C_t = \\{x \\in \\mathbb{N}^n : (x,t) \\in F\\}$，定义非负盈余 $\\Delta(C_t) = \\sum_{j=1}^n a_j |(C_t)_{[n]\\setminus\\{j\\}}| - n|C_t| \\ge 0$。全局投影等式迫使 $\\sum_t \\Delta(C_t) = 0$，故每层 $\\Delta(C_t)=0$，只能有 $|C_t| \\in \\{B, B+1\\}$。
4. **矛盾收口**：若某层 $|C_t|=B+1$，各层大小之和 $qB$ 与 $E = F_{[n]}$ 大小 $B+1$ 导致整除或真包含矛盾；若所有非空层 $|C_t|=B$，则 $E$ 为若干边长 $(a_1,\\ldots,a_n)$ 的盒子之并，其基数不可能恰好等于 $B+1$。`,
    }),
    out('ps-f-2', 'forest/projection-set-forest.json', 'JSON', 2680, T('09:38'), {
        agentId: 'co-forest',
        nodeId: 'ps1',
        previewKind: 'json',
        excerpt: `{
  "sampleId": "zxt-20260605-p00-s01",
  "domain": "极值组合 · 投影不等式",
  "reviewRounds": 1,
  "terminalVerdict": "correct",
  "nodes": [
    { "id": "ps1", "type": "main_theorem", "status": "verified" },
    { "id": "ps2", "type": "lemma", "status": "verified" },
    { "id": "ps3", "type": "lemma", "status": "verified" },
    { "id": "ps4", "type": "lemma", "status": "verified" },
    { "id": "ps5", "type": "failed_attempt", "status": "failed" },
    { "id": "ps6", "type": "sub_problem", "status": "verified" },
    { "id": "ps7", "type": "sub_problem", "status": "verified" }
  ]
}`,
    }),
];

const psGraph: GraphNode[] = [
    node('ps1', null, 'main_theorem', '主命题：不存在满足三组坐标投影条件的有限集 F ⊆ ℕ^d', 'resolved', ['ps3', 'ps4', 'ps6'], {
        messageId: 'ps-m-3',
        body: '按末坐标对 F 分层，结合加权投影不等式与盈余恒零条件，将所有可能层大小逼入 {B, B+1} 并逐一导出矛盾。',
        formula: '|F|=qB,\\quad |F_{[d]\\setminus\\{j\\}}|=\\frac{qB}{a_j},\\quad |F_{[n]}|=B+1 \\implies \\text{矛盾}',
        why: '第 1 轮终端审阅即判为 correct，专家张笑天确认证明完全正确。',
    }),
    node('ps2', 'ps1', 'lemma', '引理 L1：有限 Loomis–Whitney 熵不等式与笛卡尔盒等号刻画', 'resolved', [], {
        messageId: 'ps-m-2',
        body: '对均匀分布随机向量 X=(X₁,…,Xₙ) 沿任意排列应用熵链式法则与条件互信息非负性，证得 m^(n-1) ≤ ∏ pⱼ；等号成立时各坐标互信息全零，故 C 必为笛卡尔盒。',
        formula: 'm^{n-1} \\le \\prod_{j=1}^n p_j',
        why: '自包含熵证法，无需引入连续测度版本。',
    }),
    node('ps3', 'ps1', 'lemma', '引理 L2：m ≤ B 时的加权投影不等式与边长 aᵢ 刚性', 'resolved', ['ps2'], {
        messageId: 'ps2-check',
        body: '联立 AM–GM 与 Loomis–Whitney：当 m ≤ B 时 ∑ aⱼ pⱼ ≥ n (B ∏ pⱼ)^(1/n) ≥ n (B m^(n-1))^(1/n) ≥ nm；取等时必有 m=B 且各边长 bⱼ = aⱼ。',
        formula: '\\sum_{j=1}^n a_j |C_{[n]\\setminus\\{j\\}}| \\ge n|C|',
        why: '等号链在 AM–GM 与 Loomis–Whitney 两处同时锁死盒结构。',
    }),
    node('ps4', 'ps1', 'lemma', '引理 L3：m = B+1 时的整除性排除与对调增积界', 'resolved', ['ps2'], {
        messageId: 'ps-m-3',
        body: '令 uⱼ = aⱼ pⱼ 且 tⱼ = uⱼ - B。因 aⱼ ≥ 2 且 aⱼ ∣ tⱼ，故 tⱼ ≠ 1。若 ∑ uⱼ ≤ n(B+1)-1，通过正负配对替换 (tᵣ, tₛ) ↦ (tᵣ+tₛ, 0) 严格增大乘积，导出 ∏(B+tⱼ) < B(B+1)^(n-1)，与 Loomis–Whitney 矛盾。',
        formula: '\\prod_{j=1}^n (B+t_j) < B(B+1)^{n-1}',
        why: '关键整数刚性（tⱼ ≠ 1）弥补了直接放缩的间隙。',
    }),
    node('ps5', 'ps4', 'failed_attempt', '否决路线：在 m = B+1 直接套 AM–GM（界过松）', 'abandoned', [], {
        messageId: 'ps-m-2',
        feedback: '直接 AM–GM 仅得 ∑ uⱼ ≥ n(B(B+1)^(n-1))^(1/n) < n(B+1)，不足以闭合整数下界',
        body: '尝试与 m ≤ B 完全对称地对 m = B+1 套用 AM–GM，但几何平均比 B+1 严格偏小，无法直接得到整数和至少为 n(B+1)。路线保留为失败记录，转由 tⱼ ≠ 1 整除性接力。',
        why: '保留该否决分支以提示 m=B+1 不可绕过整数整除约束。',
    }),
    node('ps6', 'ps1', 'sub_problem', '末坐标分层归约：盈余 Δ(Cₜ)=0 迫使每层大小为 B 或 B+1', 'resolved', ['ps3', 'ps4'], {
        messageId: 'ps-m-3',
        body: '将前 n 个坐标投影按末坐标值 t 分解为水平切片 Cₜ ⊆ E := F_{[n]}。由已知投影规模求和得 ∑ₜ Δ(Cₜ) = nqB - nqB = 0，而每层 Δ(Cₜ) ≥ 0，故所有非空层均满足 Δ(Cₜ) = 0 且 |Cₜ| ∈ {B, B+1}。',
        formula: '\\Delta(C_t) = \\sum_{j=1}^n a_j |(C_t)_{[n]\\setminus\\{j\\}}| - n|C_t| = 0',
        why: '非负盈余求和为零，实现局部到全局的精确锁定。',
    }),
    node('ps7', 'ps6', 'sub_problem', '双情形收口：全 B+1 致整除矛盾，全 B 盒子并集不为 B+1', 'resolved', [], {
        messageId: 'ps-m-3',
        body: '若所有层大小为 B+1，则 (B+1) ∣ qB 矛盾；若存在大小 B 的层且由盒子组成，记 k 个盒子交叠或并入尺寸 B+1 的集合 E，两类盒的并集或与 (B+1) 层共存均在基数 |E|=B+1 与总体积 qB 上导出矛盾。',
        why: '覆盖全部层大小组合，无遗漏情形。',
    }),
];

const psMessages: Message[] = [
    {
        id: 'ps-m-1',
        role: 'user',
        type: 'text',
        status: 'done',
        createdAt: T('09:30'),
        attachments: psUploads,
        content:
            '用 CoForest 协同证明「离散投影集合的不可实现性」：设 $d \\ge 3$ 且 $a_1, \\ldots, a_d \\ge 2$，证明不存在有限集 $F \\subseteq \\mathbb{N}^d$ 同时满足 $|F| = \\prod_{i=1}^d a_i$、$|F_{[d]\\setminus\\{j\\}}| = \\prod_{i\\ne j} a_i$（$1 \\le j \\le d-1$）以及 $|F_{[d-1]}| = 1 + \\prod_{i=1}^{d-1} a_i$。',
    },
    {
        id: 'ps-m-2',
        role: 'agent',
        type: 'reasoning',
        status: 'done',
        agentId: 'co-forest',
        modelId: 's2',
        createdAt: T('09:31'),
        activities: [
            think(
                'ps-a-1',
                4.6,
                '记 $n=d-1$、$B=\\prod_{i=1}^n a_i$、$q=a_d$。把 $F$ 按第 $d$ 坐标切片成水平层 $C_t \\subseteq E = F_{[n]}$（$|E|=B+1$），问题森林可拆为：Loomis–Whitney 熵刻画、$m\\le B$ 与 $m=B+1$ 两档加权投影不等式、以及分层盈余归约。'
            ),
            tool(
                'ps-a-2',
                '组织研究方向',
                '按末坐标切片 Cₜ ⊆ F_{[n]}，建立非负盈余 Δ(Cₜ) 与全局和为零的分解路径'
            ),
            tool(
                'ps-a-3',
                '分解待解决问题',
                '拆出节点 ps2（Loomis–Whitney 等号条件）、ps3（m≤B）、ps4（m=B+1）与 ps6（分层收口）'
            ),
            tool(
                'ps-a-4',
                '整理中间结论',
                '否决 ps5（m=B+1 直接 AM–GM 过松）；改用 aⱼ ∣ tⱼ ⇒ tⱼ ≠ 1 与正负对调增积界闭合 ps4'
            ),
            tool(
                'ps-a-5',
                '校验中间结论',
                '逐一核验 Δ(Cₜ)=0 迫使每层大小为 B 或 B+1，并排除盒子并集大小为 B+1 的可能'
            ),
            tool(
                'ps-a-6',
                '审阅研究结果',
                '第 1 轮终端审阅 verdict: correct · 撰写完整中文报告与问题森林档案'
            ),
        ],
        content: '6 步协同推进，1 轮审阅通过；保留 1 条被否决的直接 AM–GM 分支。',
    },
    {
        id: 'ps-m-3',
        role: 'agent',
        type: 'text',
        status: 'done',
        agentId: 'co-forest',
        modelId: 's2',
        createdAt: T('09:38'),
        graphNodeIds: ['ps1', 'ps2', 'ps3', 'ps4', 'ps5', 'ps6', 'ps7'],
        content:
            `已完成「离散投影集合不可实现性」的完整证明，并在第 1 轮独立审阅中直接通过（\`correct\`）。

### 结论与核心思路

对任意 $d \\ge 3$ 与整数 $a_1, \\ldots, a_d \\ge 2$，**不存在**同时满足三组坐标投影条件的有限集 $F \\subseteq \\mathbb{N}^d$。记 $n = d-1$、$B = \\prod_{i=1}^n a_i$、$q = a_d$，证明沿以下主链闭合：

1. **有限 Loomis–Whitney 不等式（节点 PS2）**：利用香农熵链式法则与条件互信息非负性，对任意 $C \\subseteq \\mathbb{N}^n$（$m = |C|$，$p_j = |C_{[n]\\setminus\\{j\\}}|$）有
$$m^{n-1} \\le \\prod_{j=1}^n p_j,$$
且取等当且仅当 $C$ 是其一维坐标投影的笛卡尔积（盒子）。
2. **加权投影不等式（节点 PS3 / PS4）**：对 $|C| \\le B+1$ 成立
$$\\sum_{j=1}^n a_j |C_{[n]\\setminus\\{j\\}}| \\ge n|C|.$$
当 $|C| \\le B$ 且取等时必有 $|C| = B$ 且 $C$ 为边长 $a_1,\\ldots,a_n$ 的盒子；对 $m = B+1$，否决了直接 AM–GM 路线（PS5），改用 $u_j = a_j p_j$、$t_j = u_j - B$ 满足 $a_j \\mid t_j \\implies t_j \\ne 1$，通过正负配对替换 $(t_r, t_s) \\mapsto (t_r + t_s, 0)$ 严格增大乘积，证得假设 $\\sum u_j < n(B+1)$ 会导出 $\\prod (B+t_j) < B(B+1)^{n-1}$，矛盾。
3. **末坐标分层归约（节点 PS6 / PS7）**：定义第 $t$ 层切片 $C_t = \\{x \\in \\mathbb{N}^n : (x,t) \\in F\\} \\subseteq E := F_{[n]}$ 与非负盈余 $\\Delta(C_t) = \\sum_{j=1}^n a_j |(C_t)_{[n]\\setminus\\{j\\}}| - n|C_t| \\ge 0$。由总投影条件算得 $\\sum_t \\Delta(C_t) = nqB - nqB = 0$，从而每层只能取 $|C_t| \\in \\{B, B+1\\}$。若全为 $B+1$ 则与 $\\sum |C_t| = qB$ 及 $|E|=B+1$ 矛盾；若存在大小为 $B$ 的盒子层，由于两个不同边长盒至少相差若干元素，盒子之并的基数也无法恰好停在 $B+1$。

完整证明稿与问题森林快照已归档至右侧工作空间。` +
            assess('专家确认正确', '样本 zxt-20260605-p00-s01 · 1 轮审阅通过', [
                ['已验证', '熵方法 Loomis–Whitney 等号刻画、m=B+1 整除排除与水平分层盈余论证全部闭合。'],
                ['已记录', 'm=B+1 直接套 AM–GM 的过松路线保留在节点 PS5，便于后续同类投影题避坑。'],
                ['边界', '已完成自然语言完整证明与模型终端审阅（correct）；未另做形式化内核验证。'],
            ]),
    },
];

const caseProjectionSet: Conversation = {
    id: 'case-projection-set',
    title: '离散投影集合的不可实现性',
    agentId: 'co-forest',
    modelId: 's2',
    mode: 'deep',
    status: 'done',
    createdAt: T('09:30'),
    updatedAt: T('09:38'),
    finishedAt: T('09:38'),
    messages: psMessages,
    files: psFiles,
    graph: psGraph,
    progress: 100,
};

/* ------------------------------------------------------------------ */
/* 18 · CoForest 案例 2：Y 型河网的主特征函数分类                      */
/* ------------------------------------------------------------------ */

const reUploads: WorkspaceFile[] = [
    up('re-up-1', 'river-eigenproblem.md', 'Markdown', 2119, T('10:05'), {
        previewKind: 'markdown',
        excerpt: `# Y 型河网的主特征函数分类（zsy-20260605-p25-s01）

设 $d, q, r, L_0, L_1, L_2, A_0, A_1, A_2 > 0$，$b > 0$，且 $A_0 = A_1 + A_2$。
上游区间 $I_i = (-L_i - L_0, -L_0)$（$i=1,2$）与下游区间 $I_0 = (-L_0, 0)$ 在交汇点 $x = -L_0$ 相接。
主特征值 $\\lambda_1$ 与主特征函数 $\\phi > 0$ 经指数变换 $\\varphi_i(x) = e^{-qx/(2d)}\\phi_i(x)$ 后满足自伴特征值问题：

$$-d\\varphi_i'' = (c - \\lambda_1)\\varphi_i,\\qquad c = r - \\frac{q^2}{4d},$$

外端点满足 Robin 条件 $\\varphi_0'(0) = \\frac{(1-2b)q}{2d}\\varphi_0(0)$、$\\varphi_i'(-L_i-L_0) = \\frac{q}{2d}\\varphi_i(-L_i-L_0)$，交汇处连续并满足 Kirchhoff 通量守恒 $\\sum_{i=1}^2 A_i\\varphi_i'(-L_0) = A_0\\varphi_0'(-L_0)$。

请分别对 $b \\ge 1/2$ 与 $0 < b < 1/2$，严格判定 $\\varphi$ 何时呈现三角型、仿射线性型或双曲型。`,
    }),
];

const reFiles: WorkspaceFile[] = [
    ...reUploads,
    out('re-f-1', 'proof/river-eigenfunction-classification.md', 'Markdown', 11118, T('10:20'), {
        agentId: 'co-forest',
        nodeId: 're1',
        previewKind: 'markdown',
        excerpt: `# Y 型河网的主特征函数分类 · 完整证明（3 轮协同迭代）

## 记号
$$\\beta = \\frac{q}{2d},\\qquad a = (1-2b)\\beta,\\qquad c = r - \\frac{q^2}{4d},\\qquad \\rho_1 = c - \\lambda_1.$$

## 分类结论
1. **当 $b \\ge 1/2$**：有 $a \\le 0$，Rayleigh 商所有边界项均非负且 $\\varphi$ 恒正不可为常零，必得 $\\rho_1 > 0$（即 $\\lambda_1 < c$），$\\varphi$ 在每条边上为**三角型**。
2. **当 $0 < b < 1/2$**（此时 $a > 0$）：
   - 若 $a L_0 \\ge 1$：取上游零、下游线性函数即可使二次型取负或取零且非特征函数，故 $\\rho_1 < 0$（$\\lambda_1 > c$），$\\varphi$ 为**双曲型**；
   - 若 $0 < a L_0 < 1$：定义交汇处 Schur 补判别量
     $$H = \\sum_{i=1}^2 A_i \\frac{\\beta}{1+\\beta L_i} - A_0 \\frac{a}{1-aL_0},$$
     则 $H > 0 \\Longleftrightarrow \\lambda_1 < c$（三角型），$H = 0 \\Longleftrightarrow \\lambda_1 = c$（仿射线性型），$H < 0 \\Longleftrightarrow \\lambda_1 > c$（双曲型）。`,
    }),
    out('re-f-2', 'forest/river-eigenfunction-forest.json', 'JSON', 2840, T('10:20'), {
        agentId: 'co-forest',
        nodeId: 're1',
        previewKind: 'json',
        excerpt: `{
  "sampleId": "zsy-20260605-p25-s01",
  "domain": "偏微分方程 · 谱理论",
  "reviewRounds": 3,
  "terminalVerdict": "correct",
  "nodes": [
    { "id": "re1", "type": "main_theorem", "status": "verified" },
    { "id": "re2", "type": "lemma", "status": "verified" },
    { "id": "re3", "type": "lemma", "status": "verified" },
    { "id": "re4", "type": "lemma", "status": "verified" },
    { "id": "re5", "type": "failed_attempt", "status": "failed" },
    { "id": "re6", "type": "lemma", "status": "verified" },
    { "id": "re7", "type": "sub_problem", "status": "waiting_confirm" }
  ]
}`,
    }),
];

const reGraph: GraphNode[] = [
    node('re1', null, 'main_theorem', '主命题：Y 型河网变换后主特征函数的三角 / 仿射线性 / 双曲完整分类', 'resolved', ['re2', 're3', 're4'], {
        messageId: 're-m-3',
        body: '按 b ≥ 1/2 与 0 < b < 1/2 分支，将主特征函数形式完全归结为 c - λ₁ 的符号，并给出显式几何—水动力判别量 H。',
        formula: '\\varphi_i\\text{ 形式} \\Longleftrightarrow \\operatorname{sgn}(c - \\lambda_1)',
        why: '历经 3 轮审阅修正后获 verdict: correct，专家赵舒雅确认计算正确。',
    }),
    node('re2', 're1', 'lemma', '引理 L1：指数变换与 A₀=A₁+A₂ 下的自伴 Robin–Kirchhoff 二次型', 'resolved', [], {
        messageId: 're-m-2',
        body: '由 φᵢ = exp(-qx/(2d))ϕᵢ 消去一阶对流项，A₀ = A₁+A₂ 恰好使交汇点通量变为纯 Kirchhoff 条件，导出 Rayleigh 商分子 Q(φ) = d(∫ Aᵢ|φᵢ\'|² + ∑ β Aᵢ|φᵢ(-Lᵢ-L₀)|² - a A₀|φ₀(0)|²)。',
        formula: '-d\\varphi_i\'\' = (c-\\lambda_1)\\varphi_i,\\quad c = r - \\frac{q^2}{4d}',
        why: '自伴二次型是后续边界符号分析与 DtN 比较的共同基础。',
    }),
    node('re3', 're1', 'lemma', '引理 L2：b ≥ 1/2 时下游边界项非负，恒有 λ₁ < c（三角型）', 'resolved', ['re2'], {
        messageId: 're-m-3',
        body: '当 b ≥ 1/2 时 a = (1-2b)q/(2d) ≤ 0，故 -a A₀ |φ₀(0)|² ≥ 0，Q(φ) ≥ 0 且仅在 φ ≡ 0 时取零；结合主特征函数极小性（不可取零）即得 ρ₁ = c - λ₁ > 0。',
        formula: 'b \\ge \\frac{1}{2} \\implies a \\le 0 \\implies \\lambda_1 < c',
        why: '无须参数条件，b ≥ 1/2 一律落入三角分支。',
    }),
    node('re4', 're1', 'lemma', '引理 L3：0 < b < 1/2 时的判别量 H 与 aL₀ ≥ 1 充要三分类', 'resolved', ['re2', 're6'], {
        messageId: 're-m-3',
        body: '固定交汇值 v=1 并在每条边上求零能量调和极小延拓（Dirichlet-to-Neumann 比较），得到最小二次型值恰为 dH|v|²；于是 aL₀ ≥ 1 恒致 ρ₁ < 0，而 0 < aL₀ < 1 时 ρ₁ 与 H 同号。',
        formula: 'H = \\sum_{i=1}^2 A_i \\frac{\\beta}{1+\\beta L_i} - A_0 \\frac{a}{1-aL_0}',
        why: '第 1 轮审阅指出缺失该显式判据后，第 2 轮构造出 H 并获认可。',
    }),
    node('re5', 're4', 'failed_attempt', '第 2 轮审阅否决：由 Q > 0 直接断言 ρ₁ > 0（缺极小元达成性）', 'abandoned', [], {
        messageId: 're-m-2',
        feedback: '逐点正定二次型下确界仍可能为 0，不能跳过紧性或强制性论证直接写 ρ₁ > 0',
        body: '第 2 轮草稿在证明 H > 0 ⇒ ρ₁ > 0 时，仅验证了非零函数上 Q(u) > 0 便直接得出下确界严格大于零。Reviewer 在第 2 轮给出 partial，指出需要补齐紧度量图上 Rayleigh 下确界可达的论证。',
        why: '典型泛函分析严谨性缺口，保留以便审阅溯源。',
    }),
    node('re6', 're4', 'lemma', '第 3 轮补证：紧度量图 H¹(Γ) ↪ L²(Γ) 紧嵌入保证 Rayleigh 极小元可达', 'resolved', ['re5'], {
        messageId: 're-m-3',
        body: '由于 Y 型度量图 Γ 由三条有限闭区间拼接而成，Sobolev 空间 H¹(Γ) 紧嵌入 L²(Γ)，且边界项关于 H¹ 范数弱连续、下界有强制性，故 Rayleigh 商下确界必定由某非零 φ ∈ H¹(Γ) 达到，结合 Q > 0 严格推出 ρ₁ > 0。',
        why: '第 3 轮补齐后，终端审阅从 partial 转为 correct。',
    }),
    node('re7', 're1', 'sub_problem', '延伸子问题：λ₁ > 0 的几何分离判据（超出本轮，可从此继续）', 'open', [], {
        messageId: 're-m-3',
        body: '本轮已完成特征函数在三角 / 线性 / 双曲之间的形式分类；至于不依赖特征函数形式的 λ₁ > 0 几何分离持续性判据，属于后续独立研究目标，未宣称为本例已证结论。',
        why: '可从该节点补充参数约束继续协同推导。',
    }),
];

const reMessages: Message[] = [
    {
        id: 're-m-1',
        role: 'user',
        type: 'text',
        status: 'done',
        createdAt: T('10:05'),
        attachments: reUploads,
        content:
            '对 Y 型河网反应—扩散—平流模型的主特征值问题，经变换 $\\varphi_i(x) = e^{-qx/(2d)}\\phi_i(x)$ 后，请分别讨论 $b \\ge 1/2$ 与 $0 < b < 1/2$，严格刻画 $\\varphi$ 何时呈三角型、仿射线性型或双曲型。',
    },
    {
        id: 're-m-2',
        role: 'agent',
        type: 'reasoning',
        status: 'done',
        agentId: 'co-forest',
        modelId: 's2',
        createdAt: T('10:08'),
        activities: [
            think(
                're-a-1',
                5.4,
                '令 $\\beta = q/(2d)$、$a = (1-2b)\\beta$、$c = r - q^2/(4d)$、$\\rho_1 = c - \\lambda_1$。先用二次型把 $b \\ge 1/2$ 与 $0 < b < 1/2$ 分开，再针对 $0 < b < 1/2$ 建立交汇点 Schur 补判别量 $H$。'
            ),
            tool(
                're-a-2',
                '分解待解决问题',
                '拆出二次型边界符号（re3）与 0<b<1/2 阈值分类（re4）'
            ),
            tool(
                're-a-3',
                '审阅研究结果（第 1 轮）',
                'verdict: partial · 指出 0<b<1/2 仅说「不唯一」不够，需给出临界阈值判据'
            ),
            tool(
                're-a-4',
                '理解研究反馈（第 2 轮）',
                '构造交汇处对数导数 / DtN 判别量 H，但第 2 轮审阅指出 Q>0 不能直接推 ρ₁>0（re5）'
            ),
            tool(
                're-a-5',
                '校验中间结论（第 3 轮）',
                '补齐紧度量图 H¹(Γ) ↪ L²(Γ) 紧嵌入与极小元可达性（re6），闭合缺口'
            ),
            tool(
                're-a-6',
                '审阅研究结果（第 3 轮）',
                'verdict: correct · 撰写完整分类结论并标出 λ₁>0 延伸子问题（re7）'
            ),
        ],
        content: '3 轮反馈迭代完成，第 3 轮审阅 verdict: correct；保留第 2 轮缺口节点 re5 与后续延伸节点 re7。',
    },
    {
        id: 're-m-3',
        role: 'agent',
        type: 'text',
        status: 'done',
        agentId: 'co-forest',
        modelId: 's2',
        createdAt: T('10:20'),
        graphNodeIds: ['re1', 're2', 're3', 're4', 're5', 're6', 're7'],
        content:
            `已完成「Y 型河网主特征函数形式分类」的 3 轮协同推导，最终版经独立审阅判定为 \`correct\`。

### 一、完整分类结论

记 $\\beta = \\frac{q}{2d}$，$a = (1-2b)\\beta$，$c = r - \\frac{q^2}{4d}$，方程写为 $-d\\varphi_i'' = (c - \\lambda_1)\\varphi_i$：

1. **当 $b \\ge 1/2$ 时**：下游系数 $a \\le 0$，二次型所有边界项非负，恒有 $\\lambda_1 < c$，$\\varphi$ 在三条边上均为**三角型**（节点 RE3）。
2. **当 $0 < b < 1/2$ 时**（此时 $a > 0$）：
   - 若 $aL_0 \\ge 1$：恒有 $\\lambda_1 > c$，$\\varphi$ 为**双曲型**；
   - 若 $0 < aL_0 < 1$：由交汇点 Dirichlet-to-Neumann 能量比较定义判别量（节点 RE4）
$$H = \\sum_{i=1}^2 A_i \\frac{\\beta}{1 + \\beta L_i} - A_0 \\frac{a}{1 - aL_0},$$
则有精确的三分刻画：
   - $H > 0 \\Longleftrightarrow \\lambda_1 < c$（**三角型**）；
   - $H = 0 \\Longleftrightarrow \\lambda_1 = c$（**仿射线性型**）；
   - $H < 0 \\Longleftrightarrow \\lambda_1 > c$（**双曲型**）。

### 二、审阅迭代与严谨性补强

- **第 1 轮（\`partial\`）**：补充了 $0 < b < 1/2$ 情形的显式判别量 $H$；
- **第 2 轮（\`partial\`，节点 RE5）**：审阅指出仅由二次型 $Q(u) > 0$ 不能直接断言下确界 $\\rho_1 > 0$；
- **第 3 轮（\`correct\`，节点 RE6）**：补入紧度量图 $H^1(\\Gamma) \\hookrightarrow L^2(\\Gamma)$ 紧嵌入与强制性，严格保证 Rayleigh 极小元可达。` +
            assess('专家确认正确', '样本 zsy-20260605-p25-s01 · 经 3 轮审阅转为 correct', [
                ['已验证', 'b ≥ 1/2 恒三角与 0 < b < 1/2 基于 H 的充要三分刻画已由紧性极小元论证闭合。'],
                ['可溯源', '第 2 轮严谨性缺口保留在节点 RE5，与第 3 轮补证 RE6 形成对照。'],
                ['边界', '本例只完成特征函数形式分类；后续 λ₁ > 0 的几何分离判据已挂在节点 RE7，不混作本例结论。'],
            ]),
    },
];

const caseRiverEigenfunction: Conversation = {
    id: 'case-river-eigenfunction',
    title: 'Y 型河网的主特征函数分类',
    agentId: 'co-forest',
    modelId: 's2',
    mode: 'deep',
    status: 'done',
    createdAt: T('10:05'),
    updatedAt: T('10:20'),
    finishedAt: T('10:20'),
    messages: reMessages,
    files: reFiles,
    graph: reGraph,
    progress: 100,
};

/* ------------------------------------------------------------------ */
/* 19 · CoForest 案例 3：双曲 Choquard 方程的端点反驳                  */
/* ------------------------------------------------------------------ */

const hcUploads: WorkspaceFile[] = [
    up('hc-up-1', 'hyperbolic-choquard.md', 'Markdown', 1960, T('11:10'), {
        previewKind: 'markdown',
        excerpt: `# 双曲 Choquard 方程的端点反驳（xzc-20260605-p06-s01）

设 $N \\ge 3$，$\\mathbb{B}^N = \\{x \\in \\mathbb{R}^N : |x| < 1\\}$ 配备常曲率 $-1$ 的 Poincaré 度量 $g = \\Omega(x)^2 |dx|^2$，其中 $\\Omega(x) = \\frac{2}{1-|x|^2}$。
设 $0 < \\mu < N$，$p = 2_\\mu^* = \\frac{2N-\\mu}{N-2}$，$2 < r < 2^* = \\frac{2N}{N-2}$，$\\lambda < \\frac{(N-1)^2}{4}$。

考察方程的正径向弱解 $u \\in H^1(\\mathbb{B}^N, g)$：
$$-\\Delta_g u - \\lambda u = \\left(\\int_{\\mathbb{B}^N} \\frac{|u(y)|^p}{(2\\sinh(d_g(x,y)/2))^\\mu}\\, dV_g(y)\\right) |u(x)|^{p-2}u(x) + |u(x)|^{r-2}u(x).$$

请证明或反驳以下二分断言，并精确说明结论适用范围：
1. 若 $N \\ge 4$ 且 $\\frac{N(N-2)}{4} < \\lambda < \\frac{(N-1)^2}{4}$，存在正径向 $H^1$ 解；
2. 若 $N = 3$ 或 $\\lambda \\le \\frac{N(N-2)}{4}$，不存在正径向 $H^1$ 解。`,
    }),
];

const hcFiles: WorkspaceFile[] = [
    ...hcUploads,
    out('hc-f-1', 'proof/choquard-endpoint-refutation.md', 'Markdown', 12600, T('11:28'), {
        agentId: 'co-forest',
        nodeId: 'hc1',
        previewKind: 'markdown',
        excerpt: `# 双曲 Choquard 方程端点存在性反例 · 完整证明

## 结论（反驳原断言）
原二分断言不成立。对所有 $N \\ge 4$、$0 < \\mu < N$、$2 < r < 2^*$，在临界端点
$$\\lambda = c_N := \\frac{N(N-2)}{4}$$
处**存在**正径向 $H^1(\\mathbb{B}^N, g)$ 弱解，从而推翻原命题第 2 条关于 $\\lambda \\le c_N$ 非存在性的断言。

## 证明概要
1. **共形归约**：令 $u = \\Omega^{-(N-2)/2} v$，结合双曲核恒等式 $2\\sinh(d_g(x,y)/2) = |x-y|\\sqrt{\\Omega(x)\\Omega(y)}$，原方程化为欧氏单位球 $B$ 上的临界 Choquard 方程：
   $$-\\Delta v = \\left(\\int_B \\frac{|v(y)|^p}{|x-y|^\\mu}\\,dy\\right)|v|^{p-2}v + \\Omega^\\beta |v|^{r-2}v,\\qquad \\beta = N - \\frac{(N-2)r}{2} \\in (0,2).$$
2. **加权紧性与对称临界性**：证明径向空间 $H^1_{0,\\mathrm{rad}}(B)$ 紧嵌入带权空间 $L^r(B, \\Omega^\\beta dx)$，并由 Palais 对称临界性原则将径向泛函临界点提升为全空间弱解。
3. **截断 HLS 气泡估计**：在 $N \\ge 4$ 时，局部微扰项 $\\int_B \\Omega^\\beta |\\eta U_\\varepsilon|^r dx = C_r \\varepsilon^\\beta + o(\\varepsilon^\\beta)$ 严格主导截断误差，将 Nehari 极小能压至临界阈值之下，得正解存在性。`,
    }),
    out('hc-f-2', 'forest/choquard-forest.json', 'JSON', 2920, T('11:28'), {
        agentId: 'co-forest',
        nodeId: 'hc1',
        previewKind: 'json',
        excerpt: `{
  "sampleId": "xzc-20260605-p06-s01",
  "domain": "非局部方程 · 临界变分",
  "reviewRounds": 3,
  "terminalVerdict": "correct",
  "nodes": [
    { "id": "hc1", "type": "main_theorem", "status": "verified" },
    { "id": "hc2", "type": "failed_attempt", "status": "failed" },
    { "id": "hc3", "type": "lemma", "status": "verified" },
    { "id": "hc4", "type": "lemma", "status": "verified" },
    { "id": "hc5", "type": "lemma", "status": "verified" },
    { "id": "hc6", "type": "sub_problem", "status": "waiting_confirm" },
    { "id": "hc7", "type": "sub_problem", "status": "pending" }
  ]
}`,
    }),
];

const hcGraph: GraphNode[] = [
    node('hc1', null, 'main_theorem', '主结论：反驳原二分猜想——N ≥ 4、λ = c_N 时存在正径向 H¹ 弱解', 'resolved', ['hc3', 'hc4', 'hc5'], {
        messageId: 'hc-m-3',
        body: '以严格构造性变分反例否定原命题第 2 条中 λ ≤ N(N-2)/4 的非存在性断言，同时明确不宣称 N=3 或全部 λ < c_N 的完整分类。',
        formula: '\\lambda = c_N := \\frac{N(N-2)}{4},\\; N \\ge 4 \\implies \\exists\\, u > 0 \\in H^1(\\mathbb{B}^N, g)',
        why: '历经 3 轮审阅补充对称临界性与双曲核恒等式后获 verdict: correct。',
    }),
    node('hc2', 'hc1', 'failed_attempt', '原断言否决：λ ≤ N(N-2)/4 无正径向 H¹ 解', 'abandoned', [], {
        messageId: 'hc-m-2',
        feedback: '在端点 λ = c_N 处可构造出严格低于临界门槛的 Nehari 极小解，原非存在性断言不成立',
        body: '先检验原命题第 2 条给出的临界阈值 λ ≤ N(N-2)/4：共形变换下 λ = c_N 正好对应欧氏平直算子 -Δ，且次临界局部项带来正能量贡献，直接打破非存在性。',
        why: '该分支作为被推翻的原猜想留存于图谱。',
    }),
    node('hc3', 'hc1', 'lemma', '引理 L1：共形变换 u=Ω^(-(N-2)/2)v 与双曲距离核恒等式', 'resolved', [], {
        messageId: 'hc-m-2',
        body: '利用 Poincaré 球保角因子 Ω(x)=2/(1-|x|²) 与体积元变换，精确验证 -Δ_g u - c_N u = Ω^(-(N+2)/2)(-Δv) 以及核函数 2 sinh(d_g(x,y)/2) = |x-y|√(Ω(x)Ω(y)) 的等度关系。',
        formula: '2\\sinh(d_g(x,y)/2) = |x-y|\\sqrt{\\Omega(x)\\Omega(y)}',
        why: '第 2 轮审阅要求显式核对距离核约定，已补足推导。',
    }),
    node('hc4', 'hc1', 'lemma', '引理 L2：径向加权紧嵌入与 O(N) 对称临界性（Palais 原则）', 'resolved', ['hc3'], {
        messageId: 'hc-m-3',
        body: '借助 Strauss 径向衰减估计与球内权重 Ω^β 在原点附近的局部有界性，证得 H¹_{0,rad}(B) 紧嵌入 L^r(B, Ω^β dx)；再由 O(N) 作用不变性与 Palais 对称临界性原则得到全空间弱解。',
        formula: 'H^1_{0,\\mathrm{rad}}(B) \\hookrightarrow\\hookrightarrow L^r(B, \\Omega^\\beta dx)',
        why: '第 1 轮审阅指出缺少全空间弱解提升步骤，已在第 2–3 轮补全。',
    }),
    node('hc5', 'hc1', 'lemma', '引理 L3：截断 HLS 气泡估计压低 Nehari 极小值至临界阈值以下', 'resolved', ['hc3', 'hc4'], {
        messageId: 'hc-m-3',
        body: '在 N ≥ 4 时计算截断 Hardy–Littlewood–Sobolev 极值气泡 ηU_ε 的主项误差与局部项渐近：β = N - (N-2)r/2 ∈ (0, 2) 使局部项 C_r ε^β 严格压过 O(ε^(N-2)) 截断误差，从而 Nehari 极小能量严格小于最佳常数对应门槛。',
        formula: '\\int_B \\Omega^\\beta |\\eta U_\\varepsilon|^r dx = C_r \\varepsilon^\\beta + o(\\varepsilon^\\beta)',
        why: '核心存在性估计，保证极小化序列不发生集中消失。',
    }),
    node('hc6', 'hc1', 'sub_problem', '开放子问题：N = 3 情形的非存在性检验（可从此继续）', 'open', [], {
        messageId: 'hc-m-3',
        body: '本轮仅证明了 N ≥ 4 在 λ = c_N 处的端点存在性反例；当 N = 3 时 β = 3 - r/2 与截断阶数关系改变，原命题关于 N=3 的部分仍待单独验证。',
        why: '专家提醒当前结果范围尚未覆盖 N=3，可从此节点续推。',
    }),
    node('hc7', 'hc1', 'sub_problem', '开放子问题：λ < c_N 时的全参数锐存在性阈值分类', 'open', [], {
        messageId: 'hc-m-3',
        body: '探索 λ < N(N-2)/4 时加权 Hardy 项符号反转后的存在性/非存在性精确分界。',
        why: '标记为后续研究方向，不计入本轮反驳结论。',
    }),
];

const hcMessages: Message[] = [
    {
        id: 'hc-m-1',
        role: 'user',
        type: 'text',
        status: 'done',
        createdAt: T('11:10'),
        attachments: hcUploads,
        content:
            '对 Poincaré 球 $\\mathbb{B}^N$（$N \\ge 3$）上的临界 Choquard + 局部次临界方程，证明或反驳题目给出的存在性/非存在性二分断言，并严格界定结论适用范围。',
    },
    {
        id: 'hc-m-2',
        role: 'agent',
        type: 'reasoning',
        status: 'done',
        agentId: 'co-forest',
        modelId: 's2',
        createdAt: T('11:14'),
        activities: [
            think(
                'hc-a-1',
                6.1,
                '先验证断言第 2 条的临界端点 $\\lambda = c_N := N(N-2)/4$：通过保角因子 $\\Omega(x) = 2/(1-|x|^2)$ 将问题共形映回欧氏球 $B$，看次临界局部项能否提供负向能量偏移。'
            ),
            tool(
                'hc-a-2',
                '分解待解决问题',
                '否决原断言 λ ≤ c_N 非存在性分支（hc2），拆出共形归约、对称临界性与气泡估计三条引理'
            ),
            tool(
                'hc-a-3',
                '审阅研究结果（第 1 轮）',
                'verdict: partial · 指出仅在径向子空间求得 J\'(v)=0，需补 Palais 对称临界性原则（hc4）'
            ),
            tool(
                'hc-a-4',
                '理解研究反馈（第 2 轮）',
                'verdict: partial · 审阅要求显式验证双曲距离核共形恒等式（hc3）与加权紧嵌入阶数'
            ),
            tool(
                'hc-a-5',
                '校验中间结论（第 3 轮）',
                '核实 N ≥ 4 时 β ∈ (0, 2) 使 C_r ε^β 主导截断误差，闭合 Nehari 阈值估计（hc5）'
            ),
            tool(
                'hc-a-6',
                '审阅研究结果（第 3 轮）',
                'verdict: correct · 锁定反驳结论范围，并将 N=3 与 λ<c_N 挂为后续开放分支（hc6/hc7）'
            ),
        ],
        content: '3 轮反馈迭代完成，第 3 轮审阅 verdict: correct；已明确区分已证端点反例与未宣称范围。',
    },
    {
        id: 'hc-m-3',
        role: 'agent',
        type: 'text',
        status: 'done',
        agentId: 'co-forest',
        modelId: 's2',
        createdAt: T('11:28'),
        graphNodeIds: ['hc1', 'hc2', 'hc3', 'hc4', 'hc5', 'hc6', 'hc7'],
        content:
            `已严格**反驳**原二分断言（节点 HC2 标为否决），第 3 轮终端审阅判定为 \`correct\`。

### 一、核心反驳结论

原断言第 2 条关于 $\\lambda \\le \\frac{N(N-2)}{4}$ 不存在正径向 $H^1$ 解的结论**不成立**。具体地，对任意
$$N \\ge 4,\\qquad 0 < \\mu < N,\\qquad 2 < r < 2^*,$$
在端点 $\\lambda = c_N := \\frac{N(N-2)}{4}$ 处**存在**正径向 $H^1(\\mathbb{B}^N, g)$ 弱解。

### 二、证明主链与 3 轮补全

1. **共形归约（节点 HC3）**：作变换 $u = \\Omega^{-(N-2)/2} v$（$\\Omega(x) = \\frac{2}{1-|x|^2}$），利用双曲核恒等式 $2\\sinh(d_g(x,y)/2) = |x-y|\\sqrt{\\Omega(x)\\Omega(y)}$，将方程等价化为欧氏球 $B$ 上的临界 Choquard 方程
$$-\\Delta v = \\left(\\int_B \\frac{|v(y)|^p}{|x-y|^\\mu}\\,dy\\right)|v|^{p-2}v + \\Omega^\\beta |v|^{r-2}v,$$
其中 $p = 2_\\mu^*$，$\\beta = N - \\frac{(N-2)r}{2} \\in (0, 2)$。
2. **加权紧性与 Palais 对称临界性（节点 HC4）**：证明径向空间 $H^1_{0,\\mathrm{rad}}(B)$ 紧嵌入 $L^r(B, \\Omega^\\beta dx)$，并依第 1 轮审阅意见补入 $O(N)$ 对称临界性原则，确保径向临界点即为全空间弱解。
3. **截断 HLS 气泡估计（节点 HC5）**：利用截断极限气泡 $\\eta U_\\varepsilon$ 测试 Nehari 极小能；在 $N \\ge 4$ 时，局部扰动项给出 $C_r \\varepsilon^\\beta + o(\\varepsilon^\\beta) > 0$，严格压倒截断误差，将极小能量压至临界门槛之下。` +
            assess('专家确认当前结果正确', '样本 xzc-20260605-p06-s01 · 3 轮审阅通过', [
                ['已验证', 'N ≥ 4、λ = N(N-2)/4 端点存在性反例及共形、紧嵌入、气泡估计全部闭合。'],
                ['诚实边界', '本结论仅推翻原二分断言；不宣称 N=3 非存在性（HC6），也不宣称已给出 λ < c_N 的全参数分类（HC7）。'],
                ['可续推', '可在右侧问题森林节点 HC6 / HC7 上继续探索 N=3 与全参数锐阈值。'],
            ]),
    },
];

const caseHyperbolicChoquard: Conversation = {
    id: 'case-hyperbolic-choquard',
    title: '双曲 Choquard 方程的端点反驳',
    agentId: 'co-forest',
    modelId: 's2',
    mode: 'deep',
    status: 'done',
    createdAt: T('11:10'),
    updatedAt: T('11:28'),
    finishedAt: T('11:28'),
    messages: hcMessages,
    files: hcFiles,
    graph: hcGraph,
    progress: 100,
};

/* ------------------------------------------------------------------ */
/* CoForest 新版在线试跑精选案例（有限盒投影 / 八点数组 / 符号矩阵）   */
/* ------------------------------------------------------------------ */

const bpFiles: WorkspaceFile[] = [
    {
        id: 'fbp-1',
        category: 'output',
        name: 'box-projection-proof.md',
        format: 'Markdown',
        size: '3.4 KB',
        source: 'agent',
        agentId: 'co-forest',
        nodeId: 'bp1',
        createdAt: T('14:02'),
        previewKind: 'markdown',
        excerpt: `# 有限盒中的投影：不存在性证明

- **结论**：命题成立，不存在满足条件的子集 $F \\subseteq [a_1]\\times\\cdots\\times[a_d]$。
- **核心矛盾**：由 $F \\subseteq [a_1]\\times\\cdots\\times[a_d]$ 必有 $F_{[d-1]} \\subseteq [a_1]\\times\\cdots\\times[a_{d-1}]$，故 $|F_{[d-1]}| \\le a_1\\cdots a_{d-1}$，与 $|F_{[d-1]}| = a_1\\cdots a_{d-1} + a$（$a \\ge 2$）矛盾。`,
    },
];

const bpGraph: GraphNode[] = [
    node('bp1', null, 'main_theorem', '主命题：有限盒内满足超额投影基数的集合 F 不存在', 'resolved', ['bp2', 'bp3'], {
        messageId: 'mbp-2',
        body: '设 $d\\ge 3$，$a_1,\\ldots,a_d\\ge 2$ 为正整数。假设存在 $F\\subseteq[a_1]\\times\\cdots\\times[a_d]$ 满足 $|F_{[d-1]}|=a_1\\cdots a_{d-1}+a$（$a=\\max_i a_i\\ge 2$），则由包含关系直接导出矛盾，因此不存在这样的集合 $F$。',
        formula: '|F_{[d-1]}| \\le a_1\\cdots a_{d-1} < a_1\\cdots a_{d-1} + a',
        why: 'CoForest 终端审阅判定为 correct（耗时 83.5s），证明严格自洽且不依赖外部结论。',
    }),
    node('bp2', 'bp1', 'lemma', '引理 1：有限盒包含关系给出前 d-1 维投影基数上界', 'resolved', [], {
        messageId: 'mbp-2',
        body: '对任意 $(x_1,\\ldots,x_d)\\in F\\subseteq[a_1]\\times\\cdots\\times[a_d]$，其前 $d-1$ 个坐标必落在 $[a_1]\\times\\cdots\\times[a_{d-1}]$ 内，因此 $F_{[d-1]}\\subseteq[a_1]\\times\\cdots\\times[a_{d-1}]$，从而 $|F_{[d-1]}|\\le a_1\\cdots a_{d-1}$。',
        formula: 'F_{[d-1]} \\subseteq [a_1]\\times\\cdots\\times[a_{d-1}]',
        why: '直接由笛卡尔积与投影定义推出，无需额外假设。',
    }),
    node('bp3', 'bp1', 'lemma', '引理 2：由 a ≥ 2 导出与给定投影基数的严格矛盾', 'resolved', ['bp2'], {
        messageId: 'mbp-2',
        body: '由于每个 $a_i\\ge 2$，故 $a=\\max\\{a_1,\\ldots,a_d\\}\\ge 2>0$，于是题设要求的 $a_1\\cdots a_{d-1}+a$ 严格大于上界 $a_1\\cdots a_{d-1}$，矛盾。',
        why: '无需使用其余坐标投影条件即可直接闭合反证。',
    }),
];

const bpMessages: Message[] = [
    {
        id: 'mbp-1',
        role: 'user',
        type: 'text',
        status: 'done',
        createdAt: T('14:00'),
        content:
            '设 $d \\ge 3$，$a_1, \\ldots, a_d \\ge 2$ 为正整数。判断是否一定**不存在**子集 $F \\subseteq [a_1] \\times \\cdots \\times [a_d]$，使得 $|F| = a_1 \\cdots a_d$，对每个 $i \\neq d$ 均有 $|F_{[d]\\setminus\\{i\\}}| = \\prod_{j\\in[d]\\setminus\\{i\\}} a_j$，且 $|F_{[d-1]}| = a_1 \\cdots a_{d-1} + a$（其中 $a = \\max\\{a_1, \\ldots, a_d\\}$，$F_I$ 表示 $F$ 在坐标集 $I$ 上的投影，$[m] = \\{1, \\ldots, m\\}$）。请给出严格、自洽的证明，不要预先假定命题成立。',
    },
    {
        id: 'mbp-1b',
        role: 'agent',
        type: 'reasoning',
        status: 'done',
        agentId: 'co-forest',
        modelId: 'deepseek-v4',
        createdAt: T('14:01'),
        activities: [
            think(
                'bp-a-1',
                2.4,
                '先核对集合 $F$ 的外围空间约束：题目明确给定 $F \\subseteq [a_1]\\times\\cdots\\times[a_d]$（有限盒版本），这直接限制了任意坐标子集 $I$ 上投影 $F_I$ 的最大可能基数。'
            ),
            tool('bp-a-2', '组织研究方向', '拆解为「投影空间上界估计」与「题设基数矛盾检验」两个子步骤'),
            tool('bp-a-3', '校验中间结论', '确认 $F_{[d-1]} \\subseteq [a_1]\\times\\cdots\\times[a_{d-1}]$ 且 $a = \\max a_i \\ge 2 > 0$'),
            tool('bp-a-4', '审阅研究结果', '反证链完整闭合，判定为 correct，归档证明至工作空间'),
        ],
        content: '已通过有限盒投影上界与题设超额基数的直接矛盾完成反证。',
    },
    {
        id: 'mbp-2',
        role: 'agent',
        type: 'text',
        status: 'done',
        agentId: 'co-forest',
        modelId: 'deepseek-v4',
        createdAt: T('14:02'),
        graphNodeIds: ['bp1', 'bp2', 'bp3'],
        content: `### 结论：命题成立，不存在满足条件的集合 $F$

#### 思路概述
由于 $F$ 被明确限定在有限盒 $[a_1]\\times\\cdots\\times[a_d]$ 内，它在前 $d-1$ 个坐标上的投影 $F_{[d-1]}$ 必然是 $[a_1]\\times\\cdots\\times[a_{d-1}]$ 的子集，因此基数不可能超过 $a_1\\cdots a_{d-1}$。而题设要求 $|F_{[d-1]}| = a_1\\cdots a_{d-1} + a$ 且 $a \\ge 2$，直接产生矛盾。

#### 完整证明
采用反证法，假设存在满足题设条件的集合 $F \\subseteq [a_1]\\times\\cdots\\times[a_d]$。

1. **投影基数上界**：由投影定义，
   $$F_{[d-1]} = \\{(x_1,\\ldots,x_{d-1}) : \\exists\\, x_d \\text{ 使 } (x_1,\\ldots,x_d)\\in F\\}.$$
   因为 $F$ 中每个元素都属于 $[a_1]\\times\\cdots\\times[a_d]$，其前 $d-1$ 个坐标必属于 $[a_1]\\times\\cdots\\times[a_{d-1}]$，即 $F_{[d-1]} \\subseteq [a_1]\\times\\cdots\\times[a_{d-1}]$。于是
   $$|F_{[d-1]}| \\le \\left|[a_1]\\times\\cdots\\times[a_{d-1}]\\right| = a_1\\cdots a_{d-1}.$$

2. **导出矛盾**：另一方面，题设要求 $|F_{[d-1]}| = a_1\\cdots a_{d-1} + a$，其中 $a = \\max\\{a_1,\\ldots,a_d\\}$。因为每个 $a_i \\ge 2$，所以 $a \\ge 2 > 0$，从而
   $$a_1\\cdots a_{d-1} + a > a_1\\cdots a_{d-1},$$
   与上述上界矛盾。

因此不存在这样的集合 $F$，原不存在性命题成立。`,
    },
];

const caseBoxProjection: Conversation = {
    id: 'case-box-projection',
    title: '有限盒中的投影：判定可行性',
    agentId: 'co-forest',
    modelId: 'deepseek-v4',
    mode: 'deep',
    status: 'done',
    createdAt: T('14:00'),
    updatedAt: T('14:02'),
    finishedAt: T('14:02'),
    messages: bpMessages,
    files: bpFiles,
    graph: bpGraph,
    progress: 100,
};

const arFiles: WorkspaceFile[] = [
    {
        id: 'far-1',
        category: 'upload',
        name: 'cube-array.csv',
        format: 'CSV',
        size: '76 B',
        source: 'user',
        createdAt: T('14:10'),
        previewKind: 'csv',
        excerpt: `x,y,z,value
1,1,1,1
1,1,2,1
1,2,1,1
1,2,2,1
2,1,1,1
2,1,2,1
2,2,1,1
2,2,2,2`,
    },
    {
        id: 'far-2',
        category: 'output',
        name: 'array-rigidity-proof.md',
        format: 'Markdown',
        size: '4.1 KB',
        source: 'agent',
        agentId: 'co-forest',
        nodeId: 'ar1',
        createdAt: T('14:12'),
        previewKind: 'markdown',
        excerpt: `# 八点数组：计算与等号结构

- **实例计算**：$\\|A\\| = 9$，$S_1(A) = S_2(A) = S_3(A) = 5 > 9/2$，三条严格不等式同时成立。
- **刚性结论**：对 $\\Omega=\\{1,2\\}^3$ 上任意非零非负数组 $B$，总有 $S_k(B) \\ge \\|B\\|/2$，且三方向同时取等当且仅当 $B$ 在全部 8 个点上为正常数。`,
    },
];

const arGraph: GraphNode[] = [
    node('ar1', null, 'main_theorem', '主命题：八点数组计算、纤维下界与常数刚性二分结论', 'resolved', ['ar2', 'ar3', 'ar4'], {
        messageId: 'mar-2',
        body: '完成给定数组 $A$ 的精确计算（$\\|A\\|=9$，$S_k(A)=5>9/2$），并证明对 $\\Omega=\\{1,2\\}^3$ 上任意非零非负数组 $B$：要么至少一个方向满足 $S_k(B)>\\|B\\|/2$，要么 $B$ 具有满支集且为正常数。',
        formula: 'S_k(B) \\ge \\frac{\\|B\\|}{2} \\quad (k=1,2,3)',
        why: 'CoForest 终端审阅判定为 correct（耗时 125.6s），计算与刚性证明完整闭合。',
    }),
    node('ar2', 'ar1', 'sub_problem', '任务 1：读取 cube-array.csv 并计算 ||A|| 与 S_k(A)', 'resolved', [], {
        messageId: 'mar-2',
        body: '总质量 $\\|A\\|=7\\times 1 + 2 = 9$；沿每个坐标方向共有 4 条纤维，其中 3 条为 $(1,1)$（最大值 1），1 条含 $(2,2,2)$ 为 $(1,2)$（最大值 2），故 $S_1(A)=S_2(A)=S_3(A)=3\\times 1 + 2 = 5 > 9/2$。',
        formula: '\\|A\\|=9,\\quad S_1(A)=S_2(A)=S_3(A)=5 > \\frac{9}{2}',
        why: '三方向纤维对称性一致，三条严格不等式均成立。',
    }),
    node('ar3', 'ar1', 'lemma', '任务 2：单纤维最大值不等式与立方体连通性刚性', 'resolved', [], {
        messageId: 'mar-2',
        body: '对每条纤维 $(b_1,b_2)$ 有 $\\max(b_1,b_2)\\ge (b_1+b_2)/2$，等号成立当且仅当 $b_1=b_2$。沿 $k$ 方向对 4 条纤维求和即得 $S_k(B)\\ge\\|B\\|/2$；三方向同时取等意味着沿任意坐标边值不变，由超立方体图连通性得 $B$ 为正常数。',
        formula: '\\max(b_1,b_2) \\ge \\frac{b_1+b_2}{2}',
        why: '非负亏量之和为零推出逐纤维相等，充分性直接验证 $\\|B\\|=8t, S_k(B)=4t$。',
    }),
    node('ar4', 'ar1', 'lemma', '任务 3：严格不等式与满支集常数的二分结论', 'resolved', ['ar3'], {
        messageId: 'mar-2',
        body: '若 $B$ 不是正常数，则三方向不可能同时取等，必有至少一个 $k$ 满足 $S_k(B)>\\|B\\|/2$；否则 $B\\equiv t>0$ 在全部 8 个顶点上取正值，支集为整个 $\\Omega$。',
        why: '由任务 2 的充要条件直接导出。',
    }),
];

const arMessages: Message[] = [
    {
        id: 'mar-1',
        role: 'user',
        type: 'text',
        status: 'done',
        createdAt: T('14:10'),
        attachments: [arFiles[0]],
        content:
            '设 $\\Omega = \\{1, 2\\}^3$。定义非负数组 $A$ 为：$A(2,2,2) = 2$，其余 7 个点上均取 $A(x) = 1$（8 个取值见附件 `cube-array.csv`）。对任意非负数组 $B : \\Omega \\to \\mathbb{R}_{\\ge 0}$，记 $\\|B\\| = \\sum_{x\\in\\Omega} B(x)$，并定义沿第 $k$ 个坐标方向的纤维最大值之和\n$$S_k(B) = \\sum_{y\\in\\{1,2\\}^{\\{1,2,3\\}\\setminus\\{k\\}}} \\max\\{B(x) : x\\in\\Omega,\\; x_i = y_i \\;(\\forall i\\neq k)\\}, \\quad k=1,2,3.$$\n请完成：\n1. 计算 $\\|A\\|$ 以及 $S_1(A), S_2(A), S_3(A)$，并判定哪些严格不等式 $S_k(A) > \\|A\\|/2$ 成立；\n2. 证明对 $\\Omega$ 上任意非零非负数组 $B$，均有 $S_k(B) \\ge \\|B\\|/2$（$k=1,2,3$），且三式同时取等当且仅当 $B$ 在全部 8 个点上为同一正常数；\n3. 给出由此导出的二分结论：要么至少一条不等式严格成立，要么 $B$ 具有满支集且为常数。',
    },
    {
        id: 'mar-1b',
        role: 'agent',
        type: 'reasoning',
        status: 'done',
        agentId: 'co-forest',
        modelId: 'deepseek-v4',
        createdAt: T('14:11'),
        activities: [
            think(
                'ar-a-1',
                3.1,
                '先读取 `cube-array.csv` 核对 8 个顶点取值，再将问题拆成实例计算、单纤维均值下界、以及三方向同时取等时的立方体连通性刚性三个子问题。'
            ),
            tool('ar-a-2', '组织研究方向', '拆解为「实例计算」「纤维下界与取等充要条件」「二分结论」3 条分支'),
            tool('ar-a-3', '校验中间结论', '核验 $\\|A\\|=9, S_k(A)=5>9/2$ 及单纤维亏量 $\\max(b_1,b_2)-(b_1+b_2)/2 \\ge 0$'),
            tool('ar-a-4', '审阅研究结果', '立方体 3 步坐标翻转连通性论证闭合，终端审阅判定为 correct'),
        ],
        content: '已完成 `cube-array.csv` 实例计算、纤维下界证明与正常数刚性二分结论。',
    },
    {
        id: 'mar-2',
        role: 'agent',
        type: 'text',
        status: 'done',
        agentId: 'co-forest',
        modelId: 'deepseek-v4',
        createdAt: T('14:12'),
        graphNodeIds: ['ar1', 'ar2', 'ar3', 'ar4'],
        content: `### 1. 实例数组 $A$ 的计算
由附件 \`cube-array.csv\`，$A$ 的总质量为
$$\\|A\\| = 7 \\times 1 + 2 = 9.$$
沿任意一个坐标方向 $k \\in \\{1,2,3\\}$，共有 4 条纤维：其中 3 条纤维的两个分量均为 $(1,1)$（最大值为 $1$），包含 $(2,2,2)$ 的那条纤维分量为 $(1,2)$（最大值为 $2$）。因此
$$S_1(A) = S_2(A) = S_3(A) = 3 \\times 1 + 2 = 5 > \\frac{9}{2} = \\frac{\\|A\\|}{2}.$$
三条严格不等式 $S_k(A) > \\|A\\|/2$（$k=1,2,3$）**全部成立**。

### 2. 一般不等式与取等刚性证明
对任意一条坐标纤维上的两个非负数 $b_1, b_2 \\ge 0$，均有
$$\\max(b_1, b_2) \\ge \\frac{b_1 + b_2}{2},$$
且等号成立当且仅当 $b_1 = b_2$。沿方向 $k$ 的 4 条纤维构成 $\\Omega$ 的一个划分，逐纤维求和即得 $S_k(B) \\ge \\|B\\|/2$。

若在方向 $k$ 上取等，则 4 条纤维的非负亏量 $\\max(b_1,b_2) - (b_1+b_2)/2$ 之和为零，故每条亏量均为零，即 $B$ 在每条 $k$-纤维上为常数。若 $k=1,2,3$ 同时取等，由于 $\\Omega=\\{1,2\\}^3$ 中任意两个顶点均可通过依次改变第 1、第 2、第 3 个坐标相连，每一步取值不变，故 $B$ 在整个 $\\Omega$ 上为常数；又 $B$ 非零非负，该常数必严格为正。反之若 $B \\equiv t > 0$，则 $\\|B\\| = 8t$ 且 $S_k(B) = 4t = \\|B\\|/2$ 对所有 $k$ 成立。

### 3. 二分结论
综上，对 $\\Omega$ 上任意非零非负数组 $B$：
- 要么 $B$ 不是正常数，从而三式不可能同时取等，**至少存在一个 $k \\in \\{1,2,3\\}$ 使 $S_k(B) > \\|B\\|/2$ 严格成立**；
- 要么 $B$ 在全部 8 个顶点上取同一正常数，从而**具有满支集且为常数**。`,
    },
];

const caseArrayRigidity: Conversation = {
    id: 'case-array-rigidity',
    title: '八点数组：计算与等号结构',
    agentId: 'co-forest',
    modelId: 'deepseek-v4',
    mode: 'deep',
    status: 'done',
    createdAt: T('14:10'),
    updatedAt: T('14:12'),
    finishedAt: T('14:12'),
    messages: arMessages,
    files: arFiles,
    graph: arGraph,
    progress: 100,
};

const smFiles: WorkspaceFile[] = [
    {
        id: 'fsm-1',
        category: 'upload',
        name: 'sign-matrix.csv',
        format: 'CSV',
        size: '60 B',
        source: 'user',
        createdAt: T('14:20'),
        previewKind: 'csv',
        excerpt: `row,c1,c2,c3,c4
1,-1,1,1,1
2,1,-1,1,1
3,1,1,-1,1
4,1,1,1,-1`,
    },
    {
        id: 'fsm-2',
        category: 'upload',
        name: 'matrix-discrepancy-log-rank.pdf',
        format: 'PDF',
        size: '281 KB',
        source: 'user',
        createdAt: T('14:20'),
        previewKind: 'pdf',
        previewUrl: '/samples/matrix-discrepancy-log-rank.pdf',
    },
    {
        id: 'fsm-3',
        category: 'output',
        name: 'sign-matrix-counterexample.md',
        format: 'Markdown',
        size: '3.9 KB',
        source: 'agent',
        agentId: 'co-forest',
        nodeId: 'sm1',
        createdAt: T('14:23'),
        previewKind: 'markdown',
        excerpt: `# 符号矩阵：数值实例反例核验

- **矩阵秩与误差容限**：$r = \\operatorname{rank}_{\\mathbb R}(M) = 4$，允许误差数 $\\varepsilon n^2 = 1/2$，故必须零误差（严格单色）。
- **边长下界与上界矛盾**：题设要求 $|X|=|Y| \\ge 4\\cdot 2^{-1/\\sqrt{8}} > 2$，即至少为 $3$；但 $v=1$ 时最大边长为 $2$，$v=-1$ 时最大边长为 $1$，该 $c=1$ 数值实例不成立。`,
    },
];

const smGraph: GraphNode[] = [
    node('sm1', null, 'main_theorem', '主命题：n=4, ε=1/32, c=1 数值实例不成立（最大单色方阵边长为 2）', 'resolved', ['sm2', 'sm3', 'sm4'], {
        messageId: 'msm-2',
        body: '对 $M=J_4-2I_4$，$r=4$ 且允许误差为 $1/2$（必须严格单色），题设边长下界要求 $|X|=|Y|\\ge 3$；分别检验 $v=1$（最大边长 2）与 $v=-1$（最大边长 1）均无法达到 3，构成该具体数值实例的反例。',
        formula: '\\max |X| = 2 < 3 \\le \\lceil 4\\cdot 2^{-1/\\sqrt{8}} \\rceil',
        why: 'CoForest 终端审阅判定为 correct（耗时 150.9s）；仅否定该 c=1 数值实例，不外推为原论文一般常数猜想的反例。',
    }),
    node('sm2', 'sm1', 'sub_problem', '步骤 1：计算 M = J₄ − 2I₄ 的实秩与误差/边长阈值', 'resolved', [], {
        messageId: 'msm-2',
        body: '全 1 向量对应特征值 $4-2=2$，其 3 维正交补上特征值均为 $-2$，全部非零故 $r=4$。允许误差 $\\varepsilon n^2 = 16/32 = 1/2$（须为 0 误差）；边长下界 $4\\cdot 2^{-\\sqrt{4/32}} = 4\\cdot 2^{-1/\\sqrt{8}} > 2$，故整数边长至少为 3。',
        formula: 'r = 4,\\quad \\varepsilon n^2 = \\frac{1}{2},\\quad 4\\cdot 2^{-1/\\sqrt{8}} > 2',
        why: '谱分解直接确认满秩，误差容限小于 1 迫使矩形严格单色。',
    }),
    node('sm3', 'sm1', 'lemma', '步骤 2：v = 1 情形的最大单色方阵边长为 2', 'resolved', ['sm2'], {
        messageId: 'msm-2',
        body: '$v=1$ 时严格单色等价于避开全部对角元，即 $X\\cap Y=\\varnothing$。于是 $2|X|=|X|+|Y|\\le 4$ 得 $|X|\\le 2$；取 $X=\\{1,2\\}, Y=\\{3,4\\}$ 达到等号。',
        formula: 'X \\cap Y = \\varnothing \\implies |X| = |Y| \\le 2',
        why: '由鸽巢原理 / 不交子集基数上界直接闭合。',
    }),
    node('sm4', 'sm1', 'lemma', '步骤 3：v = −1 情形的最大单色方阵边长为 1', 'resolved', ['sm2'], {
        messageId: 'msm-2',
        body: '$v=-1$ 时矩形内每个元素都必须在对角线上。若 $|X|=|Y|\\ge 2$，任取 $i\\in X$ 与两个不同元素 $j_1,j_2\\in Y$，必有 $i=j_1=j_2$，矛盾。故最大边长为 1（如 $X=Y=\\{1\\}$）。',
        why: '两种符号下最大共同边长为 $\\max(2,1)=2 < 3$，反例核验完毕。',
    }),
];

const smMessages: Message[] = [
    {
        id: 'msm-1',
        role: 'user',
        type: 'text',
        status: 'done',
        createdAt: T('14:20'),
        attachments: [smFiles[0], smFiles[1]],
        content:
            '设 $[4] = \\{1,2,3,4\\}$，给定实符号矩阵（亦见附件 `sign-matrix.csv`）\n$$M = \\begin{pmatrix}-1 & 1 & 1 & 1 \\\\ 1 & -1 & 1 & 1 \\\\ 1 & 1 & -1 & 1 \\\\ 1 & 1 & 1 & -1\\end{pmatrix}.$$\n取 $n = 4$，$\\varepsilon = 1/32$，$c = 1$，记 $r = \\operatorname{rank}_{\\mathbb R}(M)$。请判断是否存在子集 $X, Y \\subseteq [4]$ 及符号 $v \\in \\{-1, 1\\}$，同时满足：\n1. $|X| = |Y| \\ge n\\,2^{-c\\sqrt{\\varepsilon r}}$；\n2. $\\#\\{(i,j)\\in X\\times Y : M_{ij} \\neq v\\} \\le \\varepsilon n^2$。\n\n请计算 $r$ 与允许误差数，对 $v = 1$ 与 $v = -1$ 两种情形分别给出完整证明，并求出该矩阵中严格单色正方形子矩阵的最大可能边长（本题仅检验这一具体数值实例，不涉及一般通用常数的存在性）。',
    },
    {
        id: 'msm-1b',
        role: 'agent',
        type: 'reasoning',
        status: 'done',
        agentId: 'co-forest',
        modelId: 'deepseek-v4',
        createdAt: T('14:22'),
        activities: [
            think(
                'sm-a-1',
                3.4,
                '将矩阵写作 $M = J_4 - 2I_4$ 以便直接读出特征值与秩 $r=4$；再计算允许误差 $\\varepsilon n^2 = 1/2 < 1$，把问题化归为 $v=1$ 和 $v=-1$ 两种严格单色方阵的最大边长上界。'
            ),
            tool('sm-a-2', '组织研究方向', '拆解为「谱分析与阈值计算」「v=1 避对角线上界」「v=-1 仅对角线上界」3 条分支'),
            tool('sm-a-3', '校验中间结论', '确认 $4\\cdot 2^{-1/\\sqrt{8}} > 2$，且 $v=1$ 最大边长 $2$、$v=-1$ 最大边长 $1$'),
            tool('sm-a-4', '审阅研究结果', '完整否定 $c=1$ 数值实例并明确范围边界，终端审阅判定为 correct'),
        ],
        content: '已完成矩阵秩、误差容限与双符号单色方阵最大边长核验，确认该数值实例不成立。',
    },
    {
        id: 'msm-2',
        role: 'agent',
        type: 'text',
        status: 'done',
        agentId: 'co-forest',
        modelId: 'deepseek-v4',
        createdAt: T('14:23'),
        graphNodeIds: ['sm1', 'sm2', 'sm3', 'sm4'],
        content: `### 结论：该数值实例不成立，最大严格单色方阵边长为 $2$

#### 1. 矩阵秩、误差容限与边长下界
将矩阵写成 $M = J_4 - 2I_4$。全 $1$ 向量是其特征向量，对应特征值 $4 - 2 = 2$；在全 $1$ 向量的三维正交补上，所有特征值均为 $-2$。全部特征值非零，因此实秩为
$$r = \\operatorname{rank}_{\\mathbb R}(M) = 4.$$
允许误差数为
$$\\varepsilon n^2 = \\frac{1}{32} \\times 16 = \\frac{1}{2}.$$
由于误差数是非负整数，满足 $\\le 1/2$ 意味着误差数必须为 $0$，即所求子矩阵必须**严格单色**。而边长下界为
$$4\\,2^{-\\sqrt{(1/32)\\cdot 4}} = 4\\,2^{-1/\\sqrt{8}} > 4\\,2^{-1} = 2,$$
故整数共同边长 $|X| = |Y|$ 必须**至少为 $3$**。

#### 2. 分符号讨论
- **情形 $v = 1$**：严格单色等价于子矩阵避开所有对角元，即 $X \\cap Y = \\varnothing$。由此得 $2|X| = |X| + |Y| \\le 4$，故 $|X| \\le 2$。取 $X = \\{1,2\\},\\; Y = \\{3,4\\}$ 可达到上界 $2$。
- **情形 $v = -1$**：子矩阵内每个元素都必须落在对角线上。若 $|X| = |Y| \\ge 2$，任取 $i \\in X$ 及两个相异元素 $j_1, j_2 \\in Y$，均需满足 $i = j_1$ 且 $i = j_2$，矛盾。故共同边长至多为 $1$，取 $X = Y = \\{1\\}$ 可达。

#### 3. 结论汇总
综合两种符号，矩阵 $M$ 中严格单色正方形子矩阵的最大可能边长为 $\\max(2, 1) = 2 < 3$。因此不存在满足条件的 $(X, Y, v)$，该 $c=1$ 的具体数值实例被严格证伪（注：此结论仅否定该具体数值实例，不作为原论文一般常数猜想的反例）。`,
    },
];

const caseSignMatrix: Conversation = {
    id: 'case-sign-matrix',
    title: '符号矩阵：完整核验一个反例',
    agentId: 'co-forest',
    modelId: 'deepseek-v4',
    mode: 'deep',
    status: 'done',
    createdAt: T('14:20'),
    updatedAt: T('14:23'),
    finishedAt: T('14:23'),
    messages: smMessages,
    files: smFiles,
    graph: smGraph,
    progress: 100,
};

/**
 * 顺序按研究线的推进排：先读、再探索、再证明，随后三段计算复核，
 * 形式化与成文跟上，最后沉淀成清单，末尾附三条全自动证明、三条 VeryMath 与 CoForest 精选案例。
 */
export const CASE_CONVERSATIONS: readonly Conversation[] = [
    caseReading,
    caseTree,
    caseProof,
    caseExperiment,
    caseModel,
    caseLean,
    caseReport,
    casePaper,
    caseMethod,
    caseDiffusionSchedule,
    caseStreamConsistency,
    caseCyclicSubgroupGcd,
    caseAdmmCounterexample,
    caseEnergyLean,
    caseGaloisLattice,
    caseRicciParallel,
    caseProjectionSet,
    caseRiverEigenfunction,
    caseHyperbolicChoquard,
    caseBoxProjection,
    caseArrayRigidity,
    caseSignMatrix,
];
