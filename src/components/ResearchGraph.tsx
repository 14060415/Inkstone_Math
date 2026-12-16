import { useEffect, useMemo, useRef, useState } from 'react';
import { Button, Empty, Input, Tooltip } from '@inkstone/ui';
import {
    Maximize2Icon,
    Minimize2Icon,
    RotateCcwIcon,
    ZoomInIcon,
    ZoomOutIcon,
} from '@inkstone/icons';
import type { Conversation, GraphNode, GraphNodeStatus } from '../data/types';
import { renderMarkdown } from '../lib/markdown';
import { NodeStatusTag } from './StatusTag';
import styles from './ResearchGraph.module.css';

const NODE_LABEL: Record<GraphNode['type'], string> = {
    main_theorem: '主定理',
    lemma: '引理',
    sub_problem: '子问题',
    failed_attempt: '失败尝试',
};

/* 画布尺寸：自上而下、同级分支横向平铺展开（父节点居中于子分支上方，连线从父底中线分叉落到各子顶中线）。 */
const CARD_WIDTH = 188;
const CARD_HEIGHT = 80;
const COL_GAP = 16;
const ROW_GAP = 36;
const STAGE_PADDING = 16;

interface Placement {
    readonly x: number;
    readonly y: number;
}

/**
 * 卡片坐标：自上而下、同级分支横向展开（tidy tree）。
 * 每个叶子占一个横向槽位，父节点水平居中于其所有子分支之上；支持多根节点横向并排。
 */
function layoutGraph(graph: readonly GraphNode[]): {
    readonly placement: ReadonlyMap<string, Placement>;
    readonly width: number;
    readonly height: number;
} {
    const childrenOf = new Map<string | null, GraphNode[]>();
    graph.forEach(node => {
        const list = childrenOf.get(node.parentId) ?? [];
        list.push(node);
        childrenOf.set(node.parentId, list);
    });

    const placement = new Map<string, Placement>();
    let leafCol = 0;
    let maxDepth = 0;

    const place = (node: GraphNode, depth: number): number => {
        if (depth > maxDepth) maxDepth = depth;
        const kids = childrenOf.get(node.id) ?? [];
        const y = STAGE_PADDING + depth * (CARD_HEIGHT + ROW_GAP);
        if (!kids.length) {
            const x = STAGE_PADDING + leafCol * (CARD_WIDTH + COL_GAP);
            leafCol += 1;
            placement.set(node.id, { x, y });
            return x;
        }
        const childXs = kids.map(kid => place(kid, depth + 1));
        const x = (childXs[0] + childXs[childXs.length - 1]) / 2;
        placement.set(node.id, { x, y });
        return x;
    };

    (childrenOf.get(null) ?? []).forEach(root => place(root, 0));

    const totalCols = Math.max(1, leafCol);
    const width = totalCols * CARD_WIDTH + (totalCols - 1) * COL_GAP + STAGE_PADDING * 2;
    const height = (maxDepth + 1) * CARD_HEIGHT + maxDepth * ROW_GAP + STAGE_PADDING * 2;
    return { placement, width, height };
}

const BODY_PREVIEW_LIMIT = 420;

/** 兼容 CoForest 公开投影中常见的 \(...\) 与 \[...\] 定界符，统一交给 Markdown/MathML 渲染。 */
function normalizeMathDelimiters(text: string): string {
    return text
        .replace(/\\\[([\s\S]+?)\\\]/g, (_match, tex: string) => `\n\n$$${tex.trim()}$$\n\n`)
        .replace(/\\\(([\s\S]+?)\\\)/g, (_match, tex: string) => `$${tex.trim()}$`);
}

function effectiveStatus(status: GraphNodeStatus, isCoForest: boolean): GraphNodeStatus {
    if (!isCoForest) return status;
    if (status === 'verified') return 'resolved';
    if (status === 'waiting_confirm') return 'partial';
    if (status === 'pending') return 'open';
    if (status === 'failed') return 'abandoned';
    return status;
}

