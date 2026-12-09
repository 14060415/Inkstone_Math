/**
 * @inkstone/ui 公共入口。
 *
 * 只做具名 re-export，不用 `export *`：barrel 一旦整块转发，打包器就无法在
 * 子树出现顶层副作用时安全裁剪，会拖累 treeshake。
 */
export {
    ConfirmModal,
    type ConfirmModalProps,
} from './composite/confirm-modal/confirm-modal';
export {
    SCROLL_AREA_CLASS_NAME,
    ScrollArea,
    ScrollAreaContent,
    ScrollAreaRoot,
    ScrollAreaViewport,
    type ScrollAreaContentProps,
    type ScrollAreaOrientation,
    type ScrollAreaProps,
    type ScrollAreaRootProps,
    type ScrollAreaThumb,
    type ScrollAreaViewportProps,
} from './composite/scroll-area/scroll-area';
export {
    StatePanel,
    type StatePanelProps,
} from './composite/state-panel/state-panel';
export {
    CardButton,
    CardLink,
    type CardButtonProps,
    type CardLinkProps,
} from './composite/card-link/card-link';
export {
    Banner,
    type BannerProps,
    type BannerTone,
} from './composite/banner/banner';
export {
    Callout,
    type CalloutProps,
    type CalloutTone,
} from './composite/callout/callout';
export {
    FormField,
    FormFieldError,
    type FormFieldProps,
} from './composite/form-field/form-field';
export {
    FileKindIcon,
    isImageFile,
    type FileKindIconProps,
} from './composite/file-kind-icon/file-kind-icon';
export { IconTile, type IconTileProps } from './composite/icon-tile/icon-tile';
export { type Tone } from './composite/tones/tones';
export {
    PanelHeader,
    type PanelHeaderProps,
} from './composite/panel-header/panel-header';
export {
    ChoiceCard,
    type ChoiceCardProps,
} from './composite/choice-card/choice-card';
export { PopupSurface } from './composite/popup-surface/popup-surface';
export {
    SecretRevealToggle,
    type SecretRevealToggleProps,
} from './composite/secret-reveal-toggle/secret-reveal-toggle';
export {
    CopyButton,
    type CopyButtonProps,
} from './composite/copy-button/copy-button';
export {
    StatusButton,
    type StatusButtonOutcome,
    type StatusButtonProps,
    type StatusButtonStatus,
} from './composite/status-button/status-button';
export {
    TitleBarButton,
    type TitleBarButtonProps,
} from './composite/title-bar-button/title-bar-button';
export { RowMenu, type RowMenuProps } from './composite/row-menu/row-menu';
export {
    SidebarGroup,
    SidebarGroupLabel,
    SidebarMenu,
    SidebarMenuAction,
    SidebarMenuBadge,
    SidebarMenuButton,
    SidebarMenuItem,
    type SidebarGroupLabelProps,
    type SidebarGroupProps,
    type SidebarMenuActionProps,
    type SidebarMenuBadgeProps,
    type SidebarMenuButtonProps,
    type SidebarMenuItemProps,
    type SidebarMenuProps,
} from './composite/sidebar/sidebar';
export {
    LoadingIcon,
    type LoadingIconProps,
} from './composite/loading-icon/loading-icon';
export {
    DisclosureChevron,
    type DisclosureChevronProps,
} from './composite/disclosure-chevron/disclosure-chevron';
export {
    RemoteImage,
    type RemoteImageProps,
} from './composite/remote-image/remote-image';
export { usePrefersReducedMotion } from './composite/use-prefers-reduced-motion/use-prefers-reduced-motion';
export { focusableControls } from './composite/focusable-controls/focusable-controls';
export {
    RESIZE_LOCK_CLASS_NAME,
    ResizeHandle,
} from './composite/resize-handle/resize-handle';
export { ListItem, type ListItemProps } from './composite/list-item/list-item';
export {
    useResizableWidth,
    type ResizableWidth,
    type ResizableWidthBounds,
    type ResizeHandleProps,
    type UseResizableWidthOptions,
} from './composite/use-resizable-width/use-resizable-width';
export {
    AppMessageAction,
    useAppMessage,
    type AppMessageApi,
    type AppMessageContent,
    type AppMessageType,
} from './composite/app-message/app-message';

export {
    UIProviders,
    SidebarAppearanceProvider,
    DefaultControlRadiusProvider,
    useFontScale,
} from './theme/ui-providers';
export {
    DEFAULT_UI_LOCALE,
    useUILocale,
    type UILocale,
} from './theme/ui-locale';
export {
    DEFAULT_THEME_ID,
    isThemeId,
    themes,
    type ThemeId,
    type ThemeInfo,
    type ThemeMode,
} from './theme/theme';
export { layers, layerCssVars, type LayerKey } from './theme/layers';

export {
    Modal,
    ModalFooter,
    ModalHeader,
    type ModalFooterProps,
    type UiModalProps,
} from './primitives/modal/modal';
export { Tabs, type UiTabItem, type UiTabsProps } from './primitives/tabs/tabs';
export {
    PillTabs,
    type PillTabItem,
    type PillTabsProps,
} from './primitives/pill-tabs/pill-tabs';
export {
    FilterChip,
    type FilterChipProps,
} from './primitives/filter-chip/filter-chip';
export {
    Pagination,
    type PaginationProps,
    type PaginationSize,
} from './composite/pagination/pagination';
export {
    SearchInput,
    type SearchInputProps,
} from './primitives/search-input/search-input';
export {
    Dropdown,
    MENU_ICON_SIZE,
    type UiDropdownProps,
} from './primitives/dropdown/dropdown';
export {
    DropdownMenuScroll,
    type DropdownMenuScrollProps,
} from './primitives/dropdown-menu-scroll/dropdown-menu-scroll';
export {
    DateTimePicker,
    type DateTimePickerProps,
} from './primitives/date-time-picker/date-time-picker';
export { Tooltip, type UiTooltipProps } from './primitives/tooltip/tooltip';
export {
    AnchoredPopover,
    type AnchoredPopoverProps,
} from './primitives/anchored-popover/anchored-popover';
export {
    Table,
    type TableColumnsType,
    type TableProps,
} from './primitives/table/table';
export { Switch, type SwitchProps } from './primitives/switch/switch';
export {
    Alert,
    AutoComplete,
    Avatar,
    Badge,
    Breadcrumb,
    Button,
    Checkbox,
    Collapse,
    Drawer,
    Empty,
    Input,
    Popover,
    Progress,
    Radio,
    Segmented,
    Select,
    Skeleton,
    Slider,
    Spin,
    Tag,
    Upload,
    type AlertProps,
    type AutoCompleteProps,
    type AvatarProps,
    type BadgeProps,
    type BreadcrumbProps,
    type ButtonProps,
    type CheckboxProps,
    type CollapseProps,
    type DrawerProps,
    type EmptyProps,
    type InputProps,
    type InputRef,
    type MenuProps,
    type PopoverProps,
    type ProgressProps,
    type RadioProps,
    type SegmentedProps,
    type SelectProps,
    type SkeletonProps,
    type SliderProps,
    type SpinProps,
    type TagProps,
    type UploadProps,
} from './primitives/antd-anchors';

export {
    applyIsolatedPreviewTheme,
    getPreviewCanvasOptions,
} from './theme/preview/preview-theme';

export {
    HeadingContent,
    type HeadingContentProps,
} from './composite/heading-content/heading-content';
