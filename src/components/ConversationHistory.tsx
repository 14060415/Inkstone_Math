import { useCallback, useMemo, useState } from 'react';
import {
    Button,
    CardLink,
    ConfirmModal,
    Dropdown,
    Input,
    Modal,
    ModalFooter,
    PillTabs,
    RowMenu,
    ScrollArea,
    StatePanel,
    Tag,
} from '@inkstone/ui';
import {
    ArrowLeftIcon,
    ChevronDownIcon,
    MoreHorizontalIcon,
    PencilIcon,
    Trash2Icon,
} from '@inkstone/icons';
import { AGENTS, modeOf } from '../data/catalog';
import type { PlanId } from '../data/plan';
import type { AgentId, Conversation, ConversationStatus } from '../data/types';
import {
    CONVERSATION_SORT_OPTIONS,
    formatStamp,
    matchesQuery,
    previewOf,
    sortConversations,
    sortLabelOf,
    type ConversationSort,
} from '../lib/conversation-view';
import { ConversationStatusTag } from './StatusTag';
import styles from './ConversationHistory.module.css';

/**
 * 方案一的筛选标签用的是产品对外的三个 Agent 名（VeryMath / CoForest / 书生·灵验），
 * 与侧栏 `shortName`（Co Forest、灵验）不是同一套写法。这里按需求给出的文案单独定义，
 * 同一份映射也用在行尾 tag 上，保证「筛什么」与「看到什么」字面一致。
 */
const AGENT_FILTER_LABEL: Record<AgentId, string> = {
    verymath: 'VeryMath',
    'co-forest': 'CoForest',
    'sage-turing': '书生·灵验',
};

/** 筛选值沿用 AgentId：两套方案只是文案不同，不另造一套 id。 */
type FilterValue = 'all' | AgentId;

/** 默认排序下把所有可能状态各置顶一条，方便研发与评审集中核对全部状态样式。 */
const STATUS_SHOWCASE_ORDER: readonly ConversationStatus[] = [
    'active',
    'waiting',
    'queued',
    'insufficient_credits',
    'timeout',
    'partial',
    'failed',
    'done',
    'stopped',
];

function prioritizeAllStatuses(sorted: readonly Conversation[]): Conversation[] {
    const picked: Conversation[] = [];
    const pickedIds = new Set<string>();
    const pick = (item: Conversation | undefined): void => {
        if (!item || pickedIds.has(item.id)) return;
        picked.push(item);
        pickedIds.add(item.id);
    };
    for (const status of STATUS_SHOWCASE_ORDER) {
        if (status === 'insufficient_credits') {
            pick(sorted.find(item => item.status === status && item.creditsVariant !== 'limit'));
            pick(sorted.find(item => item.status === status && item.creditsVariant === 'limit'));
            continue;
        }
        pick(sorted.find(item => item.status === status && !pickedIds.has(item.id)));
    }
    return [...picked, ...sorted.filter(item => !pickedIds.has(item.id))];
}

export interface ConversationHistoryProps {
    readonly conversations: readonly Conversation[];
    readonly plan: PlanId;
    readonly onBack: () => void;
    readonly onOpen: (id: string) => void;
    readonly onRename: (id: string, title: string) => void;
    readonly onDelete: (id: string) => void;
    readonly onPlanChange: (next: PlanId) => void;
}

/**
 * 全部对话页：左侧导航与主区沿用产品壳，这里是主区里的一整页。
 *
 * 结构按「列表页」范式组织：返回 → 标题与整体检索 → 方向筛选 → 结果数与排序 → 列表。
 * 筛选、搜索、排序三者可叠加，计数跟着结果走；空结果与「一条对话都没有」分成两种提示。
 */
