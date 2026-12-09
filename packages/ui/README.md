# @inkstone/ui

Renderer 共享 UI primitive 库，基于 antd；源码直出，由宿主 Vite 编译，React / antd 单例由宿主提供。

```
packages/ui/tokens/  design token 源（W3C DTCG）：base.tokens.json 为浅色，themes/ 下每个主题只写覆盖值
packages/ui/src/
  index.ts       具名 re-export 入口，不用 export *
  theme/         主题逻辑：主题清单（theme.ts）、antd 全局映射（antd-base.ts）、
                 UIProviders（antd ConfigProvider、IconProvider 的唯一所有者，按 themeId 选主题）
    generated/   token 脚本生成物，勿手改：tokens.css / tokens.generated.json
    styles/      全局样式：base.css（reset、字体、根排版）、scrollbar.css
    preview/     隔离预览主题（preview-theme.ts）及其 markup.css / svg.css
    stories/     基础层（颜色、字号、尺寸、层级）的 Storybook 展示
  primitives/    antd 控件的薄包装与直出（Dropdown、Modal、Tabs、Table、DateTimePicker…）
  composite/     ConfirmModal、ScrollArea、StatePanel 等组合件
```

`primitives/`、`composite/` 下一个组件一个目录（与 `@inkstone/elements` 一致），同名文件放一起：
`button/button.tsx`、`button.module.css`、`button.stories.tsx`、`input.theme.ts`。目录内不建 index，
入口统一由 `src/index.ts` 具名导出；组合件共用的 `tones/`、`use-*` hook 各占一个目录，
`primitives/antd-anchors.ts` 汇总 antd 直出控件（仅有 story 的控件目录只含 `*.stories.tsx`）。

- `Sidebar*`（`SidebarGroup`、`SidebarGroupLabel`、`SidebarMenu`、`SidebarMenuItem`、`SidebarMenuButton`、
  `SidebarMenuAction`、`SidebarMenuBadge`）是侧栏菜单，拆分与 API 参照 shadcn/ui Sidebar 的菜单部分，外观用侧栏 token；
  `SidebarMenuButton` 默认是按钮，路由跳转用 `render={<Link … />}`（Base UI useRender）换成宿主链接，`isActive`
  铺当前项底色并标 `aria-current="page"`。侧栏外壳、收起与拖拽宽度归各自布局，不提供 Provider。
- `ScrollArea`（基于 Base UI ScrollArea）是悬浮滚动条的滚动区：隐藏原生滚动条，thumb 叠在内容上方、
  不占内容宽度，悬停或滚动时显示；分外框 / 视口 / 内容三层，属性落点见组件注释。
- `theme/styles/scrollbar.css` 是其余原生滚动区（直接写 `overflow` 的元素、antd 内部滚动区）的 webkit
  滚动条外观；宿主入口 `import '@inkstone/ui/scrollbar.css'` 一次，组件本身不 import。
- `Switch` 的 `loading` 与 `disabled` 都会禁用交互；加载结束只解除 loading 本身的锁，
  调用方显式设置的 disabled 仍有效。
- `Tabs` 的方向键从实际聚焦的标签计算下一项；`activeKey` 不匹配任何项时，第一个可用项
  仍可由 Tab 键进入，进入本身不改变选中状态。
- `Dropdown` 的菜单根节点须保留菜单的 focus handle，不用普通 div 包住菜单。自绘交互弹层
  用 `PopupSurface nativeTabNavigation` 接收首次 Tab，并保留内部控件的原生 Tab 顺序；
  自行拦截 Escape 关闭菜单的容器也负责把焦点还给实际触发按钮。

## Design token

改共享设计值只改 `packages/ui/tokens/*.tokens.json`（语义角色命名参照 shadcn：`background / foreground`、
`primary / primary-foreground`、`muted / muted-foreground`……；`muted` 是弱表面，文字用 `muted-foreground`），
再运行 `pnpm tokens:build`。生成物：`src/theme/generated/tokens.css`（宿主入口 `import '@inkstone/ui/tokens.css'` 一次）、
`tokens.generated.json`（antd 映射、Storybook、`theme/layers.ts`；每个主题的 `cssValues` 是隔离预览用的
字面值，Main 窗口与 SSO/PDF 注入用的是仓库脚本从中裁剪出的 `src/main/core/window/native-tokens.generated.json`）；
`pnpm tokens:check` 校验它们与源一致。暗色主题必须完整声明所有颜色。
新增主题：在 `tokens/themes/` 加一个文件，`$extensions["com.inkstone.theme"]` 写 id、label、
mode（light / dark）与 status，可用 `extends` 继承另一个主题。命名规则、尺度总表、新增主题步骤与
验收清单见 [docs/architecture/design-tokens.md](../../docs/architecture/design-tokens.md)。

组件外观写在组件旁的 `.module.css`：基础与变体规则保持单类权重、尺寸经组件内变量选择，调用方可以用
className 覆盖布局；页面布局与动画几何写在所属页面的 CSS Module，不进 token 源。门禁见 `pnpm styles:check`。

定制 antd 控件的外观按这个顺序取，能用前一层表达就不写到后一层：

1. 全局 token（`theme/antd-base.ts` 的 `token`）：颜色角色、圆角、控件高度、字号、阴影等跨组件共享的值。
2. 组件 token（`<组件>.theme.ts`，或只有一两项时直接写在 `antd-base.ts` 的 `components`）：只写与全局
   不同的值。antd 的组件 token 默认从全局派生，与全局相同的值不要重复写，否则改一处要查多处。
   注意有些组件 token 的默认值不是全局值本身，例如 Popover / Tooltip 的 `zIndexPopup` 默认是
   `zIndexPopupBase` 加偏移，这类覆盖不算重复。
3. 组件旁的 `.module.css`：只写组件 token 表达不了的部分（antd 未公开的内部留白、需要接管的状态外观等）。

## 预览

`pnpm storybook` 打开 Storybook。本包的组件在侧栏「组件/基础控件」「组件/组合组件」下，
token 与滚动条在「基础」下；侧栏命名与验收流程见 Storybook 的「指南」。每个组件一个
`<name>.stories.tsx`，与组件同目录，story 用 `name` 写中文状态名（默认 / 加载中 / 错误 / 禁用…），
meta 带一个验收状态 tag（`status-draft` / `status-review` / `status-approved`），Docs 页即验收页。
弹层类 story 用 `play` 打开初始状态，不写断言。`pnpm storybook:build` 输出静态站到
`web-static/storybook/`（已 gitignore），CI 也会跑这一步。
