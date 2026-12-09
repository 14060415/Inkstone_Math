import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { InkCreditIcon } from './index';

describe('InkCreditIcon', () => {
    it('保留实心填充和透明镂空路径', () => {
        const markup = renderToStaticMarkup(<InkCreditIcon />);

        expect(markup).toMatch(
            /<path[^>]*fill="currentColor"[^>]*stroke="none"/u
        );
    });
});
