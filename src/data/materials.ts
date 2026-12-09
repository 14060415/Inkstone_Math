/**
 * 输入材料规格：模型对话框能接收、能读取、能用哪几类材料。
 *
 * 这张表是唯一事实来源—— Upload 的 accept 属性、附件校验、格式徽标、输入区的能力说明浮层
 * 全部从这里派生。后端把同一张表放在 Agent / 技能的能力声明里返回时，
 * 只需替换本模块的数据源，调用方不用改。
 */

export type MaterialGroupId =
    | 'document'
    | 'image'
    | 'table'
    | 'latex'
    | 'lean'
    | 'code';

export interface MaterialGroup {
    readonly id: MaterialGroupId;
    /** 材料类别名，与规范表左列一致。 */
    readonly label: string;
    /** 常见扩展名，含点号、全小写，与规范表右列一致。 */
    readonly extensions: readonly string[];
    /** 这类材料能被读成什么、能用来做哪些操作（一句话）。 */
    readonly usage: string;
}

export const MATERIAL_GROUPS: readonly MaterialGroup[] = [
    {
        id: 'document',
        label: '文档',
        extensions: ['.pdf', '.docx', '.md', '.txt'],
        usage: '读出定理、证明骨架与记号约定',
    },
    {
        id: 'image',
        label: '图片',
        extensions: ['.png', '.jpg', '.jpeg'],
        usage: '识别手写推导、黑板照与图表',
    },
    {
        id: 'table',
        label: '表格与数据',
        extensions: ['.csv', '.tsv', '.xlsx', '.json'],
        usage: '统计、拟合，与计算结论对账',
    },
    {
        id: 'latex',
        label: 'LaTeX 与参考文献',
        extensions: ['.tex', '.bib'],
        usage: '沿用原文记号与引用条目',
    },
    {
        id: 'lean',
        label: 'Lean 证明文件',
        extensions: ['.lean'],
        usage: '增量补全陈述并编译检查',
    },
    {
        id: 'code',
        label: '代码与计算笔记本',
        extensions: ['.py', '.ipynb', '.m', '.jl'],
        usage: '复跑数值验证与实验脚本',
    },
];

/** 平铺的扩展名清单：文件选择器的 accept 与校验共用。 */
export const MATERIAL_EXTENSIONS: readonly string[] = MATERIAL_GROUPS.flatMap(group => group.extensions);

/** 直接喂给 antd Upload 的 accept 字符串。 */
export const MATERIAL_ACCEPT = MATERIAL_EXTENSIONS.join(',');

/** 浮层里那行补充说明：材料之外，文字与链接同样能进输入框。 */
export const MATERIAL_INPUT_HINT = '也可以在输入框里直接粘贴公式、推导片段、代码或链接。';

/** 扩展名 → 展示用格式名；未收录的扩展名统一取大写形式。 */
const FORMAT_LABELS: Readonly<Record<string, string>> = {
    '.pdf': 'PDF',
    '.docx': 'Word',
    '.md': 'Markdown',
    '.txt': '文本',
    '.png': 'PNG',
    '.jpg': 'JPEG',
    '.jpeg': 'JPEG',
    '.csv': 'CSV',
    '.tsv': 'TSV',
    '.xlsx': 'Excel',
    '.json': 'JSON',
    '.tex': 'LaTeX',
    '.bib': 'BibTeX',
    '.lean': 'Lean 4',
    '.py': 'Python',
    '.ipynb': 'Jupyter',
    '.m': 'MATLAB',
    '.jl': 'Julia',
};

/** 取小写扩展名（含点号）；没有扩展名时返回空串。 */
export function extensionOf(fileName: string): string {
    const trimmed = fileName.trim();
    const dot = trimmed.lastIndexOf('.');
    if (dot <= 0) return '';
    return trimmed.slice(dot).toLowerCase();
}

/** 文件属于哪类材料；不支持时返回 undefined。 */
export function materialOf(fileName: string): MaterialGroup | undefined {
    const extension = extensionOf(fileName);
    return MATERIAL_GROUPS.find(group => group.extensions.includes(extension));
}

export function isSupportedMaterial(fileName: string): boolean {
    return materialOf(fileName) !== undefined;
}

/** 格式徽标：`random-ksat.pdf` → `PDF`，`Sat.lean` → `Lean 4`。 */
export function formatOf(fileName: string): string {
    const extension = extensionOf(fileName);
    if (!extension) return '文件';
    return FORMAT_LABELS[extension] ?? extension.slice(1).toUpperCase();
}
