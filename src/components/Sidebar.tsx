import { useState } from 'react';
import {
    Avatar,
    Button,
    ConfirmModal,
    Dropdown,
    Input,
    LoadingIcon,
    Modal,
    ModalFooter,
    Popover,
    ResizeHandle,
    ScrollArea,
    SidebarGroup,
    SidebarGroupLabel,
    SidebarMenu,
    SidebarMenuAction,
    SidebarMenuBadge,
    SidebarMenuItem,
    SidebarMenuButton,
    Tag,
    Tooltip,
    type ResizeHandleProps,
} from '@inkstone/ui';
import { HistoryIcon, MoreHorizontalIcon, PanelLeftIcon, PencilIcon, PlusIcon, Trash2Icon } from '@inkstone/icons';
import logoHorizontalUrl from '../assets/brand/inkstone-logo-horizontal.svg';
import markUrl from '../assets/brand/inkstone-mark.svg';
import type { Conversation, ConversationStatus } from '../data/types';
import { agentOf, modeOf } from '../data/catalog';
import type { PlanId } from '../data/plan';
import { AccountPanel } from './AccountMenu';
import { AgentIcon } from './AgentIcon';
import { conversationStatusLabel } from './StatusTag';
import styles from './Sidebar.module.css';

function timeLabel(iso: string): string {
    const date = new Date(iso);
    const now = new Date('2026-12-05T15:40:00+08:00');
    const sameDay = date.toDateString() === now.toDateString();
    if (sameDay) {
        return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
    }
    return `${date.getMonth() + 1}/${date.getDate()}`;
}

/** 侧栏只在「排队 / 进行中 / 等待确认 / 部分完成 / 失败」这几种需要留意的状态上叠加圆点。 */
const HAS_STATUS_DOT: Record<ConversationStatus, boolean> = {
    queued: true,
    insufficient_credits: true,
    active: true,
    waiting: true,
    partial: true,
    timeout: true,
    failed: true,
    done: false,
    stopped: false,
};

export interface SidebarProps {
    readonly conversations: readonly Conversation[];
    readonly activeId: string | null;
    /** 新完成但尚未被用户首次点入查看的对话 ID 集合（展示绿色脉冲点）。 */
    readonly unreadDoneIds?: ReadonlySet<string>;
    readonly collapsed: boolean;
    /** 方案二：行首换状态图标、行尾换模式 tag，不再用 Agent 图标 + 时间。 */
    readonly plan: PlanId;
    readonly onToggleCollapse: () => void;
    readonly onNewChat: () => void;
    readonly onSelect: (id: string) => void;
    readonly onRename: (id: string, title: string) => void;
    readonly onDelete: (id: string) => void;
    /** 打开「全部对话」页；侧栏只展示最近 8 条，更多的入口在这里。 */
    readonly onViewAll: () => void;
    readonly historyOpen: boolean;
    /** 右边缘拖拽调宽的手柄属性（由 `usePanelLayout` 提供）。 */
    readonly resizeHandleProps: ResizeHandleProps;
}

/** 侧栏只给最近 8 条：再多就该去「全部对话」里筛，而不是把侧栏滚成一条长列表。 */
const RECENT_LIMIT = 8;

