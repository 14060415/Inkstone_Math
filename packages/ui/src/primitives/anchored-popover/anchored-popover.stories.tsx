import React, { useLayoutEffect, useRef, useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Button } from '../antd-anchors';
import { AnchoredPopover, type AnchoredPopoverProps } from './anchored-popover';

const TARGET = '对流层顶';

/** 以段落中的一个词为锚点：浮层随页面滚动跟着这个词移动，上方放不下时翻到下方。 */
function RangeAnchorDemo(
    props: Omit<AnchoredPopoverProps, 'anchor' | 'children'>
): React.JSX.Element {
    const textRef = useRef<HTMLSpanElement>(null);
    const [range, setRange] = useState<Range | null>(null);
    useLayoutEffect(() => {
        const node = textRef.current?.firstChild;
        if (!node) return;
        const next = document.createRange();
        next.selectNodeContents(node);
        setRange(next);
    }, []);
    return (
        <div style={{ height: 1200, paddingTop: 160 }}>
            <p style={{ maxWidth: 480 }}>
                气温随高度递减，到
                <span ref={textRef}>{TARGET}</span>
                附近不再下降，平流层的温度反而随高度上升。
            </p>
            {range ? (
                <AnchoredPopover {...props} anchor={range}>
                    <div style={{ display: 'flex', padding: 4 }}>
                        <Button variant="ghost" size="sm">
                            评论
                        </Button>
                    </div>
                </AnchoredPopover>
            ) : null}
        </div>
    );
}

const meta = {
    title: '组件/基础控件/AnchoredPopover',
    tags: ['status-draft'],
    component: RangeAnchorDemo,
    // 浮层跟着文字定位，文字滚出视口时贴在视口边上，点击才显示。
    parameters: { overlay: 'click' },
    args: { side: 'top', sideOffset: 8, appearance: 'content' },
} satisfies Meta<typeof RangeAnchorDemo>;

export default meta;
type Story = StoryObj<typeof meta>;

export const SelectionAnchor: Story = { name: '锚定文本选区' };
export const Standard: Story = {
    name: '带内边距',
    args: { appearance: 'standard' },
};
