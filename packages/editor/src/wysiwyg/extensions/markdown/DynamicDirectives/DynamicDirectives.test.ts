import MarkdownIt from 'markdown-it';
import {DOMParser, DOMSerializer} from 'prosemirror-model';
import {describe, expect, it, onTestFinished, vi} from 'vitest';

import {WysiwygEditor} from '#core';
import {BaseSchemaSpecs} from 'src/wysiwyg/extensions/base/specs';
import {History} from 'src/wysiwyg/extensions/behavior/History';

import {DirectiveRegistry} from './DirectiveRegistry';
import {DynamicDirectives} from './DynamicDirectives';
import {
    DynamicDirectivesSpecs,
    dynamicDirectivePlugin,
} from './DynamicDirectivesSpecs/DynamicDirectivesSpecs';

describe('Dynamic directives', () => {
    it('should preserve unknown directives as text across clipboard and preview', () => {
        const source = '::ext-card[<img src=x> & [text]]';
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
            '<div data-dynamic-directive>::ext-card[&lt;img src=x&gt; &amp; [text]]</div>\n',
        );
    });

    it('should keep the source when a renderer fails and support reconnecting', () => {
        const registry = new DirectiveRegistry();
        const root = document.createElement('div');
        const dispose = registry.mount(root, '::ext-count[1]');
        const remove = registry.register('count', () => {
            throw new Error('Unsupported value');
        });
        expect(root.textContent).toBe('::ext-count[1]');
        remove();
        registry.register('count', (element, body) => element.append(body));
        expect(root.textContent).toBe('1');
        dispose();
        expect(root.textContent).toBe('::ext-count[1]');
    });

    it('should ignore late changes and repeated cleanup after registering a replacement', () => {
        const registry = new DirectiveRegistry();
        const root = document.createElement('div');
        const update = vi.fn();
        const dispose = registry.mount(root, '::ext-count[1]', update);
        const render = vi.fn();
        const remove = registry.register('count', render);
        const change = render.mock.calls[0][2];
        change('1\nextra text');
        remove();
        registry.register('count', render);
        remove();
        change('2');
        expect(update).not.toHaveBeenCalled();
        render.mock.calls[1][2]('3');
        expect(update).toHaveBeenCalledWith('::ext-count[3]');
        dispose();
    });

    it('should edit an existing block and keep its history when the renderer is removed', () => {
        const registry = new DirectiveRegistry();
        const editor = new WysiwygEditor({
            initialContent: '::ext-rating[3]',
            extensions: (builder) =>
                builder.use(BaseSchemaSpecs, {}).use(History, {}).use(DynamicDirectives, registry),
        });
        onTestFinished(() => editor.destroy());
        const before = editor.doc;
        const unregister = registry.register('rating', (root, body, change) => {
            const button = document.createElement('button');
            button.textContent = `Rating: ${body}`;
            button.onclick = () => change?.('4');
            root.append(button);
        });
        expect(editor.doc).toBe(before);
        expect(editor.dom.textContent).toBe('Rating: 3');
        editor.dom.querySelector('button')?.click();
        expect(editor.getValue()).toBe('::ext-rating[4]');
        unregister();
        expect(editor.dom.textContent).toBe('::ext-rating[4]');
        editor.actions.undo.run();
        expect(editor.getValue()).toBe('::ext-rating[3]');
        editor.actions.redo.run();
        expect(editor.getValue()).toBe('::ext-rating[4]');
    });
});
