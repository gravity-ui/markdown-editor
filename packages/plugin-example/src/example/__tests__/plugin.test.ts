import MarkdownIt from 'markdown-it';
import {describe, expect, it} from 'vitest';

import {examplePlugin} from '../plugin';

const md = new MarkdownIt().use(examplePlugin);

describe('examplePlugin', () => {
    it('should render a separate paragraph with literal example text', () => {
        expect(md.render('*Notes*\n::example A & <B> *C*')).toBe(
            '<p><em>Notes</em></p>\n<p class="g-md-example">A &amp; &lt;B&gt; *C*</p>\n',
        );
    });
    it.each(['::examples First line', '    ::example First line', '\\::example First line'])(
        'should keep %s outside the example rule',
        (source) => {
            expect(md.render(source)).not.toContain('g-md-example');
        },
    );
});
