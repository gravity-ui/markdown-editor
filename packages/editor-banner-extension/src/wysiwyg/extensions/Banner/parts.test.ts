// @vitest-environment jsdom
import {ExtensionsManager} from '@gravity-ui/markdown-editor/core';
import {history, undo} from '@gravity-ui/markdown-editor/pm/history.js';
import {EditorState, NodeSelection, TextSelection} from '@gravity-ui/markdown-editor/pm/state.js';
import {EditorView} from '@gravity-ui/markdown-editor/pm/view.js';
import {BaseSchemaSpecs, BoldSpecs} from '@gravity-ui/markdown-editor/specs';
import {afterEach, describe, expect, it} from 'vitest';

import {ButtonSpecs} from '../Button/ButtonSpecs';

import {BannerSpecs} from './BannerSpecs';
import {type RemovedParts, toggleBannerButton, toggleBannerPart} from './commands';
import {type BannerPart, bannerParts} from './parts';

const {markupParser, serializer} = new ExtensionsManager({
    extensions: (builder) =>
        builder.use(BaseSchemaSpecs, {}).use(BoldSpecs).use(ButtonSpecs).use(BannerSpecs),
}).buildDeps();

let view: EditorView;
let removed: RemovedParts;
afterEach(() => view.destroy());

function createView(markup: string) {
    const doc = markupParser.parse(markup);
    view = new EditorView(document.createElement('div'), {
        state: EditorState.create({schema: doc.type.schema, doc, plugins: [history()]}),
    });
    removed = new Map();
}

/** A button is added as the next one and removed from the end, or at `index`. */
function toggle(part: BannerPart | 'button', enabled = true, index?: number) {
    const {buttons} = bannerParts(view.state.doc.child(0));
    const command =
        part === 'button'
            ? toggleBannerButton(0, index ?? (enabled ? buttons : buttons - 1), enabled, removed)
            : toggleBannerPart(0, part, enabled, removed);
    return command(view.state, view.dispatch, view);
}

const markup = () => serializer.serialize(view.state.doc);
const undoLast = () => undo(view.state, view.dispatch);

const banner = (...children: string[]) =>
    [':::banner{height="s" width="m"}', ...children, ':::'].join('\n\n');
const title = '::banner-title[Portal]';
const content = ':::banner-content\n\nAbout **us**\n\n:::';
const button1 = ':button[Button]{view="action" color="blue"}';
const button2 = ':button[Button]{view="normal" color="gray"}';
const button3 = ':button[Button]{view="flat" color="standard"}';
const image = '::banner-image[]()';
const customButton = ':button[Open](/portal){view="flat" color="standard"}';

describe('Banner parts', () => {
    it('should add the title and the description to a new banner in their order', () => {
        createView(':::banner\n:::');
        expect(toggle('content')).toBe(true);
        expect(toggle('title')).toBe(true);
        expect(toggle('title')).toBe(false);
        expect(view.state.doc.textContent).toBe('');
        expect(markup()).toBe(
            banner(
                '::banner-title[Banner title]',
                ':::banner-content\n\nShort text: for example, what this page is about and who it is for\n\n:::',
            ),
        );
    });

    it.each<[BannerPart | 'button', string, string[]]>([
        ['content', 'Hello', [':::banner-content\n\nHello\n\n:::']],
        ['title', 'Hello', ['::banner-title[Hello]']],
        ['title', 'Hello **world**', ['::banner-title[Banner title]', 'Hello **world**']],
        ['button', 'Hello', ['Hello', button1]],
    ])('should keep the text typed into a new banner when adding the %s', (part, text, result) => {
        createView(`:::banner\n${text}\n:::`);
        toggle(part);
        expect(markup()).toBe(banner(...result));
    });

    it('should keep the image last', () => {
        createView(banner(image));
        toggle('title');
        toggle('button');
        toggle('image', false);
        toggle('image');
        expect(markup()).toBe(banner('::banner-title[Banner title]', button1, image));
    });

    it('should leave an empty paragraph after removing every part', () => {
        createView(banner(title, '::banner-title[Second]', content));
        toggle('title', false);
        expect(markup()).toBe(banner(content));
        toggle('content', false);
        const {childCount, firstChild} = view.state.doc.child(0);
        expect([childCount, firstChild?.type.name]).toEqual([1, 'paragraph']);
    });

    it('should bring back a removed part unchanged, also after an undo', () => {
        const source = banner(title, content, '::banner-image[Picture](/picture.png)');
        createView(source);
        toggle('content', false);
        toggle('image', false);
        expect(markup()).toBe(banner(title));
        toggle('image');
        toggle('content');
        undoLast();
        toggle('content');
        expect(markup()).toBe(source);
        toggle('title', false);
        undoLast();
        expect(markup()).toBe(source);
    });

    it('should keep the selection in the banner after removing the description', () => {
        createView(banner(title, content, image));
        view.dispatch(view.state.tr.setSelection(TextSelection.create(view.state.doc, 14)));
        expect(view.state.selection.$from.parent.textContent).not.toBe('');
        toggle('content', false);
        const {selection} = view.state;
        const size = view.state.doc.child(0).nodeSize;
        // A node selection of the image closes the toolbar.
        const inside =
            selection instanceof TextSelection && selection.from > 0 && selection.to < size;
        const bannerSelected = selection instanceof NodeSelection && selection.from === 0;
        expect(inside || bannerSelected).toBe(true);
    });

    it('should add and remove the buttons in one row with their own styles', () => {
        createView(banner(title));
        for (let index = 0; index < 3; index++) expect(toggle('button')).toBe(true);
        expect(toggle('button')).toBe(false);
        // An empty label shows and saves the placeholder of the button.
        expect(view.state.doc.firstChild?.lastChild?.firstChild?.attrs.label).toBe('');
        expect(markup()).toBe(banner(title, `${button1} ${button2} ${button3}`));
        toggle('button', false);
        expect(markup()).toBe(banner(title, `${button1} ${button2}`));
        toggle('button', false);
        toggle('button', false);
        expect(markup()).toBe(banner(title));
        expect(toggle('button', false)).toBe(false);
    });

    it('should remove any button and bring back only the last one', () => {
        const source = banner(title, `${button1} ${button2} ${customButton}`);
        createView(source);
        expect(toggle('button', true, 0)).toBe(false);
        toggle('button', false);
        toggle('button');
        expect(markup()).toBe(source);
        // A button turned off out of order moves the next ones up, and the switch adds a new one.
        toggle('button', false, 0);
        expect(markup()).toBe(banner(title, `${button2} ${customButton}`));
        toggle('button');
        expect(markup()).toBe(banner(title, `${button2} ${customButton} ${button3}`));
    });

    it('should bring back a removed button with its label, link and style', () => {
        const source = banner(title, `${button1} ${customButton}`);
        createView(source);
        toggle('button', false);
        expect(markup()).toBe(banner(title, button1));
        toggle('button');
        expect(markup()).toBe(source);
    });
});