/** 卡片的三种读法：被否决/放弃的分支、用户续推出来的分支、其余已展开的结论。 */
function cardState(node: GraphNode, isCoForest: boolean): 'rejected' | 'continuation' | 'normal' {
    const status = effectiveStatus(node.status, isCoForest);
    if (node.type === 'failed_attempt' || status === 'failed' || status === 'abandoned') return 'rejected';
    if (node.request) return 'continuation';
    return 'normal';
}

function NodeId({ node }: { readonly node: GraphNode }): React.JSX.Element {
    return <span className={styles.nodeId}>{node.id.toUpperCase()}</span>;
}

const MIN_SCALE = 0.4;
const MAX_SCALE = 2;
const SCALE_STEP = 0.15;

function clampScale(value: number): number {
    return Math.min(MAX_SCALE, Math.max(MIN_SCALE, Number(value.toFixed(2))));
}

function GraphCanvas({
    graph,
    isCoForest,
    selectedId,
    onSelect,
}: {
    readonly graph: readonly GraphNode[];
    readonly isCoForest: boolean;
    readonly selectedId: string | null;
    readonly onSelect: (node: GraphNode) => void;
}): React.JSX.Element {
    const { placement, width, height } = useMemo(() => layoutGraph(graph), [graph]);
    const [scale, setScale] = useState(1);
    const [offset, setOffset] = useState({ x: 0, y: 0 });
    const [dragging, setDragging] = useState(false);
    const dragRef = useRef<{
        pointerId: number;
        startX: number;
        startY: number;
        originX: number;
        originY: number;
        moved: boolean;
    } | null>(null);

    const edges = graph.flatMap(node => {
        if (!node.parentId) return [];
        const from = placement.get(node.parentId);
        const to = placement.get(node.id);
        if (!from || !to) return [];
        /* 自上而下三段折线：父卡片底部中点竖直下探至层间中线 → 横向分叉到子卡片顶部中点 → 竖直落入子卡片顶部。 */
        const x1 = from.x + CARD_WIDTH / 2;
        const y1 = from.y + CARD_HEIGHT;
        const x2 = to.x + CARD_WIDTH / 2;
        const y2 = to.y;
        const midY = y1 + (y2 - y1) / 2;
        return [
            {
                id: `${node.parentId}-${node.id}`,
                rejected: cardState(node, isCoForest) === 'rejected',
                x1,
                y1,
                x2,
                y2,
                midY,
            },
        ];
    });

    const zoomBy = (delta: number): void => {
        setScale(current => clampScale(current + delta));
    };

    const resetView = (): void => {
        setScale(1);
        setOffset({ x: 0, y: 0 });
    };

    const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>): void => {
        if (event.button !== 0) return;
        const target = event.target as HTMLElement;
        if (target.closest('[data-canvas-controls="true"]')) return;
        dragRef.current = {
            pointerId: event.pointerId,
            startX: event.clientX,
            startY: event.clientY,
            originX: offset.x,
            originY: offset.y,
            moved: false,
        };
    };

    const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>): void => {
        const drag = dragRef.current;
        if (!drag || drag.pointerId !== event.pointerId) return;
        const dx = event.clientX - drag.startX;
        const dy = event.clientY - drag.startY;
        if (!drag.moved && Math.hypot(dx, dy) > 4) {
            drag.moved = true;
            setDragging(true);
            event.currentTarget.setPointerCapture(event.pointerId);
        }
        if (drag.moved) {
            setOffset({ x: drag.originX + dx, y: drag.originY + dy });
        }
    };

    const handlePointerEnd = (event: React.PointerEvent<HTMLDivElement>): void => {
        const drag = dragRef.current;
        if (!drag || drag.pointerId !== event.pointerId) return;
        if (drag.moved && event.currentTarget.hasPointerCapture(event.pointerId)) {
            event.currentTarget.releasePointerCapture(event.pointerId);
        }
        setDragging(false);
        const wasMoved = drag.moved;
        dragRef.current = null;
        if (wasMoved) {
            event.preventDefault();
        }
    };

    const handleWheel = (event: React.WheelEvent<HTMLDivElement>): void => {
        if (event.ctrlKey || event.metaKey) {
            event.preventDefault();
            zoomBy(event.deltaY < 0 ? 0.1 : -0.1);
            return;
        }
        // 滚轮直接平移画布，避免深层复杂树被裁切在视口外
        setOffset(current => ({
            x: current.x - event.deltaX,
            y: current.y - event.deltaY,
        }));
    };

    const isDefaultView = scale === 1 && offset.x === 0 && offset.y === 0;

    return (
        <div
            className={styles.canvas}
            data-dragging={dragging}
            tabIndex={0}
            aria-label="研究图谱画布，支持拖拽移动、滚轮浏览与缩放"
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerEnd}
            onPointerCancel={handlePointerEnd}
            onWheel={handleWheel}
        >
            <div
                className={styles.viewportLayer}
                style={{ transform: `translate(${offset.x}px, ${offset.y}px) scale(${scale})` }}
            >
                <div className={styles.stage} style={{ width, height }}>
                    {/* 连线用三段正交细条拼成自上而下的树形分叉线，避免引入内联 SVG。 */}
                    {edges.map(edge => (
                        <span key={edge.id} aria-hidden="true">
                            <span
                                className={styles.connectorV}
                                data-rejected={edge.rejected}
                                style={{ left: edge.x1, top: edge.y1, height: edge.midY - edge.y1 }}
                            />
                            <span
                                className={styles.connectorH}
                                data-rejected={edge.rejected}
                                style={{
                                    left: Math.min(edge.x1, edge.x2),
                                    top: edge.midY,
                                    width: Math.abs(edge.x2 - edge.x1),
                                }}
                            />
                            <span
                                className={styles.connectorV}
                                data-rejected={edge.rejected}
                                style={{ left: edge.x2, top: edge.midY, height: edge.y2 - edge.midY }}
                            />
                        </span>
                    ))}
                    {graph.map(node => {
                        const spot = placement.get(node.id);
                        if (!spot) return null;
                        const state = cardState(node, isCoForest);
                        const status = effectiveStatus(node.status, isCoForest);
                        return (
                            <Button
                                key={node.id}
                                variant="ghost"
                                className={styles.card}
                                data-state={state}
                                data-selected={node.id === selectedId}
                                style={{ left: spot.x, top: spot.y, width: CARD_WIDTH, height: CARD_HEIGHT }}
                                title={
                                    state === 'continuation'
                                        ? `${node.summary} · 用户续推的分支`
                                        : node.summary
                                }
                                aria-pressed={node.id === selectedId}
                                onClick={() => onSelect(node)}
                            >
                                <span className={styles.cardHead}>
                                    <NodeId node={node} />
                                    {isCoForest || status !== 'pending' ? <NodeStatusTag status={status} /> : null}
                                </span>
                                <span className={styles.cardLabel}>{node.summary}</span>
                            </Button>
                        );
                    })}
                </div>
            </div>

            <div className={styles.canvasControls} data-canvas-controls="true" aria-label="画布缩放与复位">
                <Button
                    variant="ghost"
                    size="xs"
                    shape="circle"
                    disabled={scale <= MIN_SCALE}
                    aria-label="缩小画布"
                    title="缩小 (Ctrl + 滚轮)"
                    icon={<ZoomOutIcon size={14} aria-hidden="true" />}
                    onClick={() => zoomBy(-SCALE_STEP)}
                />
                <Button
                    variant="ghost"
                    size="xs"
                    className={styles.zoomValue}
                    aria-label={`当前缩放 ${Math.round(scale * 100)}%，点击重置为 100%`}
                    title="点击重置视图"
                    onClick={resetView}
                >
                    {Math.round(scale * 100)}%
                </Button>
                <Button
                    variant="ghost"
                    size="xs"
                    shape="circle"
                    disabled={scale >= MAX_SCALE}
                    aria-label="放大画布"
                    title="放大 (Ctrl + 滚轮)"
                    icon={<ZoomInIcon size={14} aria-hidden="true" />}
                    onClick={() => zoomBy(SCALE_STEP)}
                />
                <Button
                    variant="ghost"
                    size="xs"
                    shape="circle"
                    disabled={isDefaultView}
                    aria-label="重置画布位置与缩放"
                    title="重置视图"
                    icon={<RotateCcwIcon size={14} aria-hidden="true" />}
                    onClick={resetView}
                />
            </div>
        </div>
    );
}

