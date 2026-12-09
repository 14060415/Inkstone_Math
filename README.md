# 端砚·数学 — AI 辅助数学研究平台 · 可交互原型

依据 `ref/PRD-端砚数学-AI辅助数学研究平台.md` 搭建的高保真可交互原型，UI 全部由设计系统
`@inkstone/ui` + `@inkstone/icons`（Sage Design System）直出，不手写原生控件、不内联 SVG、
不出现规范之外的色值 / 圆角 / 字号。

## 运行

```bash
pnpm install          # 首次
pnpm dev              # http://127.0.0.1:5178
```

其它脚本：

```bash
pnpm typecheck        # tsc --noEmit
pnpm check:design     # 设计系统合规检查（0 error 才算通过）
pnpm build            # tokens + typecheck + vite build
```

## 深链（评审用）

| URL | 落到哪里 |
| --- | --- |
| `/?c=new` | 首页 Hero（新建任务） |
| `/?c=cq` | 排队中（并发已满 · 前方 2 个任务 · 预计等待 · 可取消） |
| `/?c=c1` | 随机 3-SAT · Agent 运行中（62% 进度、图谱增量、引用角标） |
| `/?c=cd` | Sylow 形式化 · 已完成（4 个产物 + 预览 / 下载 + 用时） |
| `/?c=cp` | 图同态计数 · 部分完成（已完成 3 项 / 未完成 2 项 + 继续入口） |
| `/?c=c2` | Erdős–Ko–Rado · 等待人工确认（陈述冻结检查点卡片） |
| `/?c=c3` | Karamata · Co Forest 树形拆解 |
| `/?c=c4` | Borsuk–Ulam · 失败态（超时原因 + 断点重试） |
| `/?c=c5` | Ramsey · 手动中止态 |
| `/?view=history` | 全部对话页（可与 `?plan=2` 组合，如 `/?view=history&plan=2`） |
| `/?plan=2` | 首页方案二（可与 `?c=` 组合，如 `/?c=new&plan=2`） |

数据走 `localStorage`（key `inkstone-math-prototype-v3`）。清掉这条 key 可恢复种子数据。
首页方案记在 `inkstone-math-plan-v1`，深链 `?plan=2` 优先级高于记忆值。

## 两套首页方案

首页右下角的胶囊切换（也可以直接改 `?plan=`）会同时改变首页与侧栏，两套共用同一份数据：

| | 方案一（默认） | 方案二 |
| --- | --- | --- |
| 大标题下 | 副标题「直觉启发 · 递归拆解 · 形式化验证」 | 三个模式胶囊（研读计算 / 探索证明 / 形式化验证，16px 单行）+ 一行居中说明「VeryMath · 上传论文或描述计算任务」（Agent 名加粗） |
| Agent 入口 | 输入区工具栏 `Select` 三选一 | 只在标题下选，输入区不再出现 |
| 侧栏行 | Agent 图标 + 状态点，行尾时间 | 行首状态图标（运行中/等待确认/已完成/失败/已中止），标题右侧模式 tag（研读计算/探索证明/形式化验证），时间退到悬浮提示 |

方案二的模式 tag 跟标题一起走行内流式布局（不是绝对定位的徽标）：标题省略号止于 tag 左缘，行尾也不再为时间徽标预留 48px。悬停时 tag 淡出，「更多」按钮占据同一位置。

## 任务状态机

六种状态各有独立的「能看到什么 / 能做什么」，都收在对话末尾的 `RunStatusCard` 里；
侧栏与全部对话页只做轻量映射（图标形状、圆点、状态 tag），不重复正文。

| 状态 | 对话内卡片 | 还能做什么 |
| --- | --- | --- |
| `queued` 排队中 | 前方任务数、并发上限（3/3）、预计开始、不计费说明 | 取消排队 |
| `active` 运行中 | 进度条 + 百分比 + 「离开后仍在跑」 | 停止（输入区） |
| `waiting` 等待确认 | 由检查点卡片承担，不额外加卡 | 签字 / 驳回 |
| `done` 已完成 | 用时 + 完成时间 + 本轮产物（预览 / 下载） | 继续追问 / 重新生成 |
| `partial` 部分完成 | 已完成项与未完成项分列 + 产物 | 继续未完成部分（附未闭合清单） |
| `failed` 失败 | 失败原因、详情、已保留的断点、产物 | 从断点重试（复用中间结果） |
| `stopped` 已中止 | 一行说明 + 已保留产物 | 继续追问 |

