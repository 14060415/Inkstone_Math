/**
 * antd 上下文的所有权收口：locale、主题与 App 包裹层只能有一个所有者。
 *
 * 宿主只能用 `themeId` 选择一个已定义的主题，不能传任意 ThemeConfig。需要调设计值时改
 * `packages/ui/tokens/`，再运行 `pnpm tokens:build`。`themeId` 只决定 antd 主题；CSS 变量由宿主
 * 在对应节点上设置 `data-theme`（应用在 <html> 上，Storybook 在每个预览列上），两者须一致。
 *
 * Tooltip / Popover / Message 的基础外观写在各自组件的 CSS Module，这里只把类名挂到 antd 的
 * 全局语义槽，覆盖 antd 内部生成的浮层（如 Segmented 选项提示）。
 */
import React, {
    createContext,
    useContext,
    useMemo,
    type PropsWithChildren,
} from 'react';
import { App, ConfigProvider, type ConfigProviderProps } from 'antd';
import {
    CalendarIcon,
    CheckIcon,
    ChevronDownIcon,
    CircleCheckIcon,
    CircleXIcon,
    IconProvider,
    InfoIcon,
    PlusIcon,
    CircleAlertIcon,
    XIcon,
} from '@inkstone/icons';
import { createAntdTheme } from './antd-base';
import {
    DEFAULT_UI_LOCALE,
    UILocaleContext,
    antdLocaleOf,
    type UILocale,
} from './ui-locale';
import { DEFAULT_THEME_ID, type ThemeId } from './theme';
import generated from './generated/tokens.generated.json';

import {
    appMessageBehavior,
    appMessagePresentation,
} from '../composite/app-message/app-message-config';
import alertStyles from '../primitives/alert/alert.module.css';
import tooltipStyles from '../primitives/tooltip/tooltip.module.css';
import popoverStyles from '../primitives/popover/popover.module.css';
import checkboxStyles from '../primitives/checkbox/checkbox.module.css';
import datePickerStyles from '../primitives/date-time-picker/date-time-picker.module.css';
import radioStyles from '../primitives/radio/radio.module.css';
import tableStyles from '../primitives/table/table.module.css';
import uploadStyles from '../primitives/upload/upload.module.css';
import { DisclosureChevron } from '../composite/disclosure-chevron/disclosure-chevron';
import { LoadingIcon } from '../composite/loading-icon/loading-icon';

const ThemeContext = createContext<ThemeId>(DEFAULT_THEME_ID);
/** 当前界面缩放倍率：只用于触发布局重算，antd 本身仍按基础字号渲染。 */
const FontScaleContext = createContext(1);

const TOOLTIP_CONFIG = {
    arrow: false,
    classNames: {
        root: tooltipStyles.root,
        container: tooltipStyles.container,
    },
};
const POPOVER_CONFIG = {
    arrow: false,
    classNames: {
        root: popoverStyles.root,
        container: popoverStyles.container,
        title: popoverStyles.title,
        content: popoverStyles.content,
    },
};

const CHECKBOX_CONFIG = {
    classNames: { root: checkboxStyles.root, icon: checkboxStyles.icon },
};
const RADIO_CONFIG = {
    classNames: { root: radioStyles.root, icon: radioStyles.icon },
};
const TABLE_CONFIG = {
    classNames: { section: tableStyles.section },
};
const UPLOAD_CONFIG = {
    classNames: { item: uploadStyles.item },
};

/*
 * 以下语义槽里的图标都换成 @inkstone/icons，不用 antd 自带图标；调用方显式传入的优先。
 * ConfigProvider 配不到、或全局配置会改变行为的（Upload 文件列表、Progress 状态、Tag 关闭、
 * Input 清除）在各自的 primitives 包装里处理。
 */
const BUTTON_CONFIG = {
    // antd 默认在两个汉字的按钮文案中间插空格（「提 交」），会改变可访问名称。
    autoInsertSpace: false,
    // 与按钮里图文并排的图标同为 16px。自定义加载图标没有 antd 默认图标的宽度展开动画，
    // 进入加载态时文字直接右移一个图标位。
    loadingIcon: <LoadingIcon size={16} />,
};
const DATE_PICKER_CONFIG = {
    classNames: { popup: { content: datePickerStyles.content } },
    suffixIcon: <CalendarIcon size={14} aria-hidden="true" />,
    // 清除按钮的名称由 antd 给（locale.clear），图标只作装饰。
    clearIcon: <CircleXIcon size={14} aria-hidden="true" />,
};
const COLLAPSE_CONFIG = {
    expandIcon: ({ isActive }: { readonly isActive?: boolean }) => (
        <DisclosureChevron
            open={Boolean(isActive)}
            direction="right"
            size={14}
        />
    ),
};
const SELECT_CONFIG = {
    suffixIcon: <ChevronDownIcon size={14} aria-hidden="true" />,
    loadingIcon: <LoadingIcon size={14} />,
    clearIcon: <CircleXIcon size={14} aria-hidden="true" />,
    // 多选标签的移除图标；选中项的勾与下拉菜单图标同为 16px。
    removeIcon: <XIcon size={14} aria-hidden="true" />,
    menuItemSelectedIcon: <CheckIcon size={16} aria-hidden="true" />,
};
// 尺寸由 antd 的 .ant-spin-dot（1em × 档位字号）决定，图标自带的宽高属性不生效。
const SPIN_CONFIG = { indicator: <LoadingIcon /> };
/*
 * 状态图标与全局轻提示（app-message）同一套。尺寸取 1em，跟随 antd 按有无描述切换的图标字号。
 * 关闭按钮在 closable 为 true 时没有名称，原先读屏读到的是 antd 图标的英文名，这里给图标
 * 本身加上当前 antd locale 的「关闭」；按钮热区与颜色见 alert.module.css。
 */
