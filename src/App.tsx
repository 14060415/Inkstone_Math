import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Button, UIProviders } from '@inkstone/ui';
import { PanelRightIcon } from '@inkstone/icons';
import { CASE_CONVERSATIONS } from './data/cases';
import { DEFAULT_MODEL_BY_AGENT } from './data/catalog';
import { SEED_CONVERSATIONS } from './data/seed';
import type {
    Activity,
    AgentId,
    Checkpoint,
    Citation,
    Conversation,
    GraphNode,
    Message,
    WorkspaceFile,
} from './data/types';
import { Home } from './components/Home';
import { ChatView } from './components/ChatView';
import { ConversationHistory } from './components/ConversationHistory';
import { Sidebar } from './components/Sidebar';
import { Workspace, type WorkspaceTab } from './components/Workspace';
import { loadPlan, savePlan, type PlanId } from './data/plan';
import { usePanelLayout, LAYOUT_BREAKPOINTS } from './lib/panel-layout';
import styles from './App.module.css';

/* v15：替换首页 CoForest 3 个精选案例为 new_cases 中文版并补充 CSV/PDF 附件与过程步骤。 */
const STORAGE_KEY = 'inkstone-math-prototype-v15';

interface Persisted {
    readonly conversations: readonly Conversation[];
    readonly activeId: string | null;
}

const sanitizeRestoredFile = (file: WorkspaceFile): WorkspaceFile =>
    file.previewUrl?.startsWith('blob:') ? { ...file, previewUrl: undefined } : file;

function loadPersisted(): Persisted {
    let conversations: readonly Conversation[] = SEED_CONVERSATIONS;
    let activeId: string | null = null;
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
            const parsed = JSON.parse(raw) as Persisted;
            if (Array.isArray(parsed.conversations) && parsed.conversations.length) {
                conversations = parsed.conversations.map((conversation: Conversation) => ({
                    ...conversation,
                    files: conversation.files.map(sanitizeRestoredFile),
                    messages: conversation.messages.map((message: Message) =>
                        message.attachments?.length
                            ? { ...message, attachments: message.attachments.map(sanitizeRestoredFile) }
                            : message
                    ),
                }));
                activeId = parsed.activeId;
            }
        }
    } catch {
        /* 原型数据损坏时回落到种子数据 */
    }
    // 深链优先：?c=c2 直接落到某条会话、?c=new 回到首页，方便逐个状态评审。
    const requested = new URLSearchParams(window.location.search).get('c');
    if (requested) activeId = requested === 'new' ? null : requested;
    return { conversations, activeId };
}

let sequence = 0;
const uid = (prefix: string): string => {
    sequence += 1;
    return `${prefix}-${Date.now().toString(36)}-${sequence}`;
};

const now = (): string => new Date().toISOString();

function titleFrom(text: string): string {
    const clean = text.replace(/\s+/g, ' ').trim();
    return clean.length > 26 ? `${clean.slice(0, 26)}…` : clean || '新的研究对话';
}

/** 工作空间展开条件：仅当模型产出了研究图谱、输出文件或引用文件时才允许展开。 */
function hasWorkspaceContent(conversation: Conversation): boolean {
    const hasGraph = conversation.agentId !== 'verymath' && conversation.graph.length > 0;
    const hasOutputFiles = conversation.files.some(file => file.category === 'output');
    const hasCitations = conversation.messages.some(message =>
        (message.citations ?? []).some(citation => citation.type !== 'lemma')
    );
    return hasGraph || hasOutputFiles || hasCitations;
}

/* ------------------------------------------------------------------ */
/* Mock 运行脚本：覆盖 PRD §6.4 的排队 → 运行 → 等待确认 → 完成      */
/* ------------------------------------------------------------------ */

interface RunScript {
    readonly intro: readonly string[];
    readonly nodes: readonly Omit<GraphNode, 'parentId' | 'messageId'>[];
    readonly file: Omit<WorkspaceFile, 'id' | 'createdAt'>;
    readonly citations: readonly Citation[];
    readonly checkpoint?: Omit<Checkpoint, 'id'>;
}

