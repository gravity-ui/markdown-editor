import {closeHistory, redoDepth, undoDepth} from 'prosemirror-history';
import {Plugin, TextSelection} from 'prosemirror-state';
import {describe, expect, it, onTestFinished, vi} from 'vitest';

import {BaseSchemaSpecs} from '../extensions/base/specs';
import {History} from '../extensions/behavior/History';
import {Bold} from '../extensions/markdown/Bold';
import {ImageSpecs} from '../extensions/markdown/Image/ImageSpecs';

import {WysiwygEditor} from './Editor';
import type {Extension} from './ExtensionBuilder';

const image: Extension = (b) => b.use(ImageSpecs).configureMd((md) => md.enable('image'));

describe('WysiwygEditor runtime extensions', () => {
    it('should update an existing view and destroy removed plugins', () => {
        const editor = createEditor('![a](pic)');
        const {view} = editor;
        const destroy = vi.fn();
        editor.setExtensions([
            image,
            (b) => b.use(Bold, {}).addPlugin(() => new Plugin({view: () => ({destroy})})),
        ]);
        expect(editor.view).toBe(view);
        expect(editor.doc.firstChild?.firstChild?.type.name).toBe('image');
        expect(editor.actions.bold).toBeDefined();
        editor.setExtensions([]);
        expect(destroy).toHaveBeenCalledOnce();
        expect(editor.actions.bold).toBeUndefined();
        expect(editor.schema.nodes.image).toBeUndefined();
        expect(editor.dom.textContent).toBe('![a](pic)');
    });

    it('should keep both history branches and start a separate group for new edits', () => {
        const editor = createEditor('one');
        const {view} = editor;
        editor.moveCursor('end');
        view.dispatch(view.state.tr.insertText(' two'));
        view.dispatch(closeHistory(view.state.tr.insertText(' three')));
        editor.actions.undo.run();
        editor.setExtensions([(b) => b.addPlugin(() => new Plugin({}))]);
        expect(undoDepth(view.state)).toBe(1);
        expect(redoDepth(view.state)).toBe(1);
        editor.setExtensions([image]);
        const {schema} = editor;
        editor.setExtensions([image]);
        expect(editor.schema).toBe(schema);
        editor.actions.redo.run();
        expect(editor.getValue()).toBe('one two three');
        editor.actions.undo.run();
        editor.actions.undo.run();
        expect(editor.getValue()).toBe('one');
    });

    it('should undo and redo node edits across removal and reinstallation', () => {
        const editor = createEditor('A ![a](pic) B');
        const {view} = editor;
        editor.setExtensions([image]);
        view.dispatch(view.state.tr.setNodeAttribute(3, 'alt', 'b'));
        editor.setExtensions([]);
        editor.actions.undo.run();
        expect(editor.getValue()).toBe('A ![a](pic) B');
        editor.setExtensions([image]);
        editor.actions.redo.run();
        expect(editor.dom.querySelector('img')?.alt).toBe('b');
        expect(editor.getValue()).toBe('A ![b](pic) B');
    });

    it('should keep edits around new inline nodes and map the cursor between them', () => {
        const editor = createEditor('A ![a](pic) B ![c](pic) D');
        const {view} = editor;
        const parse = vi.spyOn(editor.parser, 'parse');
        view.dispatch(view.state.tr.insertText('!', 1).insertText('!', editor.doc.content.size));
        expect(parse).not.toHaveBeenCalled();
        const pos = 1 + '!A ![a](pic) B'.length;
        view.dispatch(view.state.tr.setSelection(TextSelection.create(editor.doc, pos)));
        editor.setExtensions([image]);
        expect(editor.dom.querySelectorAll('img')).toHaveLength(2);
        view.dispatch(view.state.tr.insertText('?'));
        expect(editor.getValue()).toBe('!A ![a](pic) B? ![c](pic) D!');
        editor.actions.undo.run();
        expect(editor.getValue()).toBe('!A ![a](pic) B ![c](pic) D!');
    });

    it('should undo changes typed inside disabled syntax after reconnection', () => {
        const editor = createEditor('![a](pic)');
        const {view} = editor;
        editor.setExtensions([image]);
        editor.setExtensions([]);
        view.dispatch(view.state.tr.insertText('b', 3, 4));
        view.dispatch(closeHistory(view.state.tr.insertText('c', 3, 4)));
        editor.setExtensions([image]);
        editor.actions.undo.run();
        expect(editor.getValue()).toBe('![b](pic)');
        expect(editor.dom.querySelector('img[src]')?.getAttribute('alt')).toBe('b');
    });

    it('should keep a pending space and formatting outside history', () => {
        const editor = createEditor('one');
        const bold: Extension = (b) => b.use(Bold, {});
        editor.setExtensions([bold]);
        editor.moveCursor('end');
        const {view} = editor;
        view.dispatch(view.state.tr.insertText(' ').setMeta('addToHistory', false));
        editor.actions.bold.run();
        editor.setExtensions([bold, image]);
        view.dispatch(view.state.tr.insertText('two'));
        expect(editor.doc.textContent).toBe('one two');
        expect(editor.dom.querySelector('strong')?.textContent).toBe('two');
    });

    it('should ignore a replacement rejected by a plugin', () => {
        const editor = createEditor('Original');
        editor.setExtensions([
            (b) => b.addPlugin(() => new Plugin({filterTransaction: () => false})),
        ]);
        editor.replace('Rejected');
        expect(editor.getValue()).toBe('Original');
    });

    it('should keep the document and its history when registration or rendering fails', () => {
        const editor = createEditor('one');
        editor.setExtensions([image]);
        editor.insert('two ');
        const {schema, doc} = editor;
        const fail = () => {
            throw new Error('Cannot mount');
        };
        expect(() => editor.setExtensions([image, image])).toThrow(/image/);
        expect(() => editor.setExtensions([(b) => b.addNodeView('paragraph', () => fail)])).toThrow(
            'Cannot mount',
        );
        expect(() =>
            editor.setExtensions([(b) => b.addPlugin(() => new Plugin({view: fail}))]),
        ).toThrow('Cannot mount');
        expect(editor.schema).toBe(schema);
        expect(editor.doc).toBe(doc);
        editor.actions.undo.run();
        expect(editor.dom.textContent).toBe('one');
    });
});

function createEditor(initialContent: string) {
    const editor = new WysiwygEditor({
        initialContent,
        mdPreset: 'zero',
        extensions: (b) => b.use(BaseSchemaSpecs, {}).use(History, {}),
    });
    onTestFinished(() => editor.destroy());
    return editor;
}
