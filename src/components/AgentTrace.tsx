import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Button, LoadingIcon, ScrollArea } from '@inkstone/ui';
import {
    BrainIcon,
    ChevronDownIcon,
    ChevronLeftIcon,
    ChevronRightIcon,
    CircleXIcon,
    ListTreeIcon,
    WrenchIcon,
} from '@inkstone/icons';
import type { Activity, ActorRole, Message } from '../data/types';
import { renderMarkdown } from '../lib/markdown';
import styles from './AgentTrace.module.css';

const ROLE_LABEL: Record<ActorRole, string> = {
    main: 'Main',
    explorer: 'Explorer',
    reviewer: 'Reviewer',
    prover: 'Prover',
};

interface AttemptGroup {
    readonly attemptId: string;
    readonly role: ActorRole;
    readonly tabName: string;
    readonly label: string;
    readonly parallelNote?: string;
    readonly activities: Activity[];
}

function groupByAttempt(activities: readonly Activity[]): AttemptGroup[] {
    const groups: AttemptGroup[] = [];
    const byId = new Map<string, AttemptGroup>();
    activities.forEach(activity => {
        const key = activity.attemptId ?? 'default';
        let group = byId.get(key);
        if (!group) {
            const role: ActorRole = activity.actorRole ?? 'main';
            group = {
                attemptId: key,
                role,
                tabName: activity.attemptTabName ?? ROLE_LABEL[role],
                label: activity.attemptLabel ?? ROLE_LABEL[role],
                parallelNote: activity.parallelNote,
                activities: [],
            };
            byId.set(key, group);
            groups.push(group);
        }
        group.activities.push(activity);
    });
    return groups;
}

type TraceSegment =
    | { readonly kind: 'steps'; readonly key: string; readonly activities: Activity[] }
    | {
          readonly kind: 'parallel';
          readonly key: string;
          readonly title: string;
          readonly groups: AttemptGroup[];
      };

/** 将平铺的 activities 按顺序切分为「普通步骤段」与「多智能体并行协作组」，支持前后步骤及多组并行交替出现。 */
function segmentActivities(activities: readonly Activity[]): TraceSegment[] {
    const segments: TraceSegment[] = [];
    let index = 0;
    while (index < activities.length) {
        const item = activities[index];
        if (!item.attemptId) {
            const batch: Activity[] = [];
            while (index < activities.length && !activities[index].attemptId) {
                batch.push(activities[index]);
                index += 1;
            }
            segments.push({ kind: 'steps', key: `steps-${batch[0].id}`, activities: batch });
        } else {
            const groupId = item.parallelGroupId ?? 'default-parallel';
            const title = item.parallelGroupTitle ?? '多智能体并行协作';
            const batch: Activity[] = [];
            while (
                index < activities.length &&
                Boolean(activities[index].attemptId) &&
                (activities[index].parallelGroupId ?? 'default-parallel') === groupId
            ) {
                batch.push(activities[index]);
                index += 1;
            }
            segments.push({
                kind: 'parallel',
                key: `parallel-${groupId}-${batch[0].id}`,
                title,
                groups: groupByAttempt(batch),
            });
        }
    }
    return segments;
}

