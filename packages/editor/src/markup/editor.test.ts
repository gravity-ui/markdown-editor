import {EditorView} from '@codemirror/view';
import {describe, expect, it, vi} from 'vitest';

import {MarkupEditor} from './editor';

describe('MarkupContentHandler', () => {
    it('should clear the document', () => {
        const cm = new EditorView({
            doc: 'codemirror\n\ncontent\n',
        });
        const contentHandler = new MarkupEditor(cm);
        contentHandler.clear();
        expect(cm.state.sliceDoc()).toBe('');
    });

    it('should append markup to empty document', () => {
        const cm = new EditorView();
        const contentHandler = new MarkupEditor(cm);
        contentHandler.append('appended\n\ncontent\n');
        const selrange = cm.state.selection.main;
        expect(cm.state.sliceDoc()).toBe('appended\n\ncontent\n\n');
        expect(selrange.from).toBe(19);
        expect(selrange.empty).toBe(true);
    });

    it('should append markup to not empty document', () => {
        const cm = new EditorView({
            doc: 'codemirror\ncontent',
            selection: {anchor: 16},
        });
        const contentHandler = new MarkupEditor(cm);
        contentHandler.append('appended\ncontent');
        const selrange = cm.state.selection.main;
        expect(cm.state.sliceDoc()).toBe('codemirror\ncontent\n\nappended\ncontent');
        expect(selrange.from).toBe(16);
    });

    it('should prepend markup to empty document', () => {
        const cm = new EditorView();
        const contentHandler = new MarkupEditor(cm);
        contentHandler.prepend('prepended\n\ncontent\n');
        const selrange = cm.state.selection.main;
        expect(cm.state.sliceDoc()).toBe('prepended\n\ncontent\n\n');
        expect(selrange.from).toBe(20);
    });

    it('should prepend markup to not empty document', () => {
        const cm = new EditorView({
            doc: 'codemirror\ncontent',
            selection: {anchor: 16},
        });
        const contentHandler = new MarkupEditor(cm);
        contentHandler.prepend('prepended\ncontent');
        const selrange = cm.state.selection.main;
        expect(cm.state.sliceDoc()).toBe('prepended\ncontent\n\ncodemirror\ncontent');
        expect(selrange.from).toBe(35);
    });

    it('should replace markup', () => {
        const cm = new EditorView({
            doc: 'codemirror\ncontent',
        });
        const contentHandler = new MarkupEditor(cm);
        contentHandler.replace('replaced\ncontent');
        expect(cm.state.sliceDoc()).toBe('replaced\ncontent');
    });

    it('should move cursor to start of document', () => {
        const cm = new EditorView({
            doc: 'codemirror\ncontent', // length=18
            selection: {anchor: 15},
        });
        const contentHandler = new MarkupEditor(cm);
        contentHandler.moveCursor('start');
        const selrange = cm.state.selection.main;
        expect(selrange.from).toBe(0);
    });

    it('should move cursor to end of document', () => {
        const cm = new EditorView({
            doc: 'codemirror\ncontent', // length=18
            selection: {anchor: 0},
        });
        const contentHandler = new MarkupEditor(cm);
        contentHandler.moveCursor('end');
        const selrange = cm.state.selection.main;
        expect(selrange.from).toBe(18);
    });

    it('should throw an error when calling moveCursor with an unknown position', () => {
        const cm = new EditorView({
            doc: 'codemirror\ncontent',
        });
        const contentHandler = new MarkupEditor(cm);
        const fn = vi.fn(() => {
            contentHandler.moveCursor('test' as 'start');
        });
        expect(fn).toThrow();
    });

    it('should insert at current cursor position', () => {
        const cm = new EditorView({
            doc: 'hello world',
            selection: {anchor: 5},
        });
        const contentHandler = new MarkupEditor(cm);
        contentHandler.insert(' inserted');
        expect(cm.state.sliceDoc()).toBe('hello inserted world');
    });

    it('should replace selected text on insert', () => {
        const cm = new EditorView({
            doc: 'hello world',
            selection: {anchor: 6, head: 11}, // "world" selected
        });
        const contentHandler = new MarkupEditor(cm);
        contentHandler.insert('there');
        expect(cm.state.sliceDoc()).toBe('hello there');
    });

    it('should replace selected text with block markup on insert', () => {
        const cm = new EditorView({
            doc: 'hello world',
            selection: {anchor: 6, head: 11}, // "world" selected
        });
        const contentHandler = new MarkupEditor(cm);
        contentHandler.insert('> quoted\n\ntext');
        expect(cm.state.sliceDoc()).toBe('hello > quoted\n\ntext');
    });
});
