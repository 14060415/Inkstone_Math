/**
 * Upload 包装：文件列表里的图标换成 @inkstone/icons。
 *
 * ConfigProvider 的 upload 配置不支持图标，只能在这里给默认值；调用方显式传入的
 * `iconRender` 与 `showUploadList` 里的图标照常生效。列表行与操作按钮的尺寸（24px 热区、
 * 14px 图标）由 upload.module.css 经 UIProviders 的 upload 语义槽挂上。
 */
import React, { forwardRef, type ReactNode } from 'react';
import {
    Upload as AntdUpload,
    type UploadFile,
    type UploadProps,
    type UploadRef,
} from 'antd';
import { DownloadIcon, EyeIcon, Trash2Icon } from '@inkstone/icons';
import clsx from 'clsx';
import { FileKindIcon } from '../../composite/file-kind-icon/file-kind-icon';
import { LoadingIcon } from '../../composite/loading-icon/loading-icon';
import styles from './upload.module.css';

export type { UploadProps };
type DraggerProps = React.ComponentProps<typeof AntdUpload.Dragger> & {
    /** 自绘拖放区时可移除 antd 内部上传按钮的默认留白。 */
    readonly contentPadding?: 'default' | 'none';
};

const LIST_ICON_SIZE = 14;

/** 弱化色，出错的行用错误色（见 upload.module.css）。 */
function iconProps(file: UploadFile) {
    return {
        size: LIST_ICON_SIZE,
        className: styles.icon,
        'data-error': file.status === 'error' || undefined,
        'aria-hidden': true,
    } as const;
}

/** 上传中保留加载状态，其余文件由共用组件选择图片或文件图标。 */
function renderFileIcon(file: UploadFile): ReactNode {
    if (file.status === 'uploading') {
        return <LoadingIcon size={LIST_ICON_SIZE} className={styles.icon} />;
    }
    return (
        <FileKindIcon
            kind="file"
            fileName={file.name}
            mimeType={file.type}
            {...iconProps(file)}
        />
    );
}

/** 操作按钮的名称由 antd 给（删除文件 / 下载文件 / 预览文件），图标只作装饰。 */
const LIST_ACTION_ICONS = {
    removeIcon: (file: UploadFile) => <Trash2Icon {...iconProps(file)} />,
    downloadIcon: (file: UploadFile) => <DownloadIcon {...iconProps(file)} />,
    previewIcon: (file: UploadFile) => <EyeIcon {...iconProps(file)} />,
};

function listIconProps({
    iconRender,
    showUploadList = true,
}: UploadProps): Pick<UploadProps, 'iconRender' | 'showUploadList'> {
    return {
        iconRender: iconRender ?? renderFileIcon,
        showUploadList:
            showUploadList === false
                ? false
                : {
                      ...LIST_ACTION_ICONS,
                      ...(showUploadList === true ? {} : showUploadList),
                  },
    };
}

const BaseUpload = forwardRef<UploadRef, UploadProps>(
    function Upload(props, ref) {
        return <AntdUpload {...props} {...listIconProps(props)} ref={ref} />;
    }
);

const Dragger = forwardRef<UploadRef, DraggerProps>(function Dragger(
    { contentPadding = 'default', rootClassName, ...props },
    ref
) {
    return (
        <AntdUpload.Dragger
            {...props}
            {...listIconProps(props)}
            rootClassName={clsx(
                rootClassName,
                contentPadding === 'none' && styles.noContentPadding
            )}
            ref={ref}
        />
    );
});

export const Upload = Object.assign(BaseUpload, {
    Dragger,
    LIST_IGNORE: AntdUpload.LIST_IGNORE,
});
