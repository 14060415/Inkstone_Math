import { useEffect, useState } from 'react';
import type { AgentId } from '../data/types';
import styles from './ModeAsciiArt.module.css';

const COLS = 44;
const ROWS = 7;

type Tone = 0 | 1 | 2 | 3 | 4;

interface Cell {
    char: string;
    tone: Tone;
}

type Grid = Cell[][];

function makeGrid(): Grid {
    return Array.from({ length: ROWS }, () =>
        Array.from({ length: COLS }, () => ({ char: ' ', tone: 0 as Tone }))
    );
}

function setCell(grid: Grid, r: number, c: number, char: string, tone: Tone): void {
    if (r >= 0 && r < ROWS && c >= 0 && c < COLS) {
        grid[r][c] = { char, tone };
    }
}

/** 研读计算：双频干涉波与点阵场（纯图形） */
function renderReadingCalc(t: number): Grid {
    const grid = makeGrid();
    const glyphs = [' ', '·', '∘', '◦', '○', '●'];

    for (let r = 0; r < ROWS; r += 1) {
        const ny = (r / (ROWS - 1)) * 2 - 1;
        for (let c = 0; c < COLS; c += 1) {
            const nx = (c / (COLS - 1)) * 2 - 1;
            const env = Math.max(0, 1 - nx * nx * 0.92);
            const w1 = Math.sin(nx * 5.2 - t * 1.5) * 0.52 * env;
            const w2 = Math.cos(nx * 8.4 + t * 1.1) * 0.28 * env;
            const d1 = Math.abs(ny - w1);
            const d2 = Math.abs(ny - w2);
            const d = Math.min(d1, d2 * 1.15);

            const intensity = Math.max(0, (1 - d * 2.15) * env);
            if (intensity > 0.14) {
                const idx = Math.min(glyphs.length - 1, Math.ceil(intensity * (glyphs.length - 1)));
                const tone = Math.min(4, Math.max(1, Math.ceil(intensity * 4))) as Tone;
                setCell(grid, r, c, glyphs[idx], tone);
            } else if ((r + c) % 4 === 0 && env > 0.35) {
                setCell(grid, r, c, '·', 1);
            }
        }
    }
    return grid;
}

