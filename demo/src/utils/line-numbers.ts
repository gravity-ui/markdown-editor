import type {MarkdownIt, StateCore} from 'markdown-it';

const RULE_NAME = 'line_numbers';

const TOKENS: readonly string[] = [
    'paragraph_open',
    'heading_open',
    'code_block',
    'fence',
    'list_item_open',
    'tr_open',
    'dt_open',
    'checkbox_open',
    'yfm_note_open',
    'yfm_cut_open',
];

export const lineNumbersPlugin = (md: MarkdownIt) => {
    const rule = ({tokens}: StateCore) => {
        for (let i = 0; i < tokens.length; i++) {
            const token = tokens[i];

            if (token.map && TOKENS.includes(token.type)) {
                const line = token.map[0];
                token.attrSet('data-line', String(line));
            }
        }
    };

    md.core.ruler.push(RULE_NAME, rule);
};
