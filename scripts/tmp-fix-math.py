# -*- coding: utf-8 -*-
"""收敛公式里不受支持的写法：\\text 内含空格、{,} 数字分隔、\\underbrace。"""
import io, sys

path = 'src/data/cases.ts'
src = io.open(path, encoding='utf-8').read()

pairs = [
    # tree：C5 那行只留数字事实，句子交给正文
    ('$$\nC_5:\\\\quad |V|=5,\\\\ |E|=5,\\\\ \\\\text{triangle-free but not bipartite}\n$$',
     '$$\nC_5:\\\\quad |V| = 5,\\\\quad |E| = 5\n$$'),
    ('被否决的那条最省事：它真成立的话整个证明只要两步。',
     '$C_5$ 有 5 个顶点、5 条边，没有三角形，也不是二分图——被否决的那条最省事：它真成立的话整个证明只要两步。'),
    # report：去掉带逗号括号的 \\text
    ('n=7:\\\\quad 12 = 12 = 12 \\\\qquad\\\\text{(proof, enumeration, milp)}',
     'n=7:\\\\quad 12 = 12 = 12'),
    # model：\\text 里不能有空格
    ('x_{ij} + x_{ik} + x_{jk} \\\\le 2 \\\\ \\\\text{holds with equality}',
     'x_{ij} + x_{ik} + x_{jk} \\\\le 2'),
    # experiment：{,} 会被当成细空格，直接写数字
    ('n=7:\\\\quad 2^{21} = 2{,}097{,}152 \\\\ \\\\text{graphs},\\\\quad 133{,}501 \\\\ \\\\text{triangle-free},\\\\quad 35 \\\\ \\\\text{at}\\\\, m=12',
     'n=7:\\\\quad 2^{21} = 2097152,\\\\quad 133501,\\\\quad 35 \\\\ \\\\text{(at}\\\\, m=12)'),
    # paper：\\underbrace 未实现，换成两段并列
    ('\\\\underbrace{m \\\\le \\\\frac{n^2}{4}}_{\\\\text{论文 §2}} \\\\quad \\\\text{vs} \\\\quad \\\\underbrace{12}_{n=7,\\\\ \\\\text{§3}}',
     '\\\\text{paper:}\\\\ m \\\\le \\\\frac{n^2}{4} \\\\qquad \\\\text{computational:}\\\\ n=7 \\\\implies 12'),
    # method：\text 里不能有空格
    ('N(u) \\\\cap N(v) = \\\\emptyset \\\\ \\\\text{fails for}\\\\ K_4:\\\\quad |N(u) \\\\cap N(v)| = 2 \\\\ \\\\text{is allowed}',
     'K_4:\\\\quad |N(u) \\\\cap N(v)| = 2 \\\\ \\\\text{is possible}'),
    # \\_ 未实现：mip_gap 改走行内代码
    ('$\\\\text{mip\\\\_gap}=0$', '`mip_gap = 0`'),
]

missed = []
for old, new in pairs:
    if src.count(old) == 0:
        missed.append(old[:40])
        continue
    src = src.replace(old, new)

io.open(path, 'w', encoding='utf-8', newline='\n').write(src)
print('missed:', missed)
