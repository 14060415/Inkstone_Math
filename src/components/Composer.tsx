import { useEffect, useRef, useState } from 'react';
import { Button, FileKindIcon, Input, Tag, Tooltip, Upload } from '@inkstone/ui';
import { ArrowUpIcon, PaperclipIcon, SquareIcon } from '@inkstone/icons';
import { MATERIAL_ACCEPT, formatOf, isSupportedMaterial, materialOf } from '../data/materials';
import type { AgentId, WorkspaceFile } from '../data/types';
import { isReadableTextFile, resolvePreviewKind } from '../lib/preview';
import { AgentPicker, ModelPicker } from './Picker';
import { RESOURCE_PROMPT_THRESHOLD, ResourceRequestDialog } from './ResourceRequestDialog';
import styles from './Composer.module.css';

export interface ComposerProps {
    /** 只在首页新建会话时需要：会话内 Agent 已定，切换会换掉整套推导与产物，不再提供入口。 */
    readonly agentId?: AgentId;
    readonly modelId: string;
    readonly running: boolean;
    readonly placeholder: string;
    readonly variant?: 'inline' | 'hero';
    /** 传入即为受控：首页推荐问题点选后把文案填进来，不直接发送。 */
    readonly value?: string;
    readonly onValueChange?: (next: string) => void;
    /** 数值变化时把焦点移到输入框并落在文末。 */
    readonly focusToken?: number;
    /**
     * 点选案例时一并挂上的演示材料：只在 `seedToken` 变化时生效，不跟随 `seedAttachments`
     * 的引用变化——否则用户手动删掉的附件会被父组件的下一次渲染重新塞回来。
     */
    readonly seedAttachments?: readonly WorkspaceFile[];
    readonly seedToken?: number;
    readonly onAgentChange?: (next: AgentId) => void;
    readonly onModelChange: (next: string) => void;
    /** 默认不显示：Agent 在首页新建会话时选定，同一个 session 内不允许切换。 */
    readonly showAgentPicker?: boolean;
    readonly onSend: (text: string, attachments: readonly WorkspaceFile[]) => void;
    readonly onStop: () => void;
}

const MAX_TEXT_PREVIEW_BYTES = 512 * 1024;
const MAX_ATTACHMENT_BYTES = 200 * 1024 * 1024;

