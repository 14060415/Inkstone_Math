# @inkstone/icons

Renderer 图标库。转发 `lucide-react` 全部图标，并用 `createLucideIcon` 扩展产品自定义图标。

- 业务代码只从 `@inkstone/icons` 引入，统一使用 `XxxIcon` 后缀；oxlint 禁止直接引用 `lucide-react`。
- 默认尺寸 18、线宽 1.8，由 `@inkstone/ui` 的 `UIProviders` 通过 `IconProvider` 注入；显式 `size` / `strokeWidth` 优先。
- 先找 lucide 官方图标，形状与语义等价的直接用官方图标，不另做自定义版本。
- 自定义图标放 `src/custom/`，名字以 `ink-` 前缀避免和官方 class 撞名；与官方图标同为 24×24 画布，每个元素带内容哈希 `key`。
- 所有图形都以 svg 文件为源，业务代码与本包都不写内联 `<svg>`。含文字的图标（如 `file-pdf.svg`）直接在 svg 里写 `<text>`，生成时文字作为 React children 输出并保留 `fill="currentColor"`。
- 第三方品牌标识放 `svg/brand/`，组件名加 `Brand` 前缀（`brand/open-alex.svg` → `BrandOpenAlexIcon`）；品牌图形按原样保留填充与单独线宽，颜色统一为 `currentColor`。

## 自定义图标：从 svg 生成

```
packages/icons/
  svg/              设计师导出的 svg，唯一手工维护的源
  svg/brand/        第三方品牌标识，保留填充与单独线宽
  src/custom/       pnpm icons:build 生成，禁止手改，提交入库
```

- 新增或修改图标：把 svg 放进 `svg/`（文件名 kebab-case，如 `approve-for-me.svg` → `ApproveForMeIcon`），运行 `pnpm icons:build`，把 svg 和生成物一起提交。
- CI 运行 `pnpm icons:check`，生成物、`icons.manifest.json` 或 `CHANGELOG.md` 与 svg 不一致会失败。
- 脚本会自动清洗 Figma 导出：去掉根节点尺寸与颜色、展平 `<g>`（transform 合并到子元素）、丢弃 `defs`/`clipPath`/`id`、把硬编码的描边颜色改为继承 `currentColor`、删除子元素自带的 `stroke-width`。与 lucide 一致，线宽只由根节点控制，子元素带 `class` 会被拒绝。普通图标默认为描边；子路径显式声明 `fill="currentColor" stroke="none"` 时保留填充，用于墨点等产品实心图形。

## 给设计师的导出规范

1. 遵循 [lucide 设计规范](https://lucide.dev/guide/design/icon-design-guide)：画布 24×24（其他尺寸会被拒绝生成），图形四周至少留 1px 安全边距。
2. 图标默认用**描边**表达，按 lucide 的线宽 2 绘制，端点与转角都用圆角（Round cap / Round join）；产品里的 18 / 1.8 由 `IconProvider` 统一缩放，不要在设计稿里提前换算。不要「轮廓化描边」(Outline stroke)；需要圆点时画小圆描边或 `h.01` 短线（lucide 的点状写法）。确需实心图形（如墨点）时，子路径显式使用 `fill="currentColor" stroke="none"`，内部镂空使用复合路径，不要用背景色路径填充。
3. 颜色随意，导出后脚本会替换为继承文字颜色；不要用渐变、图片、蒙版、混合模式。
4. 尽量不用文字；确需文字（如文件类型标签）时保留为文字图层，导出成单个 `<text>`，不要拆成 `<tspan>`。
5. Figma 导出设置：选中图标 Frame → Export → SVG，勾选「Outline text」以外的默认项即可，「Include "id" attribute」关闭；不需要手动清理 `<g>` 或 `clip-path`。
6. 文件名用英文 kebab-case，语义命名而不是形状命名（`approve-for-me.svg` 而不是 `shield-check-2.svg`）。

## 版本管理

图标集有独立版本号（`package.json` 的 `version`），与宿主应用版本无关。

```
packages/icons/
  icons.manifest.json   每个图标的 component、kind（custom/brand）、source、画布 size、
                        内容 hash、addedIn / changedIn 版本；由 pnpm icons:build 维护，禁止手改
  CHANGELOG.md          顶部「## 未发布」自动登记新增 / 更新 / 移除，其下按版本倒序
```

- `pnpm icons:build`：生成代码的同时比对上一版清单，新增或内容变化的图标标记为 `unreleased`
  并写入「未发布」；移除已发布图标记为「移除」，移除尚未发布的图标则直接撤销其「新增」记录。
- `pnpm icons:release <patch|minor|major>`：升 `version`，把清单里的 `unreleased` 改为新版本，
  把「未发布」定版为该版本并重开空的「未发布」；没有未发布变更时拒绝执行。
- `pnpm icons:check`（CI）：生成物、清单与 svg 一致，且每个 `unreleased` 图标都在「未发布」有记录。
- 修改 lucide-react 版本时清单的 `lucide` 字段会随之更新，Storybook 的 Icons/Gallery 与
  Icons/Changelog 页面按清单展示图标的尺寸与版本徽标。

## 预览

`pnpm storybook` 打开 Storybook，`Icons/Gallery` 分「Custom」（自定义与手写图标，带版本徽标）与
「Lucide」（官方图标，按名称过滤）两页，可用 controls 调 size / strokeWidth；`Icons/Changelog`
渲染本包 CHANGELOG。stories 放在 `src/gallery.stories.tsx`，`src/overview.mdx` 是包说明页。
