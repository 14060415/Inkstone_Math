import React from 'react';
import {
    FileTextIcon,
    FilePdfIcon,
    FolderIcon,
    ImageIcon,
    type IconProps,
} from '@inkstone/icons';

export interface FileKindIconProps extends Omit<IconProps, 'ref'> {
    readonly kind: 'file' | 'directory';
    readonly fileName?: string;
    readonly mimeType?: string;
}

export function isImageFile(fileName = '', mimeType = ''): boolean {
    return (
        mimeType.toLowerCase().startsWith('image/') ||
        /\.(avif|bmp|gif|heic|jpeg|jpg|png|svg|tif|tiff|webp)$/iu.test(
            fileName.trim()
        )
    );
}

export function FileKindIcon({
    kind,
    fileName,
    mimeType,
    ...props
}: FileKindIconProps): React.JSX.Element {
    const Icon =
        kind === 'directory'
            ? FolderIcon
            : isImageFile(fileName, mimeType)
              ? ImageIcon
              : mimeType?.toLowerCase() === 'application/pdf' ||
                  /\.pdf$/iu.test(fileName?.trim() ?? '')
                ? FilePdfIcon
                : FileTextIcon;
    return <Icon {...props} aria-hidden="true" />;
}