const RUN_SCRIPTS: Record<AgentId, RunScript> = {
    verymath: {
        intro: [
            '### Frame：先固定问题与可验证目标\n\n收到。我按 Frame → Work → Verify 拆解这个问题：\n\n1. 检索与本题最接近的已有结论，确认哪些陈述可以直接复用；\n2. 把主命题拆成若干条可独立验证的引理；\n3. 为每条引理建立依赖边，失败的尝试同样入图。',
            '\n\n### Work：正在整理引理\n\n已完成 3 次文献检索与 1 次符号计算复核，中间结论会逐个出现在右侧「研究图谱」。',
            '\n\n### Verify：本轮小结\n\n- 新增 1 条引理、1 个失败尝试记录；\n- 产出 `research-note.md`，并把 2 条外部结论沉淀到「引用文件」。\n\n需要我把其中哪条引理先形式化为 Lean 陈述？',
        ],
        nodes: [
            {
                id: 'n-new-1',
                type: 'lemma',
                summary: '引理（新增）：把主命题化归为可逐项估计的计数不等式',
                status: 'pending',
                deps: [],
            },
            {
                id: 'n-new-2',
                type: 'failed_attempt',
                summary: '失败尝试：直接借用已有的强常数（与本问题的参数区间不匹配）',
                status: 'failed',
                deps: ['n-new-1'],
            },
        ],
        file: {
            category: 'output',
            name: 'research-note.md',
            format: 'Markdown',
            size: '8 KB',
            source: 'agent',
            agentId: 'verymath',
            nodeId: 'n-new-1',
        },
        citations: [
            {
                id: 'cit-new-1',
                title: '本次会话新增引理的证明草图',
                source: '共享引理库 · 待验证',
                type: 'lemma',
                ref: 'lemma-library.json#L48',
                nodeId: 'n-new-1',
            },
            {
                id: 'cit-new-2',
                title: 'Mathlib: Analysis.Convex.SpecificFunctions',
                source: 'Lean 定理库 · Mathlib4 @ v4.19',
                type: 'theorem_library',
                ref: 'Mathlib/Analysis/Convex/SpecificFunctions.lean',
            },
        ],
    },
    'co-forest': {
        intro: [
            '### 组织研究方向与问题拆解\n\n将目标命题分解为独立引理与可验证子问题，并建立全局研究记忆与前置依赖边。',
            '\n\n### 整理与校验中间结论\n\n已完成关键引理校验；对受阻分支保留失败原因与反例记录，防止后续轮次重复踩坑。',
            '\n\n### 审阅与本轮小结\n\n问题森林已更新。你可以在右侧画布的任意节点上补充疑问或约束条件，发起下一轮协同续推。',
        ],
        nodes: [
            {
                id: 'cf-new-1',
                type: 'lemma',
                summary: '引理（已校验）：完成核心归约与中间结论整理',
                status: 'resolved',
                deps: [],
            },
            {
                id: 'cf-new-2',
                type: 'sub_problem',
                summary: '子问题（待确认）：边界情形与附加约束的协同检验',
                status: 'open',
                deps: ['cf-new-1'],
            },
        ],
        file: {
            category: 'output',
            name: 'forest/problem-forest.json',
            format: 'JSON',
            size: '3.2 KB',
            source: 'agent',
            agentId: 'co-forest',
            nodeId: 'cf-new-1',
        },
        citations: [],
    },
    'sage-turing': {
        intro: [
            '### 定理形式化\n\n先检索 Mathlib 中可复用的定义，再生成 Lean 陈述；陈述通过编译检查后进入语义审查检查点。',
            '\n\n### 定义补齐\n\n已定位相关定义，正在把自然语言命题逐句映射为 `Finset` 上的谓词，并核对量词依赖。',
            '\n\n陈述已通过编译检查，现挂起等待你在检查点卡片上签字确认。',
        ],
        nodes: [
            {
                id: 'q-new-1',
                type: 'main_theorem',
                summary: '主定理（新增）：陈述已生成，等待语义审查签字',
                status: 'waiting_confirm',
                deps: [],
            },
        ],
        file: {
            category: 'output',
            name: 'Statement.lean',
            format: 'Lean 4',
            size: '3.4 KB',
            source: 'agent',
            agentId: 'sage-turing',
            nodeId: 'q-new-1',
        },
        citations: [
            {
                id: 'cit-new-3',
                title: 'Mathlib: Data.Finset.Basic',
                source: 'Lean 定理库 · Mathlib4 @ v4.19',
                type: 'theorem_library',
                ref: 'Mathlib/Data/Finset/Basic.lean',
            },
        ],
        checkpoint: {
            proposition: '设 $f$ 在区间 $I$ 上连续且严格单调，则 $f$ 在 $I$ 上存在反函数。',
            leanStatement: `theorem exists_inverse_of_strictMono {f : ℝ → ℝ} {I : Set ℝ}
    (hcont : ContinuousOn f I) (hmono : StrictMonoOn f I) :
    ∃ g : ℝ → ℝ, ∀ x ∈ f '' I, g (f x) = x`,
            items: [
                {
                    id: 'ck-new-1',
                    label: '研究对象',
                    detail: '区间上的实函数 ↔ ℝ → ℝ 上的 Set ℝ 限制',
                    state: 'ok',
                },
                {
                    id: 'ck-new-2',
                    label: '假设',
                    detail: '连续 + 严格单调 ↔ ContinuousOn 与 StrictMonoOn 同时成立',
                    state: 'ok',
                },
                {
                    id: 'ck-new-3',
                    label: '量词依赖',
                    detail: '反函数只在像集 f \'\' I 上逐点成立，未声明全局反函数',
                    state: 'review',
                },
            ],
            signed: false,
        },
    },
};