function ParallelStations({
    groups,
    running,
    onCite,
}: {
    readonly groups: readonly AttemptGroup[];
    readonly running: boolean;
    readonly onCite: (citationId: string) => void;
}): React.JSX.Element {
    const activeRunning = groups.find(g => g.activities.some(a => a.status === 'running'));
    const [selectedId, setSelectedId] = useState<string>(
        () => (running ? activeRunning?.attemptId ?? groups[0]?.attemptId ?? '' : groups[0]?.attemptId ?? '')
    );
    const selected = groups.find(g => g.attemptId === selectedId) ?? groups[0];

    /* 横向滚动条溢出检测与翻页箭头：对齐 Workspace 页签条（ScrollArea fade + 两侧翻页按钮）。 */
    const tabsViewportRef = useRef<HTMLDivElement>(null);
    const [overflowEnds, setOverflowEnds] = useState({ start: false, end: false });

    const syncOverflowEnds = useCallback((): void => {
        const viewport = tabsViewportRef.current;
        if (!viewport) return;
        const start = viewport.scrollLeft > 1;
        const end = viewport.scrollLeft + viewport.clientWidth < viewport.scrollWidth - 1;
        setOverflowEnds(current => (current.start === start && current.end === end ? current : { start, end }));
    }, []);

    useEffect(() => {
        const viewport = tabsViewportRef.current;
        if (!viewport) return undefined;
        syncOverflowEnds();
        viewport.addEventListener('scroll', syncOverflowEnds, { passive: true });
        const observer = new ResizeObserver(syncOverflowEnds);
        observer.observe(viewport);
        if (viewport.firstElementChild) observer.observe(viewport.firstElementChild);
        return () => {
            viewport.removeEventListener('scroll', syncOverflowEnds);
            observer.disconnect();
        };
    }, [syncOverflowEnds, groups.length]);

    const scrollTabsBy = (direction: -1 | 1): void => {
        const viewport = tabsViewportRef.current;
        if (!viewport) return;
        const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        viewport.scrollBy({
            left: direction * viewport.clientWidth * 0.8,
            behavior: reducedMotion ? 'auto' : 'smooth',
        });
    };

    return (
        <div className={styles.parallelBox}>
            <div className={styles.parallelHeader}>
                <span className={styles.parallelIcon} title="多智能体并行" aria-hidden="true">
                    <ListTreeIcon size={14} />
                </span>
                <div className={styles.stationScroller}>
                    <ScrollArea
                        ref={tabsViewportRef}
                        orientation="horizontal"
                        fade
                        tabIndex={-1}
                        aria-label="并行子智能体切换"
                        className={styles.stationScroll}
                        classNames={{ content: styles.stationBar }}
                    >
                        <div className={styles.stationBarInner} role="tablist" aria-label="并行子智能体切换">
                            {groups.map(group => {
                                const isRunning = group.activities.some(a => a.status === 'running');
                                const isSelected = group.attemptId === selected?.attemptId;
                                return (
                                    <button
                                        key={group.attemptId}
                                        type="button"
                                        role="tab"
                                        aria-selected={isSelected}
                                        className={styles.stationTab}
                                        data-selected={isSelected ? 'true' : undefined}
                                        title={`${group.tabName} · ${group.label}`}
                                        onClick={() => setSelectedId(group.attemptId)}
                                    >
                                        {isRunning ? <LoadingIcon size={12} /> : null}
                                        <span className={styles.stationTabName}>{group.tabName}</span>
                                    </button>
                                );
                            })}
                        </div>
                    </ScrollArea>
                    {overflowEnds.start ? (
                        <Button
                            variant="secondary"
                            size="xs"
                            shape="circle"
                            className={`${styles.stationArrow} ${styles.stationArrowStart}`}
                            aria-label="向左查看更多子智能体"
                            icon={<ChevronLeftIcon size={12} aria-hidden="true" />}
                            onClick={() => scrollTabsBy(-1)}
                        />
                    ) : null}
                    {overflowEnds.end ? (
                        <Button
                            variant="secondary"
                            size="xs"
                            shape="circle"
                            className={`${styles.stationArrow} ${styles.stationArrowEnd}`}
                            aria-label="向右查看更多子智能体"
                            icon={<ChevronRightIcon size={12} aria-hidden="true" />}
                            onClick={() => scrollTabsBy(1)}
                        />
                    ) : null}
                </div>
            </div>

            {selected ? (
                <div className={styles.stationBody} role="tabpanel" aria-label={`${selected.label} 详情`}>
                    <div className={styles.stationBodyHead}>
                        <span className={styles.laneTitle}>{selected.label}</span>
                        {selected.parallelNote ? (
                            <span className={styles.laneMeta}>· {selected.parallelNote}</span>
                        ) : null}
                    </div>
                    <ol className={styles.laneSteps}>
                        {selected.activities.map((activity, index) => (
                            <ActivityStep
                                key={activity.id}
                                activity={activity}
                                last={index === selected.activities.length - 1}
                                onCite={onCite}
                            />
                        ))}
                    </ol>
                </div>
            ) : null}
        </div>
    );
}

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

