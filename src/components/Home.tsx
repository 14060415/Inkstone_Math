import { useCallback, useEffect, useRef, useState } from 'react';
import { Button, Popover, Segmented } from '@inkstone/ui';
import { ArrowUpRightIcon } from '@inkstone/icons';
import { CASE_CONVERSATIONS } from '../data/cases';
import { AGENT_MODES, modeOf } from '../data/catalog';
import type { PlanId } from '../data/plan';
import type { AgentId, WorkspaceFile } from '../data/types';
import { useSwellBackdrop } from '../lib/hero-backdrop';
import { AgentIcon } from './AgentIcon';
import { AgentIntroCard, useFirstSwitchAgentIntro } from './AgentIntroCard';
import { Composer } from './Composer';
import type { ComposerProps } from './Composer';
import { ModeAsciiArt } from './ModeAsciiArt';
import styles from './Home.module.css';

interface CaseExample {
    readonly agentId: AgentId;
    /** 案例会话 id：点选直接跳进这条会话，读它的问句、思考与产物。 */
    readonly conversationId: string;
    /** 产物类型：首页按钮上最先看到的那几个字，说明「点进去能拿到什么」。 */
    readonly kind: string;
    /** 会话标题，作为按钮主体的说明文字。 */
    readonly title: string;
}

/** 产物类型标签：与 cases.ts 的九个案例一一对应，改数据时这里要同步。 */
const CASE_KIND: Record<string, string> = {
    'case-reading': '研读笔记',
    'case-tree': '证明探索树',
    'case-proof': '证明稿与自查',
    'case-experiment': '计算实验',
    'case-model': '数学模型',
    'case-lean': 'Lean 形式化',
    'case-report': '研究报告',
    'case-paper': '论文与讲稿',
    'case-method': '可复用清单',
    'case-diffusion-schedule': '扩散调度',
    'case-stream-consistency': '在线学习',
    'case-cyclic-subgroup-gcd': '群论代数',
    'case-admm-counterexample': '反例构造',
    'case-energy-lean': 'Lean 形式化',
    'case-galois-lattice': '符号计算',
    'case-ricci-parallel': '并行方案一',
    'case-ricci-parallel-split': '并行方案二',
    'case-projection-set': '极值组合',
    'case-river-eigenfunction': '谱理论',
    'case-hyperbolic-choquard': '临界变分',
    'case-box-projection': '可行性证明',
    'case-array-rigidity': '不等式与刚性',
    'case-sign-matrix': '反例构造',
};

const CASE_BY_ID = new Map(CASE_CONVERSATIONS.map(conversation => [conversation.id, conversation]));

function caseEntry(conversationId: string): CaseExample {
    const conversation = CASE_BY_ID.get(conversationId);
    if (!conversation) throw new Error(`首页引用了不存在的案例：${conversationId}`);
    return {
        agentId: conversation.agentId,
        conversationId,
        kind: CASE_KIND[conversationId] ?? '产物',
        title: conversation.title,
    };
}

/**
 * 方案一的 6 条入口：覆盖三个 Agent、六个不同产物类型。
 * 点选不再只是「把问句填进输入框」——直接打开对应的案例会话，用户先看到产物再决定要不要自己问。
 */
const PLAN_ONE_CASES: readonly CaseExample[] = [
    'case-reading',
    'case-tree',
    'case-proof',
    'case-experiment',
    'case-lean',
    'case-paper',
].map(caseEntry);

/**
 * 方案二：按「研读计算 / 探索证明 / 形式化验证」三个模式各挑 3 条最贴合的案例。
 * 个别案例产自另一个 Agent（按钮点开即见会话头部的 Agent 标识），保留是为了让每个模式都有一组完整预览，
 * 而不是让某个模式只剩一条。
 */
const PLAN_TWO_CASES: Readonly<Record<AgentId, readonly CaseExample[]>> = {
    verymath: ['case-admm-counterexample', 'case-energy-lean', 'case-galois-lattice'].map(caseEntry),
    'co-forest': [
        'case-box-projection',
        'case-array-rigidity',
        'case-sign-matrix',
    ].map(caseEntry),
    'sage-turing': [
        'case-diffusion-schedule',
        'case-stream-consistency',
        'case-cyclic-subgroup-gcd',
    ].map(caseEntry),
};

/** 方案二：三个入口与三个 Agent 一一对应，值沿用 AgentId，不再造一套 id。 */
const MODE_OPTIONS = AGENT_MODES.map(mode => ({
    value: mode.id,
    /* 胶囊只放中文入口名（16px）；Agent 名与输入提示合并到下方一行说明里。 */
    label: <span className={styles.modeOption}>{mode.title}</span>,
}));

export type HomeProps = Omit<
    ComposerProps,
    | 'variant'
    | 'placeholder'
    | 'value'
    | 'onValueChange'
    | 'focusToken'
    | 'showAgentPicker'
    | 'seedAttachments'
    | 'seedToken'
    | 'agentId'
    | 'onAgentChange'
