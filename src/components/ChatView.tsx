import { useEffect, useMemo, useRef, useState } from 'react';
import { Button, Input, ScrollArea } from '@inkstone/ui';
import { ArrowDownIcon, PencilIcon } from '@inkstone/icons';
import type { Conversation, Message, WorkspaceFile } from '../data/types';
import { Composer } from './Composer';
import { EMPTY_OUTPUT_FALLBACK, MessageCard, PendingAgentCard } from './MessageCard';
import { RunStatusCard } from './RunStatusCard';
import { ConversationStatusTag } from './StatusTag';
import { STREAM_TICK_EVENT } from './StreamingMarkdown';
import styles from './ChatView.module.css';

export interface ChatViewProps {
    readonly conversation: Conversation;
    readonly highlightedMessageId: string | null;
    /** 顶栏标题就地改名；为空或没改动时由 ChatView 自己拦下，不写回。 */
    readonly onRename: (title: string) => void;
    readonly onSend: (text: string, attachments: Conversation['files']) => void;
    readonly onStop: () => void;
    readonly onModelChange: (modelId: string) => void;
    readonly onCite: (citationId: string) => void;
    readonly onJumpNode: (nodeId: string) => void;
    readonly onSignCheckpoint: (messageId: string) => void;
    readonly onRejectCheckpoint: (messageId: string) => void;
    readonly onRegenerate: () => void;
    /** 失败后从断点重试：复用已有中间结果，不重跑整轮。 */
    readonly onRetry: () => void;
    /** 部分完成：只推进未闭合的环节。 */
    readonly onContinue: () => void;
    /** 从结果卡点击产物预览：展开右侧工作空间并直达对应输出文件的预览页。 */
    readonly onPreviewFile: (file: WorkspaceFile) => void;
    /** 受控草稿文本（用于右侧图谱「引用此节点发起反馈」回填到左侧输入框）。 */
    readonly draftText?: string;
    readonly onDraftChange?: (next: string) => void;
    readonly draftFocusToken?: number;
}

/** 时长只做展示：超过一小时才补上小时位，秒数补零避免宽度跳动。 */
function formatDuration(seconds: number): string {
    const pad = (value: number): string => String(value).padStart(2, '0');
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const rest = seconds % 60;
    return hours > 0 ? `${hours}:${pad(minutes)}:${pad(rest)}` : `${pad(minutes)}:${pad(rest)}`;
}

/** 本轮已运行秒数：只在 running 时每秒推进，停下后冻结在最后一次读数上。 */
function useRunElapsed(startedAt: string | undefined, running: boolean): number {
    const [now, setNow] = useState(() => Date.now());

    useEffect(() => {
        if (!running || !startedAt) return undefined;
        setNow(Date.now());
        const timer = window.setInterval(() => setNow(Date.now()), 1_000);
        return () => window.clearInterval(timer);
    }, [running, startedAt]);

    if (!startedAt) return 0;
    const started = new Date(startedAt).getTime();
    if (Number.isNaN(started)) return 0;
    return Math.max(0, Math.floor((now - started) / 1_000));
}

interface RenderItem {
    readonly message: Message;
    readonly reasoning?: Message;
}

/**
 * 消息流按「一轮回复」归组：reasoning 是先行思考，并入它之后最近的一条 Agent 正文，
 * 由 MessageCard 渲染成「Agent 名称 → 思考折叠 → 流式正文」的一张卡片；
 * 尾部还没等到正文的 reasoning（正在思考）保留为独立卡片，同样带 Agent 名称。
 */
function groupMessages(messages: readonly Message[]): RenderItem[] {
    const items: RenderItem[] = [];
    let pending: Message | null = null;
    for (const message of messages) {
        if (message.role === 'agent' && message.type === 'reasoning') {
            pending = message;
            continue;
        }
        if (pending && message.role === 'agent' && message.type === 'text') {
            items.push({ message, reasoning: pending });
            pending = null;
            continue;
        }
        if (pending) {
            items.push({ message: pending });
            pending = null;
        }
        items.push({ message });
    }
    if (pending) items.push({ message: pending });
    return items;
}

