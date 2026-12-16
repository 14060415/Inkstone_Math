/**
 * 产物预览的「怎么渲染」判定与小工具：扩展名推断、CSV 解析、代码着色。
 *
 * 放在 lib 里而不是组件里，是因为对话内的结果卡（FilePreviewBody）和工作空间面板共用同一套规则：
 * 同一个 .lp 文件在两处必须长得一样，否则用户会以为其中一处渲染错了。
 */

import type { PreviewKind, WorkspaceFile } from '../data/types';

/** 扩展名 → 预览形态。没登记的（docx / xlsx / zip 等二进制格式）不内嵌，交给下载。 */
const EXTENSION_KIND: Record<string, PreviewKind> = {
    md: 'markdown',
    markdown: 'markdown',
    txt: 'markdown',
    lean: 'lean',
    json: 'json',
    ipynb: 'json',
    csv: 'csv',
    tsv: 'csv',
    lp: 'lp',
    py: 'python',
    m: 'python',
    jl: 'python',
    tex: 'latex',
    bib: 'latex',
    png: 'image',
    jpg: 'image',
    jpeg: 'image',
    svg: 'image',
    webp: 'image',
    gif: 'image',
    pdf: 'pdf',
};

/** 判定该预览形态是否按纯文本读取正文内容。 */
export function isTextPreviewKind(kind: PreviewKind): boolean {
    return kind !== 'image' && kind !== 'pdf';
}

/** 仅对已知纯文本/代码/表格扩展名读取文本，避免把 docx / xlsx 等二进制包当成文本预览。 */
export function isReadableTextFile(fileName: string): boolean {
    const ext = fileName.split('.').pop()?.toLowerCase() ?? '';
    const kind = EXTENSION_KIND[ext];
    return kind !== undefined && isTextPreviewKind(kind);
}

/** 数据里显式写了 previewKind 就用它；否则按扩展名推断，最后退回 Markdown。 */
export function resolvePreviewKind(file: WorkspaceFile): PreviewKind {
    if (file.previewKind) return file.previewKind;
    const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
    return EXTENSION_KIND[ext] ?? 'markdown';
}

/** 代码类预览的语言标签：面板角标只写这一个词，不做「这是哪种语法」的长解释。 */
export const CODE_LABEL: Record<'lean' | 'json' | 'lp' | 'python' | 'latex', string> = {
    lean: 'Lean 4',
    json: 'JSON',
    lp: 'LP',
    python: 'Python',
    latex: 'LaTeX',
};

interface LanguageRule {
    /** 单行注释起始符；LaTeX 的 % 与 LP 的 \* 都落在这里。 */
    readonly comment: RegExp;
    readonly keywords: readonly string[];
}

const LANGUAGE_RULES: Record<'lean' | 'json' | 'lp' | 'python' | 'latex', LanguageRule> = {
    lean: {
        comment: /(--).*/,
        keywords: ['theorem', 'lemma', 'import', 'open', 'def', 'by', 'calc', 'have', 'exact', 'sorry'],
    },
    json: {
        /* JSON 没有注释语法：给一个永不匹配的模式，避免把 // 之类当注释吞掉。 */
        comment: /(?!)/,
        keywords: ['true', 'false', 'null'],
    },
    lp: {
        comment: /(\\\*).*/,
        keywords: ['maximize', 'minimize', 'subject', 'to', 'bounds', 'binary', 'general', 'end'],
    },
    python: {
        comment: /(#).*/,
        keywords: [
            'import',
            'from',
            'def',
            'return',
            'for',
            'in',
            'if',
            'else',
            'elif',
            'assert',
            'print',
            'with',
            'as',
            'None',
            'True',
            'False',
        ],
    },
    latex: {
        comment: /(%).*/,
        keywords: ['\\documentclass', '\\begin', '\\end', '\\section', '\\subsection', '\\item'],
    },
};

function escapeHtml(value: string): string {
    return value
        .replace(/&/gu, '&amp;')
        .replace(/</gu, '&lt;')
        .replace(/>/gu, '&gt;')
        .replace(/"/gu, '&quot;');
}

/**
 * 极轻量的着色：只区分字符串、关键字、注释三种，够读就行。
 *
 * 用「先切注释、再按 token 扫描」而不是连续正则替换：替换法会把 `span class="tok-string"`
 * 这类自身产物当成源码再匹配一遍（`in` 就落在 string 里），token 扫描天然没有这个问题。
 */
export function highlightLine(line: string, kind: keyof typeof LANGUAGE_RULES): string {
    const rule = LANGUAGE_RULES[kind];
    const commentMatch = rule.comment.exec(line);
    const code = commentMatch ? line.slice(0, commentMatch.index) : line;
    const comment = commentMatch ? line.slice(commentMatch.index) : '';

    const keywords = new Set(rule.keywords);
    /* 标识符：字母/下划线/反斜杠打头（LaTeX 的 `\begin`、Lean 的 `CliqueFree` 都认）；
       字符串整体吃掉，避免里面的词被当关键字。 */
    const token = /"(?:[^"\\]|\\.)*"|[A-Za-z_\\][\w\\]*/gu;
    let html = '';
    let cursor = 0;
    let match = token.exec(code);
    while (match) {
        html += escapeHtml(code.slice(cursor, match.index));
        const word = match[0];
        if (word.startsWith('"')) html += `<span class="tok-string">${escapeHtml(word)}</span>`;
        else if (keywords.has(word)) html += `<span class="tok-key">${escapeHtml(word)}</span>`;
        else html += escapeHtml(word);
        cursor = match.index + word.length;
        match = token.exec(code);
    }
    html += escapeHtml(code.slice(cursor));

    return comment ? `${html}<span class="tok-comment">${escapeHtml(comment)}</span>` : html;
}

/**
 * 代码块整体渲染：一行一个 flex 行，行号与正文各占一列。
 *
 * 行号不做成 CSS 计数器：计数器只能画在首行之前，软换行后的续行会顶到行号列里。
 * 拆成两列之后，续行自然对齐正文列，行号也不会被复制走（`user-select: none`）。
 */
export function highlightCode(code: string, kind: keyof typeof LANGUAGE_RULES): string {
    return code
        .replace(/\r\n/gu, '\n')
        .split('\n')
        .map(
            (line, index) =>
                `<span class="code-line"><span class="code-no" aria-hidden="true">${index + 1}</span>` +
                `<span class="code-text">${highlightLine(line, kind) || ' '}</span></span>`
        )
        .join('');
}

export interface CsvTable {
    readonly header: readonly string[];
    readonly rows: readonly (readonly string[])[];
}

/**
 * CSV / TSV 解析：支持指定分隔符（默认逗号）与双引号转义（含 `""`），足够读产物里的证据表。
 */
export function parseCsv(text: string, delimiter = ','): CsvTable {
    const lines = text.replace(/\r\n/gu, '\n').split('\n').filter(line => line.trim().length > 0);
    const split = (line: string): string[] => {
        const cells: string[] = [];
        let cell = '';
        let quoted = false;
        for (let index = 0; index < line.length; index += 1) {
            const char = line[index];
            if (quoted) {
                if (char === '"' && line[index + 1] === '"') {
                    cell += '"';
                    index += 1;
                } else if (char === '"') {
                    quoted = false;
                } else {
                    cell += char;
                }
                continue;
            }
            if (char === '"') quoted = true;
            else if (char === delimiter) {
                cells.push(cell.trim());
                cell = '';
            } else cell += char;
        }
        cells.push(cell.trim());
        return cells;
    };

    const [header = [], ...rows] = lines.map(split);
    return { header, rows };
}