新建任务会真的先进入 `queued`（1.8s）再转 `active`，深链 `?c=cq` 可停在排队态评审。
产物取用是同一套能力（`useFileAccess`）：对话里的产物行与右侧「输出文件」共用预览抽屉
（Markdown 正文 / Lean 与 JSON 代码块 / 图像占位）与下载（原型用 Blob 落一个同名文件）。

## 目录

```
src/
  App.tsx                 三栏骨架 + 状态机（发送/停止/重生成/检查点签字/节点反馈）
  components/
    Sidebar.tsx           会话导航（单行菜单行 + 状态点/加载图标 + 行尾时间 + 更多菜单）
    Home.tsx              首页 Hero（点阵纹理 + Composer + 推荐问题）
    ChatView.tsx          对话区（标题栏、进度、消息流、回到底部、底部 Composer）
    MessageCard.tsx       用户气泡 / Agent 卡片 / 推理折叠 / 引用角标 / 产物卡
    CheckpointCard.tsx    人工确认（命题 ↔ Lean 陈述两栏 + 核对项 + 签字）
    ConversationHistory.tsx  全部对话页（筛选 / 搜索 / 排序 / 重命名 / 删除 + 状态 tag）
    Workspace.tsx         工作空间四标签（研究图谱树 / 上传 / 输出 / 引用）+ 产物汇总与取用
    RunStatusCard.tsx     任务结果卡（排队 / 运行 / 完成 / 部分完成 / 失败 / 中止 + 本轮产物）
    FileAccess.tsx        产物预览抽屉与下载（useFileAccess，对话与工作空间共用）
    Composer.tsx          输入区（附件、Agent / 模型选择、发送/停止；方案二隐藏 Agent 选择）
    Picker.tsx            Agent 三选一、模型两组清单
    PlanSwitch.tsx        首页右下角的方案切换（方案一 / 方案二）
    StatusTag.tsx         会话与节点状态标签、侧栏状态图标
  data/                   catalog（3 Agent / 10 模型 / 3 个模式文案）、seed（12 会话：5 条覆盖全部状态
                          + 7 条历史库存撑起「最近对话 > 8 条」）、plan（方案切换与深链解析）
  lib/                    markdown.ts（自研 Markdown）、math.ts（LaTeX → MathML）、
                          panel-layout.ts（面板拖拽调宽：读 token、按视口夹紧、记忆宽度）、
                          conversation-view.ts（全部对话页的预览文案 / 时间戳 / 排序 / 关键词匹配）
  assets/brand/           品牌横版 Logo（侧栏使用）
  styles/                 app-layout.css（页面壳尺寸）、markdown.css（富文本排版）
```

## 设计系统落点

| 区域 | 使用的真实组件 / Token |
| --- | --- |
| 侧栏 | `SidebarGroup/SidebarMenu/SidebarMenuItem/SidebarMenuButton/SidebarMenuAction/SidebarMenuBadge`、`Dropdown`、`Modal`+`ModalFooter`、`ConfirmModal`、`Tag`、`LoadingIcon`（方案二行首状态图标） |
| 首页 | `Button`(soft)、`Segmented`(shape=round，方案二的模式胶囊)、`--gradient-paper-dots` 点阵纹理 |
| 输入区 | `Input.TextArea`(variant=bare)、`Upload`、`Segmented`、`Dropdown`、`Button` |
| 消息流 | `IconTile`、`Tag`、`CopyButton`、`Button`、`LoadingIcon` |
| 检查点 | `IconTile`、`Button`(primary/secondary)、`--status-warning/success-*` |
| 任务结果 | `FileKindIcon`、`Tag`、`Button`、`LoadingIcon`、`useFileAccess`(预览抽屉 + 下载)、`--status-{info,warning,success,error}-*` |
| 工作空间 | `PillTabs`、`ScrollArea`、`IconTile`、`FileKindIcon`、`Drawer`(产物预览)、`useAppMessage`(下载反馈)、`Empty`、`Tag` |
| 全部对话 | `CardLink`(stretched，整行可点)、`PillTabs`(筛选)、`SearchInput`、`Dropdown`(singleSelection 排序)、`RowMenu`、`Tag`、`StatePanel`(空态)、`ScrollArea`、`Modal`/`ConfirmModal` |
| 面板调宽 | `useResizableWidth` + `ResizeHandle`（指针拖拽 / 方向键 / Home-End / 双击复位），宽度落 `:root` 变量 |
| 品牌 | 侧栏横版 Logo 与 favicon 为品牌资产（非通用图标），存放在 `src/assets/brand/`、`public/` |
| 全局 | `UIProviders`(themeId=light)、`--font-size-md` 正文、`--radius-*`、`--spacing-*`、`--status-*` |