const ALERT_ICON_CLASSES = {
    info: alertStyles.iconInfo,
    success: alertStyles.iconSuccess,
    warning: alertStyles.iconWarning,
    error: alertStyles.iconError,
} as const;
const createAlertConfig = (closeLabel: string | undefined) =>
    ({
        classNames: ({ props }) => {
            const type = props.type ?? (props.banner ? 'warning' : 'info');
            return {
                root: !props.banner ? alertStyles.root : undefined,
                icon: [alertStyles.icon, ALERT_ICON_CLASSES[type]].join(' '),
                title: alertStyles.title,
                description: alertStyles.description,
                close: alertStyles.close,
            };
        },
        successIcon: <CircleCheckIcon size="1em" aria-hidden="true" />,
        infoIcon: <InfoIcon size="1em" aria-hidden="true" />,
        warningIcon: <CircleAlertIcon size="1em" aria-hidden="true" />,
        errorIcon: <CircleXIcon size="1em" aria-hidden="true" />,
        closeIcon: <XIcon size={16} aria-label={closeLabel} />,
    }) satisfies NonNullable<ConfigProviderProps['alert']>;
// antd 把「关闭」名称挂到关闭按钮上；按钮按热区规范从 antd 的 22px 补到 24px，配 16px 图标。
const DRAWER_CONFIG = {
    closeIcon: <XIcon size={16} aria-hidden="true" />,
    styles: {
        close: {
            width: 'var(--control-height-small)',
            height: 'var(--control-height-small)',
        },
    },
};
// 「更多」按钮的图标在 Tabs 包装里给：antd 合并时上下文的 moreIcon 会盖掉调用方传入的。
const TABS_CONFIG = {
    removeIcon: <XIcon size={14} aria-hidden="true" />,
    addIcon: <PlusIcon size={14} aria-hidden="true" />,
};

export function UIProviders({
    children,
    themeId = DEFAULT_THEME_ID,
    fontScale = 1,
    locale = DEFAULT_UI_LOCALE,
}: PropsWithChildren<{
    readonly themeId?: ThemeId;
    /** 当前界面缩放倍率；变化时供需要重新测量布局的组件订阅。 */
    readonly fontScale?: number;
    /** 界面语言：决定 antd 内建文案的语言；默认简体中文。 */
    readonly locale?: UILocale;
}>): React.JSX.Element {
    const antdLocale = antdLocaleOf(locale);
    const alert = useMemo(
        () => createAlertConfig(antdLocale.global?.close),
        [antdLocale]
    );
    const theme = useMemo(
        () => createAntdTheme(generated.themes[themeId]),
        [themeId]
    );
    const tokens = generated.themes[themeId];
    return (
        <FontScaleContext.Provider value={fontScale}>
            <UILocaleContext.Provider value={locale}>
                <ThemeContext.Provider value={themeId}>
                    <ConfigProvider
                        locale={antdLocale}
                        theme={theme}
                        button={BUTTON_CONFIG}
                        tooltip={TOOLTIP_CONFIG}
                        popover={POPOVER_CONFIG}
                        checkbox={CHECKBOX_CONFIG}
                        radio={RADIO_CONFIG}
                        table={TABLE_CONFIG}
                        datePicker={DATE_PICKER_CONFIG}
                        upload={UPLOAD_CONFIG}
                        collapse={COLLAPSE_CONFIG}
                        select={SELECT_CONFIG}
                        spin={SPIN_CONFIG}
                        alert={alert}
                        drawer={DRAWER_CONFIG}
                        tabs={TABS_CONFIG}
                        message={appMessagePresentation}
                    >
                        <IconProvider
                            size={tokens.dimension.iconMd}
                            strokeWidth={tokens.number.iconStroke}
                        >
                            <App message={appMessageBehavior}>{children}</App>
                        </IconProvider>
                    </ConfigProvider>
                </ThemeContext.Provider>
            </UILocaleContext.Provider>
        </FontScaleContext.Provider>
    );
}

