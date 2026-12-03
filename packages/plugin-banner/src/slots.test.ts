import {directiveParser, registerContainerDirective} from '@diplodoc/directive';
import MarkdownIt from 'markdown-it';
import type Token from 'markdown-it/lib/token';
import {describe, expect, it} from 'vitest';

import {type SlotMatch, type SlotRule, byType, outsideRule, slotsRule} from './slots';

const paragraph = byType('paragraph_open');
const blockA = byType('block_a_open');

const withImage: SlotMatch = (group) =>
    group.some(({children}) => children?.some(({type}) => type === 'image'));

function createMd(rules: readonly SlotRule[], outside?: SlotMatch) {
    const md = new MarkdownIt().use(directiveParser());
    for (const name of ['block', 'block-a']) {
        registerContainerDirective(md, {
            name,
            match: () => true,
            container: {tag: 'div', token: name.replace('-', '_')},
        });
    }
    md.core.ruler.after('inline', 'block_slots', slotsRule('block', rules));
    if (outside) {
        md.core.ruler.after('block_slots', 'block_outside', outsideRule('block', outside));
    }
    return md;
}

/** Tokens between the first `block_open` and its own closing token. */
function bodyOf(tokens: Token[]) {
    const open = tokens.findIndex(({type}) => type === 'block_open');
    let close = open;
    for (let depth = 1; depth > 0; ) depth += tokens[++close].nesting;
    return tokens.slice(open + 1, close);
}

const block = (body: string) => `:::block\n${body}\n:::\n`;
const parse = (rules: readonly SlotRule[], markup: string) => createMd(rules).parse(markup, {});
const body = (rules: readonly SlotRule[], text: string) => bodyOf(parse(rules, block(text)));

const types = (tokens: Token[]) => tokens.map(({type}) => type);
const texts = (tokens: Token[]) =>
    tokens.filter(({type}) => type === 'inline').map(({content}) => content);

describe('byType', () => {
    it('should match the type of the group opening token', () => {
        const group = [{type: 'paragraph_open'}, {type: 'inline'}] as Token[];

        expect(byType('paragraph_open')(group)).toBe(true);
        expect(byType('heading_open', 'paragraph_open')(group)).toBe(true);
        expect(byType('inline')(group)).toBe(false);
    });
});

