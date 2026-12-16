import { useCallback, useMemo, useState } from 'react';
import { Button, Drawer, Tag, useAppMessage } from '@inkstone/ui';
import { EyeIcon, DownloadIcon } from '@inkstone/icons';
import type { WorkspaceFile } from '../data/types';
import { formatFileSize } from '../lib/protocol';
import { FilePreviewBody } from './FilePreview';
import styles from './FileAccess.module.css';

export interface FileAccess {
    readonly open: (file: WorkspaceFile) => void;
    readonly download: (file: WorkspaceFile) => void;
    /** 挂在组件树末尾即可；没有打开预览时不渲染任何内容。 */
    readonly drawer: React.ReactNode;
}

/**
 * 产物的「预览 / 下载」是一对通用能力：对话里的结果卡与工作空间的文件列表都要用，
 * 所以收成一个 hook，避免两处各自维护一份弹层状态与下载逻辑。
 *
 * 下载走 Blob：原型里没有真实对象存储，就把预览内容落成同名文件，方便验证动作链路。
 */
export function useFileAccess(): FileAccess {
    const message = useAppMessage();
    const [active, setActive] = useState<WorkspaceFile | null>(null);

    const open = useCallback((file: WorkspaceFile) => setActive(file), []);

    const download = useCallback(
        (file: WorkspaceFile) => {
            if (file.previewUrl) {
                const link = document.createElement('a');
                link.href = file.previewUrl;
                link.download = file.name;
                link.click();
                message.success(`已开始下载 ${file.name}`);
                return;
            }
            const body = file.excerpt ?? `${file.name}\n\n原型占位文件：真实内容由后端对象存储提供。`;
            const blob = new Blob([body], { type: 'text/plain;charset=utf-8' });
            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.download = file.name;
            link.click();
            URL.revokeObjectURL(url);
            message.success(`已开始下载 ${file.name}`);
        },
        [message]
    );

    const drawer = useMemo(
        () => (
            <Drawer
                open={Boolean(active)}
                onClose={() => setActive(null)}
                width={520}
                title={active ? active.name : ''}
                styles={{ body: { paddingTop: 8 } }}
                footer={
                    active ? (
                        <div className={styles.foot}>
                            <span className={styles.footMeta}>
                                {active.format} · {formatFileSize(active.size)} ·{' '}
                                {active.source === 'user' ? '你上传的文件' : 'Agent 产出'}
                            </span>
                            <Button
                                variant="secondary"
                                size="sm"
                                icon={<DownloadIcon size={14} aria-hidden="true" />}
                                onClick={() => download(active)}
                            >
                                下载
                            </Button>
                        </div>
                    ) : null
                }
            >
                {active ? (
                    <>
                        <div className={styles.metaRow}>
                            <Tag size="sm" variant="outlined" tone="neutral">
                                {active.format}
                            </Tag>
                            {active.nodeId ? (
                                <Tag size="sm" variant="outlined" tone="info">
                                    来源节点 {active.nodeId.toUpperCase()}
                                </Tag>
                            ) : null}
                            <span className={styles.stamp}>{active.createdAt.slice(11, 16)}</span>
                        </div>
                        <FilePreviewBody file={active} />
                    </>
                ) : null}
            </Drawer>
        ),
        [active, download]
    );

    return { open, download, drawer };
}

/** 行内一对方便的取用按钮：预览在前，下载在后，尺寸一致。 */
export function FileAccessActions({
    file,
    access,
    compact,
    onPreview,
}: {
    readonly file: WorkspaceFile;
    readonly access: FileAccess;
    readonly compact?: boolean;
    /** 工作空间要在面板内就地预览，不弹抽屉；其余调用点不传，走默认的抽屉预览。 */
    readonly onPreview?: (file: WorkspaceFile) => void;
}): React.JSX.Element {
    const preview = (): void => (onPreview ?? access.open)(file);

    if (compact) {
        return (
            <span className={styles.inlineActions}>
                <Button
                    variant="ghost"
                    size="xs"
                    shape="circle"
                    aria-label={`预览 ${file.name}`}
                    icon={<EyeIcon size={14} aria-hidden="true" />}
                    onClick={preview}
                />
                <Button
                    variant="ghost"
                    size="xs"
                    shape="circle"
                    aria-label={`下载 ${file.name}`}
                    icon={<DownloadIcon size={14} aria-hidden="true" />}
                    onClick={() => access.download(file)}
                />
            </span>
        );
    }

    return (
        <span className={styles.inlineActions}>
            <Button
                variant="ghost"
                size="xs"
                icon={<EyeIcon size={14} aria-hidden="true" />}
                onClick={preview}
            >
                预览
            </Button>
            <Button
                variant="ghost"
                size="xs"
                icon={<DownloadIcon size={14} aria-hidden="true" />}
                onClick={() => access.download(file)}
            >
                下载
            </Button>
        </span>
    );
}
