import { useEffect, type RefObject } from 'react';
import { background, swell } from 'asciify-engine/kit';
import { defineFieldEffect } from 'asciify-engine/field';

/** 蓝点占比：约 5% 的格子。按 `hash(cell)` 固定，不随帧跳动。 */
const BLUE_SHARE = 0.05;

/**
 * 从设计 Token 读蓝点色。
 *
 * `brand/blue-3`（blue/200 = #B8CEEA）在 `tokens.css` 里正好等于 `--selection-border`，
 * 所以不写死色值：用探针元素让浏览器解析该变量，再换算成 shader 需要的 0–1 分量。
 * 深浅色主题各有一份取值，切换后由 `refreshBlue()` 重读。
 */
function readBlue(host: HTMLElement): { red: number; green: number; blue: number } {
    const probe = document.createElement('span');
    probe.style.color = 'var(--selection-border)';
    probe.style.display = 'none';
    host.appendChild(probe);
    const resolved = getComputedStyle(probe).color;
    host.removeChild(probe);

    const channels = resolved.match(/[\d.]+/g);
    if (!channels || channels.length < 3) {
        /* 读不到就退回中性灰，至少不出现异色。 */
        return { red: 0.72, green: 0.81, blue: 0.92 };
    }
    return {
        red: Number(channels[0]) / 255,
        green: Number(channels[1]) / 255,
        blue: Number(channels[2]) / 255,
    };
}

/**
 * 把约 5% 的点换成品牌蓝。
 *
 * 只改颜色，不碰点距、点径、速度、透明度、clear 留白与光标响应——`shade` 在字段自己的
 * hover / pulse 之后、clear zone 之前运行，所以正文区照样被压干净，交互也不受影响。
 * `hash(cell)` 每格恒定，蓝点是固定的那几颗，不会逐帧闪烁。
 */
const brandSpecks = defineFieldEffect({
    name: 'brand-specks',
    params: { share: BLUE_SHARE, red: 0.72, green: 0.81, blue: 0.92 },
    shade: `
        float pick = hash(cell + vec2(11.0, 37.0));
        float hit = step(pick, params.share);
        ink = mix(ink, vec3(params.red, params.green, params.blue), hit);
        inkAmount = max(inkAmount, hit);
    `,
});

/** 主题切换后重读蓝点色；`params` 一改，字段下一帧就会重绘。 */
function refreshBlue(host: HTMLElement): void {
    const blue = readBlue(host);
    brandSpecks.params.red = blue.red;
    brandSpecks.params.green = blue.green;
    brandSpecks.params.blue = blue.blue;
}

/**
 * 首页 hero 的动态背景：Asciify Swell —— 细点阵随缓慢起伏的波涌动，中间保持安静。
 *
 * 约束（都是为了不抢正文、不影响功能）：
 * - 只挂在首页 hero 上，不进对话页：正文、代码、表格上不铺字符场。
 * - 墨色走 `--ascii-ink`（在 Home.module.css 里由设计 Token 派生），不写死色值，
 *   主题切换时由引擎重新读取；蓝点走 `--selection-border`（= brand/blue-3）。
 * - `clear` 传入整列内容容器：标题、输入框、流程入口、脚注周围全部让开，
 *   字段只在两侧留白处起伏。
 * - 画布由引擎铺在内容之下（`aria-hidden` + `pointer-events: none`），不拦截任何点击、
 *   拖拽与输入；光标响应只是视觉反馈。
 * - 不覆盖 `reducedMotion` / `lazy`：跟随访客的「减少动态效果」设置，离屏自动停绘。
 */
export function useSwellBackdrop(
    host: RefObject<HTMLElement | null>,
    clear: RefObject<HTMLElement | null>
): void {
    useEffect(() => {
        const element = host.current;
        if (!element) return;

        const handle = background(element, {
            preset: swell,
            /* 整列内容都留空：点阵只出现在两侧留白，正文永远落在干净底色上。 */
            clear: clear.current ?? false,
            /* 点阵而非字符：字符在小字号下更容易读成噪点。 */
            mark: 'dot',
            /* 墨色取自设计 Token 派生的变量，主题变化时引擎会重读。 */
            ink: '--ascii-ink',
            /* 点的大小上限：halftone 的最大直径 = cellSize × dotScale，与 dotScale 成正比。
               实测预设默认（dotScale 0.9）单点最大 7.02px，压到 4px（0.9 × 4 / 7.02 ≈ 0.51）；
               点距（cellSize 10）不动，网格疏密不变，只是单点更收敛。 */
            look: { dotScale: 0.51 },
            /* 速度不高于预设默认，页面第一眼要安静。 */
            speed: 0.6,
            /* 再压一档透明度：点阵是底纹，不是内容。 */
            opacity: 0.55,
        });

        /*
         * 字段是惰性挂载的（IntersectionObserver 回调里才建 WebGL context），
         * `background()` 返回时 `handle.field` 可能还是 null，等它出现再挂 effect。
         */
        let frame = 0;
        let tries = 0;
        const attach = (): void => {
            const field = handle.field;
            if (field) {
                refreshBlue(element);
                field.update({ effects: [brandSpecks] });
                return;
            }
            if (++tries > 180) return;
            frame = requestAnimationFrame(attach);
        };
        attach();

        /* 主题切换会改 documentElement 上的 class / data-theme，蓝点跟着重读。 */
        const observer = new MutationObserver(() => {
            refreshBlue(element);
        });
        observer.observe(document.documentElement, {
            attributes: true,
            attributeFilter: ['class', 'data-theme', 'style'],
        });

        return () => {
            cancelAnimationFrame(frame);
            observer.disconnect();
            handle.destroy();
        };
    }, [host, clear]);
}
