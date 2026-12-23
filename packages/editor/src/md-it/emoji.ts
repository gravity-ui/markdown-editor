import type {MarkdownIt} from 'markdown-it';
import {bare as barePlugin, full, light as lightPlugin} from 'markdown-it-emoji';

export type EmojiOptions = {
    defs?: Record<string, string>;
    shortcuts?: Partial<Record<string, string | string[]>>;
    enabled?: string[];
};

type EmojiPlugin = (md: MarkdownIt, options?: EmojiOptions) => void;

const emoji: EmojiPlugin = full;
export const bare: EmojiPlugin = barePlugin;
export const light: EmojiPlugin = lightPlugin;

export default emoji;