export function Sidebar({
    conversations,
    activeId,
    unreadDoneIds,
    collapsed,
    plan,
    onToggleCollapse,
    onNewChat,
    onSelect,
    onRename,
    onDelete,
    onViewAll,
    historyOpen,
    resizeHandleProps,
}: SidebarProps): React.JSX.Element {
    const [renaming, setRenaming] = useState<Conversation | null>(null);
    const [draftTitle, setDraftTitle] = useState('');
    const [deleting, setDeleting] = useState<Conversation | null>(null);

    /* 纯活跃倒序：没有收藏，就没有「置顶优先」这一层。 */
    const sorted = [...conversations].sort(
        (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
    );
    /* 只留前 8 条；多出来的对话交给「全部对话」页去筛。 */
    const recent = sorted.slice(0, RECENT_LIMIT);
    const hasMore = sorted.length > RECENT_LIMIT;

    return (
        <aside className={styles.sidebar} data-collapsed={collapsed} aria-label="会话导航">
            <div className={styles.brand}>
                {collapsed ? (
                    /* 收起态：默认只在顶部露出书生头像；hover 侧栏 / 键盘聚焦时让位给展开按钮。 */
                    <span className={styles.brandMark}>
                        <img className={styles.brandMarkImage} src={markUrl} alt="书生·端砚" />
                    </span>
                ) : (
                    <span className={styles.brandIdentity}>
                        <Button
                            variant="link"
                            className={styles.brandHome}
                            onClick={onNewChat}
                            aria-label="书生·端砚，返回首页"
                        >
                            <img
                                className={styles.brandLogo}
                                src={logoHorizontalUrl}
                                alt=""
                            />
                            <img
                                className={styles.brandLogoCompact}
                                src={markUrl}
                                alt=""
                            />
                        </Button>
                        <span className={styles.brandTag}>数学</span>
                    </span>
                )}
                <Button
                    variant="ghost"
                    size="sm"
                    shape="circle"
                    className={styles.collapseToggle}
                    aria-label={collapsed ? '展开侧边栏' : '收起侧边栏'}
                    onClick={onToggleCollapse}
                    icon={
                        /* 展开 / 收起共用同一个 panel-left：图标只表达「这边是一块可开关的面板」，
                           方向与当前状态交给 aria-label 和点击结果，不靠图标翻转暗示。 */
                        <PanelLeftIcon size={16} strokeWidth={1} aria-hidden="true" />
                    }
                />
            </div>

            <div className={styles.newChat}>
                {/* 一级按钮：实底主色，全侧栏唯一的主操作入口。 */}
                <Button
                    variant="primary"
                    size="md"
                    block={!collapsed}
                    onClick={onNewChat}
                    aria-label="新建对话"
                    icon={<PlusIcon size={16} aria-hidden="true" />}
                >
                    {collapsed ? null : '新建对话'}
                </Button>
            </div>

            <ScrollArea orientation="vertical" className={styles.list}>
                <SidebarGroup>
                    {collapsed ? null : <SidebarGroupLabel>最近对话</SidebarGroupLabel>}
                    {!collapsed && recent.length === 0 ? (
                        <p className={styles.emptyRecent}>
                            暂无对话，在右侧输入问题或点选案例开始研究
                        </p>
                    ) : null}
                    <SidebarMenu>
                        {recent.map(conversation => (
                            <SidebarMenuItem
                                key={conversation.id}
                                className={styles.item}
                                data-plan={plan}
                            >
                                <SidebarMenuButton
                                    isActive={conversation.id === activeId}
                                    className={styles.itemButton}
                                    onClick={() => onSelect(conversation.id)}
                                    title={
                                        /* 整行的原生提示只留「这条是什么」（标题 + Agent/模式 + 时间）：
                                           状态已经由行首图标的 Tooltip 说明，不在这里重复一遍。 */
                                        plan === 'two'
                                            ? `${conversation.title} · ${modeOf(conversation.agentId).title} · ${timeLabel(conversation.updatedAt)}`
                                            : `${conversation.title} · ${agentOf(conversation.agentId).shortName} · ${timeLabel(conversation.updatedAt)}`
                                    }
                                >
                                    <Tooltip
                                        title={conversationStatusLabel(conversation.status)}
                                        placement="right"
                                        appearance="compact"
                                    >
                                        <span className={styles.itemIcon}>
                                            <AgentIcon agentId={conversation.agentId} size={14} variant="pixel" />
                                            {conversation.status === 'active' ? (
                                                <span
                                                    className={styles.statusSpinner}
                                                    aria-hidden="true"
                                                >
                                                    <LoadingIcon size={6} />
                                                </span>
                                            ) : conversation.status === 'done' && unreadDoneIds?.has(conversation.id) ? (
                                                <span
                                                    className={styles.statusDot}
                                                    data-status="done-unread"
                                                    aria-hidden="true"
                                                />
                                            ) : HAS_STATUS_DOT[conversation.status] ? (
                                                <span
                                                    className={styles.statusDot}
                                                    data-status={conversation.status}
                                                    aria-hidden="true"
                                                />
                                            ) : null}
                                        </span>
                                    </Tooltip>
                                    {collapsed ? null : (
                                        <span className={styles.itemTitle}>{conversation.title}</span>
                                    )}

                                    {collapsed || plan !== 'two' ? null : (
                                        /* 模式 tag 跟在标题后面参与行内流式布局：标题省略号止于 tag 左缘，
                                           不再靠固定 padding 估算宽度（「形式化验证」比 4 字 tag 多一字）。 */
                                        <span className={styles.itemMode}>
                                            <Tag size="sm" variant="outlined" tone="neutral">
                                                {modeOf(conversation.agentId).title}
                                            </Tag>
                                        </span>
                                    )}
                                </SidebarMenuButton>

                                {collapsed || plan === 'two' ? null : (
                                    <SidebarMenuBadge className={styles.itemMeta}>
                                        {timeLabel(conversation.updatedAt)}
                                    </SidebarMenuBadge>
                                )}

                                {collapsed ? null : (
                                    <>
                                        <SidebarMenuAction
                                            className={styles.itemAction}
                                            showOnHover
                                        >
                                            <Dropdown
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
                                                        if (info.key === 'delete')
                                                            setDeleting(conversation);
                                                    },
                                                }}
                                            >
                                                <Button
                                                    variant="ghost"
                                                    size="xs"
                                                    shape="circle"
                                                    aria-label={`${conversation.title} 的更多操作`}
                                                    icon={
                                                        <MoreHorizontalIcon
                                                            size={14}
                                                            aria-hidden="true"
                                                        />
                                                    }
                                                />
                                            </Dropdown>
                                        </SidebarMenuAction>
                                    </>
                                )}
                            </SidebarMenuItem>
                        ))}
                    </SidebarMenu>
                </SidebarGroup>

                {/* 超过 8 条才出现：不做成第 9 条对话，避免和真实会话混在同一层级里。 */}
                {hasMore ? (
                    collapsed ? (
                        <Button
                            variant="ghost"
                            size="sm"
                            shape="circle"
                            className={styles.viewAllRail}
                            active={historyOpen}
                            aria-label="查看全部对话"
                            onClick={onViewAll}
                            icon={<HistoryIcon size={16} aria-hidden="true" />}
                        />
                    ) : (
                        <Button
                            variant="ghost"
                            size="sm"
                            block
                            className={styles.viewAll}
                            active={historyOpen}
                            onClick={onViewAll}
                        >
                            查看全部
                        </Button>
                    )
                ) : null}
            </ScrollArea>

            <div className={styles.footer}>
                <Popover
                    trigger={['hover', 'focus']}
                    placement="topLeft"
                    appearance="content"
                    arrow={false}
                    content={<AccountPanel />}
                >
                    <Button
                        variant="ghost"
                        size="sm"
                        className={styles.userBlock}
                        aria-haspopup="dialog"
                        aria-label="账号：端砚用户，悬停查看账号信息"
                    >
                        <span className={styles.userBlockInner}>
                            <Avatar
                                size={24}
                                style={{
                                    background: 'var(--brand-mark)',
                                    color: 'var(--primary-foreground)',
                                }}
                            >
                                砚
                            </Avatar>
                            {collapsed ? null : <span className={styles.userName}>端砚用户</span>}
                        </span>
                    </Button>
                </Popover>
            </div>

            <Modal
                open={Boolean(renaming)}
                chrome="sectioned"
                title="重命名对话"
                onCancel={() => setRenaming(null)}
            >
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
                    <ModalFooter hint="标题用于在最近对话中快速定位这次研究。">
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

            {/* 右边缘拖拽调宽：折叠成 64px 轨道时没有可调宽的意义，直接移出 Tab 顺序。 */}
            <ResizeHandle
                {...resizeHandleProps}
                className={styles.resizeHandle}
                aria-label="调整侧边栏宽度"
                hidden={collapsed}
            />
        </aside>
    );
}
