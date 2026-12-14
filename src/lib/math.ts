/**
 * 极简 LaTeX → MathML 转换：只覆盖原型所需子集（分式、上下标、根式、求和、
 * 希腊字母与常用关系符号、\text / \mathbb / \mathcal、\left \right）。
 *
 * 不引入 KaTeX 等新依赖：MathML 由浏览器原生排版，字体与字号全部继承正文
 * Token，避免在业务样式里另写数学字体尺寸。
 */

interface Token {
    readonly kind: 'cmd' | 'char' | 'group';
    readonly value: string;
    readonly children?: readonly Token[];
}

const SYMBOLS: Record<string, { text: string; variant?: string }> = {
    alpha: { text: 'α' },
    beta: { text: 'β' },
    gamma: { text: 'γ' },
    delta: { text: 'δ' },
    epsilon: { text: 'ε' },
    varepsilon: { text: 'ε' },
    zeta: { text: 'ζ' },
    eta: { text: 'η' },
    theta: { text: 'θ' },
    lambda: { text: 'λ' },
    mu: { text: 'μ' },
    nu: { text: 'ν' },
    xi: { text: 'ξ' },
    pi: { text: 'π' },
    rho: { text: 'ρ' },
    sigma: { text: 'σ' },
    tau: { text: 'τ' },
    phi: { text: 'φ' },
    varphi: { text: 'φ' },
    chi: { text: 'χ' },
    psi: { text: 'ψ' },
    omega: { text: 'ω' },
    Gamma: { text: 'Γ' },
    Delta: { text: 'Δ' },
    Theta: { text: 'Θ' },
    Lambda: { text: 'Λ' },
    Pi: { text: 'Π' },
    Sigma: { text: 'Σ' },
    Phi: { text: 'Φ' },
    Omega: { text: 'Ω' },
    le: { text: '≤' },
    leq: { text: '≤' },
    ge: { text: '≥' },
    geq: { text: '≥' },
    ne: { text: '≠' },
    neq: { text: '≠' },
    approx: { text: '≈' },
    sim: { text: '∼' },
    simeq: { text: '≃' },
    equiv: { text: '≡' },
    to: { text: '→' },
    rightarrow: { text: '→' },
    mapsto: { text: '↦' },
    in: { text: '∈' },
    notin: { text: '∉' },
    subset: { text: '⊂' },
    subseteq: { text: '⊆' },
    supset: { text: '⊃' },
    cup: { text: '∪' },
    cap: { text: '∩' },
    emptyset: { text: '∅' },
    forall: { text: '∀' },
    exists: { text: '∃' },
    neg: { text: '¬' },
    land: { text: '∧' },
    lor: { text: '∨' },
    cdots: { text: '⋯' },
    ldots: { text: '…' },
    dots: { text: '…' },
    times: { text: '×' },
    cdot: { text: '⋅' },
    pm: { text: '±' },
    infty: { text: '∞' },
    partial: { text: '∂' },
    nabla: { text: '∇' },
    perp: { text: '⊥' },
    mid: { text: '∣' },
    lvert: { text: '|' },
    rvert: { text: '|' },
    langle: { text: '⟨' },
    rangle: { text: '⟩' },
    impliedby: { text: '⟸' },
    implies: { text: '⟹' },
    iff: { text: '⟺' },
    Longleftrightarrow: { text: '⟺' },
    hookrightarrow: { text: '↪' },
    setminus: { text: '∖' },
    quad: { text: '\u2003' },
    qquad: { text: '\u2003\u2003' },
    ',': { text: '\u2009' },
    ';': { text: '\u2009' },
    ':': { text: '\u2005' },
    '!': { text: '' },
};

const LARGE_OPS = new Set(['sum', 'prod', 'coprod', 'int', 'oint', 'bigcup', 'bigcap', 'lim']);
const LARGE_OP_TEXT: Record<string, string> = {
    sum: '∑',
    prod: '∏',
    coprod: '∐',
    int: '∫',
    oint: '∮',
    bigcup: '⋃',
    bigcap: '⋂',
    lim: 'lim',
};

const BLACKBOARD: Record<string, string> = {
    R: 'ℝ',
    N: 'ℕ',
    Z: 'ℤ',
    Q: 'ℚ',
    C: 'ℂ',
    P: 'ℙ',
    E: '𝔼',
    B: '𝔹',
    H: 'ℍ',
};

const CAL: Record<string, string> = { A: '𝒜', B: 'ℬ', D: '𝒟', F: 'ℱ', L: 'ℒ', P: '𝒫', S: '𝒮', X: '𝒳' };

