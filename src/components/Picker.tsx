import { useCallback, useEffect, useRef, useState } from 'react';
import { Popover, Select } from '@inkstone/ui';
import { DeepSeek } from '@lobehub/icons';
import { ModelIcon } from '@inkstone/icons';
import { AGENTS, MODELS, modelsForAgent } from '../data/catalog';
import type { AgentId } from '../data/types';
import defaultModelIcon from '../assets/models/default.svg';
import internModelIcon from '../assets/models/intern.svg';
import glmModelIcon from '../assets/models/glm.svg';
import { AgentIcon } from './AgentIcon';
import { AgentIntroCard } from './AgentIntroCard';
import styles from './Picker.module.css';

function ModelVendorIcon({ modelId }: { readonly modelId: string }): React.JSX.Element {
    if (modelId === 'default') {
        return <img className={styles.modelVendorIcon} src={defaultModelIcon} width={18} height={18} alt="" aria-hidden="true" />;
    }
    if (modelId === 'glm-5.3') {
        return (
            <img
                className={`${styles.modelVendorIcon} ${styles.modelVendorIconCompact}`}
                src={glmModelIcon}
                width={18}
                height={18}
                alt=""
                aria-hidden="true"
            />
        );
    }
    if (modelId.startsWith('deepseek')) {
        return <DeepSeek size={18} className={styles.modelVendorIcon} aria-hidden="true" />;
    }
    if (modelId.startsWith('s2') || modelId === 'atria-dawn' || modelId === 'a1-5') {
        return <img className={styles.modelVendorIcon} src={internModelIcon} width={18} height={18} alt="" aria-hidden="true" />;
    }
    return <ModelIcon size={18} className={styles.modelVendorIcon} aria-hidden="true" />;
}

/** 方案一：鼠标悬停在下拉选项上 0.3 秒后在右侧浮现 Agent 介绍卡片。 */
const OPTION_HOVER_INTRO_DELAY_MS = 300;

/**
 * 输入框里的 Agent / 模型选择器直接用规范里的 Select：触发器、下拉面板的圆角、细边框、
 * 阴影、分组标题字阶、选项行高都由 UIProviders 注入的 token 决定，不手绘弹层。
 * 触发器去掉外框（borderless），与输入区同处一块画布。
 */

const AGENT_OPTIONS = AGENTS.map(agent => ({
    value: agent.id,
    label: (
        <span className={styles.option}>
            <AgentIcon agentId={agent.id} size={14} variant="mark" />
            <span className={styles.optionLabel}>{agent.shortName}</span>
        </span>
    ),
}));

const MODEL_OPTIONS = MODELS.map(model => ({
    value: model.id,
    name: model.name,
    label: (
        <span className={styles.option}>
            <ModelVendorIcon modelId={model.id} />
            <span className={styles.optionLabel}>{model.name}</span>
        </span>
    ),
    tag: model.tag,
}));

