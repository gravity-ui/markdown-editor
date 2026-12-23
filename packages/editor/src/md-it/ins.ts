import type {MarkdownIt} from 'markdown-it';
import plugin from 'markdown-it-ins';

const ins: (md: MarkdownIt) => void = plugin;

export default ins;