function tokenize(src: string): Token[] {
    let index = 0;
    const parseGroup = (stop: string | null): Token[] => {
        const out: Token[] = [];
        while (index < src.length) {
            const char = src[index];
            if (stop && char === stop) {
                index += 1;
                return out;
            }
            if (char === '\\') {
                const match = /^\\([A-Za-z]+|.)/.exec(src.slice(index));
                const name = match ? match[1] : '';
                index += (match?.[0].length ?? 1);
                if (name === 'left' || name === 'right') {
                    if (src[index] === '.') index += 1;
                    continue;
                }
                if (/\s/.test(name)) continue;
                out.push({ kind: 'cmd', value: name });
                continue;
            }
            if (char === '{') {
                index += 1;
                out.push({ kind: 'group', value: '', children: parseGroup('}') });
                continue;
            }
            if (char === '}' || char === '^' || char === '_') {
                out.push({ kind: 'char', value: char });
                index += 1;
                continue;
            }
            if (/\s/.test(char)) {
                index += 1;
                continue;
            }
            out.push({ kind: 'char', value: char });
            index += 1;
        }
        return out;
    };
    return parseGroup(null);
}

const escapeXml = (value: string): string =>
    value
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');

function readArg(tokens: readonly Token[], start: number): { nodes: string; next: number } {
    const token = tokens[start];
    if (!token) return { nodes: '<mrow></mrow>', next: start };
    if (token.kind === 'group') {
        return { nodes: renderNodes(token.children ?? []), next: start + 1 };
    }
    if (token.kind === 'cmd') {
        return { nodes: renderCommand(token.value, tokens, start + 1).nodes, next: renderCommand(token.value, tokens, start + 1).next };
    }
    return { nodes: `<mi>${escapeXml(token.value)}</mi>`, next: start + 1 };
}

function renderCommand(name: string, tokens: readonly Token[], start: number): { nodes: string; next: number } {
    const symbol = SYMBOLS[name];
    if (symbol) return { nodes: `<mo>${escapeXml(symbol.text)}</mo>`, next: start };

    if (name === 'frac' || name === 'dfrac' || name === 'tfrac') {
        const numerator = readArg(tokens, start);
        const denominator = readArg(tokens, numerator.next);
        return {
            nodes: `<mfrac><mrow>${numerator.nodes}</mrow><mrow>${denominator.nodes}</mrow></mfrac>`,
            next: denominator.next,
        };
    }
    if (name === 'sqrt') {
        return { nodes: `<msqrt><mrow>${readArg(tokens, start).nodes}</mrow></msqrt>`, next: readArg(tokens, start).next };
    }
    if (name === 'text' || name === 'mathrm' || name === 'operatorname' || name === 'mathsf') {
        const token = tokens[start];
        const raw = token?.kind === 'group' ? flatten(token.children ?? []) : token?.value ?? '';
        return { nodes: `<mtext>${escapeXml(raw)}</mtext>`, next: start + 1 };
    }
    if (name === 'mathbb') {
        const token = tokens[start];
        const raw = token?.kind === 'group' ? flatten(token.children ?? []) : token?.value ?? '';
        const mapped = raw
            .split('')
            .map(char => BLACKBOARD[char] ?? char)
            .join('');
        // 已经替换成 Unicode 数学字母（𝔼/𝒜…），不再叠 mathvariant：重复套用会让
        // 浏览器二次合成字形，视觉上多出笔画。
        return { nodes: `<mi>${escapeXml(mapped)}</mi>`, next: start + 1 };
    }
    if (name === 'mathcal') {
        const token = tokens[start];
        const raw = token?.kind === 'group' ? flatten(token.children ?? []) : token?.value ?? '';
        const mapped = raw
            .split('')
            .map(char => CAL[char] ?? char)
            .join('');
        return { nodes: `<mi>${escapeXml(mapped)}</mi>`, next: start + 1 };
    }
    if (name === 'overline' || name === 'bar') {
        const arg = readArg(tokens, start);
        return { nodes: `<mover accent="true"><mrow>${arg.nodes}</mrow><mo>¯</mo></mover>`, next: arg.next };
    }
    if (name === 'hat') {
        const arg = readArg(tokens, start);
        return { nodes: `<mover accent="true"><mrow>${arg.nodes}</mrow><mo>^</mo></mover>`, next: arg.next };
    }
    if (name === 'binom') {
        const top = readArg(tokens, start);
        const bottom = readArg(tokens, top.next);
        return {
            nodes: `<mrow><mo>(</mo><mfrac linethickness="0"><mrow>${top.nodes}</mrow><mrow>${bottom.nodes}</mrow></mfrac><mo>)</mo></mrow>`,
            next: bottom.next,
        };
    }
    if (LARGE_OPS.has(name)) {
        return { nodes: `<mo largeop="true">${escapeXml(LARGE_OP_TEXT[name] ?? name)}</mo>`, next: start };
    }
    return { nodes: `<mi>${escapeXml(name)}</mi>`, next: start };
}

