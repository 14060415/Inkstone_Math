import { useCallback, useEffect, useRef, useState } from 'react';
import {
    Button,
    Empty,
    FileKindIcon,
    PillTabs,
    ResizeHandle,
    ScrollArea,
    type ResizeHandleProps,
} from '@inkstone/ui';
import { ChevronDownIcon, ChevronLeftIcon, ChevronRightIcon, DownloadIcon } from '@inkstone/icons';
import type { Conversation, GraphNode, WorkspaceFile } from '../data/types';
import { formatFileSize, parseFileSizeBytes } from '../lib/protocol';
import { FileAccessActions, useFileAccess, type FileAccess } from './FileAccess';
import { FilePreviewBody } from './FilePreview';
import { ResearchGraph } from './ResearchGraph';
import styles from './Workspace.module.css';

export type WorkspaceTab = 'graph' | 'upload' | 'output' | 'citation';

/** 预览页签左边那个「从哪儿来回哪儿去」的标签文字，与上面的分段标题一致。 */
const TAB_LABEL: Record<WorkspaceTab, string> = {
    graph: '研究图谱',
    upload: '上传文件',
    output: '输出文件',
    citation: '引用文件',
};

/** 汇总输出文件总量：兼容协议字节数 `number` 与原型展示串。 */
function totalSize(files: readonly WorkspaceFile[]): string {
    const bytes = files.reduce((sum, file) => sum + parseFileSizeBytes(file.size), 0);
    if (!bytes) return '—';
    return formatFileSize(bytes);
}

export interface WorkspaceProps {
    readonly conversation: Conversation;
    readonly tab: WorkspaceTab;
    readonly onTabChange: (tab: WorkspaceTab) => void;
    readonly selectedNodeId: string | null;
    readonly onSelectNode: (nodeId: string) => void;
    readonly onJumpToMessage: (messageId: string, citationIndex?: number) => void;
    readonly onCiteOpen: (citationId: string) => void;
    readonly highlightedCitationId: string | null;
    readonly onQuoteNode?: (node: GraphNode) => void;
    readonly onNodeFeedback: (nodeId: string, feedback: string) => void;
    /** 受控的文件预览目标（如从结果卡片直达工作空间输出文件预览页）。 */
    readonly previewFile?: WorkspaceFile | null;
    readonly onPreviewFileChange?: (file: WorkspaceFile | null) => void;
    /** 左边缘拖拽调宽的手柄属性（由 `usePanelLayout` 提供）。 */
    readonly resizeHandleProps: ResizeHandleProps;
}

/** 优先按 `artifacts.name` 中的 `/` 路径前缀归组；无路径时再按后缀回退归类。 */
function folderOfOutput(file: WorkspaceFile): string {
    const slashIndex = file.name.indexOf('/');
    if (slashIndex > 0) return file.name.slice(0, slashIndex);
    const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
    if (ext === 'lean') return 'formalization';
    if (ext === 'md' || ext === 'tex' || ext === 'pdf') return 'notes';
    if (ext === 'py' || ext === 'ipynb' || ext === 'csv') return 'experiments';
    return 'artifacts';
}

function OutputFileTree({
    files,
    access,
    onPreview,
}: {
    readonly files: readonly WorkspaceFile[];
    readonly access: FileAccess;
    readonly onPreview: (file: WorkspaceFile) => void;
}): React.JSX.Element {
    const [collapsedFolders, setCollapsedFolders] = useState<ReadonlySet<string>>(new Set());

    const groups = new Map<string, WorkspaceFile[]>();
    files.forEach(file => {
        const folder = folderOfOutput(file);
        const list = groups.get(folder) ?? [];
        list.push(file);
        groups.set(folder, list);
    });

    const toggleFolder = (folder: string): void => {
        setCollapsedFolders(current => {
            const next = new Set(current);
            if (next.has(folder)) next.delete(folder);
            else next.add(folder);
            return next;
        });
    };

    return (
        <ul className={styles.folderTree} role="tree" aria-label="输出文件目录树">
            {[...groups.entries()].map(([folder, folderFiles]) => {
                const open = !collapsedFolders.has(folder);
                return (
                    <li
                        key={folder}
                        className={styles.folderNode}
                        role="treeitem"
                        aria-expanded={open}
                    >
                        <Button
                            variant="ghost"
                            size="sm"
                            block
                            className={styles.folderToggle}
                            onClick={() => toggleFolder(folder)}
                        >
                            <span className={styles.folderToggleInner}>
                                {open ? (
                                    <ChevronDownIcon size={14} aria-hidden="true" />
                                ) : (
                                    <ChevronRightIcon size={14} aria-hidden="true" />
                                )}
                                <FileKindIcon kind="directory" size={16} />
                                <span className={styles.folderName}>{folder}/</span>
                                <span className={styles.folderCount}>{folderFiles.length}</span>
                            </span>
                        </Button>
                        {open ? (
                            <ul className={styles.folderChildren} role="group">
                                {folderFiles.map(file => (
                                    <FileRow
                                        key={file.id}
                                        file={file}
                                        access={access}
                                        onPreview={onPreview}
                                    />
                                ))}
                            </ul>
                        ) : null}
                    </li>
                );
            })}
        </ul>
    );
}

