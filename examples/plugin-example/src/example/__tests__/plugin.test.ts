import MarkdownIt from 'markdown-it';
import {describe, expect, it} from 'vitest';

import {examplePlugin} from '../plugin';

const md = new MarkdownIt().use(examplePlugin);

describe('examplePlugin', () => {
    it('should render Markdown inside the example directive', () => {
        expect(md.render('*Notes*\n\n:::example\nA & <B> *C*\n:::')).toBe(
            '<p><em>Notes</em></p>\n<div class="g-md-example">\n<p>A &amp; &lt;B&gt; <em>C</em></p>\n</div>\n',
        );
    });
    it.each([
        ':::examples\nFirst line\n:::',
        '    :::example\nFirst line\n:::',
        '\\:::example\nFirst line\n:::',
    ])('should keep %s outside the example rule', (source) => {
        expect(md.render(source)).not.toContain('g-md-example');
    });
});
