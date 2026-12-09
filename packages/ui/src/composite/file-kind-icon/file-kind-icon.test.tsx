import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { FileKindIcon, isImageFile } from './file-kind-icon';

describe('文件图标映射', () => {
    it('通过 MIME 和大小写扩展名识别图片', () => {
        expect(isImageFile('capture', 'image/png')).toBe(true);
        expect(isImageFile('diagram.SVG')).toBe(true);
        expect(isImageFile('photo.jpeg')).toBe(true);
        expect(isImageFile('report.pdf')).toBe(false);
        expect(isImageFile('photo.png.txt')).toBe(false);
    });

    it('文件夹优先于图片名称和 MIME，图标属性保留', () => {
        const markup = renderToStaticMarkup(
            <FileKindIcon
                kind="directory"
                fileName="photo.png"
                mimeType="image/png"
                size={18}
            />
        );
        expect(markup).toContain('lucide-folder');
        expect(markup).toContain('width="18"');
        expect(markup).toContain('aria-hidden="true"');
    });

    it('通过扩展名和 MIME 识别 PDF', () => {
        for (const props of [
            { fileName: 'report.PDF' },
            { fileName: 'report', mimeType: 'application/pdf' },
        ]) {
            expect(
                renderToStaticMarkup(<FileKindIcon kind="file" {...props} />)
            ).toContain('file-pdf');
        }
    });

    it('普通文件与图片使用各自图标', () => {
        expect(
            renderToStaticMarkup(
                <FileKindIcon kind="file" fileName="photo.png" />
            )
        ).toContain('lucide-image');
        expect(
            renderToStaticMarkup(
                <FileKindIcon kind="file" fileName="notes.txt" />
            )
        ).toContain('lucide-file-text');
    });
});
