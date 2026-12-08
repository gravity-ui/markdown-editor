// @vitest-environment jsdom
import {GapCursorSelection} from '@gravity-ui/markdown-editor';
import {EditorState as MarkupEditorState} from '@gravity-ui/markdown-editor/cm/state.js';
import {type ExtensionAuto, ExtensionsManager} from '@gravity-ui/markdown-editor/core';
import {
    BaseKeymap,
    Clipboard,
    type ClipboardOptions,
    History,
    HorizontalRule,
    ReactRenderStorage,
    ReactRendererExtension,
    Selection as SelectionExtension,
    findFakeParaPosForTextSelection,
    isGapCursorSelection,
} from '@gravity-ui/markdown-editor/extensions';
import {FoldingHeading} from '@gravity-ui/markdown-editor/extensions/additional/FoldingHeading/index.js';
import {baseKeymap, lift} from '@gravity-ui/markdown-editor/pm/commands.js';
import {history, redo, undo} from '@gravity-ui/markdown-editor/pm/history.js';
import {DOMParser, DOMSerializer} from '@gravity-ui/markdown-editor/pm/model.js';
import {
    AllSelection,
    type Command,
    EditorState,
    NodeSelection,
    TextSelection,
} from '@gravity-ui/markdown-editor/pm/state.js';
import {builders} from '@gravity-ui/markdown-editor/pm/test-builder.js';
import {DecorationSet, EditorView} from '@gravity-ui/markdown-editor/pm/view.js';
import {
    BaseNode,
    BaseSchemaSpecs,
    BlockquoteSpecs,
    BoldSpecs,
    CheckboxSpecs,
    CodeBlockSpecs,
    CodeSpecs,
    ColorSpecs,
    HeadingSpecs,
    ImageSpecs,
    ItalicSpecs,
    LinkSpecs,
    ListsSpecs,
    MarkSpecs,
    MonospaceSpecs,
    StrikeSpecs,
    SubscriptSpecs,
    SuperscriptSpecs,
    UnderlineSpecs,
    YfmCutSpecs,
    YfmHeadingAttr,
    YfmHeadingSpecs,
    YfmNoteSpecs,
    boldMarkName,
    imageNodeName,
} from '@gravity-ui/markdown-editor/specs';
import {
    type BannerDimensions,
    bannerBackgroundDefaults,
    bannerContentTokenName,
    bannerDefaults,
    bannerImageTokenName,
    bannerLayoutDefaults,
    bannerTitleTokenName,
} from '@gravity-ui/markdown-plugin-banner';
import {afterEach, describe, expect, it, vi} from 'vitest';

import {insertBanner as insertBannerMarkup} from '../../../markup/commands/insertBanner';
import {nodeUploadPlugin, uploadNodeFile} from '../../plugins/NodeUploadPlugin';
import {Button} from '../Button';
import {ButtonSpecs} from '../Button/ButtonSpecs';

import {BannerSpecs, bannerNodeName} from './BannerSpecs';
import {
    bannerBackgroundSources,
    bannerImageSources,
    createBannerSession,
    insertBanner,
    removeBanner,
    setBannerBackground,
    setBannerDimension,
    setBannerImage,
    setBannerLayout,
    toggleBannerButton,
    toggleBannerPart,
} from './commands';
import {bannerParts} from './parts';
import {bannerImageWindow} from './plugins/BannerImageWindowPlugin';
import {bannerSessionOf} from './plugins/BannerTooltipPlugin/utils';

import {Banner} from '.';

const {schema, markupParser, serializer} = new ExtensionsManager({
    extensions: (builder) =>
        builder
            .use(BaseSchemaSpecs, {})
            .use(BoldSpecs)
            .use(LinkSpecs)
            .use(BlockquoteSpecs)
            .use(ListsSpecs)
            .use(CodeBlockSpecs, {})
            .use(HeadingSpecs, {})
            .use(BannerSpecs)
            .use(ButtonSpecs),
}).buildDeps();

let view: EditorView | undefined;
afterEach(() => {
    view?.destroy();
    view = undefined;
});

function createView(markup = ':::banner\n:::') {
    const doc = markupParser.parse(markup);
    view = new EditorView(document.createElement('div'), {
        state: EditorState.create({schema, doc, plugins: [history(), nodeUploadPlugin()]}),
    });
    return view;
}

const inBanner = (markup: string) => `:::banner{height="s" width="m"}\n\n${markup}\n\n:::`;

function run(editor: EditorView, command: Command) {
    return command(editor.state, editor.dispatch, editor);
}

function dimensions(editor: EditorView) {
    const {height, width} = editor.state.doc.firstChild?.attrs ?? {};
    return {height, width};
}

function createNodeView(markup: string, extension: ExtensionAuto = () => {}) {
    const deps = new ExtensionsManager({
        extensions: (builder) =>
            builder
                .use(BaseSchemaSpecs, {})
                .use(ReactRendererExtension, new ReactRenderStorage())
                .use(Banner)
                .use(extension)
                .use(BaseKeymap),
    }).build();
    view = new EditorView(document.createElement('div'), {
        state: EditorState.create({
            schema: deps.schema,
            doc: deps.markupParser.parse(markup),
            plugins: deps.plugins,
        }),
        nodeViews: deps.nodeViews,
    });
    return view;
}

/** Returns whether the editor handled the paste. */
function pasteData(editor: EditorView, data: Record<string, string>, files: File[] = []) {
    const clipboardData = {
        getData: (type: string) => data[type] ?? '',
        types: Object.keys(data),
        files,
    };
    const event = Object.assign(new Event('paste', {bubbles: true, cancelable: true}), {
        clipboardData,
    });
    editor.dom.dispatchEvent(event);
    return event.defaultPrevented;
}

function typeText(editor: EditorView, typed: string) {
    for (const text of typed) {
        const {from, to} = editor.state.selection;
        if (!editor.someProp('handleTextInput', (handle) => handle(editor, from, to, text))) {
            editor.dispatch(editor.state.tr.insertText(text, from, to));
        }
    }
}

/** Returns whether the editor handled the key. */
function pressKey(editor: EditorView, init: KeyboardEventInit) {
    const event = new KeyboardEvent('keydown', {...init, bubbles: true, cancelable: true});
    editor.dom.dispatchEvent(event);
    return event.defaultPrevented;
}

