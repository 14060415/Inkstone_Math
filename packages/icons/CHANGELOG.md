# @inkstone/icons 变更日志

由 `pnpm icons:build` 维护「未发布」小节，`pnpm icons:release <patch|minor|major>` 定版；不要手工改版本标题。

## 未发布

- 更新 `FilePdfIcon`：改为从 `svg/file-pdf.svg` 生成，跟随 `IconProvider` 默认值与 aria 规则
- 更新 `ApproveForMeIcon`、`DomainQuantumIcon`、`ModelIcon`、`ReplySettingsIcon`、`ResponseSettingsIcon`：统一为 lucide 规范的 24×24 画布，去掉子元素独立线宽与 class
- 移除 `ArtifactsIcon`，改用 lucide `MessagesSquareIcon`
- 移除 `ToolbarSendIcon`，改用 lucide `ArrowUpIcon`
- 新增 `DomainLifeIcon`
- 新增 `DomainMaterialsIcon`
- 新增 `DomainMoleculeIcon`
- 新增 `PlanetIcon`
- 新增 `ReviewShieldIcon`
- 新增 `SearchNoResultsIcon`
- 新增 `SkillDefaultIcon`
- 新增 `WorkModeGeneralIcon`
- 新增 `WorkModeResearchIcon`
- 新增 `OutputFailedIcon`
- 新增 `BrandClaudeIcon`
- 新增 `BrandCodexIcon`
- 新增 `BrandCursorIcon`
- 新增 `BrandNcbiIcon`
- 新增 `BrandOpenAlexIcon`
- 移除 `ReplySettingsIcon`
- 新增 `TerminalWindowIcon`
- 新增 `RunningTasksIcon`
- 更新 `ApproveForMeIcon`
- 更新 `DomainQuantumIcon`
- 更新 `FilePdfIcon`
- 更新 `ModelIcon`
- 更新 `NewTaskIcon`
- 更新 `ResponseSettingsIcon`
- 新增 `ConversationIcon`
- 新增 `PluginIcon`
- 新增 `ProjectFolderAddIcon`
- 新增 `OpenInWebIcon`
- 新增 `SidebarModelIcon`
- 新增 `UseNowIcon`
- 新增 `InkCreditIcon`

## 0.1.0

- 基线：登记 8 个自定义图标（`ApproveForMeIcon`、`ArtifactsIcon`、`DomainQuantumIcon`、`ModelIcon`、`NewTaskIcon`、`ReplySettingsIcon`、`ResponseSettingsIcon`、`ToolbarSendIcon`）与 1 个手写图标（`FilePdfIcon`），lucide-react 1.48.0。
