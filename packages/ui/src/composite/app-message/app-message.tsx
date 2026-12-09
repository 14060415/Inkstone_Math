/**
 * 全局轻量反馈：取代 renderer 里的模块级 toast 单例。
 *
 * 通过 antd `App` 上下文（由 UIProviders 挂载）拿到 message 实例，因此只能在
 * UIProviders 之内的组件 / hook 里调用；同时显示条数、时长与位置在 UIProviders
 * 统一配置，层级取自 `layers.appMessage`。空白文案直接丢弃，避免只有图标的提示。
 *
 * 内容可以是字符串，也可以是 ReactNode；需要「关闭后跳转」时传入
 * `(close) => ReactNode`，在 action 点击里调用 `close()`。
 */
import React, { useMemo } from 'react';
import { App } from 'antd';
import styles from './app-message.module.css';
import {
    CircleAlertIcon,
    CircleCheckIcon,
    CircleXIcon,
    type IconComponent,
    InfoIcon,
} from '@inkstone/icons';

export type AppMessageType = 'error' | 'info' | 'success' | 'warning';

export type AppMessageContent =
    | React.ReactNode
    | ((close: () => void) => React.ReactNode);

export type AppMessageApi = Readonly<
    Record<AppMessageType, (content: AppMessageContent) => void>
>;

const MESSAGE_ICONS: Record<AppMessageType, IconComponent> = {
    success: CircleCheckIcon,
    info: InfoIcon,
    warning: CircleAlertIcon,
    error: CircleXIcon,
};

function messageIcon(type: AppMessageType): React.JSX.Element {
    const Icon = MESSAGE_ICONS[type];
    return (
        <Icon
            aria-hidden="true"
            size={18}
            className={styles.icon}
            data-tone={type}
        />
    );
}

function isBlankContent(content: React.ReactNode): boolean {
    return typeof content === 'string' && content.trim() === '';
}

export function AppMessageAction({
    children,
    onClick,
}: {
    readonly children: React.ReactNode;
    readonly onClick: () => void;
}): React.JSX.Element {
    return (
        <button type="button" className={styles.action} onClick={onClick}>
            {children}
        </button>
    );
}

export function useAppMessage(): AppMessageApi {
    const { message } = App.useApp();
    return useMemo(() => {
        const show =
            (type: AppMessageType) =>
            (content: AppMessageContent): void => {
                let close: () => void = () => {};
                const resolved =
                    typeof content === 'function'
                        ? content(() => {
                              close();
                          })
                        : typeof content === 'string'
                          ? content.trim()
                          : content;
                if (isBlankContent(resolved)) return;
                const hide = message.open({
                    type,
                    content: resolved,
                    icon: messageIcon(type),
                });
                close = () => {
                    hide();
                };
            };
        return Object.freeze({
            error: show('error'),
            info: show('info'),
            success: show('success'),
            warning: show('warning'),
        });
    }, [message]);
}