function NodeDetail({
    node,
    parent,
    dependencies,
    isCoForest,
    readOnly = false,
    running = false,
    onSelect,
    onJumpToMessage,
    onQuoteNode,
    onFeedback,
}: {
    readonly node: GraphNode;
    readonly parent: GraphNode | null;
    readonly dependencies: readonly GraphNode[];
    readonly isCoForest: boolean;
    readonly readOnly?: boolean;
    readonly running?: boolean;
    readonly onSelect: (node: GraphNode) => void;
    readonly onJumpToMessage: (messageId: string) => void;
    readonly onQuoteNode?: (node: GraphNode) => void;
    readonly onFeedback: (nodeId: string, feedback: string) => void;
}): React.JSX.Element {
    const [composing, setComposing] = useState(false);
    const [issue, setIssue] = useState('');
    const [condition, setCondition] = useState('');
    const [bodyExpanded, setBodyExpanded] = useState(false);
    const formRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        setBodyExpanded(false);
    }, [node.id]);

    const start = (): void => {
        setComposing(true);
        setIssue('');
        setCondition('');
        /* 详情比画布长，表单展开后可能落在视野外：下一帧再滚，等它真正挂上 DOM。 */
        window.requestAnimationFrame(() => formRef.current?.scrollIntoView({ block: 'nearest' }));
    };

    const submit = (): void => {
        const parts = [
            issue.trim() ? `疑问：${issue.trim()}` : '',
            condition.trim() ? `补充条件：${condition.trim()}` : '',
        ].filter(Boolean);
        if (!parts.length) return;
        onFeedback(node.id, parts.join('；'));
        setComposing(false);
        setIssue('');
        setCondition('');
    };

    const status = effectiveStatus(node.status, isCoForest);
    const rawBody = node.body ?? node.statement ?? node.summary;
    const isLongBody = rawBody.length > BODY_PREVIEW_LIMIT;
    const displayBody =
        isLongBody && !bodyExpanded ? `${rawBody.slice(0, BODY_PREVIEW_LIMIT).trimEnd()}…` : rawBody;
    const bodyHtml = useMemo(() => renderMarkdown(normalizeMathDelimiters(displayBody)), [displayBody]);

    return (
        <div className={styles.detail}>
            <div className={styles.detailMeta}>
                <NodeId node={node} />
                <span className={styles.nodeRole}>{NODE_LABEL[node.type]}</span>
                <NodeStatusTag status={status} />
                {isCoForest && node.inherited ? (
                    <span className={styles.inheritedBadge}>继承记忆</span>
                ) : null}
                {parent ? (
                    <Button variant="link" size="xs" className={styles.metaLink} onClick={() => onSelect(parent)}>
                        原节点 {parent.id.toUpperCase()}
                    </Button>
                ) : null}
            </div>

            <h3 className={styles.detailTitle}>{node.summary}</h3>

            {node.request ? (
                <div className={styles.request}>
                    <b>我的疑问</b>
                    <p>{node.request.issue || '未填写'}</p>
                    <b>补充条件</b>
                    <p>{node.request.condition || '未填写'}</p>
                </div>
            ) : null}

            {node.request ? (
                <div className={styles.response}>
                    <b>{node.responseLabel ?? '续推回答'}</b>
                    <div className={`md ${styles.detailBody}`} dangerouslySetInnerHTML={{ __html: bodyHtml }} />
                    {isLongBody ? (
                        <Button
                            variant="link"
                            size="xs"
                            className={styles.expandToggle}
                            onClick={() => setBodyExpanded(current => !current)}
                        >
                            {bodyExpanded ? '收起全文' : '展开全文'}
                        </Button>
                    ) : null}
                </div>
            ) : (
                <>
                    <div className={`md ${styles.detailBody}`} dangerouslySetInnerHTML={{ __html: bodyHtml }} />
                    {isLongBody ? (
                        <Button
                            variant="link"
                            size="xs"
                            className={styles.expandToggle}
                            onClick={() => setBodyExpanded(current => !current)}
                        >
                            {bodyExpanded ? '收起全文' : '展开全文'}
                        </Button>
                    ) : null}
                </>
            )}

            {node.formula ? (
                <div
                    className={`md ${styles.formula}`}
                    /* 公式复用正文的块级渲染：$$…$$ 与对话里的公式走同一条 TeX → MathML 路径。 */
                    dangerouslySetInnerHTML={{ __html: renderMarkdown(`$$${node.formula}$$`) }}
                />
            ) : null}

            {node.why ? (
                <div
                    className={styles.callout}
                    data-tone={status === 'failed' || status === 'abandoned' ? 'warning' : 'neutral'}
                >
                    <b>{node.request ? '验证范围' : '审查说明'}</b>
                    <p>{node.why}</p>
                </div>
            ) : null}

            {dependencies.length ? (
                <div className={styles.deps}>
                    <span className={styles.depsLabel}>依赖</span>
                    {dependencies.map(dep => (
                        <Button key={dep.id} variant="secondary" size="xs" onClick={() => onSelect(dep)}>
                            {dep.id.toUpperCase()}
                        </Button>
                    ))}
                </div>
            ) : null}

            {node.feedback ? (
                <p className={styles.feedbackNote}>
                    <b>人工记录</b>
                    {node.feedback}
                </p>
            ) : null}

            {readOnly ? (
                node.messageId ? (
                    <div className={styles.detailActions}>
                        <Button variant="link" size="sm" onClick={() => onJumpToMessage(node.messageId ?? '')}>
                            定位到对话
                        </Button>
                    </div>
                ) : null
            ) : isCoForest ? (
                <div className={styles.detailActions}>
                    {running ? (
                        <Tooltip title="当前任务执行中，请待本轮结束后发起反馈" placement="top">
                            <span>
                                <Button variant="secondary" size="sm" disabled>
                                    引用此节点发起反馈
                                </Button>
                            </span>
                        </Tooltip>
                    ) : (
                        <Button variant="secondary" size="sm" onClick={() => onQuoteNode?.(node)}>
                            引用此节点发起反馈
                        </Button>
                    )}
                    {node.messageId ? (
                        <Button variant="link" size="sm" onClick={() => onJumpToMessage(node.messageId ?? '')}>
                            定位到对话
                        </Button>
                    ) : null}
                </div>
            ) : composing ? (
                /* 续推表单对齐 artifact 的 research-scope：先说清「从哪个节点继承什么」，
                   再把原节点论证收进二层折叠，最后才是两个输入框。 */
                <div className={styles.research} ref={formRef}>
                    <p className={styles.scope}>
                        从 {node.id.toUpperCase()} 继续 · 继承上游假设与引理
                    </p>
                    <details className={styles.origin}>
                        <summary>查看原节点论证</summary>
                        <p>{rawBody}</p>
                        {node.formula ? <p className={styles.originFormula}>{node.formula}</p> : null}
                    </details>
                    <label className={styles.field}>
                        你觉得哪里有问题？
                        <Input.TextArea
                            autoSize={{ minRows: 2, maxRows: 4 }}
                            maxLength={500}
                            placeholder="例如：这一步可以直接约分吗？"
                            value={issue}
                            onChange={event => setIssue(event.target.value)}
                        />
                    </label>
                    <label className={styles.field}>
                        要补充什么条件？
                        <Input.TextArea
                            autoSize={{ minRows: 2, maxRows: 4 }}
                            maxLength={500}
                            placeholder="可补充一个假设，或指定分情况验证"
                            value={condition}
                            onChange={event => setCondition(event.target.value)}
                        />
                    </label>
                    <div className={styles.formActions}>
                        <Button variant="ghost" size="sm" onClick={() => setComposing(false)}>
                            取消
                        </Button>
                        <Button
                            variant="primary"
                            size="sm"
                            disabled={!issue.trim() && !condition.trim()}
                            onClick={submit}
                        >
                            提交并继续推导
                        </Button>
                    </div>
                </div>
            ) : (
                <div className={styles.detailActions}>
                    <Button variant="primary" size="sm" onClick={start}>
                        从此节点继续
                    </Button>
                    {node.messageId ? (
                        <Button variant="link" size="sm" onClick={() => onJumpToMessage(node.messageId ?? '')}>
                            定位到对话
                        </Button>
                    ) : null}
                </div>
            )}
        </div>
    );
}

