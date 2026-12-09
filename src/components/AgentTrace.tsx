import { useMemo, useState } from 'react';
import { LoadingIcon } from '@inkstone/ui';
import {
    BrainIcon,
    ChevronDownIcon,
    CircleXIcon,
    ListTreeIcon,
    WrenchIcon,
} from '@inkstone/icons';
import type { Activity, Message } from '../data/types';
import { renderMarkdown } from '../lib/markdown';
import styles from './AgentTrace.module.css';

/**
 * 执行记录（思考 + 工具调用）：UI 对齐 Storybook「任务/消息/AgentLoop」——
 * 摘要行（运行中带 spinner 与 shimmer）、展开后的步骤流（rail 圆点 + 连接线 +
 * 步骤状态图标 + 思考 x 秒）。本地组件库快照尚无 AgentLoop，按用户指定的参考
 * 在原型内实现同等结构；组件库补齐后可整体替换，数据形状（Activity）保持不变。
 */

/** 没有 activities 的旧数据：整段推理文本折合为一步思考，保证同一条渲染路径。 */
function activitiesOf(reasoning: Message): readonly Activity[] {
    if (reasoning.activities?.length) return reasoning.activities;
    return [
        {
            id: `${reasoning.id}-thinking`,
            kind: 'thinking',
            title: '思考',
            status: reasoning.status === 'running' ? 'running' : 'done',
            detail: reasoning.content,
        },
    ];
}

function StepGlyph({ activity }: { readonly activity: Activity }): React.JSX.Element {
    if (activity.status === 'running') return <LoadingIcon size={14} />;
    if (activity.status === 'failed') return <CircleXIcon size={14} aria-hidden="true" />;
    if (activity.kind === 'thinking') return <BrainIcon size={14} aria-hidden="true" />;
    return <WrenchIcon size={14} aria-hidden="true" />;
}

function stepMeta(activity: Activity): string {
    if (activity.status === 'running') return '执行中';
    if (activity.status === 'failed') return '失败';
    if (activity.kind === 'thinking' && activity.durationSeconds !== undefined) {
        return `${activity.durationSeconds.toFixed(1)} 秒`;
    }
    return '已完成';
}

function ActivityStep({
    activity,
    last,
    onCite,
}: {
    readonly activity: Activity;
    readonly last: boolean;
    readonly onCite: (citationId: string) => void;
}): React.JSX.Element {
    /* 思考步的完整内容默认收起，点击步骤行展开；工具步的摘要直接平铺、不可点。 */
    const [openDetail, setOpenDetail] = useState(false);
    const expandable = activity.kind === 'thinking' && Boolean(activity.detail);
    const detailHtml = useMemo(
        () => (expandable && openDetail ? renderMarkdown(activity.detail ?? '') : ''),
        [activity.detail, expandable, openDetail]
    );

    const summaryBody = (
        <>
            <span className={styles.stepGlyph} data-status={activity.status}>
                <StepGlyph activity={activity} />
            </span>
            <span className={styles.stepName}>{activity.title}</span>
            <span className={styles.stepMeta}>{stepMeta(activity)}</span>
            {expandable ? (
                <ChevronDownIcon
                    size={12}
                    className={styles.stepChevron}
                    data-open={openDetail}
                    aria-hidden="true"
                />
            ) : null}
        </>
    );

    return (
        <li className={styles.step} data-status={activity.status} data-kind={activity.kind}>
            <span className={styles.rail} aria-hidden="true">
                <span className={styles.railDot} />
                {last ? null : <span className={styles.railLine} />}
            </span>
            <div className={styles.stepContent}>
                {expandable ? (
                    /* AgentLoop 的步骤行是内部复合控件，需要直接控制图标、文案与箭头的同一 flex 行。 */
                    <button
                        type="button"
                        className={styles.stepSummary}
                        aria-expanded={openDetail}
                        onClick={() => setOpenDetail(open => !open)}
                    >
                        {summaryBody}
                    </button>
                ) : (
                    <div className={styles.stepSummary}>{summaryBody}</div>
                )}
                {activity.kind === 'tool' && activity.detail ? (
                    <p className={styles.stepDetail}>{activity.detail}</p>
                ) : null}
                {expandable && openDetail ? (
                    <div
                        className={`md ${styles.thinkingDetail}`}
                        dangerouslySetInnerHTML={{ __html: detailHtml }}
                        onClick={event => {
                            const target = (event.target as HTMLElement).closest<HTMLElement>('[data-cite]');
                            if (target) onCite(target.dataset.cite ?? '');
                        }}
                    />
                ) : null}
            </div>
        </li>
    );
}

export function AgentTrace({
    reasoning,
    onCite,
}: {
    readonly reasoning: Message;
    readonly onCite: (citationId: string) => void;
}): React.JSX.Element {
    const running = reasoning.status === 'running';
    const [open, setOpen] = useState(running);
    const activities = activitiesOf(reasoning);
    const doneCount = activities.filter(activity => activity.status === 'done').length;
    const current = [...activities].reverse().find(activity => activity.status === 'running');
    const latest = current ?? activities[activities.length - 1];

    return (
        <section className={styles.trace} aria-label="Agent 执行过程">
            <button
                type="button"
                className={styles.summary}
                aria-label={open ? '全部收起' : '全部展开'}
                aria-expanded={open}
                onClick={() => setOpen(value => !value)}
            >
                <span className={styles.summaryLead}>
                    {running ? (
                        <LoadingIcon size={14} />
                    ) : latest?.kind === 'thinking' ? (
                        <BrainIcon size={14} aria-hidden="true" />
                    ) : (
                        <ListTreeIcon size={14} aria-hidden="true" />
                    )}
                </span>
                <span className={styles.summaryCurrent} data-running={running}>
                    {latest?.title ?? '执行过程'}
                </span>
                <span className={styles.summaryMeta}>
                    {running ? `${doneCount}/${activities.length} 步` : `已完成 ${activities.length} 步`}
                </span>
                <ChevronDownIcon size={12} className={styles.summaryChevron} data-open={open} aria-hidden="true" />
            </button>

            {open ? (
                <ol className={styles.steps} aria-label="执行步骤">
                    {activities.map((activity, index) => (
                        <ActivityStep
                            key={activity.id}
                            activity={activity}
                            last={index === activities.length - 1}
                            onCite={onCite}
                        />
                    ))}
                </ol>
            ) : null}
        </section>
    );
}
