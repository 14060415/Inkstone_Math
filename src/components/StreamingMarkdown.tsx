import { useEffect, useMemo, useState } from 'react';
import { renderMarkdown } from '../lib/markdown';
import styles from './StreamingMarkdown.module.css';

/** 流式输出期间向宿主广播的「文字在长」事件：对话区据此在贴底时跟随滚动。 */
export const STREAM_TICK_EVENT = 'inkstone:stream-tick';

const REDUCED_MOTION =
    typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** 每 24ms 走一拍；整段约 110 拍（≈2.6s）播完，长文自动加大步长。
 *  小批量连续出现、无闪烁光标——对齐 WorkBuddy 的平滑流式输出形式。 */
const TICK_MS = 24;
const TOTAL_TICKS = 110;

export interface StreamingMarkdownProps {
    readonly content: string;
    /** true 时按打字机节奏逐字出场；false（历史消息）直接完整呈现。 */
    readonly streaming: boolean;
    readonly className?: string;
    readonly onClick?: React.MouseEventHandler<HTMLDivElement>;
    readonly onKeyDown?: React.KeyboardEventHandler<HTMLDivElement>;
}

/**
 * Agent 正文的流式渲染：按可见字符数截取 Markdown 源再渲染。
 * 渲染器对未闭合的代码块 / 公式 / 粗体按字面或半成品容错，截取中途不会整片崩坏，
 * 呈现效果与真实流式生成一致；截取完成或消息转为非 running 时直接补全。
 */
export function StreamingMarkdown({
    content,
    streaming,
    className,
    onClick,
    onKeyDown,
}: StreamingMarkdownProps): React.JSX.Element {
    const animated = streaming && !REDUCED_MOTION;
    const [length, setLength] = useState(() => (animated ? 0 : content.length));

    useEffect(() => {
        if (!animated) {
            setLength(content.length);
            return undefined;
        }
        setLength(0);
        const step = Math.max(2, Math.ceil(content.length / TOTAL_TICKS));
        const timer = window.setInterval(() => {
            setLength(current => {
                if (current >= content.length) {
                    window.clearInterval(timer);
                    return current;
                }
                return Math.min(content.length, current + step);
            });
        }, TICK_MS);
        return () => window.clearInterval(timer);
    }, [content, animated]);

    const revealing = animated && length < content.length;

    /* 文字在长就广播一拍；宿主只在用户本来贴底时才跟随滚动。 */
    useEffect(() => {
        if (revealing) window.dispatchEvent(new CustomEvent(STREAM_TICK_EVENT));
    }, [length, revealing]);

    const html = useMemo(() => renderMarkdown(content.slice(0, length)), [content, length]);

    return (
        <div
            className={`${styles.stream} ${className ?? ''}`}
            dangerouslySetInnerHTML={{ __html: html }}
            onClick={onClick}
            onKeyDown={onKeyDown}
        />
    );
}
