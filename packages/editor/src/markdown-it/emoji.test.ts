import MarkdownIt from 'markdown-it';
import {describe, expect, it} from 'vitest';

import emoji, {bare, light} from './emoji';

describe('Emoji plugins', () => {
    it('should render the full and light dictionaries with the native parser', () => {
        expect(new MarkdownIt().use(emoji).renderInline(':smile:')).toBe('😄');
        expect(new MarkdownIt().use(light).renderInline(':smile:')).toBe('😄');
    });

    it('should keep custom definitions, shortcuts and enabled names', () => {
        const md = new MarkdownIt().use(bare, {
            defs: {wave: '👋', smile: '😄'},
            shortcuts: {wave: ['hi']},
            enabled: ['wave'],
        });

        expect(md.renderInline(':wave: hi :smile:')).toBe('👋 👋 :smile:');
    });
});
