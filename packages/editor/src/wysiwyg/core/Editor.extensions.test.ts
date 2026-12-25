import {Plugin, PluginKey} from 'prosemirror-state';
import {describe, expect, it, onTestFinished, vi} from 'vitest';

import {BaseSchemaSpecs} from '../extensions/base/specs';
import {History} from '../extensions/behavior/History';
import {Bold} from '../extensions/markdown/Bold';

import {WysiwygEditor} from './Editor';
import type {Extension} from './ExtensionBuilder';

const counter: Extension = (builder) => {
    builder
        .configureMd((md) => {
            md.inline.ruler.push('counter', (state, silent) => {
                const match = /^:count\[(\d+)\]/.exec(state.src.slice(state.pos));
                if (!match) return false;
                if (!silent) {
                    const token = state.push('counter', 'span', 0);
                    token.content = match[1];
                }
                Object.assign(state, {pos: state.pos + match[0].length});
                return true;
            });
            return md;
        })
        .addNodeSpec('counter', () => ({
            inline: true,
            group: 'inline',
            attrs: {value: {}},
            toDOM: (node) => ['span', String(node.attrs.value)],
        }))
        .addMarkdownTokenParserSpec('counter', () => ({
            name: 'counter',
            type: 'node',
            getAttrs: (token) => ({value: Number(token.content)}),
        }))
        .addNodeSerializerSpec('counter', () => (state, node) => {
            state.write(`:count[${node.attrs.value}]`);
        })
        .addNodeView('counter', () => (node, view, getPos) => {
            const dom = document.createElement('button');
            dom.textContent = String(node.attrs.value);
            dom.onclick = () => {
                const pos = getPos();
                if (pos !== undefined)
                    view.dispatch(
                        view.state.tr.setNodeAttribute(pos, 'value', node.attrs.value + 1),
                    );
            };
            return {dom};
        });
};

describe('WysiwygEditor runtime extensions', () => {
    it('should replace schema, views, actions and plugins in the existing editor', () => {
        const editor = createEditor('Value :count[2].');
        const {dom, view} = editor;
        const key = new PluginKey('runtime');
        const destroy = vi.fn();
        const plugin: Extension = (builder) =>
            builder.addPlugin(() => new Plugin({key, view: () => ({destroy})}));
        editor.setExtensions([counter, plugin, (builder) => builder.use(Bold, {})]);
        expect(editor.view).toBe(view);
        expect(editor.dom).toBe(dom);
        expect(editor.doc.firstChild?.child(1).type).toBe(editor.schema.nodes.counter);
        expect(key.get(view.state)).toBeDefined();
        expect(editor.actions.bold).toBeDefined();
        dom.querySelector('button')?.click();
        expect(editor.getValue()).toBe('Value :count[3].');
        editor.actions.undo.run();
        expect(editor.getValue()).toBe('Value :count[2].');
        editor.actions.redo.run();
        editor.setExtensions([]);
        expect(destroy).toHaveBeenCalledOnce();
        expect(key.get(view.state)).toBeUndefined();
        expect(editor.actions.bold).toBeUndefined();
        expect(editor.schema.nodes.counter).toBeUndefined();
        expect(dom.textContent).toBe('Value :count[3].');
        expect(editor.getValue()).toBe('Value :count[3].');
        editor.setExtensions([counter]);
        expect(dom.querySelector('button')?.textContent).toBe('3');
    });

    it('should keep edits and selection and avoid rebuilding an unchanged set', () => {
        const editor = createEditor('First');
        editor.moveCursor('end');
        editor.view.dispatch(editor.view.state.tr.insertText(' edit'));
        editor.setExtensions([counter]);
        expect(editor.getValue()).toBe('First edit');
        editor.insert(':count[1]');
        expect(editor.getValue()).toBe('First edit:count[1]');
        const {schema} = editor;
        editor.setExtensions([counter]);
        expect(editor.schema).toBe(schema);
        editor.actions.undo.run();
        expect(editor.getValue()).toBe('First edit');
    });

    it('should restore the document when a node view fails to mount', () => {
        const editor = createEditor(':count[2]');
        editor.setExtensions([counter]);
        const broken: Extension = (builder) => {
            builder.addNodeView('paragraph', () => () => {
                throw new Error('Cannot mount');
            });
        };
        expect(() => editor.setExtensions([counter, broken])).toThrow('Cannot mount');
        editor.dom.querySelector('button')?.click();
        expect(editor.getValue()).toBe(':count[3]');
    });

    it('should keep the previous editor usable after a failed registration', () => {
        const editor = createEditor(':count[7]');
        editor.setExtensions([counter]);
        const {schema, doc} = editor;
        expect(() => editor.setExtensions([counter, counter])).toThrow(/counter/);
        expect(() =>
            editor.setExtensions([
                (builder) => {
                    builder.use(counter).addPlugin(
                        () =>
                            new Plugin({
                                view() {
                                    throw new Error('Plugin failed');
                                },
                            }),
                    );
                },
            ]),
        ).toThrow('Plugin failed');
        expect(editor.schema).toBe(schema);
        expect(editor.doc).toBe(doc);
        editor.dom.querySelector('button')?.click();
        expect(editor.getValue()).toBe(':count[8]');
    });
});

function createEditor(initialContent: string) {
    const editor = new WysiwygEditor({
        initialContent,
        extensions: (builder) => builder.use(BaseSchemaSpecs, {}).use(History, {}),
    });
    onTestFinished(() => editor.destroy());
    return editor;
}
