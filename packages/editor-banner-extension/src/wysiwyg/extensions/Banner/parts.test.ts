// @vitest-environment jsdom
import {ExtensionsManager} from '@gravity-ui/markdown-editor/core';
import {history, undo} from '@gravity-ui/markdown-editor/pm/history.js';
import {
    type Command,
    EditorState,
    NodeSelection,
    TextSelection,
} from '@gravity-ui/markdown-editor/pm/state.js';
import {EditorView} from '@gravity-ui/markdown-editor/pm/view.js';
import {BaseSchemaSpecs, BoldSpecs} from '@gravity-ui/markdown-editor/specs';
import {afterEach, describe, expect, it} from 'vitest';

import {ButtonSpecs} from '../Button/ButtonSpecs';

import {BannerSpecs} from './BannerSpecs';
import {
    type RemovedParts,
    addBannerButton,
    removeBannerButton,
    setBannerPart,
    toggleBannerPart,
} from './commands';
import {bannerParts} from './parts';

const {markupParser, serializer} = new ExtensionsManager({
    extensions: (builder) =>
        builder.use(BaseSchemaSpecs, {}).use(BoldSpecs).use(ButtonSpecs).use(BannerSpecs),
}).buildDeps();

let view: EditorView | undefined;
afterEach(() => {
    view?.destroy();
    view = undefined;
});

function createView(markup: string) {
    const doc = markupParser.parse(markup);
    view = new EditorView(document.createElement('div'), {
        state: EditorState.create({schema: doc.type.schema, doc, plugins: [history()]}),
    });
    return view;
}

const run = (editor: EditorView, command: Command) =>
    command(editor.state, editor.dispatch, editor);
const markup = (editor: EditorView) => serializer.serialize(editor.state.doc);
const parts = (editor: EditorView) => bannerParts(editor.state.doc.child(0));

const banner = (...children: string[]) => [':::banner{height="s" width="m"}', ...children, ':::'];
const title = '::banner-title[Portal]';
const content = ':::banner-content\n\nAbout **us**\n\n:::';
const button1 = ':button[Button]{view="action" color="blue"}';
const button2 = ':button[Button]{view="normal" color="gray"}';
const button3 = ':button[Button]{view="flat" color="standard"}';
const image = '::banner-image[]()';

