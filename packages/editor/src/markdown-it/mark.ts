import type {MarkdownIt} from 'markdown-it';
import plugin from 'markdown-it-mark';

const mark: (md: MarkdownIt) => void = plugin;

export default mark;