export function ConversationHistory({
    conversations,
    plan,
    onBack,
    onOpen,
    onRename,
    onDelete,
    onPlanChange,
}: ConversationHistoryProps): React.JSX.Element {
    const [filter, setFilter] = useState<FilterValue>('all');
    const [query, setQuery] = useState('');
    const [sort, setSort] = useState<ConversationSort>('recent');
    const [renaming, setRenaming] = useState<Conversation | null>(null);
    const [draftTitle, setDraftTitle] = useState('');
    const [deleting, setDeleting] = useState<Conversation | null>(null);

    const labelOf = useCallback(
        (agentId: AgentId): string =>
            plan === 'two' ? modeOf(agentId).title : AGENT_FILTER_LABEL[agentId],
        [plan]
    );

    /** 方案一按 Agent 筛，方案二按模式筛——两者是同一批 Agent，仅换文案。 */
    const filters = useMemo(
        () => [
            { value: 'all' as FilterValue, label: '全部' },
            ...AGENTS.map(agent => ({ value: agent.id as FilterValue, label: labelOf(agent.id) })),
        ],
        [labelOf]
    );

    const visible = useMemo(() => {
        const filtered = conversations.filter(
            conversation =>
                (filter === 'all' || conversation.agentId === filter) && matchesQuery(conversation, query)
        );
        const sorted = sortConversations(filtered, sort);
        if (sort === 'recent' && filter === 'all' && !query.trim()) {
            return prioritizeAllStatuses(sorted);
        }
        return sorted;
    }, [conversations, filter, query, sort]);

    const filtering = filter !== 'all' || query.trim().length > 0;
    const resetFilters = (): void => {
        setFilter('all');
        setQuery('');
    };

    return (
        <section className={styles.page} aria-labelledby="history-title">
            <ScrollArea orientation="vertical" className={styles.scroll}>
                <div className={styles.inner}>
                    <div className={styles.topbar}>
                        <Button
                            variant="ghost"
                            size="sm"
                            icon={<ArrowLeftIcon size={16} aria-hidden="true" />}
                            onClick={onBack}
                        >
                            返回
                        </Button>
                    </div>

                    <header className={styles.header}>
                        <div className={styles.heading}>
                            <h1 className={styles.title} id="history-title">
                                全部对话
                            </h1>
                        </div>
                    </header>

                    <PillTabs
                        items={filters}
                        value={filter}
                        onValueChange={setFilter}
                        aria-label="按方向筛选对话"
                    />

                    <div className={styles.toolbar}>
                        <span className={styles.count} aria-live="polite">
                            共 {visible.length} 个对话
                        </span>
                        <Dropdown
                            singleSelection
                            menu={{
                                items: CONVERSATION_SORT_OPTIONS.map(option => ({
                                    key: option.value,
                                    label: option.label,
                                })),
                                selectedKeys: [sort],
                                onClick: info => setSort(info.key as ConversationSort),
                            }}
                        >
                            <Button
                                variant="ghost"
                                size="sm"
                                className={styles.sortTrigger}
                                aria-label={`排序方式：${sortLabelOf(sort)}`}
                            >
                                {sortLabelOf(sort)}
                                <ChevronDownIcon size={14} aria-hidden="true" />
                            </Button>
                        </Dropdown>
                    </div>

                    {visible.length ? (
                        <ul className={styles.list}>
                            {visible.map(conversation => (
                                <li key={conversation.id} className={styles.item}>
                                    <div className={styles.itemMain}>
                                        <div className={styles.itemTitleRow}>
                                            {/* 标题本身就是入口；stretched 让点击区域铺满整行，
                                                行尾的时间与「更多」按钮另起层级。 */}
                                            <CardLink
                                                className={styles.itemLink}
                                                stretched
                                                onOpen={() => onOpen(conversation.id)}
                                            >
                                                {conversation.title}
                                            </CardLink>
                                            {/* 任务状态与方向 tag 同排：标题再长也只省略标题，
                                                状态（排队中 / 运行中 / 等待确认 / 已完成 / 失败…）始终整块可见。 */}
                                            <span className={styles.itemTag}>
                                                <ConversationStatusTag status={conversation.status} />
                                            </span>
                                            <Tag className={styles.itemTag} size="sm" variant="outlined" tone="neutral">
                                                {labelOf(conversation.agentId)}
                                            </Tag>
                                        </div>
                                        <p className={styles.itemPreview}>{previewOf(conversation)}</p>
                                    </div>

                                    <div className={styles.itemMeta}>
                                        <time className={styles.itemTime} dateTime={conversation.updatedAt}>
                                            {formatStamp(conversation.updatedAt)}
                                        </time>
                                        <RowMenu
                                            className={styles.itemMenu}
                                            menu={{
                                                items: [
                                                    {
                                                        key: 'rename',
                                                        icon: <PencilIcon size={16} />,
                                                        label: '重命名',
                                                    },
                                                    { type: 'divider' },
                                                    {
                                                        key: 'delete',
                                                        danger: true,
                                                        icon: <Trash2Icon size={16} />,
                                                        label: '删除',
                                                    },
                                                ],
                                                onClick: info => {
                                                    if (info.key === 'rename') {
                                                        setRenaming(conversation);
                                                        setDraftTitle(conversation.title);
                                                    }
                                                    if (info.key === 'delete') setDeleting(conversation);
                                                },
                                            }}
                                        >
                                            <Button
                                                variant="ghost"
                                                size="xs"
                                                shape="circle"
                                                aria-label={`${conversation.title} 的更多操作`}
                                                icon={<MoreHorizontalIcon size={14} aria-hidden="true" />}
                                            />
                                        </RowMenu>
                                    </div>
                                </li>
                            ))}
                        </ul>
                    ) : (
                        <StatePanel
                            className={styles.empty}
                            variant="empty"
                            size="sm"
                            compact
                            title={conversations.length ? '没有匹配的对话' : '还没有任何对话'}
                            description={
                                conversations.length
                                    ? '换个关键词，或把筛选切回「全部」再试。'
                                    : '回到首页描述一个数学问题，第一轮问答会自动出现在这里。'
                            }
                            actions={
                                conversations.length && filtering ? (
                                    <Button variant="secondary" size="sm" onClick={resetFilters}>
                                        清除筛选
                                    </Button>
                                ) : null
                            }
                        />
                    )}
                </div>
            </ScrollArea>

            {/* 方案切换已隐藏：当前默认仅展示方案二。 */}

            <Modal open={Boolean(renaming)} chrome="sectioned" title="重命名对话" onCancel={() => setRenaming(null)}>
                <div className={styles.modalBody}>
                    <Input
                        autoFocus
                        value={draftTitle}
                        aria-label="对话标题"
                        onChange={event => setDraftTitle(event.target.value)}
                        onPressEnter={() => {
                            if (renaming && draftTitle.trim()) onRename(renaming.id, draftTitle.trim());
                            setRenaming(null);
                        }}
                    />
                    <ModalFooter hint="标题用于在全部对话里快速定位这次研究。">
                        <Button variant="secondary" onClick={() => setRenaming(null)}>
                            取消
                        </Button>
                        <Button
                            variant="primary"
                            disabled={!draftTitle.trim()}
                            onClick={() => {
                                if (renaming) onRename(renaming.id, draftTitle.trim());
                                setRenaming(null);
                            }}
                        >
                            保存
                        </Button>
                    </ModalFooter>
                </div>
            </Modal>

            {deleting ? (
                <ConfirmModal
                    title="删除这条对话？"
                    confirmText="删除"
                    cancelText="取消"
                    destructive
                    initialFocus="cancel"
                    hint="对话的消息、图谱与产出文件将一并从本地原型数据中移除。"
                    onConfirm={() => {
                        onDelete(deleting.id);
                        setDeleting(null);
                    }}
                    onClose={() => setDeleting(null)}
                >
                    {`「${deleting.title}」删除后无法恢复。`}
                </ConfirmModal>
            ) : null}
        </section>
    );
}