/** 当前字体大小倍率，供需要按字号重新布局的组件订阅。 */
export function useFontScale(): number {
    return useContext(FontScaleContext);
}

/** 恢复控件的标准圆角，颜色与字体继续继承所在作用域的主题。 */
export function DefaultControlRadiusProvider({
    children,
}: PropsWithChildren): React.JSX.Element {
    const themeId = useContext(ThemeContext);
    const radius = generated.themes[themeId].radius;
    const theme = useMemo(() => {
        const controlRadius = {
            borderRadius: radius.md,
            borderRadiusSM: radius.md,
            borderRadiusLG: radius.md,
        };
        return {
            // AutoComplete / Select 等控件读取公共 token；仅恢复 Input 不足以隔离侧栏圆角。
            token: {
                ...controlRadius,
                borderRadiusLG: radius.xl,
            },
            // 这些组件在基础主题里另有圆角映射，需同步恢复以覆盖父主题的组件配置。
            components: {
                Input: controlRadius,
                Button: controlRadius,
                Dropdown: { borderRadiusSM: radius.md },
            },
        };
    }, [radius]);
    return <ConfigProvider theme={theme}>{children}</ConfigProvider>;
}

export function SidebarAppearanceProvider({
    children,
}: PropsWithChildren): React.JSX.Element {
    const themeId = useContext(ThemeContext);
    const tokens = generated.themes[themeId];
    const theme = useMemo(() => {
        const sidebarTheme = createAntdTheme({
            ...tokens,
            color: {
                ...tokens.color,
                background: tokens.color.sidebarThemeBackground,
                card: tokens.color.sidebarThemeCard,
                overlay: tokens.color.sidebarThemeOverlay,
                sidebar: tokens.color.sidebarThemeSidebar,
                sidebarForeground: tokens.color.sidebarThemeSidebarForeground,
                sidebarAccent: tokens.color.sidebarThemeSidebarAccent,
                sidebarAccentForeground:
                    tokens.color.sidebarThemeSidebarAccentForeground,
                foreground: tokens.color.sidebarThemeForeground,
                mutedForeground: tokens.color.sidebarThemeMutedForeground,
                disabledForeground: tokens.color.sidebarThemeDisabledForeground,
                popover: tokens.color.sidebarThemePopover,
                border: tokens.color.sidebarThemeBorder,
                borderStrong: tokens.color.sidebarThemeBorderStrong,
                separator: tokens.color.sidebarThemeSeparator,
                primary: tokens.color.sidebarThemePrimary,
                primaryForeground: tokens.color.sidebarThemePrimaryForeground,
                primaryHover: tokens.color.sidebarThemePrimaryHover,
                accent: tokens.color.sidebarThemeAccent,
                accentActive: tokens.color.sidebarThemeAccentActive,
                secondary: tokens.color.sidebarThemeSecondary,
                muted: tokens.color.sidebarThemeMuted,
                error: tokens.color.sidebarThemeError,
                errorActive: tokens.color.sidebarThemeErrorActive,
                errorSurface: tokens.color.sidebarThemeErrorSurface,
                errorBorder: tokens.color.sidebarThemeErrorBorder,
                ring: tokens.color.sidebarThemeRing,
                brandMark: tokens.color.sidebarThemeBrandMark,
                statusWarningSurface:
                    tokens.color.sidebarThemeStatusWarningSurface,
                statusWarningForeground:
                    tokens.color.sidebarThemeStatusWarningForeground,
                statusWarningBorder:
                    tokens.color.sidebarThemeStatusWarningBorder,
                statusInfoSurface: tokens.color.sidebarThemeStatusInfoSurface,
                statusInfoForeground:
                    tokens.color.sidebarThemeStatusInfoForeground,
                statusInfoBorder: tokens.color.sidebarThemeStatusInfoBorder,
            },
            fontFamily: {
                ...tokens.fontFamily,
                sans: tokens.fontFamily.sidebarSans,
                serif: tokens.fontFamily.sidebarSerif,
                mono: tokens.fontFamily.sidebarMono,
            },
            radius: {
                ...tokens.radius,
                md: tokens.radius.sm,
                xl: tokens.radius.lg,
            },
        });
        return {
            ...sidebarTheme,
            components: {
                ...sidebarTheme.components,
                Popover: {
                    ...sidebarTheme.components?.Popover,
                    borderRadiusLG: tokens.radius.xl,
                },
            },
        };
    }, [tokens]);
    return (
        <ConfigProvider theme={theme}>
            <IconProvider
                size={tokens.dimension.iconMd}
                strokeWidth={tokens.number.iconStroke}
            >
                {children}
            </IconProvider>
        </ConfigProvider>
    );
}
