import { useMemo, useState } from 'react';
import { Button, CopyButton } from '@inkstone/ui';
import { RefreshCwIcon, ThumbsDownIcon, ThumbsUpIcon } from '@inkstone/icons';
import { agentOf, modelOf } from '../data/catalog';
import type { AgentId, Message, WorkspaceFile } from '../data/types';
import { renderMarkdown, toPlainText } from '../lib/markdown';
import { AgentIcon } from './AgentIcon';
import { AgentTrace } from './AgentTrace';
import { CheckpointCard } from './CheckpointCard';
import { StreamingMarkdown } from './StreamingMarkdown';
import styles from './MessageCard.module.css';

function timeOf(iso: string): string {
    const date = new Date(iso);
    return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
}

/** 正文里的引用角标与代码复制按钮统一在容器上做事件委托。 */
function useMarkdownHandlers(onCite: (citationId: string) => void, citations: Message['citations']) {
    return {
        onClick: (event: React.MouseEvent<HTMLDivElement>) => {
            const target = event.target as HTMLElement;
            const cite = target.closest<HTMLElement>('[data-cite]');
            if (cite) {
                const index = Number(cite.dataset.cite ?? '0');
                const citation = citations?.[index - 1];
                if (citation) onCite(citation.id);
                return;
            }
            const copy = target.closest<HTMLElement>('.md-copy');
            if (copy) {
                const block = copy.closest('.md-code');
                const code = block?.querySelector('code')?.textContent ?? '';
                void navigator.clipboard?.writeText(code);
                copy.textContent = '已复制';
                window.setTimeout(() => {
                    copy.textContent = '复制';
                }, 1200);
            }
        },
        onKeyDown: (event: React.KeyboardEvent<HTMLDivElement>) => {
            const target = event.target as HTMLElement;
            if ((event.key === 'Enter' || event.key === ' ') && target.classList.contains('md-copy')) {
                event.preventDefault();
                target.click();
            }
        },
    };
}

export interface MessageCardProps {
    readonly message: Message;
    /** 本轮回复的先行思考：折叠面板收进卡片内部，位于 Agent 名称下方、正文上方。 */
    readonly reasoning?: Message;
    readonly highlighted: boolean;
    readonly onCite: (citationId: string) => void;
    readonly onJumpNode: (nodeId: string) => void;
    readonly onSignCheckpoint: () => void;
    readonly onRejectCheckpoint: () => void;
    readonly onRegenerate?: () => void;
    /** 点击用户消息里的附件芯片：直接在右侧工作空间打开预览页。 */
    readonly onPreviewFile?: (file: WorkspaceFile) => void;
    /** 仅思考无正文且本轮无后续输出时，在思考下方展示空输出兜底文案。 */
    readonly showEmptyFallback?: boolean;
    /** 本轮结果状态卡片（已完成 / 部分完成等）：紧跟在模型回复文案下方、操作按钮上方。 */
    readonly statusCard?: React.ReactNode;
}

/** Agent 卡片头：图标 + 名称 + 模型时间，思考过程与正文都排在它下面。 */
function AgentHead({ message }: { readonly message: Message }): React.JSX.Element {
    const agent = agentOf(message.agentId ?? 'verymath');
    const model = modelOf(message.modelId ?? 'default');
    return (
        <header className={styles.agentHead}>
            <span className={styles.agentIcon}>
                <AgentIcon agentId={agent.id} size={16} variant="logo" />
            </span>
            <span className={styles.agentName}>{agent.name}</span>
            <span className={styles.agentMeta}>
                {model.name} · {timeOf(message.createdAt)}
            </span>
        </header>
    );
}

/** 生成中状态行：占住回复左下角与操作按钮栏同一槽位，用文字渐变流光强化进行态。 */
function GeneratingStatus(): React.JSX.Element {
    return (
        <div className={styles.generatingStatus} role="status" aria-live="polite">
            <span className={styles.generatingText}>生成中</span>
        </div>
    );
}

export const EMPTY_OUTPUT_FALLBACK = '本轮暂无输出，可继续追问或重试。';

/** 首字/思考尚未到达前的空窗占位卡片，保持与正式回复一致的头部与左下角流光状态。 */
export function PendingAgentCard({
    agentId,
    modelId,
}: {
    readonly agentId: AgentId;
    readonly modelId: string;
}): React.JSX.Element {
    const agent = agentOf(agentId);
    const model = modelOf(modelId);
    return (
        <article className={styles.agentRow} aria-label={`${agent.name} 正在生成回复`}>
            <header className={styles.agentHead}>
                <span className={styles.agentIcon}>
                    <AgentIcon agentId={agent.id} size={16} variant="logo" />
                </span>
                <span className={styles.agentName}>{agent.name}</span>
                <span className={styles.agentMeta}>{model.name}</span>
            </header>
            <GeneratingStatus />
        </article>
    );
}

