import React, { cloneElement, useState, type ReactElement } from 'react';
import {
    Dropdown,
    type UiDropdownProps,
} from '../../primitives/dropdown/dropdown';

export interface RowMenuProps extends Omit<
    UiDropdownProps,
    'open' | 'onOpenChange' | 'children' | 'trigger'
> {
    /** 触发按钮（通常是「更多」图标按钮）；展开状态经 aria-expanded 写到它上面。 */
    readonly children: ReactElement<{
        'aria-expanded'?: boolean;
        'aria-haspopup'?: 'menu';
    }>;
    /** 包裹触发器的容器类名（行尾定位、悬停显隐）。 */
    readonly className?: string;
    /** 受控展开状态；不传时由组件自己管理。 */
    readonly open?: boolean;
    readonly onOpenChange?: (open: boolean) => void;
}

/**
 * 行尾 / 卡尾的「更多」菜单：与全局 Dropdown 一致，只按点击展开、点击或 Escape
 * 收起；菜单的开合是用户的明确动作，不做悬停即开——悬停展开让路过鼠标的零代价
 * 路过冒充意图，且指针移向菜单时菜单反而收起，用户反而要点不着。
 * 点外关闭、Escape（焦点回到触发器）与键盘操作由 Dropdown 负责。
 * 触发器带 aria-expanded / aria-haspopup；容器带 `data-open`，供行样式在菜单展开时保持操作区可见。
 * 「行悬停浮现按钮」属于行自己的样式（经 `className` 传入），不是本组件的开合行为。
 */
export function RowMenu({
    children,
    className,
    open: controlledOpen,
    onOpenChange,
    ...dropdownProps
}: RowMenuProps): React.JSX.Element {
    const [uncontrolledOpen, setOpen] = useState(false);
    const open = controlledOpen ?? uncontrolledOpen;
    const update = (next: boolean): void => {
        setOpen(next);
        onOpenChange?.(next);
    };
    return (
        <div className={className} data-open={open || undefined}>
            <Dropdown {...dropdownProps} open={open} onOpenChange={update}>
                {cloneElement(children, {
                    'aria-expanded': open,
                    'aria-haspopup': 'menu',
                })}
            </Dropdown>
        </div>
    );
}
