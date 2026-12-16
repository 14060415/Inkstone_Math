import { useCallback, useEffect, useRef, useState } from 'react';
import { agentOf } from '../data/catalog';
import type { AgentId } from '../data/types';
import verymathCoverUrl from '../assets/agents/verymath-cover.webp';
import coforestCoverUrl from '../assets/agents/coforest-cover.webp';
import sageturingCoverUrl from '../assets/agents/sageturing-cover.webp';
import styles from './AgentIntroCard.module.css';

const AGENT_COVERS: Readonly<Record<AgentId, string>> = {
    verymath: verymathCoverUrl,
    'co-forest': coforestCoverUrl,
    'sage-turing': sageturingCoverUrl,
};

const INTRO_SEEN_KEY = 'inkstone-math-agent-intro-seen-v1';

/** 首次切换自动浮现的展示时长（毫秒）。 */
export const AGENT_INTRO_AUTO_CLOSE_MS = 6_000;

function readSeenAgents(): Set<AgentId> {
    try {
        const raw = localStorage.getItem(INTRO_SEEN_KEY);
        if (!raw) return new Set();
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return new Set(parsed as AgentId[]);
    } catch {
        /* 隐私模式下按未看过处理 */
    }
    return new Set();
}

function writeSeenAgents(seen: ReadonlySet<AgentId>): void {
    try {
        localStorage.setItem(INTRO_SEEN_KEY, JSON.stringify([...seen]));
    } catch {
        /* 隐私模式下忽略写入失败 */
    }
}

/**
 * 首次切换到某个 Agent 时触发一次自动介绍：
 * - 返回当前需要自动展示介绍卡的 `agentId`；
 * - 6 秒后自动关闭，或用户点击卡片外部空白区域 / 按 Esc 立即关闭。
 */
export function useFirstSwitchAgentIntro(): {
    readonly autoIntroAgent: AgentId | null;
    readonly notifyAgentSwitch: (next: AgentId) => void;
    readonly dismissAutoIntro: () => void;
} {
    const [autoIntroAgent, setAutoIntroAgent] = useState<AgentId | null>(null);
    const timerRef = useRef<number | null>(null);

    const clearTimer = useCallback(() => {
        if (timerRef.current !== null) {
            window.clearTimeout(timerRef.current);
            timerRef.current = null;
        }
    }, []);

    const dismissAutoIntro = useCallback(() => {
        clearTimer();
        setAutoIntroAgent(null);
    }, [clearTimer]);

    const notifyAgentSwitch = useCallback(
        (next: AgentId) => {
            const seen = readSeenAgents();
            if (seen.has(next)) {
                dismissAutoIntro();
                return;
            }
            seen.add(next);
            writeSeenAgents(seen);
            clearTimer();
            setAutoIntroAgent(next);
            timerRef.current = window.setTimeout(() => {
                timerRef.current = null;
                setAutoIntroAgent(null);
            }, AGENT_INTRO_AUTO_CLOSE_MS);
        },
        [clearTimer, dismissAutoIntro]
    );

    useEffect(() => {
        if (!autoIntroAgent) return undefined;

        const onPointerDown = (event: PointerEvent): void => {
            const target = event.target as HTMLElement | null;
            if (target?.closest('[data-agent-intro-card="true"]')) return;
            dismissAutoIntro();
        };
        const onKeyDown = (event: KeyboardEvent): void => {
            if (event.key === 'Escape') dismissAutoIntro();
        };

        // 延后到当前点击事件冒泡完成后再挂全局关闭监听，避免本次切换点击立刻把它关掉。
        const attachId = window.setTimeout(() => {
            document.addEventListener('pointerdown', onPointerDown);
            document.addEventListener('keydown', onKeyDown);
        }, 0);

        return () => {
            window.clearTimeout(attachId);
            document.removeEventListener('pointerdown', onPointerDown);
            document.removeEventListener('keydown', onKeyDown);
        };
    }, [autoIntroAgent, dismissAutoIntro]);

    useEffect(() => clearTimer, [clearTimer]);

    return { autoIntroAgent, notifyAgentSwitch, dismissAutoIntro };
}

export interface AgentIntroCardProps {
    readonly agentId: AgentId;
}

/** Agent 介绍卡片：上图下文，配图关联各 Agent 的数学研究场景，外框由 Popover 浮层承担。 */
export function AgentIntroCard({ agentId }: AgentIntroCardProps): React.JSX.Element {
    const agent = agentOf(agentId);

    return (
        <div className={styles.card} data-agent-intro-card="true">
            <div className={styles.media}>
                <img
                    className={styles.image}
                    src={AGENT_COVERS[agentId]}
                    alt={`${agent.introTitle} 示意图`}
                />
            </div>
            <div className={styles.body}>
                <h3 className={styles.title}>{agent.introTitle}</h3>
                <p className={styles.description}>{agent.introDescription}</p>
            </div>
        </div>
    );
}