/** 探索证明：横向（左→右）多层分支证明树 + 跨分支依赖与光脉（纯图形） */
function renderExploreProof(t: number): Grid {
    const grid = makeGrid();
    const wave = (t * 1.15) % 4.5;

    const pulseTone = (level: number): Tone => {
        const dist = Math.abs(wave - level);
        if (dist < 0.55) return 4;
        if (dist < 1.15) return 3;
        return 2;
    };

    const drawH = (r: number, c1: number, c2: number, tone: Tone, dash = false): void => {
        for (let c = c1; c <= c2; c += 1) setCell(grid, r, c, dash ? '┄' : '─', tone);
    };

    // 淡点阵底纹
    for (let r = 0; r < ROWS; r += 2) {
        for (let c = 3; c < COLS - 2; c += 6) setCell(grid, r, c, '·', 1);
    }

    // 第 0 层：左侧根节点
    const t0 = pulseTone(0);
    setCell(grid, 3, 2, t0 === 4 ? '◈' : '◇', t0);
    drawH(3, 3, 6, 2);
    setCell(grid, 3, 7, '┼', 2);
    setCell(grid, 2, 7, '│', 2);
    setCell(grid, 4, 7, '│', 2);
    setCell(grid, 1, 7, '╭', 2);
    setCell(grid, 5, 7, '╰', 2);
    drawH(1, 8, 11, 2);
    drawH(3, 8, 11, 2);
    drawH(5, 8, 11, 2);

    // 第 1 层：三路主分支节点
    const t1 = pulseTone(1);
    setCell(grid, 1, 12, t1 === 4 ? '◉' : '○', t1);
    setCell(grid, 3, 12, t1 === 4 ? '◈' : '◇', t1);
    setCell(grid, 5, 12, t1 === 4 ? '◉' : '○', t1);
    // 跨分支虚线依赖
    setCell(grid, 2, 12, '┆', 1);
    setCell(grid, 4, 12, '┆', 1);

    // 第 1 → 2 层连接
    drawH(1, 13, 17, 2);
    setCell(grid, 1, 18, '┤', 2);
    setCell(grid, 0, 18, '╭', 2);
    setCell(grid, 2, 18, '╰', 2);
    drawH(0, 19, 23, 2);
    drawH(2, 19, 23, 2);

    drawH(3, 13, 23, 1, true);

    drawH(5, 13, 17, 2);
    setCell(grid, 5, 18, '┤', 2);
    setCell(grid, 4, 18, '╭', 2);
    setCell(grid, 6, 18, '╰', 2);
    drawH(4, 19, 23, 2);
    drawH(6, 19, 23, 2);

    // 第 2 层：五个中间引理节点
    const t2 = pulseTone(2);
    [0, 2, 3, 4, 6].forEach(r => {
        setCell(grid, r, 24, t2 === 4 ? '◈' : '◇', r === 3 ? 2 : t2);
    });

    // 第 2 → 3 层连接与叶节点收束
    drawH(0, 25, 31, 1);
    setCell(grid, 0, 32, '┬', 1);
    drawH(0, 33, 38, 1);
    setCell(grid, 1, 32, '╰', 1);
    drawH(1, 33, 38, 1);

    drawH(2, 25, 38, 1);
    drawH(3, 25, 34, 1, true);
    drawH(4, 25, 38, 1);

    drawH(6, 25, 31, 1);
    setCell(grid, 6, 32, '┴', 1);
    drawH(6, 33, 38, 1);
    setCell(grid, 5, 32, '╭', 1);
    drawH(5, 33, 38, 1);

    const t3 = pulseTone(3);
    const leaves: [number, number, string, Tone][] = [
        [0, 39, t3 === 4 ? '●' : '∘', t3],
        [1, 39, '✕', 2],
        [2, 39, t3 === 4 ? '◈' : '∘', t3],
        [3, 35, '∘', 2],
        [4, 39, t3 === 4 ? '◈' : '∘', t3],
        [5, 39, '✕', 2],
        [6, 39, t3 === 4 ? '●' : '∘', t3],
    ];
    leaves.forEach(([r, c, sym, tone]) => setCell(grid, r, c, sym, tone));

    return grid;
}

/** 形式化验证：轻盈稀疏的 3D 缓慢旋转拓扑环面晶格 */
function renderFormalVerify(t: number): Grid {
    const grid = makeGrid();
    const zbuf = Array.from({ length: ROWS }, () => Array.from({ length: COLS }, () => -Infinity));
    const shades = [' ', '·', '·', ':', '∘', '◦', '◇'];

    // 放缓旋转角速度，与研读计算的波动节奏保持一致的舒缓感
    const A = t * 0.26;
    const B = t * 0.16;
    const cosA = Math.cos(A);
    const sinA = Math.sin(A);
    const cosB = Math.cos(B);
    const sinB = Math.sin(B);

    const R1 = 0.78;
    const R2 = 1.9;

    // 稀疏网格采样，只保留轻盈的几何骨架与高光点
    for (let theta = 0; theta < Math.PI * 2; theta += 0.34) {
        const cost = Math.cos(theta);
        const sint = Math.sin(theta);
        for (let phi = 0; phi < Math.PI * 2; phi += 0.16) {
            const cosp = Math.cos(phi);
            const sinp = Math.sin(phi);

            const cx = R2 + R1 * cost;
            const cy = R1 * sint;

            const x = cx * (cosB * cosp + sinA * sinB * sinp) - cy * cosA * sinB;
            const y = cx * (sinB * cosp - sinA * cosB * sinp) + cy * cosA * cosB;
            const z = 5.4 + cosA * cx * sinp + cy * sinA;
            const ooz = 1 / z;

            const xp = Math.round((COLS - 1) / 2 + 27 * ooz * x);
            const yp = Math.round((ROWS - 1) / 2 - 7.2 * ooz * y);

            const lum =
                cosp * cost * sinB -
                cosA * cost * sinp -
                sinA * sint +
                cosB * (cosA * sint - cost * sinA * sinp);

            if (yp >= 0 && yp < ROWS && xp >= 0 && xp < COLS && ooz > zbuf[yp][xp]) {
                zbuf[yp][xp] = ooz;
                const norm = Math.max(0, Math.min(1, (lum + 0.85) / 2.0));
                if (norm < 0.28) continue;
                const idx = Math.min(shades.length - 1, Math.floor(norm * shades.length));
                const tone = (norm > 0.78 ? 3 : norm > 0.5 ? 2 : 1) as Tone;
                setCell(grid, yp, xp, shades[idx], tone);
            }
        }
    }
    return grid;
}

