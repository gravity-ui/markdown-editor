import MarkdownIt from 'markdown-it';
import {DOMParser, DOMSerializer} from 'prosemirror-model';
import {Step} from 'prosemirror-transform';
import {describe, expect, it, onTestFinished, vi} from 'vitest';

import {WysiwygEditor} from '#core';
import {BaseSchemaSpecs} from 'src/wysiwyg/extensions/base/specs';
import {History} from 'src/wysiwyg/extensions/behavior/History';

import {BlockquoteSpecs} from '../Blockquote/BlockquoteSpecs';

import {DirectiveRegistry} from './DirectiveRegistry';
import {DynamicDirectives} from './DynamicDirectives';
import {
    DynamicDirectivesSpecs,
    dynamicDirectivePlugin,
} from './DynamicDirectivesSpecs/DynamicDirectivesSpecs';
import {parseDirective} from './DynamicDirectivesSpecs/directive';

describe('Dynamic directives', () => {
    it('should preserve unknown directives as text across clipboard and preview', () => {
        const source = '::card[<img src=x> & [text]]';
        const editor = new WysiwygEditor({
            initialContent: source,
            extensions: (builder) => builder.use(BaseSchemaSpecs, {}).use(DynamicDirectivesSpecs),
        });
        onTestFinished(() => editor.destroy());
        const fragment = DOMSerializer.fromSchema(editor.schema).serializeFragment(
            editor.doc.content,
        );
        const pasted = DOMParser.fromSchema(editor.schema).parse(fragment);
        expect(editor.serializer.serialize(pasted)).toBe(source);
        expect(new MarkdownIt().use(dynamicDirectivePlugin).render(source)).toBe(
            '<div data-dynamic-directive>::card[&lt;img src=x&gt; &amp; [text]]</div>\n',
        );
    });

    it('should preserve inline and nested container source when copying a quote', () => {
        const source = [
            'Try :rating[3]{color="red"} here.',
            '',
            '> :::poll[Pick one]{multiple=true}',
            '> - One',
            '> - Two',
            '> :::details',
            '> ~~~',
            '> :::',
            '> ~~~',
            '> :::',
            '> :::',
        ].join('\n');
        const editor = new WysiwygEditor({
            initialContent: source,
            extensions: (builder) =>
                builder.use(BaseSchemaSpecs, {}).use(BlockquoteSpecs).use(DynamicDirectivesSpecs),
        });
        onTestFinished(() => editor.destroy());
        const fragment = DOMSerializer.fromSchema(editor.schema).serializeFragment(
            editor.doc.content,
        );
        expect(fragment.querySelector('span[data-dynamic-directive]')?.textContent).toBe(
            ':rating[3]{color="red"}',
        );
        expect(fragment.querySelector('blockquote > div')?.textContent).toContain(
            ':::details\n~~~\n:::\n~~~\n:::\n:::',
        );
        const pasted = DOMParser.fromSchema(editor.schema).parse(fragment);
        expect(editor.serializer.serialize(pasted)).toBe(source);
    });

    it('should expose raw arguments and the body without interpreting user syntax', () => {
        const source = ':::poll [A [nested] title](id(2)){value="}"}\n- **One**\n\n- Two\n:::';
        expect(parseDirective(source)).toEqual({
            name: 'poll',
            kind: 'container',
            label: 'A [nested] title',
            destination: 'id(2)',
            attributes: 'value="}"',
            content: '- **One**\n\n- Two',
            source,
        });
    });

    it('should leave code, escaped markers, plain text and unclosed blocks alone', () => {
        const md = new MarkdownIt().use(dynamicDirectivePlugin);
        const source =
            'Time:now \\:item[1] `:item[1]`\n\n    ::card[1]\n\n:::poll[Question]\n- One';
        expect(md.render(source)).toBe(new MarkdownIt().render(source));
    });

    it('should leave the next paragraph outside an unclosed list item', () => {
        const source = '- :::poll\n\nAfter the list\n:::';
        expect(new MarkdownIt().use(dynamicDirectivePlugin).render(source)).toBe(
            new MarkdownIt().render(source),
        );
    });

    it('should apply an inline edit on a client without the renderer', () => {
        const registry = new DirectiveRegistry();
        const initialContent = 'Before :count[1] after';
        const client = new WysiwygEditor({
            initialContent,
            extensions: (builder) =>
                builder.use(BaseSchemaSpecs, {}).use(DynamicDirectives, registry),
        });
        const peer = new WysiwygEditor({
            initialContent,
            extensions: (builder) => builder.use(BaseSchemaSpecs, {}).use(DynamicDirectivesSpecs),
        });
        onTestFinished(() => {
            client.destroy();
            peer.destroy();
        });
        const dispatch = vi.spyOn(client.view, 'dispatch');
        const render = vi.fn();
        registry.register('count', render);
        expect(dispatch).not.toHaveBeenCalled();
        render.mock.calls[0][2](':count[2]');
        const [transaction] = dispatch.mock.calls[0];
        const remote = peer.view.state.tr;
        for (const step of transaction.steps) {
            remote.step(Step.fromJSON(peer.schema, step.toJSON()));
        }
        peer.view.dispatch(remote);
        expect(peer.getValue()).toBe('Before :count[2] after');
        expect(peer.getValue()).toBe(client.getValue());
    });

    it('should reject changes outside a single directive of the original name and kind', () => {
        const registry = new DirectiveRegistry();
        const update = vi.fn();
        const render = vi.fn();
        registry.register('poll', render);
        const dispose = registry.mount(
            document.createElement('div'),
            ':::poll\n- One\n:::',
            update,
        );
        const change = render.mock.calls[0][2];
        expect(change(':::poll\n- One\n:::\nOther text')).toBe(false);
        expect(change(':::other\n- One\n:::')).toBe(false);
        expect(change('::poll[One]')).toBe(false);
        expect(change(':::poll\n- One')).toBe(false);
        expect(update).not.toHaveBeenCalled();
        expect(change(':::poll{multiple=true}\n- Two\n:::')).toBe(true);
        expect(update).toHaveBeenCalledWith(':::poll{multiple=true}\n- Two\n:::');
        dispose();
    });

    it('should keep the source when a renderer fails and support reconnecting', () => {
        const registry = new DirectiveRegistry();
        const root = document.createElement('div');
        const dispose = registry.mount(root, '::count[1]');
        const remove = registry.register('count', () => {
            throw new Error('Unsupported value');
        });
        expect(root.textContent).toBe('::count[1]');
        remove();
        registry.register('count', (element, {source}) => element.append(source.toUpperCase()));
        expect(root.textContent).toBe('::COUNT[1]');
        dispose();
        expect(root.textContent).toBe('::count[1]');
    });

    it('should ignore late changes and repeated cleanup after registering a replacement', () => {
        const registry = new DirectiveRegistry();
        const root = document.createElement('div');
        const update = vi.fn();
        const dispose = registry.mount(root, '::count[1]', update);
        const render = vi.fn();
        const remove = registry.register('count', render);
        const change = render.mock.calls[0][2];
        change('1\nextra text');
        remove();
        registry.register('count', render);
        remove();
        change('::count[2]');
        expect(update).not.toHaveBeenCalled();
        render.mock.calls[1][2]('::count[3]');
        expect(update).toHaveBeenCalledWith('::count[3]');
        dispose();
    });

    it('should edit an existing block and keep its history when the renderer is removed', () => {
        const registry = new DirectiveRegistry();
        const editor = new WysiwygEditor({
            initialContent: '::rating[3]',
            extensions: (builder) =>
                builder.use(BaseSchemaSpecs, {}).use(History, {}).use(DynamicDirectives, registry),
        });
        onTestFinished(() => editor.destroy());
        const before = editor.doc;
        const unregister = registry.register('rating', (root, {label}, change) => {
            const button = document.createElement('button');
            button.textContent = `Rating: ${label}`;
            button.onclick = () => change?.('::rating[4]');
            root.append(button);
        });
        expect(editor.doc).toBe(before);
        expect(editor.dom.textContent).toBe('Rating: 3');
        editor.dom.querySelector('button')?.click();
        expect(editor.getValue()).toBe('::rating[4]');
        unregister();
        expect(editor.dom.textContent).toBe('::rating[4]');
        editor.actions.undo.run();
        expect(editor.getValue()).toBe('::rating[3]');
        editor.actions.redo.run();
        expect(editor.getValue()).toBe('::rating[4]');
    });
});
