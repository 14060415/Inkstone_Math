# packages/ui 增量规则

> 本文件只写 `@inkstone/ui` 的增量规则；全局约束见根 [AGENTS.md](../../AGENTS.md)，样式归属见
> [styling.md](../../docs/development/styling.md)，token 与主题见
> [design-tokens.md](../../docs/architecture/design-tokens.md)。

- workspace 内的源码包，由宿主 Vite 编译，不独立构建。
- 只提供与业务无关的 UI primitive（`src/primitives/`）与组合件（`src/composite/`）；不导入
  Electron、Node.js、Main 实现、宿主（`@/`、`@shared`）或 `@inkstone/elements`。
- React、react-dom、antd 是 peerDependency，由宿主提供单一实例；antd 只在本包内收口，其他包
  经本包的导出使用。
- 主题、token 与全局基础样式归本包的 `src/theme/`；颜色和层级只用这里定义的 `var(--*)` token。
- 组件在 Storybook 中预览（`pnpm storybook`），交互用 `pnpm test:storybook` 回归。
