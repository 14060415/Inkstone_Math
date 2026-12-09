/**
 * 「全部对话」页的取数口径：预览文案、时间戳、排序与关键词匹配。
 *
 * 侧栏只展示最近几条，全部对话页要在此基础上加筛选与排序。这些规则一旦分散在
 * 组件里，就会出现「侧栏一套排序、列表页另一套」的分叉，所以统一收在这里，
 * 组件只负责渲染。
 */
import type { Conversation } from '../data/types';

/** 排序口径。默认 `recent`（活跃倒序）与侧栏的排序保持同一条时间线。 */
export type ConversationSort = 'recent' | 'created-desc' | 'created-asc';

export interface ConversationSortOption {
    readonly value: ConversationSort;
    readonly label: string;
}

/** 顺序照着产品里的习惯：先给默认项，再给时间维度的两个方向。 */
export const CONVERSATION_SORT_OPTIONS: readonly ConversationSortOption[] = [
    { value: 'recent', label: '活跃倒序' },
    { value: 'created-desc', label: '创建时间倒序' },
    { value: 'created-asc', label: '创建时间正序' },
];

export function sortLabelOf(sort: ConversationSort): string {
    return CONVERSATION_SORT_OPTIONS.find(option => option.value === sort)?.label ?? '活跃倒序';
}

const timeOf = (iso: string): number => {
    const value = new Date(iso).getTime();
    return Number.isNaN(value) ? 0 : value;
};

/** 排序不改入参：原型里的会话数组直接来自 state，就地排序会让 diff 与时间线错位。 */
export function sortConversations(
    conversations: readonly Conversation[],
    sort: ConversationSort
): readonly Conversation[] {
    const list = [...conversations];
    if (sort === 'created-asc') {
        return list.sort((a, b) => timeOf(a.createdAt) - timeOf(b.createdAt));
    }
    if (sort === 'created-desc') {
        return list.sort((a, b) => timeOf(b.createdAt) - timeOf(a.createdAt));
    }
    return list.sort((a, b) => timeOf(b.updatedAt) - timeOf(a.updatedAt));
}

/** `2026-12-04 17:12`：列表页要能一眼看出跨天，侧栏那种「只给时分」不够用。 */
export function formatStamp(iso: string): string {
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return '';
    const pad = (value: number): string => String(value).padStart(2, '0');
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(
        date.getHours()
    )}:${pad(date.getMinutes())}`;
}

const PREVIEW_LENGTH = 96;

/**
 * 列表行的说明文案：取最后一条有正文的 Agent 消息，去掉 Markdown 与行内公式标记，
 * 压成单段后截断。真实产品里这段预览来自会话摘要，原型阶段先由消息推导。
 */
export function previewOf(conversation: Conversation): string {
    const source =
        [...conversation.messages].reverse().find(message => message.role === 'agent' && message.content.trim()) ??
        [...conversation.messages].reverse().find(message => message.content.trim());

    const text = (source?.content ?? '')
        .replace(/```[\s\S]*?```/g, ' ')
        // 行内公式与 LaTeX 命令在列表里读不出来，整段抹掉比留一堆反斜杠干净。
        .replace(/\$\$[\s\S]*?\$\$/g, ' ')
        .replace(/\$[^$]*\$/g, ' ')
        .replace(/\\[a-zA-Z]+/g, ' ')
        .replace(/^#{1,6}\s*/gm, '')
        .replace(/^>\s?/gm, '')
        .replace(/\[\[?([^\]]*)\]\]?/g, '[$1]')
        .replace(/[*_`~]/g, '')
        .replace(/\s+/g, ' ')
        /* 抹掉公式后会留下「： ，」这类空档，压缩一下再截断，预览才像一句话。 */
        .replace(/\s+([，。、；：）」』】])/g, '$1')
        .replace(/([，、；：])(?=\s*[，。、；：])/g, '')
        .trim();

    if (!text) return '这条对话还没有可预览的内容。';
    return text.length > PREVIEW_LENGTH ? `${text.slice(0, PREVIEW_LENGTH)}…` : text;
}

/** 关键词命中范围与用户预期一致：标题优先，其次预览正文。 */
export function matchesQuery(conversation: Conversation, query: string): boolean {
    const keyword = query.trim().toLowerCase();
    if (!keyword) return true;
    return (
        conversation.title.toLowerCase().includes(keyword) ||
        previewOf(conversation).toLowerCase().includes(keyword)
    );
}
