/** 原型数据模型：字段对齐 PRD §7，后端接入时按同一形状替换数据源即可。 */

export type AgentId = 'verymath' | 'co-forest' | 'sage-turing';

export type ConversationStatus =
    /** 已提交、等待算力资源（资源繁忙）：还没有任何消息产出。 */
    | 'queued'
    /** 墨点余额不足，暂无法启动或继续执行。 */
    | 'insufficient_credits'
    | 'active'
    | 'waiting'
    | 'done'
    /** 主链完成但有环节未闭合：已完成项与未完成项都要能说清楚。 */
    | 'partial'
    /** 单轮执行超过时限自动挂起：已产出中间结果保留，可从断点重试。 */
    | 'timeout'
    | 'failed'
    | 'stopped';

export type MessageStatus = 'pending' | 'running' | 'waiting' | 'done' | 'failed';

export type MessageType = 'text' | 'reasoning' | 'file_output' | 'checkpoint';

/** 对齐 OrbitChat `agent_events` 协议的标准 5 态。 */
export type AgentEventStatus = 'RUNNING' | 'PENDING' | 'COMPLETED' | 'FAILED' | 'TIMEOUT';

/** 多智能体并行执行时的子角色标识（如书生·灵验 GLM-5.3 并行流）。 */
export type ActorRole = 'main' | 'explorer' | 'reviewer' | 'prover';

/** 执行记录里的一步：工具调用或一段思考，对齐 AgentLoop 与 `agent_events` 协议。 */
export interface Activity {
    readonly id: string;
    readonly kind: 'tool' | 'thinking';
    /** 步骤名，如「检索文献」「思考」。 */
    readonly title: string;
    /** 次级说明：工具步是一行摘要，思考步可展开为完整 Markdown。 */
    readonly detail?: string;
    readonly status: 'done' | 'running' | 'failed';
    /** 思考耗时（秒）：展示为「思考 x 秒」。 */
    readonly durationSeconds?: number;
    /** 协议对齐字段：同一 tool_call / tool_result 复用的调用标识。 */
    readonly callId?: string;
    /** 协议对齐字段：事件序号。 */
    readonly seq?: number;
    /** 协议对齐字段：后端原始 5 态。 */
    readonly eventStatus?: AgentEventStatus;
    /** 多智能体并行归属字段：所属并行阶段组、单次执行 ID、角色、标签名与并行重叠说明。 */
    readonly parallelGroupId?: string;
    readonly parallelGroupTitle?: string;
    readonly attemptId?: string;
    readonly actorRole?: ActorRole;
    readonly attemptTabName?: string;
    readonly attemptLabel?: string;
    readonly parallelNote?: string;
}

export type CitationType = 'paper' | 'theorem_library' | 'lemma' | 'link';

export type GraphNodeType =
    | 'main_theorem'
    | 'lemma'
    | 'sub_problem'
    | 'failed_attempt';

export type GraphNodeStatus =
    | 'verified'
    | 'pending'
    | 'waiting_confirm'
    | 'failed'
    | 'resolved'
    | 'partial'
    | 'open'
    | 'abandoned';

export type FileCategory = 'upload' | 'output' | 'citation';

/** 引用条目：向 OrbitChat `links` / `refs` 极简协议对齐（核心为 index / title / source / url）。 */
export interface Citation {
    readonly id: string;
    readonly index?: number;
    readonly title: string;
    readonly source: string;
    readonly url?: string;
    readonly type?: CitationType;
    readonly ref?: string;
    readonly nodeId?: string;
}

/**
 * 预览形态：决定工作空间怎么渲染这份产物。
 * - 正文类：Markdown 走排版，CSV 走表格；
 * - 代码类：Lean 4 / JSON / LP / Python / LaTeX 走等宽块（带行号与关键字高亮）；
 * - 图像：给占位说明。
 */
export type PreviewKind =
    | 'markdown'
    | 'lean'
    | 'json'
    | 'csv'
    | 'lp'
    | 'python'
    | 'latex'
    | 'image'
    | 'pdf';

export interface WorkspaceFile {
    readonly id: string;
    readonly category: FileCategory;
    /** 文件名，输出产物支持带 `/` 路径（如 `proof/main-proof.md`），与 `artifacts.name` 对齐。 */
    readonly name: string;
    readonly format: string;
    /** 协议推荐传字节数 `number`（兼容原型阶段人类可读字符串）。 */
    readonly size: string | number;
    readonly source: 'user' | 'agent';
    readonly agentId?: AgentId;
    readonly nodeId?: string;
    readonly createdAt: string;
    /** 协议对齐字段：对应 `artifacts.taskId` / `artifactId` / `mediaType`。 */
    readonly taskId?: string;
    readonly artifactId?: string;
    readonly mediaType?: string;
    /** 预览形态：缺省时按扩展名或 mediaType 推断，见 `lib/preview.ts`。 */
    readonly previewKind?: PreviewKind;
    /** 原型用一段文本代表真实产物内容，预览面板直接读它。 */
    readonly excerpt?: string;
    /** 本地上传的 Blob URL 或静态示意资产路径，用于图片与 PDF 真实内嵌预览。 */
    readonly previewUrl?: string;
}