页面壳尺寸集中在 `src/styles/app-layout.css`，只做 Token 组合（`--layout-sidebar-small`、
`--spacing-*` 相乘/相加），没有游离于规范之外的裸数值。两侧面板的默认值、拖拽区间、
键盘步进、中间列最小宽度也定义在同一处，由 `src/lib/panel-layout.ts` 读成像素后使用。

## 已覆盖的 PRD 场景

- 三栏布局：左侧 240 / 64 可折叠（可拖拽调宽 192–336）、中间对话、右侧 320 可隐藏
  （可拖拽调宽 240–432）；<1180 收右栏、<960 收左栏
- 面板调宽：拖分隔条或聚焦后用方向键（Shift 粗调、Home/End 到两端、双击复位），
  中间列不会被压到 480 以下；宽度存 `localStorage`（key `inkstone-math-panel-widths-v1`）
- 新建任务：Agent 三选一（默认 VeryMath）+ 模型两组清单（默认 Default/Auto）+ 快速/深度
- 多轮对话、Markdown / LaTeX / 代码块（含复制）/ 引用角标跳转
- 任务状态：排队（前方任务数 / 并发上限 / 预计等待 / 取消）、运行中（进度 + 已运行时长）、
  等待确认、已完成、部分完成、失败（原因 + 断点重试）、中止
- 任务结果与产物：完成 / 部分完成 / 失败 / 中止后的结果卡列出本轮产物，可直接预览或下载；
  右侧「输出文件」给出总量（n 个产物 · 共 x MB）与逐行取用入口
- 人工确认检查点：自然语言命题 ↔ Lean 陈述对照、核对项、签字确认 / 驳回修改
- 工作空间四标签：研究图谱（树/DAG + 节点详情 + 人工反馈）、上传、输出、引用
- 会话管理：新建、切换、重命名、删除（二次确认）；侧栏行支持「更多」菜单与悬停显形
- 全部对话页：侧栏最近对话超过 8 条时出现「查看全部」入口（收起为轨道时是一枚历史图标）；
  页内按方向筛选（方案一 VeryMath / CoForest / 书生·灵验，方案二 研读计算 / 探索证明 /
  形式化验证）、关键词搜索、结果计数与排序（活跃倒序 / 创建时间正序 / 创建时间倒序），
  单行可重命名与删除；筛选无结果与「一条都没有」是两种空态

## 已知简化

- 无后端：Agent 输出、进度、文件均由 `RUN_SCRIPTS` 定时器模拟（420ms 起，约 3.4s 完成）。
- LaTeX 渲染为自研子集（分式、根式、上下标、求和、希腊字母、`\mathbb`/`\mathcal`/`\hat`/`\text`），
  输出 MathML 交给浏览器排版，字号行高继承正文 Token；不含完整 TeX 语法。
- 下载没有真实对象存储：把预览内容落成同名文件（`.lean`/`.md`/`.json` 打开即占位文本），
  用于验证「预览 → 下载」这条动作链路。
- 帮助中心、语言切换为占位交互。

## 合规检查

`pnpm check:design` 结果：`errors: 0`、`complianceCertified: true`。
剩余 48 条全部是 `small-font-review`（`--font-size-xs/sm` 用于时间戳、元信息等辅助文字），
符合“12–13px 仅限辅助信息”的规范要求。
