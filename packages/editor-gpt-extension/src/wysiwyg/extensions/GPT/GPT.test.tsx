// @vitest-environment jsdom
import {type ReactElement, createElement} from 'react';

import {WysiwygEditor} from '@gravity-ui/markdown-editor/core';
import {ReactRenderStorage, ReactRendererExtension} from '@gravity-ui/markdown-editor/extensions';
import {BaseSchemaSpecs} from '@gravity-ui/markdown-editor/specs';
import {describe, expect, it, vi} from 'vitest';

import type {GptDialogProps} from '../../../types';

import {gptExtension} from './GPT';

describe('GPT integration', () => {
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
