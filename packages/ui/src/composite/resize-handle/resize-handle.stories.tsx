import React from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { RESIZE_LOCK_CLASS_NAME, ResizeHandle } from './resize-handle';
import { useResizableWidth } from '../use-resizable-width/use-resizable-width';

const WIDTH_PROPERTY = '--story-resize-handle-width';

function ResizablePanel(): React.JSX.Element {
    const resize = useResizableWidth({
        widthProperty: WIDTH_PROPERTY,
        getBounds: () => ({ min: 160, max: 360 }),
        edge: 'right',
        keyboardStep: 12,
        homeEndKeys: true,
        initialWidth: 240,
        resetWidth: 240,
        resizingClassName: RESIZE_LOCK_CLASS_NAME,
    });
    return (
        <div style={{ position: 'relative', height: 240 }}>
            <div
                style={{
                    boxSizing: 'border-box',
                    width: `var(${WIDTH_PROPERTY})`,
                    height: '100%',
                    borderRight: '1px solid var(--border)',
                    padding: 16,
                    background: 'var(--background)',
                }}
            >
                Drag the separator, or focus it and use the arrow keys / Home /
                End; double-click to reset.
            </div>
            {/* 定位由调用方负责：让指示线压在面板右边框上。 */}
            <div
                style={{
                    position: 'absolute',
                    top: 0,
                    bottom: 0,
                    left: `calc(var(${WIDTH_PROPERTY}) - 5px)`,
                }}
            >
                <ResizeHandle
                    {...resize.handleProps}
                    aria-label="Resize panel"
                />
            </div>
        </div>
    );
}

// 手柄的 props 全部来自 useResizableWidth，story 用一个可拖拽面板演示，不逐项填 args。
const meta: Meta<typeof ResizeHandle> = {
    title: '组件/组合组件/ResizeHandle',
    tags: ['status-draft'],
    component: ResizeHandle,
    parameters: {
        design: {
            name: '尺寸调节柄 ResizeHandle',
            type: 'figma',
            url: 'https://www.figma.com/design/EnDl2lL8zsKVPyRDR5zIpS/?node-id=2718-5118',
        },
    },
    render: () => <ResizablePanel />,
};

export default meta;
type Story = StoryObj<typeof ResizeHandle>;

export const Default: Story = { name: '默认' };