function ParallelSplitView({
    groups,
    running,
    onCite,
}: {
    readonly groups: readonly AttemptGroup[];
    readonly running: boolean;
    readonly onCite: (citationId: string) => void;
}): React.JSX.Element {
    const activeRunning = groups.find(g => g.activities.some(a => a.status === 'running'));
    const [selectedId, setSelectedId] = useState<string>(
        () => (running ? activeRunning?.attemptId ?? groups[0]?.attemptId ?? '' : groups[0]?.attemptId ?? '')
    );
    const selected = groups.find(g => g.attemptId === selectedId) ?? groups[0];

    return (
        <div className={styles.splitBox}>
            <div className={styles.splitNav} role="tablist" aria-label="子智能体列表">
                {groups.map(group => {
                    const isRunning = group.activities.some(a => a.status === 'running');
                    const isSelected = group.attemptId === selected?.attemptId;
                    return (
                        <button
                            key={group.attemptId}
                            type="button"
                            role="tab"
                            aria-selected={isSelected}
                            className={styles.splitNavItem}
                            data-selected={isSelected ? 'true' : undefined}
                            title={`${ROLE_LABEL[group.role]} · ${group.label}`}
                            onClick={() => setSelectedId(group.attemptId)}
                        >
                            <span className={styles.splitNavDot} data-running={isRunning ? 'true' : undefined} aria-hidden="true">
                                {isRunning ? <LoadingIcon size={12} /> : null}
                            </span>
                            <span className={styles.splitNavText}>
                                <span className={styles.splitNavRole}>{ROLE_LABEL[group.role]}</span>
                                <span className={styles.splitNavState}>{isRunning ? '工作中' : '已完成'}</span>
                            </span>
                        </button>
                    );
                })}
            </div>

            {selected ? (
                <div className={styles.splitDetail} role="tabpanel" aria-label={`${selected.label} 详情`}>
                    <div className={styles.splitDetailHead}>
                        <span className={styles.laneTitle}>{selected.label}</span>
                        {selected.parallelNote ? (
                            <span className={styles.laneMeta}>· {selected.parallelNote}</span>
                        ) : null}
                    </div>
                    <ol className={styles.laneSteps}>
                        {selected.activities.map((activity, index) => (
                            <ActivityStep
                                key={activity.id}
                                activity={activity}
                                last={index === selected.activities.length - 1}
                                onCite={onCite}
                            />
                        ))}
                    </ol>
                </div>
            ) : null}
        </div>
    );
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
    const segments = useMemo(() => segmentActivities(activities), [activities]);
    const parallelBlockCount = segments.filter(s => s.kind === 'parallel').length;
    const hasParallel = parallelBlockCount > 0;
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
                {running ? null : (
                    <span className={styles.summaryMeta}>已完成 {activities.length} 步</span>
                )}
                <ChevronDownIcon size={12} className={styles.summaryChevron} data-open={open} aria-hidden="true" />
            </button>

            {open ? (
                hasParallel ? (
                    <div className={styles.segmentedFlow}>
                        {segments.map(segment =>
                            segment.kind === 'steps' ? (
                                <ol key={segment.key} className={styles.steps} aria-label="执行步骤">
                                    {segment.activities.map((activity, index) => (
                                        <ActivityStep
                                            key={activity.id}
                                            activity={activity}
                                            last={index === segment.activities.length - 1}
                                            onCite={onCite}
                                        />
                                    ))}
                                </ol>
                            ) : reasoning.parallelLayout === 'split' ? (
                                <ParallelSplitView
                                    key={segment.key}
                                    groups={segment.groups}
                                    running={running}
                                    onCite={onCite}
                                />
                            ) : (
                                <ParallelStations
                                    key={segment.key}
                                    groups={segment.groups}
                                    running={running}
                                    onCite={onCite}
                                />
                            )
                        )}
                    </div>
                ) : (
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
                )
            ) : null}
        </section>
    );
}