/** 用户在某个节点上提的疑问与补充条件：续推分支的输入，也留在节点详情里可回溯。 */
export interface NodeRequest {
    readonly issue: string;
    readonly condition: string;
}

export interface GraphNode {
    readonly id: string;
    readonly parentId: string | null;
    readonly type: GraphNodeType;
    readonly summary: string;
    readonly status: GraphNodeStatus;
    readonly deps: readonly string[];
    readonly messageId?: string;
    readonly feedback?: string;
    /** 节点结论正文：详情面板里展开讲「这一步到底做了什么」，摘要放不下的部分写这里。 */
    readonly body?: string;
    /** CoForest 公开投影的完整题面文本（兼容原型 body 字段）。 */
    readonly statement?: string;
    /** CoForest 跨轮/跨问题继承的研究记忆标记。 */
    readonly inherited?: boolean;
    /** 结论式公式（TeX）：详情里单独成块，与正文分开读。 */
    readonly formula?: string;
    /** 审查说明 / 验证范围：这条结论能信到什么程度、边界在哪。 */
    readonly why?: string;
    /** 该节点由用户续推产生时，记下原疑问与补充条件。 */
    readonly request?: NodeRequest;
    /** 续推回答的标签，缺省「续推回答」。 */
    readonly responseLabel?: string;
}


export interface CheckpointItem {
    readonly id: string;
    readonly label: string;
    readonly detail: string;
    readonly state: 'ok' | 'review';
}

export interface Checkpoint {
    readonly id: string;
    readonly proposition: string;
    readonly leanStatement: string;
    readonly items: readonly CheckpointItem[];
    readonly signed: boolean;
}

export interface Message {
    readonly id: string;
    readonly role: 'user' | 'agent' | 'system';
    readonly type: MessageType;
    readonly content: string;
    readonly status: MessageStatus;
    readonly agentId?: AgentId;
    readonly modelId?: string;
    readonly createdAt: string;
    /** reasoning 消息的执行步骤流：有值时按 AgentLoop 形态渲染，缺省回退为整段 Markdown。 */
    readonly activities?: readonly Activity[];
    /** 多智能体并行过程展示方案：tabs（方案一：顶部横向轻标签）| split（方案二：线框左列表右详情）。 */
    readonly parallelLayout?: 'tabs' | 'split';
    readonly citations?: readonly Citation[];
    readonly attachments?: readonly WorkspaceFile[];
    readonly graphNodeIds?: readonly string[];
    readonly checkpoint?: Checkpoint;
}

export interface Conversation {
    readonly id: string;
    readonly title: string;
    readonly agentId: AgentId;
    readonly modelId: string;
    readonly mode: 'quick' | 'deep';
    readonly status: ConversationStatus;
    /** 墨点不足卡片版本：balance（版本 A：余额不足，附申请提额链接）| limit（版本 B：到达使用限额，请稍后重试）。 */
    readonly creditsVariant?: 'balance' | 'limit';
    readonly createdAt: string;
    readonly updatedAt: string;
    readonly messages: readonly Message[];
    readonly files: readonly WorkspaceFile[];
    readonly graph: readonly GraphNode[];
    readonly progress?: number;
    /** 本轮运行的起始时刻：顶栏据此每秒推算「已运行」时长，仅在 status 为 active 时走动。 */
    readonly runStartedAt?: string;
    /** 本轮结束时刻：完成 / 部分完成 / 失败 / 中止时写入，用来算「用时」。 */
    readonly finishedAt?: string;
    /** 排队信息：status 为 queued 时说明排在第几位、为什么等、能不能取消。 */
    readonly queue?: QueueInfo;
    /** 失败信息：status 为 failed 时说明原因、能否从断点重试。 */
    readonly failure?: FailureInfo;
    /** 部分完成：已完成项与未完成项分开列，避免「完成」和「失败」两分法丢信息。 */
    readonly outcome?: OutcomeInfo;
}

/** 排队态：并发上限、前方任务数、预计等待与是否可取消，对应 PRD「提交与排队」。 */
export interface QueueInfo {
    /** 前方还有几个任务（不含自己）。 */
    readonly position: number;
    /** 当前在跑的任务数 / 并发上限。 */
    readonly running: number;
    readonly limit: number;
    /** 等待原因，例如「并发已满，等待算力资源释放」。 */
    readonly reason: string;
    /** 预计等待秒数：给区间下限，避免呈现成承诺。 */
    readonly etaSeconds: number;
    readonly cancellable: boolean;
}

export interface FailureInfo {
    readonly reason: string;
    readonly detail: string;
    readonly retryable: boolean;
    /** 已经保留下来的东西，决定重试是「从断点继续」还是「从头再来」。 */
    readonly recovery?: string;
}

export interface OutcomeInfo {
    readonly done: readonly string[];
    readonly pending: readonly string[];
    readonly note?: string;
}
