/**
 * 界面语言：宿主经 `UIProviders` 的 `locale` 传入，决定 antd 内建文案（日期面板、空状态、分页、
 * 关闭与清除按钮的名称）的语言。语言的选择与持久化归宿主，ui 只提供「语言 -> antd 文案」的映射。
 */
import { createContext, useContext } from 'react';
import type { Locale } from 'antd/es/locale';
import enUS from 'antd/es/locale/en_US';
import zhCN from 'antd/es/locale/zh_CN';

export type UILocale = 'zh-CN' | 'en-US';

export const DEFAULT_UI_LOCALE: UILocale = 'zh-CN';

const ANTD_LOCALES: Readonly<Record<UILocale, Locale>> = {
    'zh-CN': zhCN,
    'en-US': enUS,
};

export function antdLocaleOf(locale: UILocale): Locale {
    return ANTD_LOCALES[locale];
}

export const UILocaleContext = createContext<UILocale>(DEFAULT_UI_LOCALE);

/** 当前界面语言；`UIProviders` 之外为默认语言。 */
export function useUILocale(): UILocale {
    return useContext(UILocaleContext);
}