describe('Banner parts', () => {
    it('should find the parts of the banner', () => {
        const editor = createView(
            banner(title, content, `${button1}${button2}`, image).join('\n\n'),
        );
        expect(parts(editor)).toEqual({title: true, content: true, buttons: 2});
    });

    it('should add the title and the description to a new banner in their order', () => {
        const editor = createView(':::banner\n:::');
        expect(run(editor, setBannerPart(0, 'content', true))).toBe(true);
        expect(run(editor, setBannerPart(0, 'title', true))).toBe(true);
        expect(editor.state.doc.textContent).toBe('');
        expect(markup(editor)).toBe(
            banner(
                '::banner-title[Banner title]',
                ':::banner-content\n\nShort text: for example, what this page is about and who it is for\n\n:::',
            ).join('\n\n'),
        );
        expect(run(editor, setBannerPart(0, 'title', true))).toBe(false);
    });

    it('should turn the text typed into a new banner into the part', () => {
        const editor = createView(':::banner\nHello\n:::');
        run(editor, setBannerPart(0, 'content', true));
        expect(markup(editor)).toBe(banner(':::banner-content\n\nHello\n\n:::').join('\n\n'));
        expect(parts(editor)).toEqual({title: false, content: true, buttons: 0});
        const titled = createView(':::banner\nHello\n:::');
        run(titled, setBannerPart(0, 'title', true));
        expect(markup(titled)).toBe(banner('::banner-title[Hello]').join('\n\n'));
    });

    it('should add the first button after the typed text', () => {
        const editor = createView(':::banner\nHello\n:::');
        run(editor, addBannerButton(0));
        expect(markup(editor)).toBe(banner('Hello', button1).join('\n\n'));
    });

    it('should keep the image after the added parts', () => {
        const editor = createView(banner(image).join('\n\n'));
        run(editor, setBannerPart(0, 'title', true));
        run(editor, addBannerButton(0));
        expect(markup(editor)).toBe(
            banner('::banner-title[Banner title]', button1, image).join('\n\n'),
        );
    });

    it('should remove every title and leave an empty paragraph in an empty banner', () => {
        const editor = createView(banner(title, '::banner-title[Second]', content).join('\n\n'));
        run(editor, setBannerPart(0, 'title', false));
        expect(markup(editor)).toBe(banner(content).join('\n\n'));
        run(editor, setBannerPart(0, 'content', false));
        expect(parts(editor)).toEqual({title: false, content: false, buttons: 0});
        expect(editor.state.doc.firstChild?.childCount).toBe(1);
        expect(editor.state.doc.firstChild?.firstChild?.type.name).toBe('paragraph');
    });

    it('should bring back the removed text and undo in one step', () => {
        const source = banner(title, content).join('\n\n');
        const editor = createView(source);
        const removed: RemovedParts = new Map();
        run(editor, toggleBannerPart(0, 'content', false, removed));
        expect(markup(editor)).toBe(banner(title).join('\n\n'));
        run(editor, toggleBannerPart(0, 'content', true, removed));
        expect(markup(editor)).toBe(source);
        // An undo of the restore keeps the text for the next restore.
        undo(editor.state, editor.dispatch);
        expect(markup(editor)).toBe(banner(title).join('\n\n'));
        run(editor, toggleBannerPart(0, 'content', true, removed));
        expect(markup(editor)).toBe(source);
        run(editor, toggleBannerPart(0, 'title', false, removed));
        undo(editor.state, editor.dispatch);
        expect(markup(editor)).toBe(source);
    });

    it.each([
        ['content', [title, content], 14],
        ['content', [title, content, image], 14],
    ] as const)(
        'should keep the selection in the banner after removing the %s',
        (part, children, pos) => {
            const editor = createView(banner(...children).join('\n\n'));
            const {doc} = editor.state;
            editor.dispatch(editor.state.tr.setSelection(TextSelection.create(doc, pos)));
            expect(editor.state.selection.$from.parent.textContent).not.toBe('');
            run(editor, setBannerPart(0, part, false));
            const {selection} = editor.state;
            const size = editor.state.doc.firstChild?.nodeSize ?? 0;
            // A node selection of the image closes the toolbar.
            const inside =
                selection instanceof TextSelection && selection.from > 0 && selection.to < size;
            const bannerSelected = selection instanceof NodeSelection && selection.from === 0;
            expect(inside || bannerSelected).toBe(true);
        },
    );

    it('should add the buttons in one row with their own styles', () => {
        const editor = createView(banner(title, content).join('\n\n'));
        for (let index = 0; index < 3; index++) {
            expect(run(editor, addBannerButton(0))).toBe(true);
        }
        expect(run(editor, addBannerButton(0))).toBe(false);
        expect(markup(editor)).toBe(
            banner(title, content, `${button1} ${button2} ${button3}`).join('\n\n'),
        );
    });

    it('should remove the last button with its space and the row without buttons', () => {
        const editor = createView(banner(title, `${button1} ${button2} ${button3}`).join('\n\n'));
        run(editor, removeBannerButton(0));
        expect(markup(editor)).toBe(banner(title, `${button1} ${button2}`).join('\n\n'));
        run(editor, removeBannerButton(0));
        expect(markup(editor)).toBe(banner(title, button1).join('\n\n'));
        run(editor, removeBannerButton(0));
        expect(markup(editor)).toBe(banner(title).join('\n\n'));
        expect(run(editor, removeBannerButton(0))).toBe(false);
    });
});
