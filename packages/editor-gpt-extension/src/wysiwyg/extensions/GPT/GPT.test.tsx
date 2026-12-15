// @vitest-environment jsdom
import {type ReactElement, createElement} from 'react';

import {ReactRenderStorage} from '@gravity-ui/markdown-editor/common/react-utils';
import {EditorState} from '@gravity-ui/markdown-editor/pm/state';
import {EditorView} from '@gravity-ui/markdown-editor/pm/view';
import {ExtensionsManager, WysiwygEditor} from '@gravity-ui/markdown-editor/wysiwyg/core';
import {
    ReactRendererExtension,
    Table,
    YfmTable,
} from '@gravity-ui/markdown-editor/wysiwyg/extensions';
import {BaseSchemaSpecs} from '@gravity-ui/markdown-editor/wysiwyg/extensions/specs';
import {TableCellSelection, getTableGeometry} from '@gravity-ui/markdown-editor/wysiwyg/utils';
import {describe, expect, it, vi} from 'vitest';

import type {GptDialogProps} from '../../../types';

import {gptExtension} from './GPT';

describe('GPT integration', () => {
    it.each([
        ['Markdown', '| one | two |\n| --- | --- |\n| a | b |'],
        ['YFM', '#|\n|| one | two ||\n|#'],
        ['empty YFM', '#|\n|| | ||\n|#'],
    ])('should disable GPT for selected cells in %s tables', (_name, markup) => {
        const {markupParser, rawActions} = new ExtensionsManager({
            extensions: (builder) =>
                builder
                    .use(BaseSchemaSpecs, {})
                    .use(Table)
                    .use(YfmTable, {controls: false})
                    .use(gptExtension, {answerRender: () => createElement('div')}),
        }).build();

        const doc = markupParser.parse(markup);
        const geometry = getTableGeometry(doc.child(0));
        const first = geometry?.cellAt(0, 0);
        const second = geometry?.cellAt(0, 1);
        if (!first || !second) throw new Error('Expected two table cells');
        for (const last of [first, second]) {
            const selection = TableCellSelection.create(doc, first.offset, last.offset);
            const state = EditorState.create({doc, selection});
            const view = new EditorView(null, {state});
            const dispatch = vi.fn();
            try {
                expect(rawActions.addGptWidget.isEnable(state, undefined, view)).toBe(false);
                rawActions.addGptWidget.run(state, dispatch, view);
                expect(dispatch).not.toHaveBeenCalled();
            } finally {
                view.destroy();
            }
        }
    });

    it('should register the extracted extension and insert the answer', () => {
        const storage = new ReactRenderStorage();
        const onApplyResult = vi.fn();
        const editor = new WysiwygEditor({
            initialContent: '',
            extensions: (builder) =>
                builder
                    .use(BaseSchemaSpecs, {})
                    .use(ReactRendererExtension, storage)
                    .use(gptExtension, {
                        answerRender: () => createElement('div'),
                        onCustomPromptApply: async () => undefined,
                        onApplyResult,
                    }),
        });

        try {
            editor.actions.addGptWidget.run({});
            const popup = storage.getItems()[0].render() as ReactElement<GptDialogProps>;
            expect(popup.props.markup.trim()).toBe('');
            popup.props.onApplyResult('updated text');
            expect(editor.doc.textContent).toBe('updated text');
            expect(onApplyResult).toHaveBeenCalledExactlyOnceWith('updated text');
        } finally {
            editor.destroy();
        }
        expect(storage.getItems()).toHaveLength(0);
    });
    it('should reject callbacks from a closed or replaced popup session', () => {
        const storage = new ReactRenderStorage();
        const onApplyResult = vi.fn();
        const onUpdate = vi.fn();
        const editor = new WysiwygEditor({
            initialContent: 'original text',
            extensions: (builder) =>
                builder
                    .use(BaseSchemaSpecs, {})
                    .use(ReactRendererExtension, storage)
                    .use(gptExtension, {
                        answerRender: () => createElement('div'),
                        onCustomPromptApply: async () => undefined,
                        onApplyResult,
                        onUpdate,
                    }),
        });
        try {
            editor.actions.addGptWidget.run({});
            const oldPopup = storage.getItems()[0].render() as ReactElement<GptDialogProps>;
            editor.replace('changed original text');
            oldPopup.props.onApplyResult('stale');
            oldPopup.props.onUpdate?.({rawText: 'stale'});
            expect(editor.doc.textContent).toBe('changed original text');
            editor.actions.addGptWidget.run({});
            oldPopup.props.onApplyResult('stale after reopen');
            oldPopup.props.onUpdate?.({rawText: 'stale after reopen'});
            expect(editor.doc.textContent).toBe('changed original text');
            expect(onApplyResult).not.toHaveBeenCalled();
            expect(onUpdate).not.toHaveBeenCalled();
        } finally {
            editor.destroy();
        }
    });
});