function renderGrid(agentId: AgentId, t: number): Grid {
    if (agentId === 'co-forest') return renderExploreProof(t);
    if (agentId === 'sage-turing') return renderFormalVerify(t);
    return renderReadingCalc(t);
}

const TONE_CLASS: Record<Tone, string> = {
    0: styles.t0,
    1: styles.t1,
    2: styles.t2,
    3: styles.t3,
    4: styles.t4,
};

const CYCLE_ORDER: readonly AgentId[] = ['verymath', 'co-forest', 'sage-turing'];
const CYCLE_INTERVAL_MS = 5000;

function AsciiSlide({
    agentId,
    active,
}: {
    readonly agentId: AgentId;
    readonly active: boolean;
}): React.JSX.Element {
    const [grid, setGrid] = useState<Grid>(() => renderGrid(agentId, 0.8));

    useEffect(() => {
        if (!active) return undefined;
        const reduced =
            typeof window !== 'undefined' &&
            window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        if (reduced) {
            setGrid(renderGrid(agentId, 1.2));
            return undefined;
        }

        let rafId = 0;
        let lastDraw = 0;
        const start = performance.now();

        const tick = (now: number): void => {
            if (now - lastDraw >= 85) {
                lastDraw = now;
                const elapsed = (now - start) / 1000;
                setGrid(renderGrid(agentId, elapsed));
            }
            rafId = window.requestAnimationFrame(tick);
        };

        rafId = window.requestAnimationFrame(tick);
        return () => window.cancelAnimationFrame(rafId);
    }, [agentId, active]);

    return (
        <pre className={styles.art} data-active={active}>
            {grid.map((row, rIdx) => (
                <span key={rIdx} className={styles.row}>
                    {row.map((cell, cIdx) =>
                        cell.tone === 0 ? (
                            cell.char
                        ) : (
                            <span key={cIdx} className={TONE_CLASS[cell.tone]}>
                                {cell.char}
                            </span>
                        )
                    )}
                </span>
            ))}
        </pre>
    );
}

export function ModeAsciiArt({
    agentId,
    cycle = false,
}: {
    readonly agentId: AgentId;
    /** 方案一：按 5 秒间隔在三幅配图间平滑轮播。 */
    readonly cycle?: boolean;
}): React.JSX.Element {
    const [cycleIndex, setCycleIndex] = useState(0);

    useEffect(() => {
        if (!cycle) return undefined;
        const timer = window.setInterval(() => {
            setCycleIndex(current => (current + 1) % CYCLE_ORDER.length);
        }, CYCLE_INTERVAL_MS);
        return () => window.clearInterval(timer);
    }, [cycle]);

    const activeId = cycle ? CYCLE_ORDER[cycleIndex] : agentId;

    return (
        <div className={styles.wrap} aria-hidden="true">
            {CYCLE_ORDER.map(id => (
                <AsciiSlide key={id} agentId={id} active={id === activeId} />
            ))}
        </div>
    );
}
