import { Button } from '@inkstone/ui';
import { CheckIcon, CircleAlertIcon } from '@inkstone/icons';
import type { Checkpoint } from '../data/types';
import { renderMarkdown } from '../lib/markdown';
import styles from './CheckpointCard.module.css';

interface CheckpointBodyProps {
    readonly checkpoint: Checkpoint;
}

/** 对照正文：自然语言命题 ↔ Lean 陈述 + 核对项。卡片与弹窗共用同一排版。 */
export function CheckpointBody({ checkpoint }: CheckpointBodyProps): React.JSX.Element {
    return (
        <div className={styles.body}>
            <div className={styles.compare}>
                <section className={styles.column} aria-label="自然语言命题">
                    <h4 className={styles.columnLabel}>自然语言命题</h4>
                    <div
                        className={`md ${styles.proposition}`}
                        dangerouslySetInnerHTML={{ __html: renderMarkdown(checkpoint.proposition) }}
                    />
                </section>
                <section className={styles.column} aria-label="Lean 陈述">
                    <h4 className={styles.columnLabel}>Lean 陈述（待冻结）</h4>
                    <pre className={styles.lean}>{checkpoint.leanStatement}</pre>
                </section>
            </div>

            <ul className={styles.checks}>
                {checkpoint.items.map(item => (
                    <li key={item.id} className={styles.check}>
                        <span
                            className={styles.checkIcon}
                            data-state={item.state}
                            role="img"
                            aria-label={item.state === 'ok' ? '一致' : '待核对'}
                        >
                            {item.state === 'ok' ? (
                                <CheckIcon size={14} aria-hidden="true" />
                            ) : (
                                <CircleAlertIcon size={14} aria-hidden="true" />
                            )}
                        </span>
                        <span className={styles.checkText}>
                            <span className={styles.checkLabel}>{item.label}</span>
                            <span className={styles.checkDetail}>{item.detail}</span>
                        </span>
                    </li>
                ))}
            </ul>
        </div>
    );
}

export interface CheckpointCardProps {
    readonly checkpoint: Checkpoint;
    readonly agentName: string;
    readonly onSign: () => void;
    readonly onReject: () => void;
}

/** 会话内的人工确认检查点卡片：陈述冻结 / 语义审查。 */
export function CheckpointCard({
    checkpoint,
    agentName,
    onSign,
    onReject,
}: CheckpointCardProps): React.JSX.Element {
    const signed = checkpoint.signed;
    return (
        <section className={styles.card} data-signed={signed}>
            <header className={styles.head}>
                <div className={styles.headText}>
                    <span className={styles.title}>陈述冻结 · 语义审查</span>
                    <span className={styles.subtitle}>
                        {agentName} 已挂起，签字后进入证明阶段
                    </span>
                </div>
            </header>

            <CheckpointBody checkpoint={checkpoint} />

            <footer className={styles.footer}>
                <span className={styles.hint}>
                    {signed ? '已签字冻结，改动需重新走审查。' : '签字后陈述在后续证明中固定。'}
                </span>
                {signed ? null : (
                    <div className={styles.actions}>
                        <Button variant="secondary" size="md" onClick={onReject}>
                            驳回修改
                        </Button>
                        <Button variant="primary" size="md" onClick={onSign}>
                            签字确认
                        </Button>
                    </div>
                )}
            </footer>
        </section>
    );
}
