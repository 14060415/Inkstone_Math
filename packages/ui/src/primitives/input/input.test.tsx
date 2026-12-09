import React from 'react';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import { Input } from './input';

afterEach(cleanup);

describe('多行文本计数', () => {
    it('有字数上限时默认显示计数，并随输入更新和限制长度', async () => {
        const user = userEvent.setup();
        render(<Input.TextArea maxLength={3} />);
        expect(screen.getByText('0 / 3')).toBeInTheDocument();
        await user.type(screen.getByRole('textbox'), 'abcd');
        expect(screen.getByRole('textbox')).toHaveValue('abc');
        expect(screen.getByText('3 / 3')).toBeInTheDocument();
    });

    it('计数不改变包裹标签提供的可访问名称', () => {
        render(
            <label>
                测试字段
                <Input.TextArea maxLength={200} />
            </label>
        );
        expect(
            screen.getByRole('textbox', { name: '测试字段' })
        ).toBeInTheDocument();
    });

    it('支持显式关闭计数', () => {
        render(<Input.TextArea maxLength={200} showCount={false} />);
        expect(screen.queryByText('0 / 200')).not.toBeInTheDocument();
    });

    it('没有上限时保持原样，单行输入不自动计数', () => {
        render(
            <>
                <Input.TextArea />
                <Input maxLength={200} />
            </>
        );
        expect(screen.queryByText('0')).not.toBeInTheDocument();
        expect(screen.queryByText('0 / 200')).not.toBeInTheDocument();
    });

    it('保留自定义计数格式与受控值更新', () => {
        const { rerender } = render(
            <Input.TextArea
                value="ab"
                maxLength={200}
                showCount={{ formatter: ({ count }) => `(${count})` }}
            />
        );
        expect(screen.getByText('(2)')).toBeInTheDocument();
        rerender(<Input.TextArea value="abc" maxLength={200} />);
        expect(screen.getByText('3 / 200')).toBeInTheDocument();
    });
});