describe('Banner extension', () => {
    it('should order the parts of a banner pasted from older HTML', () => {
        const editor = createNodeView('');
        const html = `
            <div class="g-md-banner-plugin">
                <div class="g-md-banner-plugin__image">
                    <img class="g-md-banner-image-plugin" src="/picture.png" alt="Picture">
                </div>
                <h2 class="g-md-banner-title-plugin">Title</h2>
                <div class="g-md-banner-content-plugin"><p>Description</p></div>
            </div>
        `;
        editor.pasteHTML(html, new Event('paste') as ClipboardEvent);

        expect(editor.state.doc.firstChild?.toString()).toBe(
            `banner(${bannerTitleTokenName}("Title"), ${bannerContentTokenName}(paragraph("Description")), ${bannerImageTokenName})`,
        );
    });

    it.each<BannerDimensions>([
        {height: 's', width: 'm'},
        {height: 'm', width: 's'},
        {height: 'l', width: 'full'},
    ])('should round trip %j', ({height, width}) => {
        const source = `:::banner{height="${height}" width="${width}"}\n\n:::`;
        const doc = markupParser.parse(source);
        expect(doc.firstChild?.attrs).toEqual({
            height,
            width,
            ...bannerLayoutDefaults,
            ...bannerBackgroundDefaults,
        });
        expect(serializer.serialize(doc)).toBe(source);
        const container = document.createElement('div');
        container.append(DOMSerializer.fromSchema(schema).serializeFragment(doc.content));
        expect(DOMParser.fromSchema(schema).parse(container).toJSON()).toEqual(doc.toJSON());
    });

    it('should parse and serialize the document tree', () => {
        const {doc, p, b, banner} = builders<'doc' | 'p' | 'banner', 'b'>(schema, {
            doc: {nodeType: BaseNode.Doc},
            p: {nodeType: BaseNode.Paragraph},
            b: {markType: boldMarkName},
            banner: {nodeType: bannerNodeName, height: 'm', width: 's'},
        });
        const markup = ':::banner{height="m" width="s"}\n\nKeep **text**\n\n:::\n\nAfter';
        const expected = doc(banner(p('Keep ', b('text'))), p('After'));
        expect(markupParser.parse(markup).toJSON()).toEqual(expected.toJSON());
        expect(serializer.serialize(expected)).toBe(markup);
    });

    it('should preserve all banner directives after a visual edit', () => {
        const markup = [
            ':::banner{height="s" width="m"}',
            '::banner-title[Portal]{size="1" color="blue"}',
            ':::banner-content\n\nFirst **paragraph**\n\nSecond paragraph\n\n:::',
            '::banner-image[Team](/team.png "Our team")',
            ':::',
        ].join('\n\n');
        const editor = createView(markup);
        // The title text follows the banner and the title opening tokens.
        editor.dispatch(editor.state.tr.insertText(' [A]', 2 + 'Portal'.length));
        const edited = serializer.serialize(editor.state.doc);
        expect(edited).toBe(markup.replace('Portal', 'Portal \\[A\\]'));
        expect(markupParser.parse(edited).eq(editor.state.doc)).toBe(true);

        const container = document.createElement('div');
        container.append(
            DOMSerializer.fromSchema(schema).serializeFragment(editor.state.doc.content),
        );
        expect(container.querySelector('h1.g-md-banner-title-plugin')?.textContent).toBe(
            'Portal [A]',
        );
        expect(DOMParser.fromSchema(schema).parse(container).eq(editor.state.doc)).toBe(true);
    });

    it.each([
        ['Enter', 4, 4],
        ['Delete', 7, 10],
        ['Backspace', 10, 7],
    ] as const)('should keep the title and description when pressing %s', (key, cursor, next) => {
        const editor = createNodeView(
            ':::banner\n::banner-title[Title]\n:::banner-content\nDescription\n:::\n:::',
        );
        const {doc, tr} = editor.state;
        editor.dispatch(tr.setSelection(TextSelection.create(doc, cursor)));
        editor.dom.dispatchEvent(
            new KeyboardEvent('keydown', {key, bubbles: true, cancelable: true}),
        );
        expect(editor.state.doc.eq(doc)).toBe(true);
        expect(editor.state.selection.head).toBe(next);
    });

    it.each([
        [
            'Delete at the end of a banner',
            ':::banner\n::banner-title[Title]\n:::banner-content\nDescription\n:::\n:::\n\n:::banner\n::banner-title[Second]\n:::',
            21,
            {key: 'Delete'},
            26,
        ],
        [
            'Backspace after a banner',
            ':::banner\n::banner-title[Title]\n:::\n\nAfter',
            10,
            {key: 'Backspace'},
            7,
        ],
        [
            'Ctrl-Backspace at the start of the description',
            ':::banner\n::banner-title[Title]\n:::banner-content\nDescription\n:::\n:::',
            10,
            {key: 'Backspace', ctrlKey: true},
            7,
        ],
        [
            'Alt-Delete at the end of the title',
            ':::banner\n::banner-title[Title]\n:::banner-content\nDescription\n:::\n:::',
            7,
            {key: 'Delete', altKey: true},
            10,
        ],
    ] as const)('should only move the cursor on %s', (_name, markup, cursor, init, next) => {
        const editor = createNodeView(markup);
        const {doc, tr} = editor.state;
        editor.dispatch(tr.setSelection(TextSelection.create(doc, cursor)));
        expect(pressKey(editor, init)).toBe(true);
        expect(editor.state.doc.eq(doc)).toBe(true);
        expect(editor.state.selection.head).toBe(next);
    });

    it.each([
        ['after a paragraph', false, 7],
        ['in an empty line', true, 9],
    ])(
        'should select the banner on Delete %s and remove it on the next Delete',
        (_name, emptyLine, cursor) => {
            const editor = createNodeView(
                'Before\n\n:::banner\n::banner-title[Title]\n:::\n\nAfter',
            );
            const {paragraph} = editor.state.schema.nodes;
            if (emptyLine) editor.dispatch(editor.state.tr.insert(8, paragraph.create()));
            editor.dispatch(
                editor.state.tr.setSelection(TextSelection.create(editor.state.doc, cursor)),
            );
            const press = () => pressKey(editor, {key: 'Delete'});
            press();
            expect(editor.state.doc.toString()).toBe(
                'doc(paragraph("Before"), banner(g_md_banner_title("Title")), paragraph("After"))',
            );
            expect(editor.state.selection).toMatchObject({
                from: 8,
                node: {type: {name: bannerNodeName}},
            });
            press();
            expect(editor.state.doc.toString()).toBe(
                'doc(paragraph("Before"), paragraph("After"))',
            );
            expect(editor.state.selection.head).toBe(9);
        },
    );

    const titleBanner = ':::banner\n::banner-title[Title]\n:::\n\nAfter';
    const twoPartBanner =
        ':::banner\n::banner-title[Title]\n:::banner-content\nDescription\n:::\n:::\n\nAfter';

    it.each([
        ['Backspace', {key: 'Backspace'}],
        ['Delete', {key: 'Delete'}],
        ['Ctrl-Backspace', {key: 'Backspace', ctrlKey: true}],
    ])('should remove the banner with all its text selected on %s', (_name, init) => {
        const editor = createNodeView(twoPartBanner);
        const {doc} = editor.state;
        // The core tooltip turns a selected banner into this selection.
        const all = TextSelection.between(doc.resolve(1), doc.resolve(doc.child(0).nodeSize - 1));
        editor.dispatch(editor.state.tr.setSelection(all));
        pressKey(editor, init);
        expect(editor.state.doc.toString()).toBe('doc(paragraph("After"))');
        expect(editor.state.selection.head).toBe(1);
    });

    it.each([
        ['keep the banner with a part of its text selected', twoPartBanner, 20, false],
        ['keep the banner with the text of its only part selected', titleBanner, 7, false],
        ['remove the banner selected before the text of its only part', titleBanner, 7, true],
    ])('should %s', (_name, markup, to, selectBanner) => {
        const editor = createNodeView(markup);
        const {doc} = editor.state;
        if (selectBanner) {
            editor.dispatch(editor.state.tr.setSelection(NodeSelection.create(doc, 0)));
        }
        editor.dispatch(editor.state.tr.setSelection(TextSelection.create(doc, 2, to)));
        pressKey(editor, {key: 'Delete'});
        expect(editor.state.doc.firstChild?.type.name === bannerNodeName).toBe(!selectBanner);
    });

    it.each([
        ['the first part', ':::banner\n:::banner-content\nDescription\n:::\n:::', 3, 0],
        [
            'the second part',
            ':::banner\n::banner-title[Title]\n:::banner-content\nDescription\n:::\n:::',
            10,
            null,
        ],
    ])(
        'should put the gap cursor of an arrow key outside the banner from %s',
        (_name, markup, cursor, gap) => {
            const editor = createNodeView(markup);
            const selection = TextSelection.create(editor.state.doc, cursor);
            expect(findFakeParaPosForTextSelection(selection, 'before')?.pos ?? null).toBe(gap);
        },
    );

    it.each([
        ['Ctrl-ArrowLeft at the start of the first banner', '', 2, {key: 'ArrowLeft'}, 0],
        ['Ctrl-ArrowUp at the start of the first banner', '', 2, {key: 'ArrowUp'}, 0],
        ['Ctrl-ArrowRight at the end of the last banner', '', 14, {key: 'ArrowRight'}, 17],
        ['Ctrl-ArrowLeft after a paragraph', 'Before\n\n', 10, {key: 'ArrowLeft'}, null],
    ])('should leave the banner on %s', (_name, before, cursor, init, gap) => {
        const editor = createNodeView(
            `${before}:::banner\n::banner-title[Title]\n:::banner-content\nText\n:::\n:::`,
        );
        editor.dispatch(
            editor.state.tr.setSelection(TextSelection.create(editor.state.doc, cursor)),
        );
        expect(pressKey(editor, {...init, ctrlKey: true})).toBe(gap !== null);
        const {selection} = editor.state;
        expect(isGapCursorSelection(selection) ? selection.pos : null).toBe(gap);
    });

    const imageBanner = (src: string) =>
        `:::banner\n::banner-title[Title]\n::banner-image{src="${src}"}\n:::\n\nAfter`;

    it.each(['/a.png', ''])('should select the banner image %j on Delete before it', (src) => {
        const editor = createNodeView(imageBanner(src));
        editor.dispatch(editor.state.tr.setSelection(TextSelection.create(editor.state.doc, 7)));
        expect(pressKey(editor, {key: 'Delete'})).toBe(true);
        const {selection} = editor.state;
        expect(selection instanceof NodeSelection && selection.node.type.name).toBe(
            bannerImageTokenName,
        );
    });

    it.each([
        ['Backspace', false],
        ['Delete', false],
        ['Backspace', true],
    ])('should remove the picture, then the selected banner image on %s', (key, ctrlKey) => {
        const editor = createNodeView(imageBanner('/a.png'));
        const session = bannerSessionOf(editor.nodeDOM(0) as HTMLElement);
        run(editor, toggleBannerPart(0, 'image', false, session));
        run(editor, toggleBannerPart(0, 'image', true, session));
        editor.dispatch(editor.state.tr.setSelection(NodeSelection.create(editor.state.doc, 8)));
        expect(pressKey(editor, {key, ctrlKey})).toBe(true);
        const {selection} = editor.state;
        expect(selection instanceof NodeSelection && selection.node.attrs.src).toBeNull();
        expect(selection.from).toBe(8);
        pressKey(editor, {key, ctrlKey});
        expect(editor.state.doc.toString()).toBe(
            'doc(banner(g_md_banner_title("Title")), paragraph("After"))',
        );
        run(editor, toggleBannerPart(0, 'image', true, session));
        expect(editor.state.doc.nodeAt(8)?.attrs.src).toBeNull();
    });

    it.each([
        ['ArrowRight', '\n\nAfter', 11],
        ['ArrowDown', '', 10],
        ['ArrowLeft', '', 7],
    ])('should leave a selected banner image on %s', (key, after, pos) => {
        const editor = createNodeView(imageBanner('/a.png').replace('\n\nAfter', after));
        editor.dispatch(editor.state.tr.setSelection(NodeSelection.create(editor.state.doc, 8)));
        expect(pressKey(editor, {key})).toBe(true);
        expect(editor.state.selection.head).toBe(pos);
        expect(isGapCursorSelection(editor.state.selection)).toBe(key === 'ArrowDown');
    });

    it('should remove the buttons one by one, then their row, on Ctrl-Backspace', () => {
        const editor = createNodeView(
            ':::banner\n::banner-title[Title]\n:::banner-content\nDescription\n:::\n:button[A]{view="action" color="blue"} :button[B]{view="normal" color="gray"}\n:::',
            Button,
        );
        editor.dispatch(editor.state.tr.setSelection(TextSelection.create(editor.state.doc, 27)));
        for (let press = 0; press < 5; press++) {
            expect(pressKey(editor, {key: 'Backspace', ctrlKey: true})).toBe(true);
        }
        // The text of a button is its label.
        expect(editor.state.doc.textContent).toBe('TitleDescription');
        expect(editor.state.selection.head).toBe(21);
    });

    it('should remove an empty line after a banner on Backspace', () => {
        const editor = createNodeView(':::banner\n::banner-title[Title]\n:::');
        const {paragraph} = editor.state.schema.nodes;
        editor.dispatch(editor.state.tr.insert(9, paragraph.create()));
        editor.dispatch(editor.state.tr.setSelection(TextSelection.create(editor.state.doc, 10)));
        pressKey(editor, {key: 'Backspace'});
        expect(editor.state.doc.childCount).toBe(1);
        expect(editor.state.selection.head).toBe(7);
    });

    it.each([
        ['an empty title', 'Before\n\n:::banner\n::banner-title[]\n:::', 10],
        [
            'a title',
            'Before\n\n:::banner\n::banner-title[Title]\n:::banner-content\nDescription\n:::\n::banner-image{src="/a.png"}\n:::',
            10,
        ],
        [
            'a description',
            'Before\n\n:::banner\n:::banner-content\nDescription\n\nMore\n:::\n:::',
            11,
        ],
    ])('should remove the banner on Backspace at the start of %s', (_name, markup, cursor) => {
        const editor = createNodeView(markup);
        const {doc, tr} = editor.state;
        editor.dispatch(tr.setSelection(TextSelection.create(doc, cursor)));
        expect(pressKey(editor, {key: 'Backspace'})).toBe(true);
        expect(editor.state.doc.toString()).toBe('doc(paragraph("Before"), paragraph)');
        expect(editor.state.selection.head).toBe(9);
    });

    it.each([
        ['the only banner', ':::banner\n::banner-title[Title]\n:::', 'doc(paragraph)'],
        [
            'a banner before another one',
            ':::banner\n::banner-title[Title]\n:::\n\n:::banner\n::banner-title[Second]\n:::',
            'doc(paragraph, banner(g_md_banner_title("Second")))',
        ],
    ])('should leave the cursor in place of %s removed by Backspace', (_name, markup, result) => {
        const editor = createNodeView(markup);
        editor.dispatch(editor.state.tr.setSelection(TextSelection.create(editor.state.doc, 2)));
        pressKey(editor, {key: 'Backspace'});
        expect(editor.state.doc.toString()).toBe(result);
        expect(editor.state.selection.head).toBe(1);
    });

    it('should allow typing into an empty description', () => {
        const editor = createView(':::banner\n:::banner-content\n:::\n:::');
        const {doc, tr} = editor.state;
        const cursor = TextSelection.atStart(doc);
        expect(cursor.$from.parent.type.name).toBe(BaseNode.Paragraph);
        editor.dispatch(tr.setSelection(cursor).insertText('Description'));
        expect(editor.state.doc.firstChild?.firstChild?.textContent).toBe('Description');
    });

    it('should preserve image attribute line breaks in a single directive line', () => {
        const source =
            '::banner-image{src="/team.png" alt="First&#10;second" title="First&#13;&#10;second"}';
        const doc = markupParser.parse(inBanner(source));
        expect(doc.firstChild?.firstChild?.attrs.alt).toBe('First\nsecond');
        expect(doc.firstChild?.firstChild?.attrs.title).toBe('First\r\nsecond');
        const saved = serializer.serialize(doc);
        expect(saved).toBe(
            inBanner('::banner-image[First&#10;second](/team.png "First&#13;&#10;second")'),
        );
        expect(markupParser.parse(saved).eq(doc)).toBe(true);
    });

    it.each([
        [
            '::banner-image{src="./.files/team.jpg" alt="Team" title="Project team"}',
            '::banner-image[Team](./.files/team.jpg "Project team")',
        ],
        ['::banner-image{src="/team.jpg"}', '::banner-image[](/team.jpg)'],
        ['::banner-image', '::banner-image[]()'],
        [
            String.raw`::banner-image{src="/a(1).png" alt="A [B] &amp;amp;" title="Say \"hi\""}`,
            String.raw`::banner-image[A \[B\] &amp;amp;](</a(1).png> "Say \"hi\"")`,
        ],
        ['::banner-image{src="/a&amp;amp;.png"}', '::banner-image[](/a&amp;amp;.png)'],
    ])('should save %s with Markdown image syntax', (source, expected) => {
        const doc = markupParser.parse(inBanner(source));
        const saved = serializer.serialize(doc);
        expect(saved).toBe(inBanner(expected));
        expect(markupParser.parse(saved).eq(doc)).toBe(true);
    });

    it('should save the placeholders of an empty title and description', () => {
        const banner = (...parts: string[]) =>
            [':::banner{height="s" width="m"}', ...parts, '::banner-image[]()', ':::'].join('\n\n');
        const doc = markupParser.parse(banner('::banner-title[]', ':::banner-content\n\n:::'));
        expect(doc.textContent).toBe('');
        expect(serializer.serialize(doc)).toBe(
            banner(
                '::banner-title[Banner title]',
                ':::banner-content\n\nShort text: for example, what this page is about and who it is for\n\n:::',
            ),
        );
    });

    it.each(['[A] <tag> &amp;', 'A\\B [C]\\', String.raw`\[escaped\]`])(
        'should preserve edited title text %j across mode changes',
        (text) => {
            const editor = createView(':::banner\n\n::banner-title[Title]\n\n:::');
            editor.dispatch(editor.state.tr.insertText(text, 2, 7));
            const reparsed = markupParser.parse(serializer.serialize(editor.state.doc));
            expect(reparsed.eq(editor.state.doc)).toBe(true);
            expect(reparsed.textContent).toBe(text);
        },
    );

    it.each([
        String.raw`::banner-image{src="/team.png?a=1&b=2" alt="A &amp; B \\\"team\\\"" title="[Team]"}`,
    ])('should preserve image attributes in %j', (part) => {
        const doc = markupParser.parse(`:::banner\n\n${part}\n\n:::`);
        expect(doc.firstChild?.firstChild?.type.name).toBe(
            part.startsWith('::banner-image') ? bannerImageTokenName : bannerContentTokenName,
        );
        expect(markupParser.parse(serializer.serialize(doc)).eq(doc)).toBe(true);
    });

    it('should preserve alignment through Markdown, keep the image off while centered and undo each change separately', () => {
        const image = '::banner-image[](/a.png)';
        const editor = createView(`:::banner\n\nText\n\n${image}\n\n:::`);
        const session = createBannerSession();
        const initial = editor.state.doc;
        run(editor, setBannerLayout(0, 'halign', 'center', session));
        const centered = editor.state.doc;
        expect(serializer.serialize(centered)).not.toContain(image);
        run(editor, setBannerLayout(0, 'halign', 'end', session));
        const horizontal = editor.state.doc;
        run(editor, setBannerLayout(0, 'valign', 'bottom', session));
        const aligned = editor.state.doc;
        const markup = serializer.serialize(aligned);
        expect(markup).toContain('halign="end" valign="bottom"');
        expect(markup).toContain(image);
        expect(markupParser.parse(markup).eq(aligned)).toBe(true);
        for (const doc of [horizontal, centered, initial]) {
            run(editor, undo);
            expect(editor.state.doc.eq(doc)).toBe(true);
        }
        for (const doc of [centered, horizontal, aligned]) {
            run(editor, redo);
            expect(editor.state.doc.eq(doc)).toBe(true);
        }
    });

    it('should use the same defaults in the schema and parser', () => {
        const defaults = {...bannerDefaults, ...bannerLayoutDefaults, ...bannerBackgroundDefaults};
        expect(schema.nodes.banner.create().attrs).toEqual(defaults);
        expect(markupParser.parse(':::banner\n:::').firstChild?.attrs).toEqual(defaults);
    });

    it('should preserve query delimiters in background image markup', () => {
        const source =
            ':::banner{height="s" width="m" bg-image="https://cdn.example.com/a.png?w=1200&q=80"}\n\n:::';
        expect(serializer.serialize(markupParser.parse(source))).toBe(source);
    });

    it('should insert the same banner in both editor modes', () => {
        const state = MarkupEditorState.create();
        let markup = '';
        insertBannerMarkup({
            state,
            dispatch: (tr) => {
                markup = tr.state.doc.toString();
            },
        });
        const editor = createView('');
        editor.dispatch(editor.state.tr.setSelection(TextSelection.create(editor.state.doc, 1)));
        run(editor, insertBanner);
        expect(serializer.serialize(markupParser.parse(markup))).toBe(
            serializer.serialize(editor.state.doc),
        );
    });

    it('should skip an unsupported attribute and use the default for an unsupported value', () => {
        expect(
            serializer.serialize(markupParser.parse(':::banner{height="xl" color="red"}\n:::')),
        ).toBe(':::banner{height="s" width="m"}\n\n:::');
    });

    it.each([
        ':::banner\nText **with formatting**\n:::',
        ':::banner\nText!\n[link](url)\n\n:::',
        '> :::banner\n> Text\n> :::',
        '- :::banner\n  Text\n  :::',
    ])('should round trip child blocks in %j', (markup) => {
        const doc = markupParser.parse(markup);
        expect(markupParser.parse(serializer.serialize(doc)).toJSON()).toEqual(doc.toJSON());
    });

    it.each([
        [':::banner\n- a\n- b\n:::', 'bullet_list'],
        [':::banner\n1. a\n2. b\n:::', 'ordered_list'],
        [':::banner\n> a\n:::', 'blockquote'],
    ])(
        'should move a child block that the banner does not accept after it in %j',
        (markup, type) => {
            const doc = markupParser.parse(`${markup}\n\nAfter`);
            expect(doc.childCount).toBe(3);
            expect(doc.child(0).toString()).toBe('banner(paragraph)');
            expect(doc.child(1).type.name).toBe(type);
            expect(doc.child(2).textContent).toBe('After');
        },
    );

    it('should put the image last in the document and in the markup', () => {
        const parts = [
            '::banner-title[Title]',
            ':::banner-content\n\nDescription\n\n:::',
            'Buttons',
            '::banner-image[Team](/team.png)',
        ];
        const doc = markupParser.parse(inBanner([...parts].reverse().join('\n\n')));
        const children: string[] = [];
        doc.firstChild?.forEach((child) => children.push(child.type.name));
        expect(children).toEqual([
            bannerTitleTokenName,
            bannerContentTokenName,
            BaseNode.Paragraph,
            bannerImageTokenName,
        ]);
        expect(serializer.serialize(doc)).toBe(inBanner(parts.join('\n\n')));
    });

    it('should drop the blocks of a banner other than its parts', () => {
        const doc = markupParser.parse(
            inBanner('# Heading\n\n- item\n\n> quote\n\n```\ncode\n```\n\nText'),
        );
        expect(doc.firstChild?.childCount).toBe(1);
        expect(doc.firstChild?.textContent).toBe('Text');
    });

    it.each([
        ['no parts', () => []],
        ['a heading', () => schema.nodes.heading.create(null, schema.text('A'))],
        [
            'parts out of order',
            () => [schema.nodes.paragraph.create(), schema.nodes[bannerTitleTokenName].create()],
        ],
        [
            'two titles',
            () => [
                schema.nodes[bannerTitleTokenName].create(),
                schema.nodes[bannerTitleTokenName].create(),
            ],
        ],
        [
            'an image before the title',
            () => [
                schema.nodes[bannerImageTokenName].create(),
                schema.nodes[bannerTitleTokenName].create(),
            ],
        ],
        [
            'two images',
            () => [
                schema.nodes[bannerImageTokenName].create(),
                schema.nodes[bannerImageTokenName].create(),
            ],
        ],
    ])('should reject %s in the banner schema', (_, content) => {
        expect(() => schema.nodes.banner.createChecked(null, content())).toThrow(RangeError);
    });

    it.each<[string, string, string, 'start' | 'end', Command[]]>([
        [
            'Delete before the banner',
            `Before\n\n${inBanner('::banner-title[Title]\n\nText')}`,
            'Before',
            'end',
            [baseKeymap.Delete],
        ],
        [
            'Backspace after the banner',
            `${inBanner('Text')}\n\nAfter`,
            'After',
            'start',
            [baseKeymap.Backspace],
        ],
        [
            'Backspace at the start of the banner',
            inBanner('Text'),
            'Text',
            'start',
            [baseKeymap.Backspace],
        ],
        [
            'Enter in an empty banner paragraph',
            inBanner('A\n\nB'),
            'A',
            'end',
            [baseKeymap.Enter, baseKeymap.Enter],
        ],
        ['lift in a banner paragraph', inBanner('Text'), 'Text', 'start', [lift]],
    ])('should keep the banner whole on %s', (_, markup, text, side, commands) => {
        const editor = createView(markup);
        const bannerTexts = () => {
            const texts: string[] = [];
            editor.state.doc.forEach((node) => {
                if (node.type.name === bannerNodeName) texts.push(node.textContent);
            });
            return texts;
        };
        let pos = 0;
        editor.state.doc.descendants((node, nodePos) => {
            if (node.text === text) pos = side === 'start' ? nodePos : nodePos + node.nodeSize;
        });
        const before = bannerTexts();
        editor.dispatch(editor.state.tr.setSelection(TextSelection.create(editor.state.doc, pos)));
        commands.forEach((command) => run(editor, command));
        expect(bannerTexts()).toEqual(before);
    });

    it.each([
        '[x] Done',
        '{% note info %}\n\nNote\n\n{% endnote %}',
        '{% cut "Cut" %}\n\nText\n\n{% endcut %}',
    ])('should move %j after the banner and keep the banner', (block) => {
        const {markupParser: parser} = new ExtensionsManager({
            extensions: (builder) =>
                builder
                    .use(BaseSchemaSpecs, {})
                    .use(CheckboxSpecs, {})
                    .use(YfmNoteSpecs, {})
                    .use(YfmCutSpecs, {})
                    .use(BannerSpecs),
        }).buildDeps();
        const doc = parser.parse(`${inBanner(`::banner-title[Title]\n\n${block}`)}\n\nAfter`);
        expect(doc.childCount).toBe(3);
        expect(doc.child(0).toString()).toBe(`banner(${bannerTitleTokenName}("Title"))`);
        expect(doc.child(1).type.name).not.toBe(BaseNode.Paragraph);
        expect(doc.child(2).textContent).toBe('After');
    });

    it('should preserve child blocks when changing dimensions', () => {
        const editor = createView(':::banner\nKeep **text**\n:::');
        const content = editor.state.doc.child(0).content;
        expect(run(editor, setBannerDimension(0, 'height', 'l'))).toBe(true);
        expect(editor.state.doc.child(0).content.eq(content)).toBe(true);
        const container = document.createElement('div');
        container.append(
            DOMSerializer.fromSchema(schema).serializeFragment(editor.state.doc.content),
        );
        expect(DOMParser.fromSchema(schema).parse(container).eq(editor.state.doc)).toBe(true);
    });

    it.each(['\n', '<br>'])('should preserve an empty HTML banner containing %j', (content) => {
        const container = document.createElement('div');
        container.innerHTML =
            '<div class="g-md-banner-plugin" data-height="l" data-width="full">' +
            content +
            '</div>';
        const doc = DOMParser.fromSchema(schema).parse(container);
        expect(doc.firstChild?.type.name).toBe('banner');
        expect(doc.firstChild?.attrs).toEqual({
            height: 'l',
            width: 'full',
            ...bannerLayoutDefaults,
            ...bannerBackgroundDefaults,
        });
    });

    it('should remove a banner', () => {
        const editor = createView(':::banner{height="m" width="s"}\n:::\n\nAfter');
        expect(run(editor, removeBanner(1))).toBe(false);
        expect(run(editor, removeBanner(0))).toBe(true);
        expect(serializer.serialize(editor.state.doc)).toBe('After');
    });

    it('should update dimensions independently and undo each change', () => {
        const editor = createView();
        expect(run(editor, setBannerDimension(0, 'height', 'l'))).toBe(true);
        expect(run(editor, setBannerDimension(0, 'width', 'full'))).toBe(true);
        expect(dimensions(editor)).toEqual({height: 'l', width: 'full'});
        expect(undo(editor.state, editor.dispatch)).toBe(true);
        expect(dimensions(editor)).toEqual({height: 'l', width: 'm'});
        expect(undo(editor.state, editor.dispatch)).toBe(true);
        expect(dimensions(editor)).toEqual({height: 's', width: 'm'});
        expect(redo(editor.state, editor.dispatch)).toBe(true);
        expect(dimensions(editor)).toEqual({height: 'l', width: 'm'});
    });

    it('should skip dispatch when the dimension is unchanged', () => {
        const editor = createView();
        const state = editor.state;
        expect(run(editor, setBannerDimension(0, 'height', bannerDefaults.height))).toBe(true);
        expect(editor.state).toBe(state);
    });

    it('should skip dispatch when the background is reset to its current value', () => {
        const editor = createView();
        const state = editor.state;
        expect(run(editor, setBannerBackground(0, bannerBackgroundDefaults))).toBe(true);
        expect(editor.state).toBe(state);
    });

    it('should cancel an upload without splitting undo history when the background is unchanged', async () => {
        const editor = createView(':::banner\n::banner-title[]\n:::');
        const file = new File(['image'], 'image.png', {type: 'image/png'});
        const {promise, resolve} = Promise.withResolvers<string>();
        const upload = uploadNodeFile(
            editor,
            0,
            file,
            () => promise,
            (pos, image) => setBannerBackground(pos, {'bg-image': image}),
        );
        editor.dispatch(editor.state.tr.insertText('a', 2));
        expect(run(editor, setBannerBackground(0, bannerBackgroundDefaults))).toBe(true);
        resolve('https://cdn.example.com/image.png');
        expect(await upload).toBe(false);
        expect(editor.state.doc.firstChild?.attrs['bg-image']).toBeNull();

        editor.dispatch(editor.state.tr.insertText('b', 3));
        expect(editor.state.doc.textContent).toBe('ab');
        expect(run(editor, undo)).toBe(true);
        expect(editor.state.doc.textContent).toBe('');
    });

    it('should drop an upload when undo changes the background', async () => {
        const editor = createView();
        expect(run(editor, setBannerBackground(0, {'bg-image': 'https://example.com/a.png'}))).toBe(
            true,
        );
        const {promise, resolve} = Promise.withResolvers<string>();
        const upload = uploadNodeFile(
            editor,
            0,
            new File(['image'], 'b.png', {type: 'image/png'}),
            () => promise,
            (pos, image) => setBannerBackground(pos, {'bg-image': image}),
            {attrs: bannerBackgroundSources},
        );
        expect(run(editor, undo)).toBe(true);
        resolve('https://example.com/b.png');
        expect(await upload).toBe(false);
        expect(editor.state.doc.firstChild?.attrs['bg-image']).toBeNull();
    });

    it('should keep an upload when another attribute of the banner changes', async () => {
        const editor = createView();
        const {promise, resolve} = Promise.withResolvers<string>();
        const upload = uploadNodeFile(
            editor,
            0,
            new File(['image'], 'b.png', {type: 'image/png'}),
            () => promise,
            (pos, image) => setBannerBackground(pos, {'bg-image': image}),
            {attrs: bannerBackgroundSources},
        );
        expect(run(editor, setBannerDimension(0, 'height', 'l'))).toBe(true);
        resolve('https://example.com/b.png');
        expect(await upload).toBe(true);
        expect(editor.state.doc.firstChild?.attrs['bg-image']).toBe('https://example.com/b.png');
    });

    it('should set the banner image address and leave other nodes unchanged', () => {
        const editor = createView(':::banner\n\n::banner-image[Team](/a.png)\n\n:::');
        expect(run(editor, setBannerImage(1, '/b.png'))).toBe(true);
        expect(editor.state.doc.firstChild?.firstChild?.attrs.src).toBe('/b.png');
        expect(run(editor, setBannerImage(0, '/c.png'))).toBe(false);
        expect(run(editor, undo)).toBe(true);
        expect(editor.state.doc.firstChild?.firstChild?.attrs.src).toBe('/a.png');
    });

    it('should remove the banner image and keep its empty slot in the markup', () => {
        const editor = createView(':::banner\n\n::banner-image[Team](/a.png)\n\n:::');
        expect(run(editor, setBannerImage(1, null))).toBe(true);
        const markup = serializer.serialize(editor.state.doc);
        expect(markup).toContain('\n::banner-image[Team]()\n');
        expect(markupParser.parse(markup).firstChild?.firstChild?.attrs).toMatchObject({
            src: null,
            alt: 'Team',
        });
    });

    it('should drop an image upload when the image address changes', async () => {
        const editor = createView(':::banner\n\n::banner-image[Team](/a.png)\n\n:::');
        const {promise, resolve} = Promise.withResolvers<string>();
        const upload = uploadNodeFile(
            editor,
            1,
            new File(['image'], 'b.png', {type: 'image/png'}),
            () => promise,
            setBannerImage,
            {attrs: bannerImageSources},
        );
        expect(run(editor, setBannerImage(1, '/c.png'))).toBe(true);
        resolve('https://example.com/b.png');
        expect(await upload).toBe(false);
        expect(editor.state.doc.firstChild?.firstChild?.attrs.src).toBe('/c.png');
    });

    it('should cancel its own upload after the banner moves', async () => {
        const editor = createView();
        const controller = new AbortController();
        const {promise, resolve} = Promise.withResolvers<string>();
        const upload = uploadNodeFile(
            editor,
            0,
            new File(['image'], 'b.png', {type: 'image/png'}),
            () => promise,
            (pos, image) => setBannerBackground(pos, {'bg-image': image}),
            {signal: controller.signal},
        );
        editor.dispatch(editor.state.tr.insert(0, schema.nodes.paragraph.create()));
        controller.abort();
        resolve('https://example.com/b.png');
        expect(await upload).toBe(false);
        expect(editor.state.doc.child(1).attrs['bg-image']).toBeNull();
    });

    it('should insert a banner with a title, a description, a button and an image and undo the insertion', () => {
        const editor = createView('');
        editor.dispatch(editor.state.tr.setSelection(TextSelection.create(editor.state.doc, 1)));
        expect(run(editor, insertBanner)).toBe(true);
        expect(editor.state.doc.firstChild?.type.name).toBe('banner');
        expect(dimensions(editor)).toEqual(bannerDefaults);
        expect(bannerParts(editor.state.doc.child(0))).toEqual({
            title: true,
            content: true,
            image: true,
            buttons: [0],
        });
        expect(editor.state.selection.$from.parent.type.name).toBe(bannerTitleTokenName);
        expect(undo(editor.state, editor.dispatch)).toBe(true);
        expect(editor.state.doc.firstChild?.type.name).toBe('paragraph');
    });

    it('should leave the button out of a banner inserted without the Button extension', () => {
        const editor = createNodeView('');
        editor.dispatch(editor.state.tr.setSelection(TextSelection.create(editor.state.doc, 1)));
        expect(run(editor, insertBanner)).toBe(true);
        expect(bannerParts(editor.state.doc.child(0))).toEqual({
            title: true,
            content: true,
            image: true,
            buttons: [],
        });
    });

    it('should not add a button without the Button extension', () => {
        const editor = createNodeView(':::banner\n:::');
        expect(run(editor, toggleBannerButton(0, 0, true, createBannerSession()))).toBe(false);
    });

    it('should keep the typed text inside a banner inserted into an empty document', () => {
        const editor = createView('');
        editor.dispatch(editor.state.tr.setSelection(TextSelection.create(editor.state.doc, 1)));
        expect(run(editor, insertBanner)).toBe(true);
        editor.dispatch(editor.state.tr.insertText('x'));
        expect(editor.state.doc.childCount).toBe(1);
        expect(editor.state.doc.firstChild?.type.name).toBe('banner');
        expect(editor.state.doc.firstChild?.firstChild?.textContent).toBe('x');
    });

    it('should split a paragraph at the cursor when inserting a banner', () => {
        const editor = createView('abcdef');
        editor.dispatch(editor.state.tr.setSelection(TextSelection.create(editor.state.doc, 4)));
        expect(run(editor, insertBanner)).toBe(true);
        expect(editor.state.doc.child(0).textContent).toBe('abc');
        expect(editor.state.doc.child(1).type.name).toBe('banner');
        expect(editor.state.doc.child(2).textContent).toBe('def');
        expect(editor.state.selection.$from.node(1).type.name).toBe('banner');
    });

    it.each([1, 4])('should put the cursor into a banner inserted at position %i', (pos) => {
        const editor = createView('abc');
        editor.dispatch(editor.state.tr.setSelection(TextSelection.create(editor.state.doc, pos)));
        expect(run(editor, insertBanner)).toBe(true);
        const text: string[] = [];
        editor.state.doc.forEach((node) => {
            if (node.type.name !== 'banner') text.push(node.textContent);
        });
        expect(text.join('')).toBe('abc');
        expect(editor.state.selection.$from.node(1).type.name).toBe('banner');
    });

    it('should not insert a banner inside a banner', () => {
        const editor = createView(':::banner\nText\n:::');
        editor.dispatch(editor.state.tr.setSelection(TextSelection.create(editor.state.doc, 2)));
        expect(insertBanner(editor.state)).toBe(false);
    });

    it('should copy only the selected text inside a banner', () => {
        const deps = new ExtensionsManager({
            extensions: (builder) =>
                builder.use(BaseSchemaSpecs, {}).use(Clipboard, {}).use(BannerSpecs),
        }).build();
        const editor = new EditorView(document.createElement('div'), {
            state: EditorState.create({
                schema: deps.schema,
                doc: deps.markupParser.parse(':::banner\nOne\n\nTwo\n:::'),
                plugins: deps.plugins,
            }),
        });
        view = editor;
        // From "ne" in the first paragraph to "Tw" in the second one.
        editor.dispatch(editor.state.tr.setSelection(TextSelection.create(editor.state.doc, 3, 9)));
        const data = new Map<string, string>();
        const clipboardData = {
            clearData: () => data.clear(),
            setData: (type: string, value: string) => data.set(type, value),
        };
        const event = {clipboardData, preventDefault() {}} as unknown as ClipboardEvent;
        editor.someProp('handleDOMEvents', (handlers) => handlers.copy?.(editor, event));
        expect(data.get('text/yfm')).toBe('ne\n\nTw');
    });

    it.each([
        ['a block', '---', 'horizontal_rule'],
        ['a banner', ':::banner\n::banner-title[Pasted]\n:::', bannerNodeName],
    ])(
        'should keep the banner whole and put %s pasted into the title after it',
        (_, pasted, type) => {
            const editor = createNodeView(
                inBanner('::banner-title[Title]\n\n:::banner-content\nDescription\n:::'),
                (builder) => builder.use(Clipboard, {}).use(HorizontalRule, {}),
            );
            const banner = editor.state.doc.child(0);
            const titleEnd = banner.child(0).nodeSize;
            editor.dispatch(
                editor.state.tr.setSelection(TextSelection.create(editor.state.doc, titleEnd)),
            );
            pasteData(editor, {'text/yfm': pasted});
            expect(editor.state.doc.childCount).toBe(2);
            expect(editor.state.doc.child(0).eq(banner)).toBe(true);
            expect(editor.state.doc.child(1).type.name).toBe(type);
        },
    );

    it('should keep a pending image upload when a paste splits the banner', async () => {
        const editor = createNodeView(
            inBanner('::banner-title[Title]\n\n::banner-image[]()'),
            (builder) => builder.use(Clipboard, {}).use(HorizontalRule, {}),
        );
        const afterTitle = 1 + editor.state.doc.child(0).child(0).nodeSize;
        const {promise, resolve} = Promise.withResolvers<string>();
        const upload = uploadNodeFile(
            editor,
            afterTitle,
            new File(['image'], 'b.png', {type: 'image/png'}),
            () => promise,
            setBannerImage,
            {attrs: bannerImageSources},
        );
        editor.dispatch(
            editor.state.tr.setSelection(TextSelection.create(editor.state.doc, afterTitle - 1)),
        );
        pasteData(editor, {'text/yfm': '---'});
        expect(editor.state.doc.childCount).toBe(2);
        resolve('/b.png');
        expect(await upload).toBe(true);
        expect(editor.state.doc.firstChild?.lastChild?.attrs.src).toBe('/b.png');
    });

    it('should paste text into the banner title as one line', () => {
        const editor = createNodeView(inBanner('::banner-title[Text]'), (builder) =>
            builder.use(Clipboard, {}),
        );
        editor.dispatch(editor.state.tr.setSelection(TextSelection.create(editor.state.doc, 6)));
        expect(
            pasteData(editor, {'text/plain': 'one\ntwo\n\nthree', 'text/yfm': 'one\ntwo\n\nthree'}),
        ).toBe(true);
        expect(editor.state.doc.toString()).toBe(
            `doc(banner(${bannerTitleTokenName}("Textone two three")))`,
        );
    });

    it('should leave a paste with files into the banner title to the clipboard plugin of the core', () => {
        const pasteFileHandler = vi.fn();
        const editor = createNodeView(inBanner('::banner-title[Text]'), (builder) =>
            builder.use(Clipboard, {pasteFileHandler} satisfies ClipboardOptions),
        );
        editor.dispatch(editor.state.tr.setSelection(TextSelection.create(editor.state.doc, 6)));
        const file = new File(['attachment'], 'attachment.png', {type: 'image/png'});
        pasteData(editor, {'text/plain': 'one'}, [file]);
        expect(pasteFileHandler).toHaveBeenCalledExactlyOnceWith(file);
    });

    it('should allow typing over a selected rule outside the banner', () => {
        const editor = createNodeView('---\n\nAfter', (builder) => builder.use(HorizontalRule, {}));
        editor.dispatch(editor.state.tr.setSelection(NodeSelection.create(editor.state.doc, 0)));
        typeText(editor, 'x');
        expect(editor.state.doc.toString()).toBe('doc(paragraph("x"), paragraph("After"))');
    });

    it('should ignore typing and Enter over the selected banner title', () => {
        const editor = createNodeView(
            inBanner('::banner-title[Title]\n\n:::banner-content\nDescription\n:::'),
        );
        editor.dispatch(editor.state.tr.setSelection(NodeSelection.create(editor.state.doc, 1)));
        const before = editor.state.doc;
        typeText(editor, 'x');
        expect(pressKey(editor, {key: 'Enter'})).toBe(true);
        expect(editor.state.doc.eq(before)).toBe(true);
    });

    function selectBannerImage(markup: string) {
        const editor = createNodeView(inBanner(markup), (builder) => builder.use(Clipboard, {}));
        let pos = 0;
        editor.state.doc.descendants((node, nodePos) => {
            if (node.type.name === bannerImageTokenName) pos = nodePos;
        });
        editor.dispatch(editor.state.tr.setSelection(NodeSelection.create(editor.state.doc, pos)));
        return editor;
    }

    it('should ignore Enter over the selected banner image', () => {
        const editor = selectBannerImage(
            '::banner-image[Team](/team.png)\n\n::banner-title[Title]',
        );
        const before = editor.state.doc;
        expect(pressKey(editor, {key: 'Enter'})).toBe(true);
        expect(editor.state.doc.eq(before)).toBe(true);
    });

    it('should keep the banner whole on paste over the selected banner image', () => {
        const editor = selectBannerImage(
            '::banner-image[Team](/team.png)\n\n::banner-title[Title]',
        );
        expect(pasteData(editor, {'text/plain': 'Pasted'})).toBe(true);
        expect(editor.state.doc.toString()).toBe(
            `doc(banner(${bannerTitleTokenName}("Title"), paragraph("Pasted")))`,
        );
    });

    it('should ignore typing over the selected banner image', () => {
        const editor = selectBannerImage(
            '::banner-image[Team](/team.png)\n\n::banner-title[Title]',
        );
        const before = editor.state.doc;
        typeText(editor, 'x');
        expect(editor.state.doc.eq(before)).toBe(true);
    });

    it('should move the focus into the window of the selected empty image on Enter', () => {
        const editor = selectBannerImage('::banner-title[Title]\n\n::banner-image[]()');
        expect(pressKey(editor, {key: 'Enter'})).toBe(true);
        const decorations = editor.state.plugins.flatMap((plugin) => {
            const set = plugin.props.decorations?.call(plugin, editor.state);
            return set instanceof DecorationSet ? set.find() : [];
        });
        expect(bannerImageWindow.find(decorations)).toEqual({focus: true});
    });

    it('should delete the selected banner image on Backspace', () => {
        const editor = selectBannerImage(
            '::banner-image[Team](/team.png)\n\n::banner-title[Title]',
        );
        run(editor, baseKeymap.Backspace);
        expect(editor.state.doc.toString()).toBe(`doc(banner(${bannerTitleTokenName}("Title")))`);
    });

    it('should reject insertion over selected content', () => {
        const editor = createView('abcdef');
        for (const selection of [
            TextSelection.create(editor.state.doc, 1, 4),
            new AllSelection(editor.state.doc),
        ]) {
            editor.dispatch(editor.state.tr.setSelection(selection));
            const doc = editor.state.doc;
            expect(insertBanner(editor.state)).toBe(false);
            expect(run(editor, insertBanner)).toBe(false);
            expect(editor.state.doc).toBe(doc);
        }
    });

    it('should preserve the selected-node class after changing dimensions', () => {
        const editor = createNodeView('Before\n\n:::banner\n:::');
        const pos = editor.state.doc.child(0).nodeSize;
        editor.dispatch(editor.state.tr.setSelection(NodeSelection.create(editor.state.doc, pos)));
        expect(run(editor, setBannerDimension(pos, 'height', 'l'))).toBe(true);
        expect(
            (editor.nodeDOM(pos) as HTMLElement).classList.contains('ProseMirror-selectednode'),
        ).toBe(true);
        expect(editor.state.selection).toBeInstanceOf(NodeSelection);
    });

    it('should keep the styles of node decorations when the image changes', () => {
        const editor = createNodeView(':::banner\n:::');
        const dom = editor.nodeDOM(0) as HTMLElement;
        dom.style.outline = '2px solid red';
        const image = 'https://example.com/a.png';
        expect(run(editor, setBannerBackground(0, {'bg-image': image}))).toBe(true);
        expect(dom.style.backgroundImage).toContain(image);
        expect(run(editor, setBannerBackground(0, {'bg-image': null}))).toBe(true);
        expect(dom.style.backgroundImage).toBe('');
        expect(dom.style.outline).toBe('2px solid red');
    });

    it('should settle pending uploads as soon as the editor is destroyed', async () => {
        const editor = createView();
        editor.updateState(editor.state.reconfigure({plugins: [nodeUploadPlugin()]}));
        const setImage = vi.fn();
        let finish!: (url: string) => void;
        const response = new Promise<string>((resolve) => {
            finish = resolve;
        });
        const result = uploadNodeFile(
            editor,
            0,
            new File([], 'banner.png'),
            () => response,
            setImage,
        );

        editor.destroy();
        await expect(result).resolves.toBe(false);
        finish('https://example.com/banner.png');
        await response;
        expect(setImage).not.toHaveBeenCalled();
    });

    function createDescriptionPasteView() {
        const editor = createNodeView(inBanner(':::banner-content\nText\n:::'), (builder) =>
            builder.use(BlockquoteSpecs).use(ListsSpecs).use(History, {}).use(Clipboard, {}),
        );
        editor.dispatch(editor.state.tr.setSelection(TextSelection.create(editor.state.doc, 7)));
        return editor;
    }

    it.each<[string, (editor: EditorView) => void, string]>([
        [
            'Markdown',
            (editor) => pasteData(editor, {'text/yfm': '- one\n\n> two'}),
            `doc(banner(${bannerContentTokenName}(paragraph("Text"))), bullet_list(list_item(paragraph("one"))), blockquote(paragraph("two")))`,
        ],
        [
            'HTML',
            (editor) =>
                editor.pasteHTML(
                    '<ul><li><p>one</p></li></ul><blockquote><p>two</p></blockquote>',
                    new Event('paste') as ClipboardEvent,
                ),
            `doc(banner(${bannerContentTokenName}(paragraph("Textone"))), blockquote(paragraph("two")))`,
        ],
    ])(
        'should move the blocks of %s pasted into the description after the banner',
        (_, paste, expected) => {
            const editor = createDescriptionPasteView();
            paste(editor);
            expect(editor.state.doc.toString()).toBe(expected);
        },
    );

    it('should undo a paste into the banner description in one step', () => {
        const editor = createDescriptionPasteView();
        const {doc} = editor.state;
        pasteData(editor, {'text/yfm': '- one\n\n> two'});
        expect(editor.state.doc.eq(doc)).toBe(false);
        run(editor, undo);
        expect(editor.state.doc.eq(doc)).toBe(true);
    });

    it('should reject a quote in the banner description schema', () => {
        const quote = schema.nodes.blockquote.create(null, schema.nodes.paragraph.create());
        expect(() => schema.nodes[bannerContentTokenName].createChecked(null, quote)).toThrow(
            RangeError,
        );
    });

    function createDescriptionView(markup: string, {pos = 1, foldingFirst = true} = {}) {
        const deps = new ExtensionsManager({
            extensions: (builder) => {
                builder
                    .use(BaseSchemaSpecs, {})
                    .use(ReactRendererExtension, new ReactRenderStorage())
                    .use(History, {})
                    .use(BoldSpecs)
                    .use(ItalicSpecs)
                    .use(UnderlineSpecs)
                    .use(StrikeSpecs)
                    .use(LinkSpecs)
                    .use(CodeSpecs)
                    .use(MonospaceSpecs)
                    .use(ColorSpecs, {})
                    .use(MarkSpecs)
                    .use(SubscriptSpecs)
                    .use(SuperscriptSpecs)
                    .use(ImageSpecs)
                    .use(HorizontalRule, {})
                    .use(YfmHeadingSpecs, {});
                if (foldingFirst) builder.use(FoldingHeading).use(Banner);
                else builder.use(Banner).use(FoldingHeading);
            },
        }).build();
        const doc = deps.markupParser.parse(markup);
        view = new EditorView(document.createElement('div'), {
            state: EditorState.create({
                schema: deps.schema,
                doc,
                plugins: deps.plugins,
                selection: TextSelection.create(doc, pos),
            }),
        });
        return view;
    }

    const description = (editor: EditorView) => {
        let content = editor.state.doc;
        editor.state.doc.descendants((node) => {
            if (node.type.name === bannerContentTokenName) content = node;
        });
        return content;
    };

    it('should parse only the allowed formats in the banner description', () => {
        const editor = createDescriptionView(
            inBanner(':::banner-content\n**b** ==m== ~s~ ^p^ ![i](/i.png) end\n:::'),
        );
        expect(editor.state.doc.toString()).toBe(
            `doc(banner(${bannerContentTokenName}(paragraph(strong("b"), " m s p  end"))), paragraph(image))`,
        );
    });

    it('should keep all allowed formats of the banner description after an edit', () => {
        const editor = createDescriptionView(
            inBanner(':::banner-content\n**b** *i* ++u++ ~~s~~ [l](/l) `c` ##m## {red}(r)\n:::'),
        );
        editor.dispatch(editor.state.tr.insertText('x', 3));
        const marks = new Set<string>();
        description(editor).descendants(({marks: nodeMarks}) => {
            nodeMarks.forEach(({type}) => marks.add(type.name));
        });
        expect([...marks].sort()).toEqual([
            'code',
            'color',
            'em',
            'ins',
            'link',
            'monospace',
            'strike',
            'strong',
        ]);
    });

    it.each([true, false])('should move a folding heading after the banner', (foldingFirst) => {
        const editor = createDescriptionView(
            inBanner(':::banner-content\n#+ Heading\n\nText\n:::'),
            {foldingFirst},
        );
        const {doc} = editor.state;
        expect(doc.toString()).toBe(
            `doc(banner(${bannerContentTokenName}(paragraph("Text"))), heading("Heading"))`,
        );
        expect(doc.lastChild?.attrs[YfmHeadingAttr.Folding]).toBe(true);
    });

    it('should keep "#+ " typed in the banner description as text', () => {
        const editor = createDescriptionView(inBanner(':::banner-content\nDescription\n:::'), {
            pos: 3,
        });
        typeText(editor, '#+ ');
        expect(description(editor).toString()).toBe(
            `${bannerContentTokenName}(paragraph("#+ Description"))`,
        );
    });

    it.each<[string, (editor: EditorView) => void, string]>([
        [
            'an image',
            (editor) =>
                editor.dispatch(
                    editor.state.tr.insert(
                        5,
                        editor.state.schema.nodes[imageNodeName].create({src: '/i.png'}),
                    ),
                ),
            `banner(${bannerContentTokenName}(paragraph("Description"))), paragraph(image)`,
        ],
        [
            'a highlight next to bold',
            (editor) => {
                const {marks} = editor.state.schema;
                editor.dispatch(
                    editor.state.tr
                        .addMark(3, 8, marks.mark.create())
                        .addMark(3, 6, marks[boldMarkName].create()),
                );
            },
            `banner(${bannerContentTokenName}(paragraph(strong("Des"), "cription")))`,
        ],
        [
            'a folding heading',
            (editor) =>
                editor.dispatch(
                    editor.state.tr
                        .setNodeMarkup(2, editor.state.schema.nodes.heading, {level: 2})
                        .setNodeAttribute(2, YfmHeadingAttr.Folding, true),
                ),
            `banner(${bannerContentTokenName}(paragraph)), heading("Description")`,
        ],
    ])(
        'should keep only the allowed content after adding %s to the banner description',
        (_, change, expected) => {
            const editor = createDescriptionView(inBanner(':::banner-content\nDescription\n:::'));
            change(editor);
            expect(editor.state.doc.toString()).toBe(`doc(${expected})`);
        },
    );

    it('should keep an image added outside a banner', () => {
        const editor = createDescriptionView(
            `Before\n\n${inBanner(':::banner-content\nDescription\n:::')}`,
        );
        const image = editor.state.schema.nodes[imageNodeName].create({src: '/i.png'});
        editor.dispatch(editor.state.tr.insert(1, image));
        expect(editor.state.doc.firstChild?.firstChild?.type.name).toBe(imageNodeName);
    });

    it('should keep the banner whole when a block input rule runs in the description', () => {
        const editor = createDescriptionView(inBanner(':::banner-content\nDescription\n:::'), {
            pos: 3,
        });
        typeText(editor, '---');
        const banners: string[] = [];
        editor.state.doc.forEach((node) => {
            if (node.type.name === bannerNodeName) banners.push(node.textContent);
        });
        expect(banners).toEqual([expect.stringMatching(/Description$/)]);
    });

    it('should delete a selection from the banner title into the description', () => {
        const editor = createDescriptionView(
            inBanner('::banner-title[Title]\n\n:::banner-content\nDescription\n:::'),
        );
        editor.dispatch(
            editor.state.tr.setSelection(TextSelection.create(editor.state.doc, 4, 12)),
        );
        run(editor, baseKeymap.Backspace);
        expect(editor.state.doc.toString()).toBe(
            `doc(banner(${bannerTitleTokenName}("Tiscription")))`,
        );
    });

    it('should redo an edit outside the banner with the cursor in the banner', () => {
        const editor = createDescriptionView(
            `Before\n\n${inBanner(':::banner-content\nDescription\n:::')}`,
        );
        editor.dispatch(editor.state.tr.insertText('x'));
        run(editor, undo);
        editor.dispatch(editor.state.tr.setSelection(TextSelection.create(editor.state.doc, 12)));
        run(editor, redo);
        expect(editor.state.doc.firstChild?.textContent).toBe('xBefore');
    });

    it('should undo a deletion that merged two banners', () => {
        const editor = createDescriptionView(
            `${inBanner(':::banner-content\nOne\n:::')}\n\n${inBanner(':::banner-content\nTwo\n:::')}`,
        );
        const before = editor.state.doc;
        editor.dispatch(
            editor.state.tr.setSelection(TextSelection.create(editor.state.doc, 4, 13)),
        );
        run(editor, baseKeymap.Backspace);
        expect(editor.state.doc.childCount).toBe(1);
        run(editor, undo);
        expect(editor.state.doc.eq(before)).toBe(true);
    });

    it('should apply content DOM edits to the document', async () => {
        const editor = createNodeView(':::banner\nBefore\n:::');
        const paragraph = (editor.nodeDOM(0) as HTMLElement).querySelector(':scope > p');
        expect(paragraph).not.toBeNull();
        paragraph?.replaceChildren(document.createTextNode('After'));
        await expect.poll(() => editor.state.doc.firstChild?.textContent).toBe('After');
    });
});

describe('Banner arrow keys', () => {
    it.each(['ArrowUp', 'ArrowLeft'])(
        'should leave the banner from the title start with %s',
        (key) => {
            const deps = new ExtensionsManager({
                extensions: (builder) =>
                    builder.use(BaseSchemaSpecs, {}).use(SelectionExtension).use(BannerSpecs),
            }).build();
            const banner = inBanner('::banner-image[Image](/image.png)\n\n::banner-title[Title]');
            const doc = deps.markupParser.parse(`${banner}\n\n${banner}`);
            const second = doc.child(0).nodeSize;
            const editor = (view = new EditorView(document.createElement('div'), {
                state: EditorState.create({
                    schema: deps.schema,
                    doc,
                    plugins: deps.plugins,
                    selection: TextSelection.create(doc, second + 2),
                }),
            }));
            vi.spyOn(editor, 'endOfTextblock').mockReturnValue(true);

            editor.someProp('handleKeyDown', (handle) =>
                handle(editor, new KeyboardEvent('keydown', {key})),
            );

            expect(editor.state.selection).toBeInstanceOf(GapCursorSelection);
            expect(editor.state.selection.from).toBe(second);
        },
    );
});