export interface ResearchGraphProps {
    readonly conversation: Conversation;
    readonly selectedNodeId: string | null;
    readonly onSelectNode: (nodeId: string) => void;
    readonly onJumpToMessage: (messageId: string) => void;
    readonly onQuoteNode?: (node: GraphNode) => void;
    readonly onNodeFeedback: (nodeId: string, feedback: string) => void;
}

/**
 * 研究图谱面板：画布 / 问题树两种读法共用同一份节点详情。
 *
 * - 画布：卡片 + 连线，给「这张图长什么样」；否决分支与续推分支各有一套视觉。
 * - 问题树：可折叠列表，给「一共几条路、谁挂在谁下面」。
 * - 详情：节点结论、公式、审查说明、依赖跳转，以及从该节点续推的入口。
 */
export function ResearchGraph({
    conversation,
    selectedNodeId,
    onSelectNode,
    onJumpToMessage,
    onQuoteNode,
    onNodeFeedback,
}: ResearchGraphProps): React.JSX.Element {
    const [fullscreen, setFullscreen] = useState(false);
    const detailRef = useRef<HTMLDivElement>(null);
    const isCoForest = conversation.agentId === 'co-forest';
    const readOnlyDetail = conversation.agentId === 'sage-turing';

    useEffect(() => {
        if (!fullscreen) return undefined;
        const onKeyDown = (event: KeyboardEvent): void => {
            if (event.key === 'Escape') setFullscreen(false);
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [fullscreen]);

    const graph = conversation.graph;

    if (!graph.length) {
        return (
            <div className={styles.emptyWrap}>
                <Empty description="尚未生成研究图谱" />
            </div>
        );
    }

    const selected = graph.find(node => node.id === selectedNodeId) ?? graph[0];
    const parent = selected.parentId ? graph.find(node => node.id === selected.parentId) ?? null : null;
    const dependencies = selected.deps
        .map(id => graph.find(node => node.id === id))
        .filter((node): node is GraphNode => Boolean(node));

    const select = (node: GraphNode): void => {
        onSelectNode(node.id);
        /* 面板窄，详情在画布下方：点远处卡片时把它带进视野，不然点了没反应。 */
        if (!fullscreen) {
            detailRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
        }
    };

    const handleJump = (messageId: string): void => {
        setFullscreen(false);
        onJumpToMessage(messageId);
    };

    const handleQuote = (node: GraphNode): void => {
        setFullscreen(false);
        onQuoteNode?.(node);
    };

    const statusSummary = isCoForest
        ? [
              {
                  key: 'verified' as const,
                  label: '已解决',
                  count: graph.filter(n => effectiveStatus(n.status, true) === 'resolved').length,
              },
              {
                  key: 'waiting_confirm' as const,
                  label: '部分进展',
                  count: graph.filter(n => effectiveStatus(n.status, true) === 'partial').length,
              },
              {
                  key: 'pending' as const,
                  label: '开放',
                  count: graph.filter(n => effectiveStatus(n.status, true) === 'open').length,
              },
              {
                  key: 'failed' as const,
                  label: '已放弃',
                  count: graph.filter(n => effectiveStatus(n.status, true) === 'abandoned').length,
              },
          ].filter(item => item.count > 0)
        : [
              { key: 'verified' as const, label: '已验证', count: graph.filter(n => n.status === 'verified').length },
              { key: 'waiting_confirm' as const, label: '待确认', count: graph.filter(n => n.status === 'waiting_confirm').length },
              { key: 'pending' as const, label: '待探索', count: graph.filter(n => n.status === 'pending').length },
              { key: 'failed' as const, label: '否决', count: graph.filter(n => n.status === 'failed').length },
          ].filter(item => item.count > 0);

    const toolbar = (
        <div className={styles.toolbar}>
            <div className={styles.toolbarMeta}>
                <span className={styles.count}>画布 · {graph.length} 个节点</span>
                <span className={styles.statusCounts} aria-label="节点状态分布">
                    {statusSummary.map(item => (
                        <span key={item.key} className={styles.statusChip}>
                            <span className={styles.statusDot} data-tone={item.key} aria-hidden="true" />
                            {item.label} {item.count}
                        </span>
                    ))}
                </span>
            </div>
            <div className={styles.toolbarRight}>
                <Button
                    variant="ghost"
                    size="xs"
                    shape="circle"
                    aria-label={fullscreen ? '退出画布全屏' : '全屏查看画布'}
                    title={fullscreen ? '退出全屏 (Esc)' : '全屏查看画布'}
                    icon={
                        fullscreen ? (
                            <Minimize2Icon size={14} aria-hidden="true" />
                        ) : (
                            <Maximize2Icon size={14} aria-hidden="true" />
                        )
                    }
                    onClick={() => setFullscreen(current => !current)}
                />
            </div>
        </div>
    );

    const graphBody = (
        <>
            <GraphCanvas graph={graph} isCoForest={isCoForest} selectedId={selected.id} onSelect={select} />
            {isCoForest ? (
                <p className={styles.forestNote}>
                    连线表示问题分解或前置关系；全局记忆可跨分支复用。节点状态来自系统记录，不等于独立数学认证。
                </p>
            ) : null}
        </>
    );

    const detailNode = (
        <div ref={detailRef} className={fullscreen ? styles.fullscreenDetail : undefined}>
            <NodeDetail
                node={selected}
                parent={parent}
                dependencies={dependencies}
                isCoForest={isCoForest}
                readOnly={readOnlyDetail}
                running={conversation.status === 'active'}
                onSelect={select}
                onJumpToMessage={handleJump}
                onQuoteNode={handleQuote}
                onFeedback={onNodeFeedback}
            />
        </div>
    );

    if (fullscreen) {
        return (
            <div
                className={styles.fullscreenOverlay}
                role="dialog"
                aria-modal="true"
                aria-label="研究图谱全屏画布"
            >
                <div className={styles.fullscreenHeader}>
                    <h2 className={styles.fullscreenTitle}>研究图谱 · {conversation.title}</h2>
                    {toolbar}
                </div>
                <div className={styles.fullscreenBody}>
                    <div className={styles.fullscreenCanvas}>{graphBody}</div>
                    {detailNode}
                </div>
            </div>
        );
    }

    return (
        <div className={styles.pane}>
            {toolbar}
            {graphBody}
            {detailNode}
        </div>
    );
}
