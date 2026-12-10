/**
 * 前端数据与 OrbitChat / Adapter 协议的轻量适配工具。
 * 统一处理文件字节数格式化、artifact 路径解析与 agent_events 状态映射。
 */

import type { Activity, AgentEventStatus } from '../data/types';

/** 将字节数（number）或原型阶段的人类可读串统一格式化为展示文本。 */
export function formatFileSize(size: string | number): string {
    if (typeof size === 'string') return size;
    if (!Number.isFinite(size) || size < 0) return '—';
    if (size < 1024) return `${Math.round(size)} B`;
    if (size < 1024 * 1024) return `${(size / 1024).toFixed(1).replace(/\.0$/u, '')} KB`;
    return `${(size / 1024 / 1024).toFixed(1)} MB`;
}

/** 将 string | number 形态的文件大小统一折算为字节数，用于汇总计算。 */
export function parseFileSizeBytes(size: string | number): number {
    if (typeof size === 'number') return Number.isFinite(size) && size > 0 ? size : 0;
    const match = /([\d.]+)\s*(B|KB|MB|GB)/iu.exec(size);
    if (!match) return 0;
    const value = Number(match[1]);
    if (!Number.isFinite(value)) return 0;
    const unit = match[2].toUpperCase();
    const factor = unit === 'GB' ? 1024 ** 3 : unit === 'MB' ? 1024 ** 2 : unit === 'KB' ? 1024 : 1;
    return value * factor;
}

/** 将 OrbitChat `agent_events` 的标准 5 态映射为 AgentTrace 展示状态。 */
export function toActivityStatus(status: AgentEventStatus): Activity['status'] {
    switch (status) {
        case 'COMPLETED':
            return 'done';
        case 'FAILED':
        case 'TIMEOUT':
            return 'failed';
        case 'RUNNING':
        case 'PENDING':
        default:
            return 'running';
    }
}
