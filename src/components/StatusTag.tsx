import { LoadingIcon, Tag } from '@inkstone/ui';
import type { Tone } from '@inkstone/ui';
import {
    CircleCheckIcon,
    CircleDotDashedIcon,
    CircleSlashIcon,
    CircleXIcon,
    Clock3Icon,
    HourglassIcon,
} from '@inkstone/icons';
import type { ConversationStatus, GraphNodeStatus } from '../data/types';
import styles from './StatusTag.module.css';

const CONVERSATION_META: Record<ConversationStatus, { label: string; tone: Tone }> = {
    queued: { label: '资源繁忙', tone: 'warning' },
    insufficient_credits: { label: '墨点不足', tone: 'warning' },
    active: { label: '运行中', tone: 'info' },
    waiting: { label: '等待确认', tone: 'warning' },
    done: { label: '已完成', tone: 'success' },
    partial: { label: '部分完成', tone: 'warning' },
    timeout: { label: '任务超时', tone: 'warning' },
    failed: { label: '失败', tone: 'error' },
    stopped: { label: '已中止', tone: 'neutral' },
};

const NODE_META: Record<GraphNodeStatus, { label: string; tone: Tone }> = {
    verified: { label: '已验证', tone: 'success' },
    pending: { label: '待验证', tone: 'neutral' },
    waiting_confirm: { label: '待确认', tone: 'warning' },
    failed: { label: '失败', tone: 'error' },
    resolved: { label: '已解决', tone: 'success' },
    partial: { label: '部分进展', tone: 'warning' },
    open: { label: '开放', tone: 'neutral' },
    abandoned: { label: '已放弃', tone: 'error' },
};

/**
 * 会话状态图标：形状本身区分状态（转圈 / 时钟 / 勾 / 叉 / 斜杠），颜色只做同义强化，
 * 不靠色相单独传达状态。尺寸交给宿主的 16px 图标槽位，这里只管对齐与颜色。
 */
const CONVERSATION_GLYPH: Record<ConversationStatus, React.ReactNode> = {
    queued: <HourglassIcon size={16} aria-hidden="true" />,
    insufficient_credits: <Clock3Icon size={16} aria-hidden="true" />,
    active: <LoadingIcon size={16} />,
    waiting: <Clock3Icon size={16} aria-hidden="true" />,
    done: <CircleCheckIcon size={16} aria-hidden="true" />,
    partial: <CircleDotDashedIcon size={16} aria-hidden="true" />,
    timeout: <Clock3Icon size={16} aria-hidden="true" />,
    failed: <CircleXIcon size={16} aria-hidden="true" />,
    stopped: <CircleSlashIcon size={16} aria-hidden="true" />,
};

/** 状态文案的唯一出处：侧栏悬浮提示、全部对话页与对话页顶栏共用，避免各写一套。 */
export function conversationStatusLabel(status: ConversationStatus): string {
    return CONVERSATION_META[status].label;
}

export function ConversationStatusTag({ status }: { readonly status: ConversationStatus }): React.JSX.Element {
    const meta = CONVERSATION_META[status];
    return (
        <Tag tone={meta.tone} variant="outlined" size="sm">
            {meta.label}
        </Tag>
    );
}

export function ConversationStatusIcon({ status }: { readonly status: ConversationStatus }): React.JSX.Element {
    return (
        <span className={styles.icon} data-status={status} role="img" aria-label={CONVERSATION_META[status].label}>
            {CONVERSATION_GLYPH[status]}
        </span>
    );
}

export function NodeStatusTag({ status }: { readonly status: GraphNodeStatus }): React.JSX.Element {
    const meta = NODE_META[status];
    return (
        <Tag tone={meta.tone} variant="outlined" size="sm">
            {meta.label}
        </Tag>
    );
}