export function ChatView({
    conversation,
    highlightedMessageId,
    onRename,
    onSend,
    onStop,
    onModelChange,
    onCite,
    onJumpNode,
    onSignCheckpoint,
    onRejectCheckpoint,
    onRegenerate,
    onRetry,
    onContinue,
    onPreviewFile,
    draftText,
    onDraftChange,
    draftFocusToken,
}: ChatViewProps): React.JSX.Element {
    const endRef = useRef<HTMLDivElement>(null);
    const [nearBottom, setNearBottom] = useState(true);
    const nearBottomRef = useRef(nearBottom);
    const running = conversation.status === 'active';
    const elapsed = useRunElapsed(conversation.runStartedAt, running);
    const items = useMemo(() => groupMessages(conversation.messages), [conversation.messages]);
    const statusCardTargetIndex = useMemo(() => {
        for (let i = items.length - 1; i >= 0; i -= 1) {
            const { message } = items[i];
            if (message.role === 'agent' && message.type === 'text') return i;
        }
        const lastItem = items[items.length - 1];
        if (lastItem?.message.role === 'agent' && lastItem.message.type === 'reasoning') {
            return items.length - 1;
        }
        return -1;
    }, [items]);
    const lastMessage = conversation.messages[conversation.messages.length - 1];
    const needsEmptyFallback =
        !running &&
        conversation.status !== 'queued' &&
        conversation.status !== 'waiting' &&
        conversation.status !== 'insufficient_credits' &&
        lastMessage?.role === 'user';
    const hasRunningAgentMessage = useMemo(
        () =>
            items.some(
                ({ message, reasoning }) =>
                    message.role === 'agent' &&
                    (message.status === 'running' || reasoning?.status === 'running')
            ),
        [items]
    );

    /* ------------------------- 顶栏标题就地编辑 ------------------------- */
    const [editingTitle, setEditingTitle] = useState(false);
    const [draftTitle, setDraftTitle] = useState(conversation.title);
    /** 回车提交后输入框立刻卸载，blur 还会再触发一次；用 ref 做闸门，保证只写回一次。 */
    const editingRef = useRef(false);

    const startTitleEdit = (): void => {
        editingRef.current = true;
        setDraftTitle(conversation.title);
        setEditingTitle(true);
    };

    /** save=false 走 Esc：连草稿一起丢掉，读屏也不会听到半途的标题。 */
    const endTitleEdit = (save: boolean): void => {
        if (!editingRef.current) return;
        editingRef.current = false;
        setEditingTitle(false);
        const next = draftTitle.replace(/\s+/gu, ' ').trim();
        // 空标题与「只是把光标点进来又出去」都不写回，避免手滑清空后无法撤回。
        if (save && next && next !== conversation.title) onRename(next);
    };

    /* 切到另一条对话时，编辑器不跟着搬过去。 */
    useEffect(() => {
        editingRef.current = false;
        setEditingTitle(false);
    }, [conversation.id]);

    useEffect(() => {
        nearBottomRef.current = nearBottom;
        if (nearBottom) endRef.current?.scrollIntoView({ block: 'end' });
    }, [conversation.messages, nearBottom]);

    /* 流式输出只在 MessageCard 内部推进，不走 messages 更新；
       文字每长一拍就跟一次，但用户上翻阅读时不抢滚动条。 */
    useEffect(() => {
        const follow = (): void => {
            if (nearBottomRef.current) endRef.current?.scrollIntoView({ block: 'end' });
        };
        window.addEventListener(STREAM_TICK_EVENT, follow);
        return () => window.removeEventListener(STREAM_TICK_EVENT, follow);
    }, []);

    return (
        <div className={styles.chat}>
            <header className={styles.header}>
                <div className={styles.titleRow}>
                    {editingTitle ? (
                        /* 就地编辑：字号字重与标题一致，编辑前后不跳位；回车 / 失焦提交，Esc 放弃。 */
                        <Input
                            autoFocus
                            className={styles.titleInput}
                            value={draftTitle}
                            maxLength={80}
                            aria-label="对话标题"
                            onChange={event => setDraftTitle(event.target.value)}
                            onPressEnter={() => endTitleEdit(true)}
                            onKeyDown={event => {
                                if (event.key === 'Escape') {
                                    event.stopPropagation();
                                    endTitleEdit(false);
                                }
                            }}
                            onBlur={() => endTitleEdit(true)}
                        />
                    ) : (
                        /* 标题与铅笔同处一个槽位：槽宽跟着标题文字走，hover 时才长出铅笔那一格。 */
                        <span className={styles.titleSlot}>
                            <h1 className={styles.title}>{conversation.title}</h1>
                            <Button
                                variant="ghost"
                                size="xs"
                                shape="circle"
                                className={styles.titleAction}
                                aria-label={`重命名对话：${conversation.title}`}
                                onClick={startTitleEdit}
                                icon={<PencilIcon size={14} aria-hidden="true" />}
                            />
                        </span>
                    )}
                    <ConversationStatusTag status={conversation.status} />
                    {running ? (
                        <span className={styles.elapsed}>已运行 {formatDuration(elapsed)}</span>
                    ) : null}
                    {conversation.status === 'timeout' ? (
                        <span className={styles.elapsed}>已达单轮 5 小时限时</span>
                    ) : null}
                </div>
                {/* 右栏开关浮在页面右上角（App 层），这里不再放按钮，只保证标题不顶到那里。 */}
            </header>

            <div className={styles.stream}>
                <ScrollArea
                    orientation="vertical"
                    className={styles.scroll}
                    classNames={{ viewport: styles.viewport, content: styles.content }}
                    onScroll={(event: React.UIEvent<HTMLDivElement>) => {
                        const target = event.currentTarget;
                        const distance = target.scrollHeight - target.scrollTop - target.clientHeight;
                        setNearBottom(distance < 120);
                    }}
                >
                    <div className={styles.messages}>
                        <p className={styles.dayLabel}>今天</p>
                        {items.map(({ message, reasoning }, index) => {
                            const nextItem = items[index + 1];
                            const showEmptyFallback =
                                message.role === 'agent' &&
                                message.type === 'reasoning' &&
                                message.status !== 'running' &&
                                nextItem?.message.type !== 'checkpoint';
                            return (
                                <MessageCard
                                    key={message.id}
                                    message={message}
                                    reasoning={reasoning}
                                    highlighted={highlightedMessageId === message.id}
                                    onCite={onCite}
                                    onJumpNode={onJumpNode}
                                    onSignCheckpoint={() => onSignCheckpoint(message.id)}
                                    onRejectCheckpoint={() => onRejectCheckpoint(message.id)}
                                    onRegenerate={
                                        message.role === 'agent' && message.type === 'text' ? onRegenerate : undefined
                                    }
                                    onPreviewFile={onPreviewFile}
                                    showEmptyFallback={showEmptyFallback}
                                    statusCard={
                                        index === statusCardTargetIndex ? (
                                            <RunStatusCard
                                                conversation={conversation}
                                                onCancelQueue={onStop}
                                                onRetry={onRetry}
                                                onContinue={onContinue}
                                                onPreviewFile={onPreviewFile}
                                            />
                                        ) : undefined
                                    }
                                />
                            );
                        })}
                        {running && !hasRunningAgentMessage ? (
                            <PendingAgentCard agentId={conversation.agentId} modelId={conversation.modelId} />
                        ) : null}
                        {statusCardTargetIndex === -1 ? (
                            <>
                                {needsEmptyFallback ? (
                                    <p className={`md ${styles.emptyFallback}`}>{EMPTY_OUTPUT_FALLBACK}</p>
                                ) : null}
                                <RunStatusCard
                                    conversation={conversation}
                                    onCancelQueue={onStop}
                                    onRetry={onRetry}
                                    onContinue={onContinue}
                                    onPreviewFile={onPreviewFile}
                                />
                            </>
                        ) : null}
                        <div ref={endRef} />
                    </div>
                </ScrollArea>

                {nearBottom ? null : (
                    <Button
                        variant="secondary"
                        size="sm"
                        shape="circle"
                        className={styles.toBottom}
                        aria-label="回到底部"
                        onClick={() => {
                            endRef.current?.scrollIntoView({ block: 'end', behavior: 'smooth' });
                            setNearBottom(true);
                        }}
                        icon={<ArrowDownIcon size={16} aria-hidden="true" />}
                    />
                )}
            </div>

            <div className={styles.dock}>
                <Composer
                    agentId={conversation.agentId}
                    modelId={conversation.modelId}
                    running={running}
                    placeholder={
                        conversation.agentId === 'co-forest'
                            ? '输入研究反馈：指出缺口、补充条件或建议新的方向……'
                            : '继续追问，或描述新的探索方向……'
                    }
                    value={draftText}
                    onValueChange={onDraftChange}
                    focusToken={draftFocusToken}
                    onModelChange={onModelChange}
                    onSend={onSend}
                    onStop={onStop}
                />
            </div>
        </div>
    );
}
