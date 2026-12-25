import {describe, expect, it, onTestFinished} from 'vitest';

import {WysiwygEditor} from '#core';
import {BaseSchemaSpecs} from 'src/wysiwyg/extensions/base/specs';
import {History} from 'src/wysiwyg/extensions/behavior/History';

import {DirectiveRegistry} from './DirectiveRegistry';
import {DynamicDirectives} from './DynamicDirectives';

describe('Dynamic directives', () => {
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
