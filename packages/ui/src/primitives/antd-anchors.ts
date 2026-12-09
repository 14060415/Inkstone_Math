/**
 * antd 出口锚点：这些组件本仓暂无定制需求，直接转发。
 *
 * 存在的理由不是包装，而是边界——交互侧不允许 renderer 直接 import antd
 * （见 AGENTS.md 与后续 lint 禁令），所以每一个被使用的 antd 组件都必须在
 * 本包有一个具名出口。新增组件时在此追加；需要统一外观或默认值时拆成独立文件
 * （如文件末尾的 Button、Empty、Input、Popover、Progress、Segmented、Slider、Tag、Upload、Avatar），
 * 这里只转发出口。
 *
 * 转发不损失 treeshake：antd 自身声明 sideEffects: ["*.css"]，未引用组件
 * 依旧会被摇掉。
 */
export {
    Alert,
    AutoComplete,
    Badge,
    Breadcrumb,
    Checkbox,
    Collapse,
    Drawer,
    Radio,
    Select,
    Skeleton,
    Spin,
} from 'antd';
export type {
    AlertProps,
    AutoCompleteProps,
    BadgeProps,
    BreadcrumbProps,
    CheckboxProps,
    CollapseProps,
    DrawerProps,
    MenuProps,
    RadioProps,
    SelectProps,
    SkeletonProps,
    SpinProps,
} from 'antd';

export { Button, type ButtonProps } from './button/button';
export { Empty, type EmptyProps } from './empty/empty';
export { Input, type InputProps, type InputRef } from './input/input';
export { Popover, type PopoverProps } from './popover/popover';
export { Progress, type ProgressProps } from './progress/progress';
export { Segmented, type SegmentedProps } from './segmented/segmented';
export { Slider, type SliderProps } from './slider/slider';

export { Tag, type TagProps } from './tag/tag';
export { Upload, type UploadProps } from './upload/upload';

export { Avatar, type AvatarProps } from './avatar/avatar';