> & {
    readonly plan: PlanId;
    readonly onPlanChange: (next: PlanId) => void;
    /** 首页是唯一能选 Agent 的地方：新建会话时定下来，进了对话页就不再改。 */
    readonly agentId: AgentId;
    readonly onAgentChange: (next: AgentId) => void;
    /** 首页点击案例填入后，用户点击发送按钮才进入该案例的流式输出对话页。 */
    readonly onOpenCase: (
        conversationId: string,
        prompt?: string,
        attachments?: readonly WorkspaceFile[]
    ) => void;
};

const HERO_SLOGANS: readonly string[] = [
    '从猜想到定理',
    '与端砚共探数学边界',
    '让每一次数学推导都有迹可循',
    '探索、推演与证明',
    '研思有据，证明可核',
    '沉思于此，求证于斯',
    '今天想攻克哪个数学问题？',
    '从一个问题开始今天的推演',
];

const LAST_SLOGAN_KEY = 'inkstone-math-last-slogan-v1';

/** 每次刷新页面随机抽取一条 slogan，并尽量避免与上一次刷新重复。 */
function pickInitialSlogan(): string {
    let last: string | null = null;
    try {
        last = sessionStorage.getItem(LAST_SLOGAN_KEY);
    } catch {
        /* 隐私模式下忽略 */
    }
    const candidates = HERO_SLOGANS.filter(item => item !== last);
    const pool = candidates.length ? candidates : HERO_SLOGANS;
    const picked = pool[Math.floor(Math.random() * pool.length)];
    try {
        sessionStorage.setItem(LAST_SLOGAN_KEY, picked);
    } catch {
        /* 隐私模式下忽略 */
    }
    return picked;
}

const INITIAL_HERO_SLOGAN = pickInitialSlogan();

function useTypewriterSlogan(target: string): { readonly count: number; readonly done: boolean } {
    const [count, setCount] = useState<number>(() => {
        if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            return target.length;
        }
        return 0;
    });

    useEffect(() => {
        if (count >= target.length) return undefined;
        /* 柔和缓动节奏：首字轻启、中段流畅、末两字自然放缓落笔。 */
        const remaining = target.length - count;
        const stepMs = count === 0 ? 140 : remaining <= 2 ? 105 : 74;
        const timer = window.setTimeout(() => {
            setCount(current => Math.min(target.length, current + 1));
        }, stepMs);
        return () => window.clearTimeout(timer);
    }, [count, target]);

    return { count, done: count >= target.length };
}