export default function App(): React.JSX.Element {
    const initial = useMemo(loadPersisted, []);
    const [conversations, setConversations] = useState<readonly Conversation[]>(initial.conversations);
    const [activeId, setActiveId] = useState<string | null>(initial.activeId);
    const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
    const [workspaceOpen, setWorkspaceOpen] = useState(true);
    const [workspaceTab, setWorkspaceTab] = useState<WorkspaceTab>('graph');
    const [previewFile, setPreviewFile] = useState<WorkspaceFile | null>(null);
    const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
    /** 新完成但用户尚未点入查看的对话：侧栏 icon 处显示绿色脉冲点，首次点入后清除。 */
    const [unreadDoneIds, setUnreadDoneIds] = useState<ReadonlySet<string>>(
        () => new Set(['c-ricci-parallel', 'c-done'])
    );
    const [highlightedMessageId, setHighlightedMessageId] = useState<string | null>(null);
    const [highlightedCitationId, setHighlightedCitationId] = useState<string | null>(null);
    const [homeSetup, setHomeSetup] = useState<{ agentId: AgentId; modelId: string; mode: 'quick' | 'deep' }>({
        agentId: 'verymath',
        modelId: 'default',
        mode: 'deep',
    });
    // 首页方案只影响入口形态与侧栏表达，不改会话数据；选择结果记在本地原型里。
    const [plan, setPlan] = useState<PlanId>(loadPlan);
    // 「全部对话」是主区里的一整页，不是路由：原型用一层布尔状态切换视图，
    // 保持侧栏与面板宽度不变，返回时原地回到原来的会话。`?view=history` 可直接落到这一页。
    const [historyOpen, setHistoryOpen] = useState(
        () => new URLSearchParams(window.location.search).get('view') === 'history'
    );
    const [chatDraft, setChatDraft] = useState('');
    const [chatFocusToken, setChatFocusToken] = useState(0);
    /** 按会话 ID 分桶管理定时器，切走或新建对话不打断其他会话的后台执行。 */
    const timers = useRef<Map<string, number[]>>(new Map());
    const activeIdRef = useRef<string | null>(activeId);
    const historyOpenRef = useRef<boolean>(historyOpen);

    useEffect(() => {
        activeIdRef.current = activeId;
        historyOpenRef.current = historyOpen;
    }, [activeId, historyOpen]);

    const active = conversations.find(item => item.id === activeId) ?? null;
    const workspaceAvailable =
        active !== null && (hasWorkspaceContent(active) || previewFile !== null);
    const showWorkspace = workspaceOpen && workspaceAvailable && !historyOpen;

    // 两侧面板宽度：拖拽手柄 + 视口夹紧 + localStorage 记忆宽度。
    const panelLayout = usePanelLayout({ sidebarCollapsed, workspaceOpen: showWorkspace });

    useEffect(() => {
        document.documentElement.dataset.theme = 'light';
    }, []);

    /* 保持并行演示样本（最近对话与首页案例）与最新代码同步，避免旧存档或 HMR 缓存残留。 */
    useEffect(() => {
        const freshSeed = SEED_CONVERSATIONS.find(item => item.id === 'c-ricci-parallel');
        const freshCase = CASE_CONVERSATIONS.find(item => item.id === 'case-ricci-parallel');
        setConversations(current =>
            current.map(item => {
                if (item.id === 'c-ricci-parallel' && freshSeed) return freshSeed;
                if (item.id === 'case-ricci-parallel' && freshCase) return freshCase;
                return item;
            })
        );
    }, []);

    useEffect(() => {
        setPreviewFile(null);
    }, [activeId]);

    const handlePreviewFile = useCallback((file: WorkspaceFile) => {
        setWorkspaceTab(file.category === 'upload' ? 'upload' : 'output');
        setWorkspaceOpen(true);
        setPreviewFile(file);
    }, []);

    useEffect(() => {
        const payload: Persisted = { conversations, activeId };
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
        } catch {
            /* 隐私模式下忽略写入失败 */
        }
    }, [conversations, activeId]);

    useEffect(() => {
        const onResize = (): void => {
            const width = window.innerWidth;
            setWorkspaceOpen(width >= LAYOUT_BREAKPOINTS.workspaceHide);
            setSidebarCollapsed(width < LAYOUT_BREAKPOINTS.sidebarCollapse);
        };
        onResize();
        window.addEventListener('resize', onResize);
        return () => window.removeEventListener('resize', onResize);
    }, []);

    useEffect(
        () => () => {
            timers.current.forEach(bucket => bucket.forEach(id => window.clearTimeout(id)));
            timers.current.clear();
        },
        []
    );

    const patch = useCallback((id: string, updater: (conversation: Conversation) => Conversation) => {
        setConversations(list => list.map(item => (item.id === id ? updater(item) : item)));
    }, []);

    const schedule = useCallback((key: string, fn: () => void, delay: number) => {
        const id = window.setTimeout(() => {
            const bucket = timers.current.get(key);
            if (bucket) {
                const remaining = bucket.filter(item => item !== id);
                if (remaining.length) timers.current.set(key, remaining);
                else timers.current.delete(key);
            }
            fn();
        }, delay);
        const bucket = timers.current.get(key) ?? [];
        timers.current.set(key, [...bucket, id]);
    }, []);

    const stopTimers = useCallback((key: string) => {
        const bucket = timers.current.get(key);
        if (!bucket) return;
        bucket.forEach(id => window.clearTimeout(id));
        timers.current.delete(key);
    }, []);

    const markDoneIfBackground = useCallback((conversationId: string) => {
        if (activeIdRef.current === conversationId && !historyOpenRef.current) return;
        setUnreadDoneIds(current => {
            if (current.has(conversationId)) return current;
            const next = new Set(current);
            next.add(conversationId);
            return next;
        });
    }, []);

    /* -------------------------- 运行模拟 -------------------------- */

    const runAgent = useCallback(
        (conversationId: string, agentId: AgentId, modelId: string) => {
            const script = RUN_SCRIPTS[agentId];
            const messageId = uid('m');
            const reasoningId = uid('m');

            const appendNodes = (current: Conversation): GraphNode[] => {
                const rootId = current.graph[0]?.id ?? null;
                return script.nodes.map(node => ({
                    ...node,
                    parentId: rootId,
                    messageId,
                }));
            };

            const coForestActivities = (runningStep: boolean): Activity[] | undefined =>
                agentId === 'co-forest'
                    ? [
                          {
                              id: `${reasoningId}-plan`,
                              kind: 'thinking',
                              title: '组织研究方向',
                              status: 'done',
                              durationSeconds: 1.8,
                              detail: '分析命题结构与已有前置条件，构建问题分解与引理校验路径。',
                          },
                          {
                              id: `${reasoningId}-propose`,
                              kind: 'tool',
                              title: '分解待解决问题',
                              status: 'done',
                              detail: '拆解为中间引理节点与待确认边界子问题，写入问题森林',
                          },
                          {
                              id: `${reasoningId}-verify`,
                              kind: 'tool',
                              title: '校验中间结论',
                              status: runningStep ? 'running' : 'done',
                              detail: '逐条核对核心推导步骤并更新全局记忆',
                          },
                          ...(runningStep
                              ? []
                              : [
                                    {
                                        id: `${reasoningId}-review`,
                                        kind: 'tool' as const,
                                        title: '审阅研究结果',
                                        status: 'done' as const,
                                        detail: '完成终端一致性复核并同步图谱节点',
                                    },
                                ]),
                      ]
                    : undefined;

            schedule(conversationId, () => {
                patch(conversationId, current => ({
                    ...current,
                    status: 'active',
                    progress: 14,
                    runStartedAt: now(),
                    updatedAt: now(),
                    /* 真正开跑时把排队与上一轮的收尾信息清掉，避免两种状态同时挂在一张卡上。 */
                    queue: undefined,
                    failure: undefined,
                    outcome: undefined,
                    messages: [
                        ...current.messages,
                        {
                            id: reasoningId,
                            role: 'agent',
                            type: 'reasoning',
                            content:
                                '1. 读取上下文与附件；\n2. 检索相关结论；\n3. 更新研究图谱；\n4. 归档产出文件。',
                            status: 'running',
                            agentId,
                            modelId,
                            createdAt: now(),
                            activities: coForestActivities(true),
                        },
                        {
                            id: messageId,
                            role: 'agent',
                            type: 'text',
                            content: script.intro[0],
                            status: 'running',
                            agentId,
                            modelId,
                            createdAt: now(),
                            graphNodeIds: [],
                        },
                    ],
                }));
            }, 420);

            schedule(conversationId, () => {
                patch(conversationId, current => ({
                    ...current,
                    progress: 46,
                    graph: [...current.graph, ...appendNodes(current)],
                    messages: current.messages.map(message => {
                        if (message.id === messageId) {
                            return {
                                ...message,
                                content: script.intro[0] + script.intro[1],
                                graphNodeIds: script.nodes.map(node => node.id),
                            };
                        }
                        if (message.id === reasoningId) {
                            return {
                                ...message,
                                status: 'done' as const,
                                activities: coForestActivities(false),
                            };
                        }
                        return message;
                    }),
                }));
            }, 1600);

            schedule(conversationId, () => {
                patch(conversationId, current => ({
                    ...current,
                    status: script.checkpoint ? 'waiting' : 'done',
                    progress: script.checkpoint ? 62 : 100,
                    updatedAt: now(),
                    finishedAt: script.checkpoint ? undefined : now(),
                    files: [...current.files, { ...script.file, id: uid('f'), createdAt: now() }],
                    messages: [
                        ...current.messages.map(message =>
                            message.id === messageId
                                ? {
                                      ...message,
                                      content: script.intro.join(''),
                                      status: 'done' as const,
                                      citations: script.citations,
                                  }
                                : message
                        ),
                        ...(script.checkpoint
                            ? [
                                  {
                                      id: uid('m'),
                                      role: 'agent' as const,
                                      type: 'checkpoint' as const,
                                      content: '陈述冻结 · 语义审查',
                                      status: 'waiting' as const,
                                      agentId,
                                      modelId,
                                      createdAt: now(),
                                      checkpoint: { ...script.checkpoint, id: uid('cp') },
                                  },
                              ]
                            : []),
                    ],
                }));
                if (!script.checkpoint) markDoneIfBackground(conversationId);
            }, 3400);
        },
        [markDoneIfBackground, patch, schedule]
    );

    /* -------------------------- 交互入口 -------------------------- */

    const handleSend = useCallback(
        (text: string, attachments: readonly WorkspaceFile[]) => {
            const userMessage: Message = {
                id: uid('m'),
                role: 'user',
                type: 'text',
                content: text,
                status: 'done',
                createdAt: now(),
                attachments: attachments.length ? attachments : undefined,
            };

            if (active) {
                stopTimers(active.id);
                patch(active.id, conversation => ({
                    ...conversation,
                    messages: [...conversation.messages, userMessage],
                    files: [...conversation.files, ...attachments.map(file => ({ ...file, id: uid('f') }))],
                    updatedAt: now(),
                }));
                runAgent(active.id, active.agentId, active.modelId);
                return;
            }

            const conversationId = uid('c');
            const created: Conversation = {
                id: conversationId,
                title: titleFrom(text),
                agentId: homeSetup.agentId,
                modelId: homeSetup.modelId,
                mode: homeSetup.mode,
                status: 'active',
                progress: 8,
                runStartedAt: now(),
                createdAt: now(),
                updatedAt: now(),
                messages: [userMessage],
                files: attachments.map(file => ({ ...file, id: uid('f') })),
                graph: [],
            };
            setConversations(list => [created, ...list]);
            setActiveId(conversationId);
            setWorkspaceTab('graph');
            setSelectedNodeId(null);
            runAgent(conversationId, created.agentId, created.modelId);
        },
        [active, homeSetup, patch, runAgent, stopTimers]
    );

    const handleStop = useCallback(() => {
        if (!active) return;
        stopTimers(active.id);
        patch(active.id, conversation => ({
            ...conversation,
            status: 'stopped',
            updatedAt: now(),
            finishedAt: now(),
            queue: undefined,
            messages: conversation.messages.map(message =>
                message.status === 'running'
                    ? {
                          ...message,
                          status: 'done' as const,
                          content: `${message.content}\n\n> 任务已手动中止，已产出的节点与文件保留。`,
                      }
                    : message
            ),
        }));
    }, [active, patch, stopTimers]);

    const handleNewChat = useCallback(() => {
        setHistoryOpen(false);
        setActiveId(null);
        setWorkspaceTab('graph');
        setSelectedNodeId(null);
        setHighlightedMessageId(null);
        setChatDraft('');
    }, []);

    const handlePlanChange = useCallback((next: PlanId) => {
        setPlan(next);
        savePlan(next);
    }, []);

    const handleSelect = useCallback(
        (id: string) => {
            setHistoryOpen(false);
            setActiveId(id);
            setUnreadDoneIds(current => {
                if (!current.has(id)) return current;
                const next = new Set(current);
                next.delete(id);
                return next;
            });
            const target = conversations.find(item => item.id === id);
            setWorkspaceTab(target?.agentId === 'verymath' ? 'output' : 'graph');
            setSelectedNodeId(null);
            setHighlightedMessageId(null);
            setChatDraft('');
        },
        [conversations]
    );

    /**
     * 首页点选案例：不直接展示已完成结果，而是从用户提问开始，依次回放
     * 思考/工具调用步骤（AgentTrace）→ 图谱生成与正文流式输出（StreamingMarkdown）→ 产出文件归档。
     */
    const handleOpenCase = useCallback(
        (caseId: string, customPrompt?: string, customAttachments?: readonly WorkspaceFile[]) => {
            const template = CASE_CONVERSATIONS.find(item => item.id === caseId);
            if (!template) {
                handleSelect(caseId);
                return;
            }

            stopTimers(caseId);
            setHistoryOpen(false);
            setActiveId(caseId);
            setWorkspaceTab(template.agentId === 'verymath' ? 'output' : 'graph');
            setSelectedNodeId(null);
            setHighlightedMessageId(null);
            setChatDraft('');

            const userMessage = template.messages.find(message => message.role === 'user');
            const reasoningMessage = template.messages.find(
                message => message.role === 'agent' && message.type === 'reasoning'
            );
            const answerMessage = template.messages.find(
                message => message.role === 'agent' && message.type === 'text'
            );
            const uploadFiles =
                customAttachments ?? template.files.filter(file => file.category === 'upload');
            const finalFiles = [
                ...uploadFiles,
                ...template.files.filter(file => file.category !== 'upload'),
            ];
            const startedAt = now();
            const submittedUserMessage: Message | null = userMessage
                ? {
                      ...userMessage,
                      content: customPrompt ?? userMessage.content,
                      attachments: uploadFiles.length ? uploadFiles : undefined,
                      createdAt: startedAt,
                  }
                : null;

            // 1. 立即落入「用户已提问、Agent 准备执行」的运行态，清空图谱与产出文件。
            setConversations(list => {
                const initial: Conversation = {
                    ...template,
                    status: 'active',
                    progress: 8,
                    runStartedAt: startedAt,
                    updatedAt: startedAt,
                    finishedAt: undefined,
                    queue: undefined,
                    failure: undefined,
                    outcome: undefined,
                    files: uploadFiles,
                    graph: [],
                    messages: submittedUserMessage ? [submittedUserMessage] : [],
                };
                const exists = list.some(item => item.id === caseId);
                return exists
                    ? list.map(item => (item.id === caseId ? initial : item))
                    : [initial, ...list];
            });

            // 2. 依次推进思考与工具调用步骤，让 AgentTrace 实时展开。
            let delay = 350;
            const activities = reasoningMessage?.activities ?? [];
            if (reasoningMessage) {
                const hasTwoParallelGroups =
                    activities.some(a => a.parallelGroupId === 'stage-1') &&
                    activities.some(a => a.parallelGroupId === 'stage-2');

                if (hasTwoParallelGroups) {
                    /* 演示性并行重叠：两组 4 智能体几乎同时启动并交错推进，直观呈现上下两组同步输出与 240px 内部滚动。 */
                    const pre = activities.filter(a => !a.parallelGroupId && a.id.includes('-pre-'));
                    const g1 = activities.filter(a => a.parallelGroupId === 'stage-1');
                    const mid = activities.filter(a => !a.parallelGroupId && a.id.includes('-mid-'));
                    const g2 = activities.filter(a => a.parallelGroupId === 'stage-2');
                    const post = activities.filter(a => !a.parallelGroupId && a.id.includes('-post-'));

                    const frames: { readonly visible: readonly string[]; readonly running: readonly string[] }[] = [
                        { visible: [pre[0]?.id].filter(Boolean), running: [pre[0]?.id].filter(Boolean) },
                        {
                            visible: pre.map(a => a.id),
                            running: [pre[pre.length - 1]?.id].filter(Boolean),
                        },
                        {
                            visible: [...pre, g1[0], g1[2]].filter(Boolean).map(a => a.id),
                            running: [g1[0]?.id, g1[2]?.id].filter(Boolean),
                        },
                        /* 两组并行重叠开始：stage-1 仍在执行，stage-2 同步启动 */
                        {
                            visible: [...pre, ...g1.slice(0, 4), ...mid, g2[0], g2[2]]
                                .filter(Boolean)
                                .map(a => a.id),
                            running: [g1[1]?.id, g1[3]?.id, g2[0]?.id, g2[2]?.id].filter(Boolean),
                        },
                        {
                            visible: [...pre, ...g1.slice(0, 5), ...mid, ...g2.slice(0, 4)]
                                .filter(Boolean)
                                .map(a => a.id),
                            running: [g1[4]?.id, g2[1]?.id, g2[3]?.id].filter(Boolean),
                        },
                        {
                            visible: [...pre, ...g1, ...mid, ...g2.slice(0, 5)]
                                .filter(Boolean)
                                .map(a => a.id),
                            running: [g1[5]?.id, g2[4]?.id].filter(Boolean),
                        },
                        {
                            visible: [...pre, ...g1, ...mid, ...g2, post[0]]
                                .filter(Boolean)
                                .map(a => a.id),
                            running: [g2[5]?.id, post[0]?.id].filter(Boolean),
                        },
                        {
                            visible: activities.map(a => a.id),
                            running: [post[post.length - 1]?.id].filter(Boolean),
                        },
                    ];

                    frames.forEach((frame, index) => {
                        const stepProgress = 16 + Math.round(((index + 1) / frames.length) * 34);
                        const visibleSet = new Set(frame.visible);
                        const runningSet = new Set(frame.running);
                        schedule(caseId, () => {
                            const visibleActivities = activities
                                .filter(act => visibleSet.has(act.id))
                                .map(act => ({
                                    ...act,
                                    status: (runningSet.has(act.id) ? 'running' : 'done') as 'running' | 'done',
                                }));
                            patch(caseId, current => {
                                const nextReasoning: Message = {
                                    ...reasoningMessage,
                                    status: 'running',
                                    createdAt: now(),
                                    activities: visibleActivities,
                                };
                                const hasReasoning = current.messages.some(m => m.id === reasoningMessage.id);
                                return {
                                    ...current,
                                    progress: stepProgress,
                                    updatedAt: now(),
                                    messages: hasReasoning
                                        ? current.messages.map(m =>
                                              m.id === reasoningMessage.id ? nextReasoning : m
                                          )
                                        : [...current.messages, nextReasoning],
                                };
                            });
                        }, delay);
                        delay += 680;
                    });
                } else {
                    const stepCount = Math.max(1, activities.length);
                    for (let step = 0; step < stepCount; step += 1) {
                        const stepProgress = 16 + Math.round(((step + 1) / stepCount) * 34);
                        const currentStep = step;
                        schedule(caseId, () => {
                            const visibleActivities = activities.length
                                ? activities.slice(0, currentStep + 1).map((act, idx) => ({
                                      ...act,
                                      status: (idx === currentStep ? 'running' : 'done') as 'running' | 'done',
                                  }))
                                : undefined;
                            const visibleCount =
                                template.agentId === 'co-forest' && template.graph.length > 0
                                    ? Math.max(
                                          1,
                                          Math.min(
                                              template.graph.length,
                                              Math.ceil(((currentStep + 1) / stepCount) * template.graph.length)
                                          )
                                      )
                                    : 0;
                            patch(caseId, current => {
                                const nextReasoning: Message = {
                                    ...reasoningMessage,
                                    status: 'running',
                                    createdAt: now(),
                                    activities: visibleActivities,
                                };
                                const hasReasoning = current.messages.some(m => m.id === reasoningMessage.id);
                                return {
                                    ...current,
                                    progress: stepProgress,
                                    updatedAt: now(),
                                    graph:
                                        visibleCount > 0
                                            ? template.graph.slice(0, visibleCount)
                                            : current.graph,
                                    messages: hasReasoning
                                        ? current.messages.map(m =>
                                              m.id === reasoningMessage.id ? nextReasoning : m
                                          )
                                        : [...current.messages, nextReasoning],
                                };
                            });
                        }, delay);
                        delay += 550;
                    }
                }
            }

            // 3. 思考完成，写入图谱节点并启动正文流式输出（StreamingMarkdown）。
            schedule(caseId, () => {
                patch(caseId, current => ({
                    ...current,
                    progress: 72,
                    updatedAt: now(),
                    graph: template.graph,
                    messages: [
                        ...current.messages.map(m =>
                            reasoningMessage && m.id === reasoningMessage.id
                                ? {
                                      ...reasoningMessage,
                                      status: 'done' as const,
                                      activities: reasoningMessage.activities?.map(act => ({
                                          ...act,
                                          status: 'done' as const,
                                      })),
                                  }
                                : m
                        ),
                        ...(answerMessage
                            ? [
                                  {
                                      ...answerMessage,
                                      status: 'running' as const,
                                      createdAt: now(),
                                  },
                              ]
                            : []),
                    ],
                }));
            }, delay);

            // 4. 流式输出结束后（StreamingMarkdown 约 3.6s 播完），归档产出文件并标为完成。
            schedule(caseId, () => {
                const doneAt = now();
                patch(caseId, current => ({
                    ...current,
                    status: 'done',
                    progress: 100,
                    updatedAt: doneAt,
                    finishedAt: doneAt,
                    files: finalFiles,
                    messages: current.messages.map(m =>
                        answerMessage && m.id === answerMessage.id
                            ? { ...answerMessage, status: 'done' as const }
                            : m
                    ),
                }));
                markDoneIfBackground(caseId);
            }, delay + 3800);
        },
        [handleSelect, markDoneIfBackground, patch, schedule, stopTimers]
    );

    /* 返回：全部对话页不接管 activeId，退回去就是原来那条会话（或首页）。 */
    const handleCloseHistory = useCallback(() => {
        setHistoryOpen(false);
        if (activeId) {
            setUnreadDoneIds(current => {
                if (!current.has(activeId)) return current;
                const next = new Set(current);
                next.delete(activeId);
                return next;
            });
        }
    }, [activeId]);

    const handleDelete = useCallback(
        (id: string) => {
            stopTimers(id);
            setConversations(list => list.filter(item => item.id !== id));
            setUnreadDoneIds(current => {
                if (!current.has(id)) return current;
                const next = new Set(current);
                next.delete(id);
                return next;
            });
            if (activeId === id) setActiveId(null);
        },
        [activeId, stopTimers]
    );

    const handleRename = useCallback(
        (id: string, title: string) => {
            patch(id, conversation => ({ ...conversation, title, updatedAt: now() }));
        },
        [patch]
    );

    const handleCite = useCallback(
        (citationId: string) => {
            setWorkspaceOpen(true);
            setWorkspaceTab('citation');
            setHighlightedCitationId(citationId);
            schedule('__ui__', () => setHighlightedCitationId(null), 2400);
        },
        [schedule]
    );

    const jumpToMessage = useCallback((messageId: string, citationIndex?: number) => {
        const msgEl = document.getElementById(`msg-${messageId}`);
        if (msgEl && citationIndex !== undefined) {
            const citeEl =
                msgEl.querySelector<HTMLElement>(`[data-cite="${citationIndex}"]`) ??
                msgEl.querySelector<HTMLElement>('[data-cite]');
            if (citeEl) {
                const block = citeEl.closest<HTMLElement>('p, li, blockquote') ?? citeEl;
                block.setAttribute('data-cite-highlight', 'true');
                citeEl.setAttribute('data-active', 'true');
                citeEl.scrollIntoView({ block: 'center', behavior: 'smooth' });
                window.setTimeout(() => {
                    block.removeAttribute('data-cite-highlight');
                    citeEl.removeAttribute('data-active');
                }, 2400);
                return;
            }
        }
        setHighlightedMessageId(messageId);
        msgEl?.scrollIntoView({ block: 'center', behavior: 'smooth' });
        window.setTimeout(() => setHighlightedMessageId(null), 2400);
    }, []);

    const handleJumpNode = useCallback((nodeId: string) => {
        setWorkspaceOpen(true);
        setWorkspaceTab('graph');
        setSelectedNodeId(nodeId);
    }, []);

    const handleQuoteNode = useCallback((node: GraphNode) => {
        const prefix = `针对节点 ${node.id.toUpperCase()}（${node.summary}）：`;
        setChatDraft(current => {
            const trimmed = current.trim();
            if (!trimmed || trimmed.startsWith('针对节点 ')) return prefix;
            return `${prefix}\n${current}`;
        });
        setChatFocusToken(current => current + 1);
    }, []);

    const handleNodeFeedback = useCallback(
        (nodeId: string, feedback: string) => {
            if (!active) return;
            patch(active.id, conversation => ({
                ...conversation,
                graph: conversation.graph.map(node => (node.id === nodeId ? { ...node, feedback } : node)),
            }));
        },
        [active, patch]
    );

    const handleSignCheckpoint = useCallback(
        (messageId: string) => {
            if (!active) return;
            const conversationId = active.id;
            const target = active.messages.find(message => message.id === messageId);
            const followUpId = uid('m');

            patch(conversationId, conversation => ({
                ...conversation,
                status: 'active',
                progress: 70,
                runStartedAt: now(),
                messages: conversation.messages.map(message =>
                    message.id === messageId && message.checkpoint
                        ? {
                              ...message,
                              status: 'done' as const,
                              checkpoint: { ...message.checkpoint, signed: true },
                          }
                        : message
                ),
                graph: target?.graphNodeIds?.length
                    ? conversation.graph.map(node =>
                          target.graphNodeIds?.includes(node.id) ? { ...node, status: 'verified' as const } : node
                      )
                    : conversation.graph,
            }));

            schedule(conversationId, () => {
                patch(conversationId, conversation => ({
                    ...conversation,
                    messages: [
                        ...conversation.messages,
                        {
                            id: followUpId,
                            role: 'agent',
                            type: 'text',
                            content:
                                '### 陈述已冻结\n\n已记录签字确认：陈述与支撑定义在后续证明中保持固定。\n\n下一步进入 **DAG 并行验证**：把主命题拆成 4 个中间命题，各分支独立交给 Lean 检查，通过后逐层组合，最后由内核终审。',
                            status: 'running',
                            agentId: conversation.agentId,
                            modelId: conversation.modelId,
                            createdAt: now(),
                        },
                    ],
                }));
            }, 500);

            schedule(conversationId, () => {
                patch(conversationId, conversation => ({
                    ...conversation,
                    status: 'done',
                    progress: 100,
                    updatedAt: now(),
                    finishedAt: now(),
                    messages: [
                        ...conversation.messages.map(message =>
                            message.id === followUpId ? { ...message, status: 'done' as const } : message
                        ),
                    ],
                }));
                markDoneIfBackground(conversationId);
            }, 2800);
        },
        [active, markDoneIfBackground, patch, schedule]
    );

    const handleRejectCheckpoint = useCallback(
        (messageId: string) => {
            if (!active) return;
            patch(active.id, conversation => ({
                ...conversation,
                status: 'active',
                progress: 34,
                runStartedAt: now(),
                messages: [
                    ...conversation.messages.map(message =>
                        message.id === messageId ? { ...message, status: 'done' as const } : message
                    ),
                    {
                        id: uid('m'),
                        role: 'agent' as const,
                        type: 'text' as const,
                        content:
                            '### 已驳回，返回定理形式化环节\n\n收到驳回意见：陈述中的量词依赖需要在像集上限定。我会重新生成陈述，并再次进入语义审查检查点。',
                        status: 'done' as const,
                        agentId: conversation.agentId,
                        modelId: conversation.modelId,
                        createdAt: now(),
                    },
                ],
            }));
        },
        [active, patch]
    );

    const handleRegenerate = useCallback(() => {
        if (!active) return;
        const conversationId = active.id;
        stopTimers(conversationId);
        const agentId = active.agentId;
        const modelId = active.modelId;
        let lastUserIndex = -1;
        active.messages.forEach((message, index) => {
            if (message.role === 'user') lastUserIndex = index;
        });
        patch(conversationId, conversation => ({
            ...conversation,
            status: 'active',
            progress: 8,
            messages: lastUserIndex >= 0 ? conversation.messages.slice(0, lastUserIndex + 1) : conversation.messages,
        }));
        runAgent(conversationId, agentId, modelId);
    }, [active, patch, runAgent, stopTimers]);

    /* 失败重试：保留已有消息与产物，只把状态推回运行态。 */
    const handleRetry = useCallback(() => {
        if (!active) return;
        const conversationId = active.id;
        stopTimers(conversationId);
        const { agentId, modelId } = active;
        patch(conversationId, conversation => ({
            ...conversation,
            status: 'active',
            progress: 24,
            runStartedAt: now(),
            updatedAt: now(),
            finishedAt: undefined,
            failure: undefined,
        }));
        runAgent(conversationId, agentId, modelId);
    }, [active, patch, runAgent, stopTimers]);

    /* 部分完成：把未闭合项显式交回给 Agent，已闭合的节点不重跑。 */
    const handleContinue = useCallback(() => {
        if (!active) return;
        const conversationId = active.id;
        stopTimers(conversationId);
        const pending = active.outcome?.pending ?? [];
        const userMessage: Message = {
            id: uid('m'),
            role: 'user',
            type: 'text',
            status: 'done',
            createdAt: now(),
            content: pending.length
                ? `继续未闭合的环节：${pending.join('；')}。已完成的节点不要重跑。`
                : '继续未闭合的环节，已完成的节点不要重跑。',
        };
        patch(conversationId, conversation => ({
            ...conversation,
            status: 'active',
            progress: Math.max(40, conversation.progress ?? 0),
            runStartedAt: now(),
            updatedAt: now(),
            outcome: undefined,
            messages: [...conversation.messages, userMessage],
        }));
        runAgent(conversationId, active.agentId, active.modelId);
    }, [active, patch, runAgent, stopTimers]);

    return (
        <UIProviders themeId="light">
            <div className={styles.app}>
                <Sidebar
                    plan={plan}
                    conversations={conversations}
                    activeId={activeId}
                    unreadDoneIds={unreadDoneIds}
                    collapsed={sidebarCollapsed}
                    onToggleCollapse={() => setSidebarCollapsed(value => !value)}
                    onNewChat={handleNewChat}
                    onSelect={handleSelect}
                    onRename={handleRename}
                    onDelete={handleDelete}
                    onViewAll={() => setHistoryOpen(true)}
                    historyOpen={historyOpen}
                    resizeHandleProps={panelLayout.sidebar.handleProps}
                />

                <main className={styles.main}>
                    {historyOpen ? (
                        <ConversationHistory
                            conversations={conversations}
                            plan={plan}
                            onBack={handleCloseHistory}
                            onOpen={handleSelect}
                            onRename={handleRename}
                            onDelete={handleDelete}
                            onPlanChange={handlePlanChange}
                        />
                    ) : active ? (
                        <ChatView
                            conversation={active}
                            highlightedMessageId={highlightedMessageId}
                            onRename={title => handleRename(active.id, title)}
                            onSend={handleSend}
                            onStop={handleStop}
                            onModelChange={modelId =>
                                patch(active.id, conversation => ({ ...conversation, modelId }))
                            }
                            onCite={handleCite}
                            onJumpNode={handleJumpNode}
                            onSignCheckpoint={handleSignCheckpoint}
                            onRejectCheckpoint={handleRejectCheckpoint}
                            onRegenerate={handleRegenerate}
                            onRetry={handleRetry}
                            onContinue={handleContinue}
                            onPreviewFile={handlePreviewFile}
                            draftText={chatDraft}
                            onDraftChange={setChatDraft}
                            draftFocusToken={chatFocusToken}
                        />
                    ) : (
                        <Home
                            agentId={homeSetup.agentId}
                            modelId={homeSetup.modelId}
                            running={false}
                            plan={plan}
                            onPlanChange={handlePlanChange}
                            onAgentChange={agentId =>
                                setHomeSetup(current => ({
                                    ...current,
                                    agentId,
                                    modelId: DEFAULT_MODEL_BY_AGENT[agentId],
                                }))
                            }
                            onOpenCase={handleOpenCase}
                            onModelChange={modelId => setHomeSetup(current => ({ ...current, modelId }))}
                            onSend={handleSend}
                            onStop={() => undefined}
                        />
                    )}
                </main>

                {showWorkspace && active ? (
                    <Workspace
                        conversation={active}
                        tab={workspaceTab}
                        onTabChange={setWorkspaceTab}
                        selectedNodeId={selectedNodeId}
                        onSelectNode={setSelectedNodeId}
                        onJumpToMessage={jumpToMessage}
                        onCiteOpen={handleCite}
                        highlightedCitationId={highlightedCitationId}
                        onQuoteNode={handleQuoteNode}
                        onNodeFeedback={handleNodeFeedback}
                        previewFile={previewFile}
                        onPreviewFileChange={setPreviewFile}
                        resizeHandleProps={panelLayout.workspace.handleProps}
                    />
                ) : null}

                {/* 右栏开关：位置固定在页面右上角，与右栏是否展开无关（见 App.module.css）。 */}
                {workspaceAvailable && !historyOpen ? (
                    <div className={styles.workspaceToggle}>
                        <Button
                            variant="ghost"
                            size="sm"
                            shape="circle"
                            aria-label={workspaceOpen ? '收起工作空间' : '展开工作空间'}
                            aria-pressed={workspaceOpen}
                            onClick={() => setWorkspaceOpen(value => !value)}
                            icon={<PanelRightIcon size={16} strokeWidth={1} aria-hidden="true" />}
                        />
                    </div>
                ) : null}
            </div>
        </UIProviders>
    );
}
