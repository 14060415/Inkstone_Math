import { Button, FileKindIcon, LoadingIcon, Tag } from '@inkstone/ui';
import {
    ArrowRightIcon,
    CircleCheckIcon,
    CircleDotDashedIcon,
    CircleSlashIcon,
    CircleXIcon,
    HourglassIcon,
    RotateCcwIcon,
} from '@inkstone/icons';
import type { Conversation, WorkspaceFile } from '../data/types';
import { FileAccessActions, useFileAccess, type FileAccess } from './FileAccess';
import styles from './RunStatusCard.module.css';

function clockOf(iso: string): string {
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return '';
    return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
}

/** 用时只到分钟：原型里秒级精度没有决策价值，反而让文案抖动。 */
function durationOf(start: string | undefined, end: string | undefined): string | null {
    if (!start || !end) return null;
    const minutes = Math.round((new Date(end).getTime() - new Date(start).getTime()) / 60_000);
    if (!Number.isFinite(minutes) || minutes <= 0) return null;
    if (minutes < 60) return `${minutes} 分钟`;
    return `${Math.floor(minutes / 60)} 小时 ${minutes % 60} 分`;
}

function ArtifactRow({
    file,
    access,
    onPreview,
}: {
    readonly file: WorkspaceFile;
    readonly access: FileAccess;
    readonly onPreview?: (file: WorkspaceFile) => void;
}): React.JSX.Element {
    return (
        <li className={styles.artifact}>
            <FileKindIcon kind="file" fileName={file.name} size={16} />
            <span className={styles.artifactText}>
                <span className={styles.artifactName}>{file.name}</span>
                <span className={styles.artifactMeta}>
                    {file.format} · {file.size}
                    {file.nodeId ? ` · ${file.nodeId.toUpperCase()}` : ''}
                </span>
            </span>
            <FileAccessActions file={file} access={access} onPreview={onPreview} />
        </li>
    );
}

function ArtifactList({
    files,
    access,
    onPreview,
}: {
    readonly files: readonly WorkspaceFile[];
    readonly access: FileAccess;
    readonly onPreview?: (file: WorkspaceFile) => void;
}): React.JSX.Element | null {
    if (!files.length) return null;
    return (
        <div className={styles.artifacts}>
            <p className={styles.artifactsLabel}>本轮产物 · {files.length} 个</p>
            <ul className={styles.artifactList}>
                {files.map(file => (
                    <ArtifactRow key={file.id} file={file} access={access} onPreview={onPreview} />
                ))}
            </ul>
        </div>
    );
}

export interface RunStatusCardProps {
    readonly conversation: Conversation;
    /** 排队中取消：等同中止本轮，会话保留在列表里。 */
    readonly onCancelQueue: () => void;
    /** 失败重试：从断点继续，不清空已有消息。 */
    readonly onRetry: () => void;
    /** 部分完成：继续未闭合的环节。 */
    readonly onContinue: () => void;
    /** 点击产物预览：直接打开右侧工作空间面板的输出文件预览页，不弹抽屉。 */
    readonly onPreviewFile?: (file: WorkspaceFile) => void;
}

/**
 * 任务结果卡：把「这一轮现在处于什么状态、能看到什么、下一步能做什么」收在对话末尾。
 *
 * 排队 / 运行 / 完成 / 部分完成 / 失败 / 中止各有一套文案，但共用同一套骨架
 * （图标 + 一句结论 + 明细 + 动作），评审时一眼能对比出状态差异在哪里。
 */
