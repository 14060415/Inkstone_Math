import { Button, FileKindIcon } from '@inkstone/ui';
import { CircleAlertIcon } from '@inkstone/icons';
import type { WorkspaceFile } from '../data/types';
import { renderMarkdown } from '../lib/markdown';
import { CODE_LABEL, highlightCode, parseCsv, resolvePreviewKind } from '../lib/preview';
import styles from './FilePreview.module.css';

/** 代码类预览：走同一个等宽块，只有语言标签和高亮规则不同。 */
const CODE_KINDS = ['lean', 'json', 'lp', 'python', 'latex'] as const;
type CodeKind = (typeof CODE_KINDS)[number];

function isCodeKind(kind: string): kind is CodeKind {
    return (CODE_KINDS as readonly string[]).includes(kind);
}

/**
 * CSV 预览：产物里的证据表、汇总表都是这种形态，直接摊成表格比给一段逗号文本有用得多。
 * 数字列右对齐——表格的第一眼价值就是「量级对不对」，右对齐才比得出来。
 */
function CsvTable({ text }: { readonly text: string }): React.JSX.Element {
    const { header, rows } = parseCsv(text);
    const numeric = header.map((_, column) =>
        rows.length > 0 &&
        rows.every(row => /^-?\d+(?:\.\d+)?$/u.test((row[column] ?? '').trim()))
    );

    return (
        <div className={styles.tableWrap}>
            <table className={styles.table}>
                <thead>
                    <tr>
                        {header.map((cell, column) => (
                            <th key={`${cell}-${column}`} data-align={numeric[column] ? 'end' : 'start'}>
                                {cell}
                            </th>
                        ))}
                    </tr>
                </thead>
                <tbody>
                    {rows.map((row, index) => (
                        /* eslint-disable-next-line react/no-array-index-key -- CSV 行没有稳定 id，行序即身份 */
                        <tr key={index}>
                            {header.map((_, column) => (
                                <td
                                    key={column}
                                    data-align={numeric[column] ? 'end' : 'start'}
                                    data-mono={numeric[column] ? 'true' : undefined}
                                >
                                    {row[column] ?? ''}
                                </td>
                            ))}
                        </tr>
                    ))}
                </tbody>
            </table>
            <p className={styles.tableNote}>
                {header.length} 列 · {rows.length} 行
            </p>
        </div>
    );
}

/**
 * 文件正文预览：按预览形态换渲染方式——Markdown 走正文排版，CSV 走表格，
 * Lean / JSON / LP / Python / LaTeX 走等宽块（带行号），图像给一段可读的占位说明。
 *
 * 只渲染「正文」，页头（文件名、格式、下载）由调用方决定：
 * 对话里的结果卡用抽屉，工作空间用面板内的预览标签，两处共用这同一个正文渲染。
 */
export function FilePreviewBody({ file }: { readonly file: WorkspaceFile }): React.JSX.Element {
    const content = file.excerpt ?? '';
    const kind = resolvePreviewKind(file);

    if (!content) {
        /* 上传的 PDF、Word 这类不在原型里内嵌正文：明确告诉用户「去哪儿看」，不假装加载成功。 */
        return (
            <p className={styles.notice}>
                <CircleAlertIcon size={14} aria-hidden="true" />
                这个文件没有可内嵌的正文，下载后用本地工具打开。
            </p>
        );
    }

    if (kind === 'image') {
        return (
            <div className={styles.imageBox}>
                <FileKindIcon kind="file" fileName={file.name} size={28} />
                <span>{content}</span>
                <small>原型示意：真实产物在对象存储里，网页端按需拉取缩略图。</small>
            </div>
        );
    }

    if (kind === 'csv') {
        return <CsvTable text={content} />;
    }

    if (isCodeKind(kind)) {
        const lineCount = content.replace(/\r\n/gu, '\n').split('\n').length;
        return (
            <div className={styles.codeBox} data-lang={kind}>
                <div className={styles.codeHead}>
                    <span>
                        {CODE_LABEL[kind]} · {lineCount} 行
                    </span>
                    <Button
                        variant="ghost"
                        size="xs"
                        onClick={() => void navigator.clipboard?.writeText(content)}
                    >
                        复制
                    </Button>
                </div>
                {/* 行号由 CSS 计数器生成：复制时不会带上序号，贴回编辑器仍是干净源码。 */}
                <pre className={styles.code}>
                    <code dangerouslySetInnerHTML={{ __html: highlightCode(content, kind) }} />
                </pre>
            </div>
        );
    }

    return (
        <div
            className={`md ${styles.markdown}`}
            dangerouslySetInnerHTML={{ __html: renderMarkdown(content) }}
        />
    );
}
