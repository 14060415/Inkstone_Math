import {
    BinaryIcon,
    ScrollIcon,
    ShieldCheckIcon,
    SigmaIcon,
    SquareFunctionIcon,
    TreeDeciduousIcon,
} from '@inkstone/icons';
import verymathLogoUrl from '../assets/agents/verymath-logo.png';
import coforestLogoUrl from '../assets/agents/coforest-logo.png';
import sageturingLogoUrl from '../assets/agents/sageturing-logo.png';
import verymathPixelUrl from '../assets/agents/verymath-pixel.svg';
import coforestPixelUrl from '../assets/agents/coforest-pixel.svg';
import sageturingPixelUrl from '../assets/agents/sageturing-pixel.svg';
import type { AgentId } from '../data/types';

type IconComponent = React.ComponentType<{ size?: number; 'aria-hidden'?: boolean }>;

/**
 * 三套识别符号：
 * - logo：三个 Agent 的品牌图形（16×16 等比展示），用于首页模式说明与侧栏会话列表；
 * - mark：二进制 / 卷轴 / 函数方框，用于通用导航标识；
 * - classic：求和号 / 树 / 盾形对勾，沿用推导、递归、验证的隐喻，消息正文头继续用它。
 */
const LOGOS: Record<AgentId, string> = {
    verymath: verymathLogoUrl,
    'co-forest': coforestLogoUrl,
    'sage-turing': sageturingLogoUrl,
};

const PIXELS: Record<AgentId, string> = {
    verymath: verymathPixelUrl,
    'co-forest': coforestPixelUrl,
    'sage-turing': sageturingPixelUrl,
};

const MARKS: Record<AgentId, IconComponent> = {
    verymath: BinaryIcon,
    'co-forest': ScrollIcon,
    'sage-turing': SquareFunctionIcon,
};

const CLASSIC: Record<AgentId, IconComponent> = {
    verymath: SigmaIcon,
    'co-forest': TreeDeciduousIcon,
    'sage-turing': ShieldCheckIcon,
};

export function AgentIcon({
    agentId,
    size = 16,
    variant = 'classic',
}: {
    readonly agentId: AgentId;
    readonly size?: number;
    readonly variant?: 'classic' | 'mark' | 'logo' | 'pixel';
}): React.JSX.Element {
    if (variant === 'logo' || variant === 'pixel') {
        const src = variant === 'pixel' ? PIXELS[agentId] : LOGOS[agentId];
        return (
            <img
                src={src}
                alt=""
                width={size}
                height={size}
                aria-hidden="true"
                style={{ width: size, height: size, objectFit: 'contain', display: 'block', flex: 'none' }}
            />
        );
    }
    const Icon = (variant === 'mark' ? MARKS : CLASSIC)[agentId];
    return <Icon size={size} aria-hidden />;
}
