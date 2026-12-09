// 由 packages/icons/scripts/build-icons.mjs 从 svg/file-pdf.svg 生成，请勿手改；改 svg 后运行 pnpm icons:build。
import { createLucideIcon } from 'lucide-react';

export const FilePdfIcon = createLucideIcon({
    name: 'ink-file-pdf',
    size: 24,
    node: [
        [
            'path',
            {
                d: 'M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z',
                key: 'b98032',
            },
        ],
        ['path', { d: 'M14 2v5a1 1 0 0 0 1 1h5', key: 'fd50f2' }],
        [
            'text',
            {
                x: '12',
                y: '17',
                fill: 'currentColor',
                stroke: 'none',
                fontSize: '5',
                fontWeight: '600',
                letterSpacing: '.15',
                textAnchor: 'middle',
                children: 'PDF',
                key: '2d8c99',
            },
        ],
    ],
});
