import { Button, FileKindIcon } from '@inkstone/ui';
import {
    ArrowRightIcon,
    CircleCheckIcon,
    CircleDotDashedIcon,
    CircleSlashIcon,
    CircleXIcon,
    Clock3Icon,
    HourglassIcon,
    RotateCcwIcon,
} from '@inkstone/icons';
import type { Conversation, WorkspaceFile } from '../data/types';
import { formatFileSize } from '../lib/protocol';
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
                    {file.format} · {formatFileSize(file.size)}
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

    if (status === 'insufficient_credits') {
        const isLimit = conversation.creditsVariant === 'limit';
        return (
            <section className={styles.card} data-status="queued" aria-label="墨点不足">
                <header className={styles.head}>
                    <span className={styles.glyph}>
                        <HourglassIcon size={16} aria-hidden="true" />
                    </span>
                    <span className={styles.headline}>墨点不足，暂无法继续</span>
                </header>

                {isLimit ? (
                    <p className={styles.body}>
                        当前账号墨点到达使用限额，请稍后重试，对话信息已完整保留。
                    </p>
                ) : (
                    <p className={styles.body}>
                        当前账号墨点余额不足，请先{' '}
                        <a
                            className={styles.inlineLink}
                            href="https://discovery.intern-ai.org.cn/token-plan/points"
                            target="_blank"
                            rel="noopener noreferrer"
                        >
                            申请提额
                        </a>
                        ，对话信息已完整保留。
                    </p>
                )}
                <footer className={styles.actions}>
                    <Button variant="primary" size="sm" onClick={onRetry}>
                        从断点重试
                        <RotateCcwIcon size={14} aria-hidden="true" />
                    </Button>
                </footer>
            </section>
        );
    }

    if (status === 'queued') {
        return (
            <section className={styles.card} data-status="queued" aria-label="资源繁忙">
                <header className={styles.head}>
                    <span className={styles.glyph}>
                        <HourglassIcon size={16} aria-hidden="true" />
                    </span>
                    <span className={styles.headline}>资源繁忙，请稍后重试</span>
                </header>

                <p className={styles.body}>当前计算资源紧张，本轮任务暂未启动，请稍后重试。</p>
                <footer className={styles.actions}>
                    <Button variant="primary" size="sm" onClick={onRetry}>
                        重试
                        <RotateCcwIcon size={14} aria-hidden="true" />
                    </Button>
                </footer>
            </section>
        );
    }

    if (status === 'active') {
        /* 接入真实后端后无法预估任务进度，隐藏对话中的「正在执行」卡片。 */
        return null;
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
                    <span className={styles.hint}>未闭合环节已保留，可直接继续。</span>
                    <Button variant="primary" size="sm" onClick={onContinue}>
                        继续未完成部分
                        <ArrowRightIcon size={14} aria-hidden="true" />
                    </Button>
                </footer>
            </section>
        );
    }

    if (status === 'timeout') {
        return (
            <section className={styles.card} data-status="timeout" aria-label="任务超时">
                <header className={styles.head}>
                    <span className={styles.glyph}>
                        <Clock3Icon size={16} aria-hidden="true" />
                    </span>
                    <span className={styles.headline}>任务超时</span>
                    <span className={styles.stamp}>{finished ? `超时于 ${finished}` : ''}</span>
                </header>
                <p className={styles.body}>达到单轮时限，已自动挂起。</p>
                <footer className={styles.actions}>
                    <Button variant="primary" size="sm" onClick={onRetry}>
                        从断点重试
                        <RotateCcwIcon size={14} aria-hidden="true" />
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
                <p className={styles.body}>
                    {failure ? failure.detail : '本轮未能给出可用结论，失败位置已记录。'}
                </p>
                <ArtifactList files={outputs} access={access} onPreview={onPreviewFile} />
                {failure?.retryable ? (
                    <footer className={styles.actions}>
                        <Button variant="secondary" size="sm" onClick={onRetry}>
                            从断点重试
                            <RotateCcwIcon size={14} aria-hidden="true" />
                        </Button>
                    </footer>
                ) : null}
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