function flatten(tokens: readonly Token[]): string {
    return tokens
        .map(token => {
            if (token.kind === 'group') return flatten(token.children ?? []);
            if (token.kind === 'cmd') return SYMBOLS[token.value]?.text ?? token.value;
            return token.value;
        })
        .join('');
}

function renderNodes(tokens: readonly Token[]): string {
    const parts: string[] = [];
    let index = 0;
    while (index < tokens.length) {
        const token = tokens[index];
        if (token.kind === 'char' && (token.value === '^' || token.value === '_')) {
            const base = parts.pop() ?? '<mrow></mrow>';
            const sup = token.value === '^';
            let sub: string | null = null;
            let supArg: string | null = null;
            let next = index + 1;
            const first = readArg(tokens, next);
            next = first.next;
            if (sup) supArg = first.nodes;
            else sub = first.nodes;
            const following = tokens[next];
            if (following && following.kind === 'char' && (following.value === '^' || following.value === '_')) {
                const second = readArg(tokens, next + 1);
                next = second.next;
                if (following.value === '^') supArg = second.nodes;
                else sub = second.nodes;
            }
            const isLarge = /largeop="true"/.test(base);
            if (isLarge && supArg && sub) {
                parts.push(`<munderover>${base}<mrow>${sub}</mrow><mrow>${supArg}</mrow></munderover>`);
            } else if (isLarge && sub) {
                parts.push(`<munder>${base}<mrow>${sub}</mrow></munder>`);
            } else if (isLarge && supArg) {
                parts.push(`<mover>${base}<mrow>${supArg}</mrow></mover>`);
            } else if (supArg && sub) {
                parts.push(`<msubsup>${base}<mrow>${sub}</mrow><mrow>${supArg}</mrow></msubsup>`);
            } else if (supArg) {
                parts.push(`<msup>${base}<mrow>${supArg}</mrow></msup>`);
            } else {
                parts.push(`<msub>${base}<mrow>${sub ?? ''}</mrow></msub>`);
            }
            index = next;
            continue;
        }
        if (token.kind === 'group') {
            parts.push(`<mrow>${renderNodes(token.children ?? [])}</mrow>`);
            index += 1;
            continue;
        }
        if (token.kind === 'cmd') {
            const rendered = renderCommand(token.value, tokens, index + 1);
            if (rendered.next !== index + 1 || rendered.nodes !== `<mi>${escapeXml(token.value)}</mi>`) {
                parts.push(rendered.nodes);
                index = rendered.next;
                continue;
            }
            parts.push(rendered.nodes);
            index = rendered.next;
            continue;
        }
        if (/[0-9.]/.test(token.value)) {
            let digits = token.value;
            while (index + 1 < tokens.length && tokens[index + 1].kind === 'char' && /[0-9.]/.test(tokens[index + 1].value)) {
                digits += tokens[index + 1].value;
                index += 1;
            }
            parts.push(`<mn>${escapeXml(digits)}</mn>`);
            index += 1;
            continue;
        }
        if (/[A-Za-z]/.test(token.value)) {
            let letters = token.value;
            while (index + 1 < tokens.length && tokens[index + 1].kind === 'char' && /[A-Za-z]/.test(tokens[index + 1].value)) {
                letters += tokens[index + 1].value;
                index += 1;
            }
            parts.push(`<mi>${escapeXml(letters)}</mi>`);
            index += 1;
            continue;
        }
        if ('()[]|'.includes(token.value)) {
            parts.push(`<mo stretchy="false">${escapeXml(token.value)}</mo>`);
            index += 1;
            continue;
        }
        parts.push(`<mo>${escapeXml(token.value)}</mo>`);
        index += 1;
    }
    return parts.join('');
}

export function texToMathML(tex: string, display = false): string {
    const body = renderNodes(tokenize(tex));
    const mode = display ? 'block' : 'inline';
    return `<math display="${mode}" class="math-${mode}"><mrow>${body}</mrow></math>`;
}
