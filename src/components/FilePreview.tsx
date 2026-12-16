import { useEffect, useState } from 'react';
import { Button, FileKindIcon } from '@inkstone/ui';
import { ArrowUpRightIcon, CircleAlertIcon } from '@inkstone/icons';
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
 * CSV / TSV 预览：产物里的证据表、汇总表都是这种形态，直接摊成表格比给一段文本有用得多。
 * 数字列右对齐——表格的第一眼价值就是「量级对不对」，右对齐才比得出来。
 */
function CsvTable({ text, delimiter }: { readonly text: string; readonly delimiter: string }): React.JSX.Element {
    const { header, rows } = parseCsv(text, delimiter);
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

function NoInlineNotice(): React.JSX.Element {
    return (
        <p className={styles.notice}>
            <CircleAlertIcon size={14} aria-hidden="true" />
            这个文件没有可内嵌的正文，下载后用本地工具打开。
        </p>
    );
}

/**
 * 文件正文预览：按预览形态换渲染方式——Markdown 走正文排版，CSV/TSV 走表格，
 * Lean / JSON / LP / Python / LaTeX 走浅米色等宽块（带行号），图片渲染真图，PDF 内嵌预览。
 *
 * 只渲染「正文」，页头（文件名、格式、下载）由调用方决定：
 * 对话里的结果卡用抽屉，工作空间用面板内的预览标签，两处共用这同一个正文渲染。
 */
export function FilePreviewBody({ file }: { readonly file: WorkspaceFile }): React.JSX.Element {
    const content = file.excerpt ?? '';
    const kind = resolvePreviewKind(file);
    const [imgBroken, setImgBroken] = useState(false);

    useEffect(() => {
        setImgBroken(false);
    }, [file.id, file.previewUrl]);

    if (kind === 'image') {
        if (file.previewUrl && !imgBroken) {
            return (
                <figure className={styles.imageFigure}>
                    <div className={styles.imageStage}>
                        <img
                            className={styles.image}
                            src={file.previewUrl}
                            alt={file.name}
                            onError={() => setImgBroken(true)}
                        />
                    </div>
                    {content ? <figcaption className={styles.imageCaption}>{content}</figcaption> : null}
                </figure>
            );
        }
        if (content) {
            return (
                <div className={styles.imageBox}>
                    <FileKindIcon kind="file" fileName={file.name} size={28} />
                    <span>{content}</span>
                    <small>原型示意：真实产物在对象存储里，网页端按需拉取缩略图。</small>
                </div>
            );
        }
        return <NoInlineNotice />;
    }

    if (kind === 'pdf') {
        if (!file.previewUrl) return <NoInlineNotice />;
        return (
            <div className={styles.pdfBox}>
                <div className={styles.pdfHead}>
                    <span>PDF 预览</span>
                    <a
                        className={styles.pdfOpenLink}
                        href={file.previewUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                    >
                        新窗口打开
                        <ArrowUpRightIcon size={12} aria-hidden="true" />
                    </a>
                </div>
                <iframe className={styles.pdfFrame} src={file.previewUrl} title={file.name} />
            </div>
        );
    }

    if (!content) {
        return <NoInlineNotice />;
    }

    if (kind === 'csv') {
        const delimiter = file.name.toLowerCase().endsWith('.tsv') ? '\t' : ',';
        return <CsvTable text={content} delimiter={delimiter} />;
    }

    if (isCodeKind(kind)) {
        const lineCount = content.replace(/\r\n/gu, '\n').split('\n').length;
        return (
            <div className={styles.codeBox} data-lang={kind}>
                <div className={styles.codeHead}>
                    <span>
                        {file.format || CODE_LABEL[kind]} · {lineCount} 行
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
