import React from 'react';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, expect, it, vi } from 'vitest';
import { ConfigProvider } from 'antd';
import { UIProviders } from '../../theme/ui-providers';
import { AppMessageAction, useAppMessage } from './app-message';

afterEach(cleanup);

it('提示内动作可以关闭当前提示并执行后续操作', async () => {
    const onOpen = vi.fn();
    function Trigger(): React.JSX.Element {
        const message = useAppMessage();
        return (
            <button
                type="button"
                onClick={() =>
                    message.success(close => (
                        <>
                            完成提示样本
                            <AppMessageAction
                                onClick={() => {
                                    close();
                                    onOpen();
                                }}
                            >
                                查看目录样本
                            </AppMessageAction>
                        </>
                    ))
                }
            >
                打开提示样本
            </button>
        );
    }
    const user = userEvent.setup();
    render(
        <ConfigProvider theme={{ token: { motion: false } }}>
            <UIProviders>
                <Trigger />
            </UIProviders>
        </ConfigProvider>
    );
    await user.click(screen.getByRole('button', { name: '打开提示样本' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('完成提示样本');
    await user.click(screen.getByRole('button', { name: '查看目录样本' }));
    expect(onOpen).toHaveBeenCalledOnce();
    await waitFor(() =>
        expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    );
});
