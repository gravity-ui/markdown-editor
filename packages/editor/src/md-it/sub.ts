import type {MarkdownIt} from 'markdown-it';
import plugin from 'markdown-it-sub';

const sub: (md: MarkdownIt) => void = plugin;

export default sub;