function formatSize(bytes?: number): string {
    if (!bytes) return '—';
    if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
    return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

/** 防御拖拽来源带路径：浏览器给的是 `file.name`，这里只留主名。 */
function baseName(name: string): string {
    const parts = name.split(/[\\/]/u);
    return parts[parts.length - 1] || name;
}

export function Composer({
    agentId,
    modelId,
    running,
    placeholder,
    variant = 'inline',
    value,
    onValueChange,
    focusToken,
    seedAttachments,
    seedToken,
    onAgentChange,
    onModelChange,
    showAgentPicker = false,
    onSend,
    onStop,
}: ComposerProps): React.JSX.Element {
    const [innerText, setInnerText] = useState('');
    const [attachments, setAttachments] = useState<readonly WorkspaceFile[]>([]);
    /** 被拦下的文件：扩展名不在材料规范里，只提示、不挂载。 */
    const [rejected, setRejected] = useState<readonly string[]>([]);
    /** 被拦下的超限文件：超过 200MB 限制，只提示、不挂载。 */
    const [oversized, setOversized] = useState<readonly string[]>([]);
    /** 非空表示正在申请额外资源；原输入继续留在 Composer，取消申请不会丢稿。 */
    const [resourcePrompt, setResourcePrompt] = useState<string | null>(null);
    const seed = useRef(0);
    const textareaRef = useRef<React.ComponentRef<typeof Input.TextArea>>(null);

    const text = value ?? innerText;
    const setText = (next: string): void => {
        if (onValueChange) onValueChange(next);
        else setInnerText(next);
    };

    useEffect(() => {
        if (!focusToken) return;
        const textarea = textareaRef.current;
        textarea?.focus();
        const length = text.length;
        textarea?.resizableTextArea?.textArea.setSelectionRange(length, length);
        // 只在点选推荐问题时触发，不跟随 text 变化重新聚焦。
    }, [focusToken]);

    useEffect(() => {
        if (!seedToken) return;
        setAttachments(seedAttachments ?? []);
        setRejected([]);
        setOversized([]);
        // 只认 seedToken：父组件每次点选案例都自增，避免受控值抖动时反复覆盖用户的手动增删。
    }, [seedToken]);

    const canSend = text.trim().length > 0 && !running;

    const clearDraft = (): void => {
        setText('');
        setAttachments([]);
        setRejected([]);
        setOversized([]);
    };

    const submit = (): void => {
        if (!canSend) return;
        const nextText = text.trim();
        /* Demo 的资源闸门：长 Prompt 先申请，不调用 onSend，因此不会创建或运行会话。 */
        if (nextText.length > RESOURCE_PROMPT_THRESHOLD) {
            setResourcePrompt(nextText);
            return;
        }
        onSend(nextText, attachments);
        clearDraft();
    };

    const addAttachment = (rawFile: File): void => {
        const fileName = baseName(rawFile.name);
        if (!isSupportedMaterial(fileName)) {
            setRejected(current => (current.includes(fileName) ? current : [...current, fileName]));
            return;
        }
        if (rawFile.size > MAX_ATTACHMENT_BYTES) {
            setOversized(current => (current.includes(fileName) ? current : [...current, fileName]));
            return;
        }

        seed.current += 1;
        const draftId = `draft-${seed.current}`;
        const draftBase: WorkspaceFile = {
            id: draftId,
            category: 'upload',
            name: fileName,
            format: formatOf(fileName),
            size: formatSize(rawFile.size),
            source: 'user',
            createdAt: new Date().toISOString(),
        };
        const kind = resolvePreviewKind(draftBase);
        const previewUrl =
            kind === 'image' || kind === 'pdf' ? URL.createObjectURL(rawFile) : undefined;

        const next: WorkspaceFile = {
            ...draftBase,
            previewKind: kind,
            previewUrl,
        };
        setAttachments(current => [...current, next]);

        if (isReadableTextFile(fileName)) {
            void rawFile
                .slice(0, MAX_TEXT_PREVIEW_BYTES)
                .text()
                .then(text => {
                    const excerpt =
                        rawFile.size > MAX_TEXT_PREVIEW_BYTES
                            ? `${text}\n\n...(内容过长，仅展示前 512 KB)`
                            : text;
                    setAttachments(current =>
                        current.map(item =>
                            item.id === draftId ? { ...item, excerpt } : item
                        )
                    );
                })
                .catch(() => {
                    /* 无法按 UTF-8 文本解码的二进制附件保留默认下载提示。 */
                });
        }
    };

    return (
        <div className={styles.root} data-variant={variant}>
            {attachments.length ? (
                <div className={styles.attachments}>
                    {attachments.map(item => (
                        <Tag
                            key={item.id}
                            size="sm"
                            tone="neutral"
                            closable
                            title={`${materialOf(item.name)?.label ?? '材料'} · ${item.format} · ${item.size}`}
                            onClose={() => {
                                if (item.previewUrl?.startsWith('blob:')) {
                                    URL.revokeObjectURL(item.previewUrl);
                                }
                                setAttachments(current => current.filter(file => file.id !== item.id));
                            }}
                        >
                            <span className={styles.attachmentChip}>
                                <FileKindIcon
                                    kind="file"
                                    fileName={item.name}
                                    size={12}
                                    className={styles.attachmentIcon}
                                />
                                {item.name}
                            </span>
                        </Tag>
                    ))}
                </div>
            ) : null}

            {rejected.length ? (
                <p className={styles.rejected} role="status">
                    已忽略 {rejected.length} 个不支持的材料：{rejected.join('、')}
                </p>
            ) : null}

            {oversized.length ? (
                <p className={styles.rejected} role="status">
                    已忽略 {oversized.length} 个超过 200MB 的文件：{oversized.join('、')}
                </p>
            ) : null}

            <Input.TextArea
                ref={textareaRef}
                className={styles.textarea}
                variant="bare"
                autoSize={{ minRows: variant === 'hero' ? 2 : 1, maxRows: 8 }}
                value={text}
                placeholder={placeholder}
                aria-label="研究问题输入"
                onChange={event => setText(event.target.value)}
                onKeyDown={event => {
                    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
                        event.preventDefault();
                        submit();
                    }
                }}
            />

            <div className={styles.toolbar}>
                <div className={styles.tools}>
                    <Tooltip title="添加 200MB 以内的文件" placement="top">
                        <span className={styles.attachSlot}>
                            <Upload
                                multiple
                                showUploadList={false}
                                accept={MATERIAL_ACCEPT}
                                beforeUpload={(file, fileList) => {
                                    if (file === fileList[0]) {
                                        setRejected([]);
                                        setOversized([]);
                                    }
                                    addAttachment(file);
                                    return false;
                                }}
                            >
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    shape="circle"
                                    aria-label="添加 200MB 以内的文件"
                                    icon={<PaperclipIcon size={16} aria-hidden="true" />}
                                />
                            </Upload>
                        </span>
                    </Tooltip>
                </div>

                <div className={styles.tools}>
                    {/* Agent 已随会话定下，工具栏只留模型与发送/停止；切换器仅在首页新建会话时出现。 */}
                    {showAgentPicker && agentId && onAgentChange ? (
                        <AgentPicker value={agentId} onChange={onAgentChange} disabled={running} />
                    ) : null}
                    <ModelPicker value={modelId} onChange={onModelChange} disabled={running} />
                    {running ? (
                        <Button
                            variant="secondary"
                            size="sm"
                            shape="circle"
                            aria-label="停止生成"
                            onClick={onStop}
                            icon={<SquareIcon size={14} aria-hidden="true" />}
                        />
                    ) : (
                        <Button
                            variant="primary"
                            size="sm"
                            shape="circle"
                            aria-label="发送"
                            disabled={!canSend}
                            onClick={submit}
                            icon={<ArrowUpIcon size={16} aria-hidden="true" />}
                        />
                    )}
                </div>
            </div>

            <ResourceRequestDialog
                open={resourcePrompt !== null}
                initialPrompt={resourcePrompt ?? ''}
                onClose={() => setResourcePrompt(null)}
                onSubmitted={clearDraft}
            />
        </div>
    );
}
