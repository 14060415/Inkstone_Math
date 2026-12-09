import type { ThemeConfig } from 'antd';
import type { ThemeValues } from './theme';
import {
    createControlBorderStates,
    createInputTheme,
} from '../primitives/input/input.theme';
import { createTooltipTheme } from '../primitives/tooltip/tooltip.theme';
import { createSegmentedTheme } from '../primitives/segmented/segmented.theme';

/**
 * antd 主题。字号保持设计 token 的原始数值；界面整体缩放由 Main 设置 WebContents zoom factor，
 * 避免组件库与页面布局出现两套比例。
 */
export function createAntdTheme(tokens: ThemeValues): ThemeConfig {
    return {
        token: {
            colorPrimary: tokens.color.primary,
            colorPrimaryHover: tokens.color.primaryHover,
            colorPrimaryActive: tokens.color.primary,
            colorPrimaryBg: tokens.color.selection,
            colorPrimaryBgHover: tokens.color.accent,
            colorPrimaryBorder: tokens.color.ring,
            colorPrimaryBorderHover: tokens.color.ring,
            colorPrimaryText: tokens.color.foreground,
            colorPrimaryTextHover: tokens.color.foreground,
            colorPrimaryTextActive: tokens.color.foreground,
            colorInfo: tokens.color.statusInfoForeground,
            colorInfoBg: tokens.color.statusInfoSurface,
            colorInfoBorder: tokens.color.statusInfoBorder,
            colorSuccess: tokens.color.statusSuccessForeground,
            colorSuccessBg: tokens.color.statusSuccessSurface,
            colorSuccessBorder: tokens.color.statusSuccessBorder,
            colorWarning: tokens.color.statusWarningForeground,
            colorWarningBg: tokens.color.statusWarningSurface,
            colorWarningBorder: tokens.color.statusWarningBorder,
            colorError: tokens.color.error,
            colorErrorBg: tokens.color.errorSurface,
            colorErrorBorder: tokens.color.errorBorder,
            colorErrorHover: tokens.color.error,
            colorErrorActive: tokens.color.errorActive,
            colorLink: tokens.color.link,
            colorLinkHover: tokens.color.linkHover,
            colorLinkActive: tokens.color.linkActive,
            colorTextBase: tokens.color.foreground,
            colorText: tokens.color.foreground,
            colorTextHeading: tokens.color.foreground,
            colorTextSecondary: tokens.color.mutedForeground,
            colorTextTertiary: tokens.color.mutedForeground,
            colorTextQuaternary: tokens.color.disabledForeground,
            colorTextDescription: tokens.color.mutedForeground,
            colorTextPlaceholder: tokens.color.mutedForeground,
            colorTextDisabled: tokens.color.disabledForeground,
            colorTextLightSolid: tokens.color.primaryForeground,
            colorBgBase: tokens.color.background,
            colorBgLayout: tokens.color.background,
            colorBgContainer: tokens.color.card,
            colorBgElevated: tokens.color.popover,
            colorBgSpotlight: tokens.color.toast,
            colorBgContainerDisabled: tokens.color.muted,
            colorBgMask: tokens.color.overlay,
            colorBgSolid: tokens.color.primary,
            colorBgSolidHover: tokens.color.primaryHover,
            colorBgSolidActive: tokens.color.primary,
            colorBorder: tokens.color.border,
            colorBorderSecondary: tokens.color.border,
            colorBorderDisabled: tokens.color.separator,
            colorSplit: tokens.color.border,
            colorFill: tokens.color.accentActive,
            colorFillSecondary: tokens.color.accent,
            colorFillTertiary: tokens.color.secondary,
            colorFillQuaternary: tokens.color.muted,
            controlItemBgHover: tokens.color.accent,
            // 弹窗关闭按钮等文字型控件的悬停底，与列表行、菜单项的悬停同色。
            colorBgTextHover: tokens.color.accent,
            // 菜单、下拉选项的「当前项」底取暖色交互底，不用蓝色的 selection（那是选择卡片、
            // 标签这类持久选择表面的角色）；悬停在当前项上再深一级。
            controlItemBgActive: tokens.color.accent,
            controlItemBgActiveHover: tokens.color.accent,
            controlOutline: tokens.color.ring,
            controlOutlineWidth: tokens.dimension.ringWidth,
            lineWidth: tokens.dimension.borderWidth,
            lineWidthFocus: tokens.dimension.ringWidth,
            borderRadius: tokens.radius.md,
            borderRadiusSM: tokens.radius.md,
            borderRadiusLG: tokens.radius.xl,
            controlHeight: tokens.controlHeight.large,
            controlHeightSM: tokens.controlHeight.medium,
            controlHeightLG: tokens.controlHeight.extralarge,
            fontFamily: tokens.fontFamily.sans,
            fontFamilyCode: tokens.fontFamily.mono,
            fontSize: tokens.fontSize.sm,
            fontSizeSM: tokens.fontSize.xs,
            fontSizeLG: tokens.fontSize.md,
            lineHeight: tokens.lineHeight.body,
            lineHeightSM: tokens.lineHeight.label,
            lineHeightLG: tokens.lineHeight.body,
            fontWeightStrong: tokens.fontWeight.semibold,
            boxShadow: tokens.shadow.dialog,
            boxShadowSecondary: tokens.shadow.popover,
            boxShadowTertiary: tokens.shadow.sm,
            motionDurationFast: tokens.duration.fast,
            motionDurationMid: tokens.duration.normal,
            motionDurationSlow: tokens.duration.slow,
            motionEaseInOut: tokens.easing.standard,
            motionEaseOut: tokens.easing.enter,
            zIndexPopupBase: tokens.layer.popupBase,
        },
        components: {
            Collapse: {
                headerBg: 'var(--secondary)',
            },
            Table: {
                colorBgContainer: 'transparent',
            },
            // antd 内部按钮与 Button 统一圆角；Button 其余外观由 button.module.css 负责。
            Button: {
                borderRadius: tokens.radius.md,
                borderRadiusSM: tokens.radius.md,
                borderRadiusLG: tokens.radius.md,
                primaryShadow: 'none',
                dangerShadow: 'none',
                defaultShadow: 'none',
            },
            Input: createInputTheme(tokens),
            // 表单控件不加聚焦外发光：悬停 --border-strong，聚焦 1px --input 边框（见 input.theme.ts）。
            InputNumber: createControlBorderStates(tokens),
            // 日期时间选择面板按意见反馈设计稿收紧（设计稿面板约 384×297）：表头 32px，
            // 日期格 33×22px，时、分两列各 45px 宽、30px 行距。
            DatePicker: {
                ...createControlBorderStates(tokens),
                textHeight: 32,
                cellWidth: 33,
                cellHeight: 22,
                timeColumnWidth: 45,
                timeColumnHeight: 196,
                timeCellHeight: 30,
            },
            Select: {
                hoverBorderColor: tokens.color.borderStrong,
                activeBorderColor: tokens.color.input,
                activeOutlineColor: 'transparent',
                colorErrorOutline: 'transparent',
                colorWarningOutline: 'transparent',
            },
            // 勾选框 / 单选框没有边框可换色时仍需键盘焦点指示：只在 :focus-visible 画 1px --ring
            // 轮廓（不是外发光）；未选中悬停边框见 checkbox / radio 的 CSS Module。
            // 选中实底取 colorPrimary（深色主题为浅色 #e6e9ef），antd 用 colorWhite 画对勾 / 圆点，
            // 深色下白勾压在浅底上看不清；只在这两个组件里把 colorWhite 换成 --primary-foreground
            // （浅色 #fff 不变，深色为深底色）。全局 colorWhite 不动，其他组件不受影响。
            Checkbox: {
                colorWhite: tokens.color.primaryForeground,
                lineWidthFocus: tokens.dimension.borderWidth,
                colorPrimaryBorder: tokens.color.ring,
            },
            Radio: {
                colorWhite: tokens.color.primaryForeground,
                lineWidthFocus: tokens.dimension.borderWidth,
                colorPrimaryBorder: tokens.color.ring,
                controlOutlineWidth: 0,
            },
            Tooltip: createTooltipTheme(tokens),
            // antd 默认把气泡卡片放在 zIndexPopupBase + 30，这里压回统一的弹层层级；
            // 底色、边框、阴影与留白在 popover.module.css。
            Popover: { zIndexPopup: tokens.layer.popupBase },
            // antd 默认组标题与菜单项同字号，只靠颜色区分，读起来像禁用项；压到 xs 与项形成字阶。
            // 菜单项字号取正文字号（14px）：侧栏导航、项目与任务行都是 14px，弹层菜单跟随，
            // 不靠组件侧的 CSS 优先级去压 antd 的注入样式。
            Menu: {
                fontSize: tokens.fontSize.md,
                groupTitleFontSize: tokens.fontSize.xs,
            },
            // 档位滑块：1px 轨道取深边框色，已选段取墨色，悬停不变色。antd 自带的圆形滑块（handle 的 ::after）
            // 与圆形刻度点画不出设计稿的竖向胶囊与竖线刻度，这里设成透明、零尺寸，由 slider.module.css 画；
            // handleSize 仍是 12，antd 按它把滑块节点竖直居中在轨道上。
            Slider: {
                railSize: 1,
                railBg: tokens.color.borderStrong,
                railHoverBg: tokens.color.borderStrong,
                trackBg: tokens.color.primary,
                trackHoverBg: tokens.color.primary,
                handleSize: 12,
                handleSizeHover: 12,
                handleLineWidth: 0,
                handleLineWidthHover: 0,
                handleColor: 'transparent',
                handleActiveColor: 'transparent',
                handleActiveOutlineColor: 'transparent',
                dotSize: 0,
                dotBorderColor: 'transparent',
                dotActiveBorderColor: 'transparent',
                colorBgElevated: 'transparent',
            },
            // 菜单项统一使用 6px 圆角。
            Dropdown: { borderRadiusSM: tokens.radius.md },
            Segmented: createSegmentedTheme(tokens),
            // 拖拽上传区悬停 / 拖入时的虚线边框复用 linkHover（浅色 blue/500）。
            Upload: { colorPrimaryHover: tokens.color.linkHover },
            // 叠放时露出的占位层取 contentBg 作底色，与 app-message.module.css 的深墨 toast 保持一致；圆角不覆盖，跟随全局 borderRadiusLG。
            Message: {
                zIndexPopup: tokens.layer.appMessage,
                contentBg: tokens.color.toast,
            },
        },
    };
}
