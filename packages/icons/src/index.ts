/**
 * @inkstone/icons 公共入口。
 *
 * - 官方图标整包转发 lucide-react：它没有顶层副作用，`export *` 不影响 treeshake，
 *   业务侧统一用 `XxxIcon` 后缀形式引入（lucide 对每个图标都提供该别名）。
 * - 自定义图标的源是 ./svg/*.svg（设计师从 Figma 导出），第三方品牌标识放 ./svg/brand/；
 *   `pnpm icons:build` 生成 ./custom/*.ts，props、默认 class、aria-hidden 行为与官方图标完全一致。
 *   代码里不写内联 <svg>，新图形一律先落 svg 文件。
 * - 尺寸与线宽默认值由宿主的 UIProviders 通过 IconProvider 注入，显式 props 优先。
 */
export * from 'lucide-react';
export { LucideProvider as IconProvider } from 'lucide-react';
export type {
    LucideIcon as IconComponent,
    LucideProps as IconProps,
} from 'lucide-react';

export * from './custom';
