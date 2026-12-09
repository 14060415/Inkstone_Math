/**
 * 本地日期时间选择器：对外只收发 `YYYY-MM-DDTHH:mm` 字符串，与原生
 * `<input type="datetime-local">` 的值格式一致，dayjs 留在本包内部。
 *
 * 空字符串表示未选择；无法解析的输入按未选择处理，校验仍由调用方的纯函数负责。
 *
 * 点选即生效（`needConfirm={false}`），不需要再按「确定」，与迁移前的日历一致。
 */
import React from 'react';
import { DatePicker, type DatePickerProps } from 'antd';
import enUSPicker from 'antd/es/date-picker/locale/en_US';
import zhCNPicker from 'antd/es/date-picker/locale/zh_CN';
import dayjs, { type Dayjs } from 'dayjs';
import enUs from 'dayjs/locale/en';
import zhCn from 'dayjs/locale/zh-cn';
import { useUILocale, type UILocale } from '../../theme/ui-locale';

/**
 * 面板语言：antd 的 locale 只提供面板文案，星期与月份名来自 dayjs 语言包；一周从周日开始，
 * 与迁移前的日历一致。
 *
 * 不改 dayjs 全局：不 `updateLocale('zh-cn')`、不切换 `dayjs.locale()`。这里只以独立名字
 * 登记「语言 + 周日起始」的变体（`isLocal = true`，不成为全局默认），再经 DatePicker 的
 * `locale` 让面板按这个名字取数；宿主或其他代码里的同名语言与默认语言都不受影响。
 * 名字里不能有 `_`：antd 的 dayjs 适配把 `lang.locale` 按 `_` 截断后交给 dayjs。
 */
const PICKER_DAYJS_LOCALES = {
    'zh-CN': 'zh-cn-inkstone-sunday',
    'en-US': 'en-inkstone-sunday',
} as const satisfies Readonly<Record<UILocale, string>>;
dayjs.locale(
    { ...zhCn, name: PICKER_DAYJS_LOCALES['zh-CN'], weekStart: 0 },
    undefined,
    true
);
dayjs.locale(
    { ...enUs, name: PICKER_DAYJS_LOCALES['en-US'], weekStart: 0 },
    undefined,
    true
);

type PickerLocale = NonNullable<DatePickerProps['locale']>;

const PICKER_LOCALES: Readonly<Record<UILocale, PickerLocale>> = {
    'zh-CN': {
        ...zhCNPicker,
        lang: { ...zhCNPicker.lang, locale: PICKER_DAYJS_LOCALES['zh-CN'] },
    },
    'en-US': {
        ...enUSPicker,
        lang: { ...enUSPicker.lang, locale: PICKER_DAYJS_LOCALES['en-US'] },
    },
};

export const LOCAL_DATE_TIME_FORMAT = 'YYYY-MM-DDTHH:mm';

export type DateTimePickerProps = Omit<
    DatePickerProps,
    | 'value'
    | 'defaultValue'
    | 'onChange'
    | 'showTime'
    | 'picker'
    | 'multiple'
    | 'needConfirm'
> & {
    readonly value: string;
    readonly onChange: (value: string) => void;
};

function toDayjs(value: string): Dayjs | null {
    if (!value) {
        return null;
    }
    const parsed = dayjs(value);
    return parsed.isValid() ? parsed : null;
}

export function DateTimePicker({
    value,
    onChange,
    format = 'YYYY-MM-DD HH:mm',
    ...props
}: DateTimePickerProps): React.JSX.Element {
    const locale = useUILocale();
    return (
        <DatePicker
            locale={PICKER_LOCALES[locale]}
            {...props}
            format={format}
            needConfirm={false}
            showTime={{ format: 'HH:mm' }}
            value={toDayjs(value)}
            onChange={next =>
                onChange(next ? next.format(LOCAL_DATE_TIME_FORMAT) : '')
            }
        />
    );
}