/** Agent 选择器：三选一，默认 VeryMath。 */
export function AgentPicker({
    value,
    onChange,
    disabled,
}: {
    readonly value: AgentId;
    readonly onChange: (next: AgentId) => void;
    readonly disabled?: boolean;
}): React.JSX.Element {
    const [dropdownOpen, setDropdownOpen] = useState(false);
    const [hoveredAgent, setHoveredAgent] = useState<AgentId | null>(null);
    const hoverTimerRef = useRef<number | null>(null);

    const cancelHoverIntro = useCallback(() => {
        if (hoverTimerRef.current !== null) {
            window.clearTimeout(hoverTimerRef.current);
            hoverTimerRef.current = null;
        }
        setHoveredAgent(null);
    }, []);

    const scheduleHoverIntro = useCallback((target: AgentId) => {
        if (hoverTimerRef.current !== null) {
            window.clearTimeout(hoverTimerRef.current);
        }
        hoverTimerRef.current = window.setTimeout(() => {
            hoverTimerRef.current = null;
            setHoveredAgent(target);
        }, OPTION_HOVER_INTRO_DELAY_MS);
    }, []);

    useEffect(() => cancelHoverIntro, [cancelHoverIntro]);

    return (
        <Select
            value={value}
            onChange={next => {
                cancelHoverIntro();
                onChange(next as AgentId);
            }}
            onOpenChange={open => {
                setDropdownOpen(open);
                if (!open) cancelHoverIntro();
            }}
            disabled={disabled}
            variant="borderless"
            size="small"
            aria-label="选择研究 Agent"
            className={styles.agentSelect}
            options={AGENT_OPTIONS}
            /* 触发器只显示名称；下拉里每项多一行 13px 灰字说清「什么时候选它」。
               用 optionRender 而不是把两行塞进 label，否则触发器也会被撑成两行。 */
            optionRender={option => {
                const agent = AGENTS.find(candidate => candidate.id === option.value);
                if (!agent) return option.label;
                return (
                    <span
                        className={styles.agentOption}
                        onMouseEnter={() => scheduleHoverIntro(agent.id)}
                        onMouseLeave={cancelHoverIntro}
                    >
                        <span className={styles.agentOptionHead}>
                            <AgentIcon agentId={agent.id} size={14} variant="mark" />
                            <span className={styles.optionLabel}>{agent.shortName}</span>
                        </span>
                        <span className={styles.agentOptionHint}>{agent.scenario}</span>
                    </span>
                );
            }}
            /* 锚定在整块下拉面板外侧右上方，避免被选项内边距或右侧对勾占位导致与下拉框重叠。 */
            popupRender={menu => (
                <Popover
                    appearance="content"
                    placement="rightTop"
                    arrow={false}
                    trigger={[]}
                    open={dropdownOpen && hoveredAgent !== null}
                    content={hoveredAgent ? <AgentIntroCard agentId={hoveredAgent} /> : null}
                >
                    <div>{menu}</div>
                </Popover>
            )}
            /* 弹层不再跟触发器同宽：两行文案需要更宽的面板，否则说明会被折行。
               root 管面板宽度，listItem 管每项的行高（antd 默认把行高钉死，两行会被压扁）。 */
            popupMatchSelectWidth={false}
            classNames={{ popup: { root: styles.agentPopup, listItem: styles.agentItem } }}
        />
    );
}

/** 模型选择器：对齐 Figma「模型选择（2793:26352）」：左侧 16px 厂商图标 + 模型名，右侧对齐标签 + 16px 勾选槽。 */
export function ModelPicker({
    value,
    agentId,
    onChange,
    disabled,
}: {
    readonly value: string;
    readonly agentId?: AgentId;
    readonly onChange: (next: string) => void;
    readonly disabled?: boolean;
}): React.JSX.Element {
    const allowedIds = new Set(modelsForAgent(agentId).map(model => model.id));
    const options = MODEL_OPTIONS.filter(option => allowedIds.has(option.value));
    return (
        <Select
            value={value}
            onChange={onChange}
            disabled={disabled}
            variant="borderless"
            size="small"
            placement="bottomRight"
            popupMatchSelectWidth={false}
            listHeight={240}
            aria-label="选择底座模型"
            className={styles.modelSelect}
            classNames={{ popup: { root: styles.modelPopup, listItem: styles.modelItem } }}
            options={options}
            optionRender={option => {
                const modelId = String(option.value ?? '');
                const selected = modelId === value;
                return (
                    <span className={styles.modelOption} data-selected={selected ? 'true' : undefined}>
                        <span className={styles.modelOptionMain}>
                            <ModelVendorIcon modelId={modelId} />
                            <span className={styles.modelOptionLabel}>
                                {(option.data as { name?: string }).name ?? option.label}
                            </span>
                        </span>
                        <span className={styles.modelOptionMeta}>
                            {(option.data as { tag?: string }).tag}
                        </span>
                    </span>
                );
            }}
        />
    );
}