describe('slotsRule', () => {
    it('should put the first block_a first and keep paragraphs and headings in source order', () => {
        const rules = [
            {match: blockA, limit: 1},
            {match: byType('paragraph_open', 'heading_open')},
        ];
        const tokens = body(
            rules,
            'one\n\n:::block-a\nfirst\n:::\n\n# two\n\n- item\n\n:::block-a\nsecond\n:::\n\nthree',
        );

        expect(texts(tokens)).toEqual(['first', 'one', 'two', 'three']);
        expect(types(tokens).slice(0, 5)).toEqual([
            'block_a_open',
            'paragraph_open',
            'inline',
            'paragraph_close',
            'block_a_close',
        ]);
    });

    it('should drop a group that no slot accepts', () => {
        const tokens = body([{match: paragraph}], 'text\n\n# heading\n\n- item\n\n> quote\n\nmore');

        expect(types(tokens)).toEqual([
            'paragraph_open',
            'inline',
            'paragraph_close',
            'paragraph_open',
            'inline',
            'paragraph_close',
        ]);
        expect(texts(tokens)).toEqual(['text', 'more']);
    });

    it('should keep at most the limit of groups in a slot', () => {
        const tokens = body([{match: paragraph, limit: 2}], 'one\n\ntwo\n\nthree');

        expect(texts(tokens)).toEqual(['one', 'two']);
    });

    it('should pass a group to the next slot when the limit is reached', () => {
        const rules = [{match: paragraph, limit: 1}, {match: paragraph}];
        const tokens = body(rules, 'one\n\n# heading\n\ntwo');

        expect(texts(tokens)).toEqual(['one', 'two']);
    });

    it('should count the limit per block instance', () => {
        const tokens = parse([{match: paragraph, limit: 1}], block('one\n\ntwo') + block('three'));

        expect(texts(tokens)).toEqual(['one', 'three']);
    });

    it('should emit slots in rule order', () => {
        const rules = [{match: byType('heading_open')}, {match: paragraph}];
        const tokens = body(rules, 'one\n\n# first\n\ntwo\n\n## second');

        expect(texts(tokens)).toEqual(['first', 'second', 'one', 'two']);
    });

    it('should move a group with its nested markup as a whole', () => {
        const rules = [{match: paragraph}, {match: byType('bullet_list_open')}];
        const tokens = body(rules, '- item\n\n  nested\n\ntext');

        expect(types(tokens)).toEqual([
            'paragraph_open',
            'inline',
            'paragraph_close',
            'bullet_list_open',
            'list_item_open',
            'paragraph_open',
            'inline',
            'paragraph_close',
            'paragraph_open',
            'inline',
            'paragraph_close',
            'list_item_close',
            'bullet_list_close',
        ]);
        expect(texts(tokens)).toEqual(['text', 'item', 'nested']);
    });

    it('should pass the group with filled inline children to match', () => {
        const rules = [{match: (group: readonly Token[]) => paragraph(group) && !withImage(group)}];
        const tokens = body(rules, 'text with [link](/l)\n\n![pic](/pic.png)');

        expect(texts(tokens)).toEqual(['text with [link](/l)']);
    });

    it('should filter the body of a nested block', () => {
        const rules = [{match: byType('paragraph_open', 'block_open')}];
        const tokens = body(rules, block('inner\n\n# heading'));

        expect(types(tokens)).toEqual([
            'block_open',
            'paragraph_open',
            'inline',
            'paragraph_close',
            'block_close',
        ]);
    });

    it('should leave an empty body when nothing matches', () => {
        const tokens = parse([{match: paragraph}], block('# heading'));

        expect(types(tokens)).toEqual(['block_open', 'block_close']);
    });

    it('should keep an empty body empty', () => {
        expect(types(parse([{match: paragraph}], ':::block\n:::'))).toEqual([
            'block_open',
            'block_close',
        ]);
    });

    it('should leave the tokens outside the block unchanged', () => {
        const markup = '# heading\n\n- item\n\n' + block('text');

        expect(types(parse([{match: paragraph}], markup))).toEqual(
            types(createMd([{match: () => true}]).parse(markup, {})),
        );
    });

    it('should drop filtered content from the rendered html', () => {
        const html = createMd([{match: paragraph}]).render(block('text\n\n# heading\n\n- item'));

        expect(html).toBe('<div>\n<p>text</p>\n</div>\n');
    });
});

describe('outsideRule', () => {
    const rules = [{match: blockA}, {match: paragraph}];

    it('should drop a matching group outside the block', () => {
        const tokens = createMd(rules, blockA).parse(
            ':::block-a\noutside\n:::\n\ntext\n\n' + block(':::block-a\ninside\n:::'),
            {},
        );

        expect(texts(tokens)).toEqual(['text', 'inside']);
    });

    it('should drop a matching group nested in another block outside the block', () => {
        const tokens = createMd(rules, blockA).parse(
            '> :::block-a\n> quoted\n> :::\n>\n> text',
            {},
        );

        expect(types(tokens)).toEqual([
            'blockquote_open',
            'paragraph_open',
            'inline',
            'paragraph_close',
            'blockquote_close',
        ]);
        expect(texts(tokens)).toEqual(['text']);
    });

    it('should keep a block nested in another block', () => {
        const tokens = createMd(rules, blockA).parse(
            '> ' + block(':::block-a\ninside\n:::').trim().split('\n').join('\n> '),
            {},
        );

        expect(texts(tokens)).toEqual(['inside']);
    });

    it('should keep the tokens that match does not accept', () => {
        const markup = '# heading\n\ntext';

        expect(types(createMd(rules, blockA).parse(markup, {}))).toEqual(
            types(new MarkdownIt().parse(markup, {})),
        );
    });
});