export function Home({ onOpenCase, ...composerProps }: HomeProps): React.JSX.Element {
    const slogan = useTypewriterSlogan(INITIAL_HERO_SLOGAN);
    const [draft, setDraft] = useState('');
    const [focusToken, setFocusToken] = useState(0);
    const [seedAttachments, setSeedAttachments] = useState<readonly WorkspaceFile[]>([]);
    const [seedToken, setSeedToken] = useState(0);
    const [pendingCaseId, setPendingCaseId] = useState<string | null>(null);

    /* 动态背景：铺在整块 hero 之下，整列内容（标题 / 输入框 / 案例 / 脚注）都留空。 */
    const homeRef = useRef<HTMLDivElement>(null);
    const contentRef = useRef<HTMLDivElement>(null);
    useSwellBackdrop(homeRef, contentRef);

    /** 当前模式：胶囊选中项与下方说明行共用同一份数据，避免两处各读一次。 */
    const agentId = composerProps.agentId ?? 'verymath';
    const mode = modeOf(agentId);
    const cases = PLAN_TWO_CASES[agentId];

    /* 方案二 Agent 介绍卡：首次切换到对应模式自动浮现（6s 或点击空白处关闭），
       后续鼠标在说明行停留 300ms 后浮现，路过扫过不误触，移出热区即消失。 */
    const { autoIntroAgent, notifyAgentSwitch } = useFirstSwitchAgentIntro();
    const [hintHovered, setHintHovered] = useState(false);
    const hintHoverTimerRef = useRef<number | null>(null);

    const cancelHintHover = useCallback(() => {
        if (hintHoverTimerRef.current !== null) {
            window.clearTimeout(hintHoverTimerRef.current);
            hintHoverTimerRef.current = null;
        }
        setHintHovered(false);
    }, []);

    const scheduleHintHover = useCallback(() => {
        if (hintHoverTimerRef.current !== null) {
            window.clearTimeout(hintHoverTimerRef.current);
        }
        hintHoverTimerRef.current = window.setTimeout(() => {
            hintHoverTimerRef.current = null;
            setHintHovered(true);
        }, 300);
    }, []);

    useEffect(() => cancelHintHover, [cancelHintHover]);

    const handleModeChange = useCallback(
        (next: AgentId) => {
            cancelHintHover();
            setPendingCaseId(null);
            if (next !== agentId) {
                notifyAgentSwitch(next);
            }
            composerProps.onAgentChange(next);
        },
        [agentId, cancelHintHover, composerProps, notifyAgentSwitch]
    );

    const fillCase = useCallback((conversationId: string) => {
        const conversation = CASE_BY_ID.get(conversationId);
        if (!conversation) return;
        const userMessage = conversation.messages.find(message => message.role === 'user');
        const uploads = conversation.files.filter(file => file.category === 'upload');
        setDraft(userMessage?.content ?? conversation.title);
        setSeedAttachments(uploads);
        setPendingCaseId(conversationId);
        setFocusToken(current => current + 1);
        setSeedToken(current => current + 1);
    }, []);

    const handleHomeSend = useCallback(
        (text: string, attachments: readonly WorkspaceFile[]) => {
            if (pendingCaseId) {
                const targetId = pendingCaseId;
                setPendingCaseId(null);
                onOpenCase(targetId, text, attachments);
                return;
            }
            composerProps.onSend(text, attachments);
        },
        [composerProps, onOpenCase, pendingCaseId]
    );

    return (
        <div className={styles.home} ref={homeRef}>
            {agentId === 'sage-turing' ? (
                <div className={styles.parallelDemoBar} aria-label="多智能体并行演示入口">
                    <Button
                        variant="soft"
                        size="xs"
                        onClick={() => fillCase('case-ricci-parallel')}
                    >
                        多智能体并行演示
                    </Button>
                </div>
            ) : null}
            <div className={styles.content} ref={contentRef}>
                <header className={styles.hero} data-plan="two">
                    <ModeAsciiArt agentId={agentId} />
                    <h1 className={styles.title} aria-label={INITIAL_HERO_SLOGAN}>
                        <span className={styles.titleTyped} aria-hidden="true">
                            {Array.from(INITIAL_HERO_SLOGAN).map((char, index) => (
                                <span
                                    key={index}
                                    className={styles.titleChar}
                                    data-visible={index < slogan.count ? 'true' : 'false'}
                                >
                                    {char}
                                </span>
                            ))}
                        </span>
                    </h1>

                    <div className={styles.modes}>
                        {/* 外壳：白底 + 描边 + 轻投影，包住暖灰轨道。 */}
                        <div className={styles.modesShell}>
                            <Segmented
                                size="md"
                                shape="round"
                                options={MODE_OPTIONS}
                                value={agentId}
                                onChange={next => handleModeChange(next as AgentId)}
                                className={styles.modeSegmented}
                                classNames={{ label: styles.modeLabel }}
                                aria-label="选择 Agent 模式"
                            />
                        </div>
                        <Popover
                            appearance="content"
                            placement="rightTop"
                            arrow={false}
                            trigger={[]}
                            open={autoIntroAgent === agentId || hintHovered}
                            content={<AgentIntroCard agentId={agentId} />}
                        >
                            <p
                                className={styles.modeHint}
                                onMouseEnter={scheduleHintHover}
                                onMouseLeave={cancelHintHover}
                            >
                                <span className={styles.modeHintAgent}>
                                    <AgentIcon agentId={agentId} size={16} variant="logo" />
                                    {mode.agentName}
                                </span>
                                <span aria-hidden="true"> · </span>
                                {mode.hint}
                            </p>
                        </Popover>
                    </div>
                </header>

                <div className={styles.composer}>
                    <Composer
                        {...composerProps}
                        showAgentPicker={false}
                        variant="hero"
                        placeholder="描述一个数学问题、猜想，或者直接粘贴一段论文片段……"
                        value={draft}
                        onValueChange={next => {
                            setDraft(next);
                            setPendingCaseId(null);
                        }}
                        focusToken={focusToken}
                        seedAttachments={seedAttachments}
                        seedToken={seedToken}
                        onSend={handleHomeSend}
                    />
                </div>

                <section className={styles.cases} aria-label="产物案例">
                    <div className={styles.suggestions} data-plan="two">
                        {cases.map(example => (
                            <Button
                                key={example.conversationId}
                                variant="soft"
                                size="md"
                                className={styles.caseButton}
                                title={`${example.kind} · ${example.title}`}
                                onClick={() => fillCase(example.conversationId)}
                            >
                                <span className={styles.caseText}>
                                    <span className={styles.caseKind}>{example.kind}</span>
                                    <span className={styles.caseTitle}>{example.title}</span>
                                </span>
                            </Button>
                        ))}
                    </div>
                    {/* 固定预留底部入口槽位高度，避免切换到「全自动证明」时整块内容因高度变化上下位移。 */}
                    <div className={styles.leanApply}>
                        {agentId === 'sage-turing' ? (
                            <Button
                                variant="link"
                                size="sm"
                                className={styles.leanApplyLink}
                                onClick={() =>
                                    window.open(
                                        'https://wangqy031216-cloud.github.io/turing-agent/request.html',
                                        '_blank',
                                        'noopener,noreferrer'
                                    )
                                }
                            >
                                联系团队，体验完整版形式化验证
                                <ArrowUpRightIcon size={14} aria-hidden="true" />
                            </Button>
                        ) : null}
                    </div>
                </section>
            </div>
        </div>
    );
}
