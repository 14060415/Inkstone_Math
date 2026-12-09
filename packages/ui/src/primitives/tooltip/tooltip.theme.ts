import generated from '../../theme/generated/tokens.generated.json';
import type { ThemeConfig } from 'antd';

export function createTooltipTheme(tokens: typeof generated.themes.light) {
    return {
        // 气泡提示与 Toast 共用深色浮层 --toast / --toast-foreground（明暗主题均为深底白字），
        // 与菜单、下拉等弹出面板的 --popover 区分。只在 Tooltip 组件级覆盖 colorTextLightSolid，
        // 全局的 colorTextLightSolid 仍是实底按钮文字 --primary-foreground。
        colorBgSpotlight: tokens.color.toast,
        colorTextLightSolid: tokens.color.toastForeground,
        // main 提示气泡的圆角；token 里没有 6px 档，只此一处用，不为它新增 token。
        borderRadius: 6,
        // antd 默认把气泡放在 zIndexPopupBase + 70，这里压回统一的弹层层级。
        zIndexPopup: tokens.layer.popupBase,
    } satisfies NonNullable<ThemeConfig['components']>['Tooltip'];
}
