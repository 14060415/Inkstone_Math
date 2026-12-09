import { texToMathML } from './math';

/**
 * 原型用的轻量 Markdown 渲染：标题、段落、有序/无序列表、引用、分割线、代码块、
 * 粗体、行内代码、行内与块级 LaTeX（转 MathML）、引用角标 [[1]]。
 *
 * 输出的 HTML 全部由本文件的转义与固定标签生成，消息正文不携带原始 HTML。
 */

const escapeHtml = (value: string): string =>
    value
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');

function renderInline(source: string): string {
    const slots: string[] = [];
    const stash = (html: string): string => {
        slots.push(html);
        return `\u0000${slots.length - 1}\u0000`;
    };

    let text = source;

    // 行内公式先取出，避免其中的 * _ 被当成强调符号。
    text = text.replace(/\$([^$\n]+)\$/g, (_match, tex: string) => stash(texToMathML(tex)));

    // 行内代码
    text = text.replace(/`([^`\n]+)`/g, (_match, code: string) => stash(`<code>${escapeHtml(code)}</code>`));

    // 引用角标 [[1]] / [[2,3]]
    text = text.replace(/\[\[([\d,\s]+)\]\]/g, (_match, ids: string) => {
        const list = ids
            .split(',')
            .map(id => id.trim())
            .filter(Boolean);
        return stash(
            list
                .map(id => `<sup class="cite" data-cite="${escapeHtml(id)}">${escapeHtml(id)}</sup>`)
                .join('')
        );
    });

    text = escapeHtml(text);

    // 链接与粗体
    text = text.replace(/\[([^\]]+)\]\((https?:[^)]+)\)/g, (_m, label: string, href: string) => {
        return `<a class="md-link" href="${href}" target="_blank" rel="noreferrer">${label}</a>`;
    });
    text = text.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    text = text.replace(/(^|[\s(])\*([^*\n]+)\*(?=[\s).,，。；]|$)/g, '$1<em>$2</em>');

    return text.replace(/\u0000(\d+)\u0000/g, (_m, index: string) => slots[Number(index)] ?? '');
}

export function renderMarkdown(source: string): string {
    const lines = source.replace(/\r\n/g, '\n').split('\n');
    const out: string[] = [];
    let index = 0;

    /* `- [ ]` / `- [x]`：待办项换成方框标记，勾选态用 data 属性表达，不渲染原生 checkbox。 */
    const TASK_ITEM = /^\[([ xX])\]\s+(.*)$/;

    const flushList = (ordered: boolean, items: string[]): void => {
        if (!items.length) return;
        const tag = ordered ? 'ol' : 'ul';
        const rendered = items.map(item => {
            const task = TASK_ITEM.exec(item);
            if (!task) return `<li>${renderInline(item)}</li>`;
            const done = task[1].toLowerCase() === 'x';
            return `<li class="md-task-item" data-done="${done}"><span class="md-task-box" aria-hidden="true"></span>${renderInline(
                task[2]
            )}</li>`;
        });
        out.push(`<${tag}>${rendered.join('')}</${tag}>`);
    };

    while (index < lines.length) {
        const line = lines[index];

        if (/^```/.test(line.trim())) {
            const language = line.trim().slice(3).trim();
            const buffer: string[] = [];
            index += 1;
            while (index < lines.length && !/^```/.test(lines[index].trim())) {
                buffer.push(lines[index]);
                index += 1;
            }
            index += 1;
            out.push(
                `<div class="md-code" data-lang="${escapeHtml(language)}"><div class="md-code-head"><span class="md-code-lang">${escapeHtml(
                    language || 'text'
                )}</span><span class="md-copy" role="button" tabindex="0" aria-label="复制这段代码">复制</span></div><pre><code>${escapeHtml(
                    buffer.join('\n')
                )}</code></pre></div>`
            );
            continue;
        }

        if (!line.trim()) {
            index += 1;
            continue;
        }

        if (/^\s*(\*\s*){3,}$|^\s*---\s*$/.test(line)) {
            out.push('<hr class="md-hr" />');
            index += 1;
            continue;
        }

        const heading = /^(#{1,4})\s+(.*)$/.exec(line);
        if (heading) {
            const level = Math.min(heading[1].length + 1, 4);
            out.push(`<h${level} class="md-h${level}">${renderInline(heading[2])}</h${level}>`);
            index += 1;
            continue;
        }

        /* 表格：只认「表头 + |---| 分隔行」这一种写法，避免把正文里偶然出现的竖线当成表格。 */
        if (/^\s*\|.*\|\s*$/.test(line) && /^\s*\|[\s:|-]+\|\s*$/.test(lines[index + 1] ?? '')) {
            const splitCells = (row: string): string[] =>
                row
                    .trim()
                    .replace(/^\|/, '')
                    .replace(/\|$/, '')
                    .split('|')
                    .map(cell => cell.trim());
            const header = splitCells(line);
            index += 2;
            const rows: string[][] = [];
            while (index < lines.length && /^\s*\|.*\|\s*$/.test(lines[index])) {
                rows.push(splitCells(lines[index]));
                index += 1;
            }
            const head = header.map(cell => `<th>${renderInline(cell)}</th>`).join('');
            const body = rows
                .map(row => `<tr>${row.map(cell => `<td>${renderInline(cell)}</td>`).join('')}</tr>`)
                .join('');
            out.push(
                `<div class="md-table-wrap"><table class="md-table"><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></div>`
            );
            continue;
        }

        if (/^\s*>\s?/.test(line)) {
            const buffer: string[] = [];
            while (index < lines.length && /^\s*>\s?/.test(lines[index])) {
                buffer.push(lines[index].replace(/^\s*>\s?/, ''));
                index += 1;
            }
            out.push(`<blockquote class="md-quote">${renderInline(buffer.join(' '))}</blockquote>`);
            continue;
        }

        if (/^\s*[-*]\s+/.test(line)) {
            const items: string[] = [];
            while (index < lines.length && /^\s*[-*]\s+/.test(lines[index])) {
                items.push(lines[index].replace(/^\s*[-*]\s+/, ''));
                index += 1;
            }
            flushList(false, items);
            continue;
        }

        if (/^\s*\d+[.)]\s+/.test(line)) {
            const items: string[] = [];
            while (index < lines.length && /^\s*\d+[.)]\s+/.test(lines[index])) {
                items.push(lines[index].replace(/^\s*\d+[.)]\s+/, ''));
                index += 1;
            }
            flushList(true, items);
            continue;
        }

        if (/^\s*\$\$/.test(line.trim())) {
            const first = line.trim().slice(2);

            /* 单行块级公式：`$$…$$` 写在同一行。以前这种写法会被当成「公式开头」往下找收尾，
               于是把后面整篇正文都塞进 MathML；这里先就地闭合，后面的行照常按块解析。 */
            if (first.endsWith('$$')) {
                const tex = first.slice(0, -2).trim();
                if (tex) {
                    out.push(`<div class="md-math-block">${texToMathML(tex, true)}</div>`);
                }
                index += 1;
                continue;
            }

            const buffer: string[] = first ? [first] : [];
            const raw: string[] = [line];
            index += 1;
            let closed = false;
            while (index < lines.length) {
                const current = lines[index].trim();
                if (/\$\$\s*$/.test(current)) {
                    const tail = current.replace(/\$\$$/, '');
                    if (tail) buffer.push(tail);
                    index += 1;
                    closed = true;
                    break;
                }
                buffer.push(lines[index]);
                raw.push(lines[index]);
                index += 1;
            }
            /* 漏写收尾 `$$` 时按普通段落输出：宁可少一个公式，也不要吞掉后面的正文。 */
            out.push(
                closed
                    ? `<div class="md-math-block">${texToMathML(buffer.join(' '), true)}</div>`
                    : `<p>${escapeHtml(raw.join(' '))}</p>`
            );
            continue;
        }

        const paragraph: string[] = [];
        while (
            index < lines.length &&
            lines[index].trim() &&
            !/^(#{1,4})\s/.test(lines[index]) &&
            !/^\s*[-*]\s+/.test(lines[index]) &&
            !/^\s*\d+[.)]\s+/.test(lines[index]) &&
            !/^\s*>/.test(lines[index]) &&
            !/^```/.test(lines[index].trim()) &&
            !/^\s*\|.*\|\s*$/.test(lines[index]) &&
            !/^\s*\$\$/.test(lines[index].trim())
        ) {
            paragraph.push(lines[index]);
            index += 1;
        }
        out.push(`<p>${renderInline(paragraph.join(' '))}</p>`);
    }

    return out.join('');
}

/** 去掉 Markdown 标记，用于会话标题、摘要与纯文本预览。 */
export function toPlainText(source: string): string {
    return source
        .replace(/```[\s\S]*?```/g, ' ')
        .replace(/\$[^$]*\$/g, ' ')
        .replace(/[#>*`_|-]/g, ' ')
        .replace(/\[\[[\d,\s]+\]\]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
}
