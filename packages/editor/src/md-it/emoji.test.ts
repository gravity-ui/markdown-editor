import * as upstream from 'markdown-it-emoji';
import {describe, expect, it} from 'vitest';

import emoji, {bare, light} from './emoji';

describe('Emoji plugins', () => {
    it('should export the full plugin by default and bare and light by name', () => {
        expect(emoji).toBe(upstream.full);
        expect(bare).toBe(upstream.bare);
        expect(light).toBe(upstream.light);
    });
});