export function RunStatusCard({
    conversation,
    onCancelQueue,
    onRetry,
    onContinue,
    onPreviewFile,
}: RunStatusCardProps): React.JSX.Element | null {
    const access = useFileAccess();
    const outputs = conversation.files.filter(file => file.category === 'output');
    const status = conversation.status;
    const finished = clockOf(conversation.finishedAt ?? conversation.updatedAt);
    const duration = durationOf(conversation.runStartedAt ?? conversation.createdAt, conversation.finishedAt);

    if (status === 'waiting') {
        /* 检查点的签字入口在消息流里的卡片上，这里不重复。 */
        return null;
    }

    if (status === 'queued') {
        const queue = conversation.queue;
        return (
            <section className={styles.card} data-status="queued" aria-label="任务排队中">
                                <header className={styles.head}>
                    <span className={styles.glyph}>
                        <HourglassIcon size={16} aria-hidden="true" />
                    </span>
                    <span className={styles.headline}>
                        排队中
                        {queue ? ` · 前方还有 ${queue.position} 个任务` : ''}
                    </span>
                    {queue?.cancellable ? (
                        <Tag size="sm" variant="outlined" tone="neutral">
                            可取消
                        </Tag>
                    ) : null}
                </header>

                {queue ? (
                    <>
                        <p className={styles.body}>{queue.reason}</p>
                        <dl className={styles.facts}>
                            <div>
                                <dt>排队方式</dt>
                                <dd>
                                    并发上限 {queue.limit}，当前在跑 {queue.running} 个任务
                                </dd>
                            </div>
                            <div>
                                <dt>预计开始</dt>
                                <dd>约 {Math.max(1, Math.round(queue.etaSeconds / 60))} 分钟内</dd>
                            </div>
                            <div>
                                <dt>费用</dt>
                                <dd>排队期间不计费，开始执行后才计入墨点</dd>
                            </div>
                        </dl>
                        <footer className={styles.actions}>
                            <span className={styles.hint}>可以离开页面，任务开始后会在通知里提醒你。</span>
                            <Button variant="secondary" size="sm" onClick={onCancelQueue}>
                                取消排队
                            </Button>
                        </footer>
                    </>
                ) : null}
            </section>
        );
    }

    if (status === 'active') {
        return (
            <section className={styles.card} data-status="active" aria-label="任务运行中">
                                <header className={styles.head}>
                    <span className={styles.glyph}>
                        <LoadingIcon size={16} />
                    </span>
                    <span className={styles.headline}>正在执行</span>
                    <span className={styles.stamp}>最近更新 {clockOf(conversation.updatedAt)}</span>
                </header>
                <div className={styles.progress} aria-hidden="true">
                    <span style={{ width: `${conversation.progress ?? 0}%` }} />
                </div>
                <footer className={styles.actions}>
                    <span className={styles.hint}>
                        进度 {conversation.progress ?? 0}% · 长耗时任务支持后台执行，离开后回来仍在跑
                    </span>
                </footer>
                <ArtifactList files={outputs} access={access} onPreview={onPreviewFile} />
            </section>
        );
    }

    if (status === 'done') {
        return (
            <section className={styles.card} data-status="done" aria-label="任务已完成">
                                <header className={styles.head}>
                    <span className={styles.glyph}>
                        <CircleCheckIcon size={16} aria-hidden="true" />
                    </span>
                    <span className={styles.headline}>本轮已完成</span>
                    <span className={styles.stamp}>
                        {duration ? `用时 ${duration}` : ''}
                        {duration && finished ? ' · ' : ''}
                        {finished ? `完成于 ${finished}` : ''}
                    </span>
                </header>
                <p className={styles.body}>
                    结论、证明与检查报告都已归档，可以直接取用；不满意的地方可以继续追问或重新生成。
                </p>
                <ArtifactList files={outputs} access={access} onPreview={onPreviewFile} />
            </section>
        );
    }

    if (status === 'partial') {
        const outcome = conversation.outcome;
        return (
            <section className={styles.card} data-status="partial" aria-label="任务部分完成">
                                <header className={styles.head}>
                    <span className={styles.glyph}>
                        <CircleDotDashedIcon size={16} aria-hidden="true" />
                    </span>
                    <span className={styles.headline}>
                        部分完成
                        {outcome ? ` · ${outcome.done.length} 项已闭合，${outcome.pending.length} 项未完成` : ''}
                    </span>
                    <span className={styles.stamp}>{duration ? `用时 ${duration}` : ''}</span>
                </header>
                {outcome?.note ? <p className={styles.body}>{outcome.note}</p> : null}
                {outcome ? (
                    <div className={styles.split}>
                        <div>
                            <p className={styles.splitLabel}>已完成</p>
                            <ul className={styles.plainList}>
                                {outcome.done.map(item => (
                                    <li key={item}>{item}</li>
                                ))}
                            </ul>
                        </div>
                        <div>
                            <p className={styles.splitLabel}>未完成</p>
                            <ul className={styles.plainList} data-open="true">
                                {outcome.pending.map(item => (
                                    <li key={item}>{item}</li>
                                ))}
                            </ul>
                        </div>
                    </div>
                ) : null}
                <ArtifactList files={outputs} access={access} onPreview={onPreviewFile} />
                <footer className={styles.actions}>
                    <span className={styles.hint}>未闭合环节已保留为可继续的节点，不会重复消耗已完成的部分。</span>
                    <Button
                        variant="primary"
                        size="sm"
                        icon={<ArrowRightIcon size={14} aria-hidden="true" />}
                        onClick={onContinue}
                    >
                        继续未完成部分
                    </Button>
                </footer>
            </section>
        );
    }

    if (status === 'failed') {
        const failure = conversation.failure;
        return (
            <section className={styles.card} data-status="failed" aria-label="任务失败">
                                <header className={styles.head}>
                    <span className={styles.glyph}>
                        <CircleXIcon size={16} aria-hidden="true" />
                    </span>
                    <span className={styles.headline}>执行失败{failure ? ` · ${failure.reason}` : ''}</span>
                    <span className={styles.stamp}>{finished ? `失败于 ${finished}` : ''}</span>
                </header>
                {failure ? (
                    <>
                        <p className={styles.body}>{failure.detail}</p>
                        {failure.recovery ? <p className={styles.hint}>{failure.recovery}</p> : null}
                    </>
                ) : (
                    <p className={styles.body}>本轮未能给出可用结论，失败位置已记录。</p>
                )}
                <ArtifactList files={outputs} access={access} onPreview={onPreviewFile} />
                <footer className={styles.actions}>
                    <span className={styles.hint}>
                        {failure?.retryable
                            ? '重试会复用已保留的中间结果，不重复计费已完成的部分。'
                            : '这条任务需要换方向重来。'}
                    </span>
                    {failure?.retryable ? (
                        <Button
                            variant="secondary"
                            size="sm"
                            icon={<RotateCcwIcon size={14} aria-hidden="true" />}
                            onClick={onRetry}
                        >
                            从断点重试
                        </Button>
                    ) : null}
                </footer>
            </section>
        );
    }

    /* stopped：只留一行说明，别让「已中止」也占一张大卡。 */
    return (
        <section className={styles.card} data-status="stopped" aria-label="任务已中止">
                        <header className={styles.head}>
                <span className={styles.glyph}>
                    <CircleSlashIcon size={16} aria-hidden="true" />
                </span>
                <span className={styles.headline}>本轮已中止</span>
                <span className={styles.stamp}>已产出的节点与文件保留</span>
            </header>
            <ArtifactList files={outputs} access={access} onPreview={onPreviewFile} />
        </section>
    );
}