function FileRow({
    file,
    access,
    onPreview,
}: {
    readonly file: WorkspaceFile;
    readonly access: FileAccess;
    readonly onPreview: (file: WorkspaceFile) => void;
}): React.JSX.Element {
    return (
        <li className={styles.fileRow}>
            <FileKindIcon kind="file" fileName={file.name} size={16} />
            <div className={styles.fileText}>
                {/* 文件名本身就是最自然的「打开」入口，眼睛按钮只是把它显式化。 */}
                <Button
                    variant="ghost"
                    size="sm"
                    className={styles.fileNameButton}
                    aria-label={`预览 ${file.name}`}
                    onClick={() => onPreview(file)}
                >
                    <span className={styles.fileName}>{file.name}</span>
                </Button>
                <span className={styles.fileMeta}>
                    {file.format} · {formatFileSize(file.size)}
                    {file.nodeId ? ` · ${file.nodeId.toUpperCase()}` : ''}
                </span>
            </div>
            {/* 取用方式挂在行上而不是收进「更多」：评审要点是「能不能拿到」，不是「藏得多深」。 */}
            <FileAccessActions file={file} access={access} compact onPreview={onPreview} />
        </li>
    );
}

export function Workspace({
    conversation,
    tab,
    onTabChange,
    selectedNodeId,
    onSelectNode,
    onJumpToMessage,
    onCiteOpen,
    highlightedCitationId,
    onQuoteNode,
    onNodeFeedback,
    previewFile,
    onPreviewFileChange,
    resizeHandleProps,
}: WorkspaceProps): React.JSX.Element {
    const uploads = conversation.files.filter(file => file.category === 'upload');
    const outputs = conversation.files.filter(file => file.category === 'output');
    /* 引用文件只保留外部参考来源（过滤会话内部引理），按 id 去重并记录首次出现的消息与角标序号以便「定位」精准回跳。 */
    const citations: {
        readonly citation: NonNullable<Conversation['messages'][number]['citations']>[number];
        readonly messageId: string;
        readonly citationIndex: number;
    }[] = [];
    const seenCitationIds = new Set<string>();
    conversation.messages.forEach(message => {
        (message.citations ?? []).forEach((citation, index) => {
            if (citation.type === 'lemma' || seenCitationIds.has(citation.id)) return;
            seenCitationIds.add(citation.id);
            citations.push({ citation, messageId: message.id, citationIndex: index + 1 });
        });
    });
    /* 预览 / 下载与对话里的结果卡共用同一套能力，避免两处行为不一致。 */
    const access = useFileAccess();
    /* 在面板里就地预览：不弹抽屉，也不离开工作空间，退回上一步就能接着看别的文件。 */
    const [internalPreview, setInternalPreview] = useState<WorkspaceFile | null>(null);
    const preview = previewFile !== undefined ? previewFile : internalPreview;
    const setPreview = onPreviewFileChange ?? setInternalPreview;

    /* 页签条横向滚动的两端状态：只在那一侧真的还有内容时才浮出箭头，
       滚到头箭头自动消失，不会留下一个点了没反应的按钮。 */
    const tabsViewportRef = useRef<HTMLDivElement>(null);
    const [overflowEnds, setOverflowEnds] = useState({ start: false, end: false });

    const syncOverflowEnds = useCallback((): void => {
        const viewport = tabsViewportRef.current;
        if (!viewport) return;
        const start = viewport.scrollLeft > 1;
        const end = viewport.scrollLeft + viewport.clientWidth < viewport.scrollWidth - 1;
        setOverflowEnds(current => (current.start === start && current.end === end ? current : { start, end }));
    }, []);

    useEffect(() => {
        const viewport = tabsViewportRef.current;
        if (!viewport) return;
        syncOverflowEnds();
        viewport.addEventListener('scroll', syncOverflowEnds, { passive: true });
        /* 面板拖宽拖窄、页签计数从 1 位数变 2 位数，都会改变是否需要箭头，所以内容元素也要盯。 */
        const observer = new ResizeObserver(syncOverflowEnds);
        observer.observe(viewport);
        if (viewport.firstElementChild) observer.observe(viewport.firstElementChild);
        return () => {
            viewport.removeEventListener('scroll', syncOverflowEnds);
            observer.disconnect();
        };
    }, [syncOverflowEnds, preview]);

    /** 按视口宽度的 80% 翻页：留 20% 重叠，翻过去还能看见上一页最后一个页签，不会失去位置感。 */
    const scrollTabsBy = (direction: -1 | 1): void => {
        const viewport = tabsViewportRef.current;
        if (!viewport) return;
        const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        viewport.scrollBy({
            left: direction * viewport.clientWidth * 0.8,
            behavior: reducedMotion ? 'auto' : 'smooth',
        });
    };

    const showGraph = conversation.agentId !== 'verymath';
    const activeTab: WorkspaceTab = !showGraph && tab === 'graph' ? 'output' : tab;
    const items = showGraph
        ? [
              { value: 'graph' as const, label: '研究图谱', count: conversation.graph.length },
              { value: 'upload' as const, label: '上传文件', count: uploads.length },
              { value: 'output' as const, label: '输出文件', count: outputs.length },
              { value: 'citation' as const, label: '引用文件', count: citations.length },
          ]
        : [
              { value: 'output' as const, label: '输出文件', count: outputs.length },
              { value: 'upload' as const, label: '上传文件', count: uploads.length },
              { value: 'citation' as const, label: '引用文件', count: citations.length },
          ];

    return (
        <aside className={styles.panel} aria-label="工作空间">
            <ResizeHandle
                {...resizeHandleProps}
                className={styles.resizeHandle}
                aria-label="调整工作空间宽度"
            />

            <header className={styles.head}>
                <h2 className={styles.title}>{preview ? '文件预览' : '工作空间'}</h2>
            </header>

            {preview ? (
                /* 预览态换成 SidePanelView 那套页签语言：退回键 + 当前文件的标签 + 取用按钮。 */
                <div className={styles.previewBar} aria-label="文件预览">
                    {/* 面板只有 300 上下，退回键只留箭头：文件名比「回到哪个列表」更值得这点宽度。 */}
                    <Button
                        variant="ghost"
                        size="sm"
                        shape="circle"
                        className={styles.previewBack}
                        aria-label={`返回${TAB_LABEL[activeTab]}`}
                        title={`返回${TAB_LABEL[activeTab]}`}
                        icon={<ChevronLeftIcon size={16} aria-hidden="true" />}
                        onClick={() => setPreview(null)}
                    />
                    {/* 当前文件只作为静态字段呈现：不做成可关闭的输入式标签，退出走左侧退回键。 */}
                    <span className={styles.previewTab}>
                        <FileKindIcon kind="file" fileName={preview.name} size={14} />
                        <span className={styles.previewTabName} title={preview.name}>
                            {preview.name}
                        </span>
                    </span>
                    <Button
                        variant="ghost"
                        size="xs"
                        shape="circle"
                        className={styles.previewDownload}
                        aria-label={`下载 ${preview.name}`}
                        icon={<DownloadIcon size={14} aria-hidden="true" />}
                        onClick={() => access.download(preview)}
                    />
                </div>
            ) : (
                /* 容器偏窄时横向滚动，两侧渐隐提示还有内容（设计系统 ScrollArea 的 fade，
                   渐隐宽度取自 Base UI 写入的溢出量，滚到头自然消失）。
                   渐隐只说明「还有」，翻页仍要一次一次拖，所以在渐隐上面再叠一层箭头。 */
                <div className={styles.tabsScroller}>
                    <ScrollArea
                        ref={tabsViewportRef}
                        orientation="horizontal"
                        fade
                        /* 视口溢出时会自动进 Tab 顺序，但设计系统关掉了它的焦点环；
                           页签本身可聚焦、聚焦即滚入视野，所以不让它占一个看不见的 Tab 停靠点。 */
                        tabIndex={-1}
                        aria-label="工作空间内容"
                        className={styles.tabs}
                        classNames={{ content: styles.tabsContent }}
                    >
                        <PillTabs
                            items={items}
                            value={activeTab}
                            className={styles.tabsList}
                            onValueChange={next => onTabChange(next as WorkspaceTab)}
                        />
                    </ScrollArea>
                    {overflowEnds.start ? (
                        <Button
                            variant="secondary"
                            size="xs"
                            shape="circle"
                            className={`${styles.tabArrow} ${styles.tabArrowStart}`}
                            aria-label="向左翻一页页签"
                            icon={<ChevronLeftIcon size={14} aria-hidden="true" />}
                            onClick={() => scrollTabsBy(-1)}
                        />
                    ) : null}
                    {overflowEnds.end ? (
                        <Button
                            variant="secondary"
                            size="xs"
                            shape="circle"
                            className={`${styles.tabArrow} ${styles.tabArrowEnd}`}
                            aria-label="向右翻一页页签"
                            icon={<ChevronRightIcon size={14} aria-hidden="true" />}
                            onClick={() => scrollTabsBy(1)}
                        />
                    ) : null}
                </div>
            )}

            <ScrollArea
                orientation="vertical"
                className={styles.scroll}
                classNames={{ viewport: styles.viewport, content: styles.content }}
            >
                <div className={styles.scrollInner}>
                    {preview ? (
                        <div className={styles.previewPane}>
                            <p className={styles.previewMeta}>
                                <span>
                                    {preview.format} · {formatFileSize(preview.size)}
                                    {preview.nodeId ? ` · ${preview.nodeId.toUpperCase()}` : ''}
                                </span>
                                <span className={styles.previewSource}>
                                    {preview.source === 'user' ? '你上传的文件' : 'Agent 产出'}
                                </span>
                            </p>
                            <FilePreviewBody file={preview} />
                        </div>
                    ) : null}

                    {!preview && showGraph && activeTab === 'graph' ? (
                        <ResearchGraph
                            conversation={conversation}
                            selectedNodeId={selectedNodeId}
                            onSelectNode={onSelectNode}
                            onJumpToMessage={onJumpToMessage}
                            onQuoteNode={onQuoteNode}
                            onNodeFeedback={onNodeFeedback}
                        />
                    ) : null}

                    {!preview && (activeTab === 'upload' || activeTab === 'output') ? (
                        (activeTab === 'upload' ? uploads : outputs).length ? (
                            <>
                                {activeTab === 'output' ? (
                                    <div className={styles.fileSummary}>
                                        <span>
                                            {outputs.length} 个产物 · 共 {totalSize(outputs)}
                                        </span>
                                        <span className={styles.fileSummaryHint}>
                                            可展开目录预览或下载
                                        </span>
                                    </div>
                                ) : null}
                                {activeTab === 'output' ? (
                                    <OutputFileTree
                                        files={outputs}
                                        access={access}
                                        onPreview={setPreview}
                                    />
                                ) : (
                                    <ul className={styles.fileList}>
                                        {uploads.map(file => (
                                            <FileRow
                                                key={file.id}
                                                file={file}
                                                access={access}
                                                onPreview={setPreview}
                                            />
                                        ))}
                                    </ul>
                                )}
                            </>
                        ) : (
                            <div className={styles.emptyWrap}>
                                <Empty description={activeTab === 'upload' ? '暂无上传文件' : '暂无输出文件'} />
                            </div>
                        )
                    ) : null}

                    {!preview && activeTab === 'citation' ? (
                        citations.length ? (
                            <ul className={styles.fileList}>
                                {citations.map(({ citation, messageId, citationIndex }) => (
                                    <li
                                        key={citation.id}
                                        className={styles.citationRow}
                                        data-highlight={citation.id === highlightedCitationId}
                                    >
                                        <div className={styles.fileText}>
                                            <span className={styles.fileName}>{citation.title}</span>
                                            <span className={styles.fileMeta}>{citation.source}</span>
                                        </div>
                                        <Button
                                            variant="link"
                                            size="xs"
                                            onClick={() => {
                                                onJumpToMessage(messageId, citationIndex);
                                                onCiteOpen(citation.id);
                                            }}
                                        >
                                            定位
                                        </Button>
                                    </li>
                                ))}
                            </ul>
                        ) : (
                            <div className={styles.emptyWrap}>
                                <Empty description="暂无引用" />
                            </div>
                        )
                    ) : null}
                </div>
            </ScrollArea>
        </aside>
    );
}