export function MessageCard({
    message,
    reasoning,
    highlighted,
    onCite,
    onJumpNode,
    onSignCheckpoint,
    onRejectCheckpoint,
    onRegenerate,
    onPreviewFile,
    showEmptyFallback,
    statusCard,
}: MessageCardProps): React.JSX.Element {
    const html = useMemo(() => renderMarkdown(message.content), [message.content]);
    const handlers = useMarkdownHandlers(onCite, message.citations);
    const [feedback, setFeedback] = useState<'up' | 'down' | null>(null);

    if (message.role === 'user') {
        return (
            <article className={styles.userRow} data-highlight={highlighted} id={`msg-${message.id}`}>
                <div className={styles.userBubble}>
                    <div
                        className={`md ${styles.userText}`}
                        dangerouslySetInnerHTML={{ __html: html }}
                        {...handlers}
                    />
                    {message.attachments?.length ? (
                        <div className={styles.userAttachments}>
                            {message.attachments.map(item => (
                                <Button
                                    key={item.id}
                                    variant="soft"
                                    size="xs"
                                    className={styles.attachmentChip}
                                    onClick={() => onPreviewFile?.(item)}
                                >
                                    {item.name}
                                </Button>
                            ))}
                        </div>
                    ) : null}
                </div>
            </article>
        );
    }

    if (message.type === 'checkpoint' && message.checkpoint) {
        return (
            <article
                className={styles.agentRow}
                data-highlight={highlighted}
                id={`msg-${message.id}`}
                aria-label="人工确认检查点"
            >
                <CheckpointCard
                    checkpoint={message.checkpoint}
                    agentName={agentOf(message.agentId ?? 'sage-turing').name}
                    onSign={onSignCheckpoint}
                    onReject={onRejectCheckpoint}
                />
            </article>
        );
    }

    /* 尚在思考、正文还没开始：同样先给 Agent 名称，思考过程收在名称下方。 */
    if (message.type === 'reasoning') {
        return (
            <article className={styles.agentRow} data-highlight={highlighted} id={`msg-${message.id}`}>
                <AgentHead message={message} />
                <AgentTrace reasoning={message} onCite={onCite} />
                {message.status === 'running' ? (
                    <GeneratingStatus />
                ) : showEmptyFallback ? (
                    <p className={`md ${styles.body}`}>{EMPTY_OUTPUT_FALLBACK}</p>
                ) : null}
                {statusCard ?? null}
            </article>
        );
    }

    const hasContent = message.content.trim().length > 0;
    const isEmptyOutput = message.status !== 'running' && !hasContent;

    return (
        <article className={styles.agentRow} data-highlight={highlighted} id={`msg-${message.id}`}>
            <AgentHead message={message} />

            {reasoning ? <AgentTrace reasoning={reasoning} onCite={onCite} /> : null}

            {isEmptyOutput ? (
                <p className={`md ${styles.body}`}>{EMPTY_OUTPUT_FALLBACK}</p>
            ) : (
                <StreamingMarkdown
                    className={`md ${styles.body}`}
                    content={message.content}
                    streaming={message.status === 'running'}
                    {...handlers}
                />
            )}

            {message.agentId !== 'verymath' && message.graphNodeIds?.length ? (
                <div className={styles.nodeLinks}>
                    <span className={styles.nodeLinksLabel}>关联图谱节点</span>
                    {message.graphNodeIds.map(id => (
                        <Button key={id} variant="link" size="xs" onClick={() => onJumpNode(id)}>
                            {id.toUpperCase()}
                        </Button>
                    ))}
                </div>
            ) : null}

            {statusCard ?? null}

            {message.status === 'running' ? (
                <GeneratingStatus />
            ) : hasContent ? (
                <footer className={styles.actions}>
                    {/* 四个动作按钮同规格：ghost + xs + 14px 图标，视觉重量一致，默认图标色浅一档。 */}
                    <CopyButton
                        variant="ghost"
                        size="xs"
                        iconSize={14}
                        className={styles.actionBtn}
                        label="复制这条回复"
                        succeededLabel="已复制"
                        onCopy={() => navigator.clipboard?.writeText(toPlainText(message.content))}
                    />
                    {onRegenerate ? (
                        <Button
                            variant="ghost"
                            size="xs"
                            className={styles.actionBtn}
                            aria-label="重新生成"
                            onClick={onRegenerate}
                            icon={<RefreshCwIcon size={14} aria-hidden="true" />}
                        />
                    ) : null}
                    <Button
                        variant="ghost"
                        size="xs"
                        className={styles.actionBtn}
                        data-active={feedback === 'up' ? 'true' : undefined}
                        aria-label="这条回复有帮助"
                        aria-pressed={feedback === 'up'}
                        onClick={() => setFeedback(current => (current === 'up' ? null : 'up'))}
                        icon={
                            <ThumbsUpIcon
                                size={14}
                                fill={feedback === 'up' ? 'currentColor' : 'none'}
                                aria-hidden="true"
                            />
                        }
                    />
                    <Button
                        variant="ghost"
                        size="xs"
                        className={styles.actionBtn}
                        data-active={feedback === 'down' ? 'true' : undefined}
                        aria-label="这条回复没有帮助"
                        aria-pressed={feedback === 'down'}
                        onClick={() => setFeedback(current => (current === 'down' ? null : 'down'))}
                        icon={
                            <ThumbsDownIcon
                                size={14}
                                fill={feedback === 'down' ? 'currentColor' : 'none'}
                                aria-hidden="true"
                            />
                        }
                    />
                </footer>
            ) : null}
        </article>
    );
}

export function FileOutputCard({
    name,
    format,
    size,
    onOpen,
}: {
    readonly name: string;
    readonly format: string;
    readonly size: string;
    readonly onOpen?: () => void;
}): React.JSX.Element {
    return (
        <div className={styles.fileCard}>
            <div className={styles.fileText}>
                <span className={styles.fileName}>{name}</span>
                <span className={styles.fileMeta}>
                    {format} · {size} · Agent 产出
                </span>
            </div>
            <Button variant="secondary" size="xs" onClick={onOpen}>
                查看
            </Button>
        </div>
    );
}
