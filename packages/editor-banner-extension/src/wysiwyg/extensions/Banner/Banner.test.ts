// @vitest-environment jsdom
import {EditorState as MarkupEditorState} from '@gravity-ui/markdown-editor/cm/state';
import {ReactRenderStorage} from '@gravity-ui/markdown-editor/common/react-utils';
import {history, redo, undo, undoDepth} from '@gravity-ui/markdown-editor/pm/history';
import {DOMParser, DOMSerializer, Schema} from '@gravity-ui/markdown-editor/pm/model';
import {
    AllSelection,
    type Command,
    EditorState,
    NodeSelection,
    TextSelection,
} from '@gravity-ui/markdown-editor/pm/state';
import {builders} from '@gravity-ui/markdown-editor/pm/test-builder';
import {EditorView} from '@gravity-ui/markdown-editor/pm/view';
import {type ExtensionAuto, ExtensionsManager} from '@gravity-ui/markdown-editor/wysiwyg/core';
import {
    Autocomplete,
    BaseKeymap,
    Clipboard,
    CommandMenu,
    History,
    HorizontalRule,
    ReactRendererExtension,
    findFakeParaPosForTextSelection,
    isGapCursorSelection,
} from '@gravity-ui/markdown-editor/wysiwyg/extensions';
import {
    BaseNode,
    BaseSchemaSpecs,
    BlockquoteSpecs,
    BoldSpecs,
    BreaksSpecs,
    CodeBlockSpecs,
    HeadingSpecs,
    HorizontalRuleSpecs,
    ImageSpecs,
    LinkSpecs,
    ListsSpecs,
    SuperscriptSpecs,
    YfmHeadingSpecs,
    boldMarkName,
} from '@gravity-ui/markdown-editor/wysiwyg/extensions/specs';
import {
    FoldingHeadingAttr,
    FoldingHeadingSpecs,
} from '@gravity-ui/markdown-editor-yfm-folding-heading-extension/wysiwyg/specs';
import {
    type BannerDimensions,
    bannerActionsTokenName,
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
import {bannerSessionPlugin} from './plugins/bannerSessionPlugin';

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
        state: EditorState.create({
            doc,
            plugins: [history(), nodeUploadPlugin(), bannerSessionPlugin()],
        }),
    });
    return view;
}

const inBanner = (markup: string) => `:::banner{height="s" width="m"}\n\n${markup}\n\n:::`;
const inActions = (buttons: string) => `:::banner-actions\n${buttons}\n:::`;

function typeText(editor: EditorView, typed: string) {
    for (const text of typed) {
        const {from, to} = editor.state.selection;
        const defaultInput = () => editor.state.tr.insertText(text, from, to);
        if (
            !editor.someProp('handleTextInput', (handle) =>
                handle(editor, from, to, text, defaultInput),
            )
        ) {
            editor.dispatch(defaultInput());
        }
    }
}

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

/** Returns whether the editor handled the key. */
function pressKey(editor: EditorView, init: KeyboardEventInit) {
    const event = new KeyboardEvent('keydown', {...init, bubbles: true, cancelable: true});
    editor.dom.dispatchEvent(event);
    return event.defaultPrevented;
}

describe('Banner extension', () => {
    it('should accept only paragraphs and headings in the description', () => {
        const description = schema.nodes[bannerContentTokenName].contentMatch;
        const names = ['paragraph', 'heading', 'bullet_list', 'code_block', bannerImageTokenName];
        expect(names.filter((name) => description.matchType(schema.nodes[name]))).toEqual([
            'paragraph',
            'heading',
        ]);
    });

    it('should keep only text in the description formats and move an image after the banner', () => {
        const editor = createNodeView(
            ':::banner\n:::banner-content\n## Title\n\nText\n:::\n:::\n\nAfter',
            (builder) =>
                builder
                    .use(BoldSpecs)
                    .use(SuperscriptSpecs)
                    .use(BreaksSpecs, {})
                    .use(ImageSpecs)
                    .use(YfmHeadingSpecs, {}),
        );
        const {marks, nodes} = editor.state.schema;
        // Heading at 2, description text at 10–14, text after the banner at 18–23.
        editor.dispatch(
            editor.state.tr
                .addMark(10, 12, marks.sup.create())
                .addMark(12, 14, marks.strong.create())
                .addMark(18, 23, marks.sup.create())
                .insert(12, nodes.hard_break.create())
                .insert(4, nodes.image.create({src: '/a.png'})),
        );
        expect(editor.state.doc.toString()).toBe(
            'doc(banner(g_md_banner_content(heading("Title"), paragraph("Te", hard_break, strong("xt")))), paragraph(image), paragraph(sup("After")))',
        );
        expect(editor.state.doc.nodeAt(2)?.attrs).not.toHaveProperty(FoldingHeadingAttr.Folding);
    });

    it.each([true, false])('should clear folded=%s from a heading in the description', (folded) => {
        const editor = createNodeView(
            ':::banner\n:::banner-content\n## Title\n:::\n:::',
            (builder) => builder.use(YfmHeadingSpecs, {}).use(FoldingHeadingSpecs),
        );
        editor.dispatch(editor.state.tr.setNodeAttribute(2, FoldingHeadingAttr.Folding, folded));
        expect(editor.state.doc.nodeAt(2)?.attrs[FoldingHeadingAttr.Folding]).toBeNull();
    });

    it.each([
        [3, 'paragraph("b")', 'paragraph("cText")'],
        [5, 'paragraph("Teb")', 'paragraph("cxt")'],
        [7, 'paragraph("Textb")', 'paragraph("c")'],
    ])(
        'should move a list pasted at %i in the description after the banner',
        (pos, content, item) => {
            const editor = createNodeView(
                ':::banner\n:::banner-content\nText\n:::\n::banner-image{src="/a.png"}\n:::',
                (builder) => builder.use(ListsSpecs),
            );
            editor.dispatch(
                editor.state.tr.setSelection(TextSelection.create(editor.state.doc, pos)),
            );
            editor.pasteHTML('<ul><li>b</li><li>c</li></ul>', new Event('paste') as ClipboardEvent);
            expect(editor.state.doc.toString()).toBe(
                `doc(banner(g_md_banner_content(${content}), g_md_banner_image), bullet_list(list_item(${item})))`,
            );
        },
    );

    it('should keep only toolbar formats in a paragraph moved into the description', () => {
        const editor = createNodeView(':::banner\n:::banner-content\nText\n:::\n:::', (builder) =>
            builder.use(ListsSpecs).use(ImageSpecs).use(BoldSpecs).use(SuperscriptSpecs),
        );
        editor.dispatch(editor.state.tr.setSelection(TextSelection.create(editor.state.doc, 5)));
        editor.pasteHTML(
            '<p>x</p><ul><li>b</li></ul><p><strong>y</strong><img src="/x"><sup>z</sup></p>',
            new Event('paste') as ClipboardEvent,
        );
        expect(editor.state.doc.toString()).toBe(
            'doc(banner(g_md_banner_content(paragraph("Tex"), paragraph(strong("y"), "zxt"))), bullet_list(list_item(paragraph("b"))), paragraph(image))',
        );
    });

    it('should leave an image outside a banner in place', () => {
        const editor = createNodeView('Intro\n\n:::banner-content\nHello\n:::', ImageSpecs);
        const image = editor.state.schema.nodes.image.create({src: '/x'});
        editor.dispatch(editor.state.tr.insert(10, image));
        expect(editor.state.doc.firstChild?.textContent).toBe('Intro');
    });

    it('should leave unchanged blocks of the banner', () => {
        const editor = createNodeView(
            ':::banner\n:::banner-content\nA\n:::\n\n---\n\n:::',
            (builder) => builder.use(HorizontalRuleSpecs).use(SuperscriptSpecs),
        );
        const {marks, nodes} = editor.state.schema;
        // The mark is set without the plugins: an edit in the description removes it.
        const marked = editor.state.tr.addMark(3, 4, marks.sup.create()).doc;
        editor.updateState(EditorState.create({doc: marked, plugins: editor.state.plugins}));
        const paragraph = (text: string) =>
            nodes.paragraph.create(null, marked.type.schema.text(text));
        editor.dispatch(
            editor.state.tr.insert(marked.content.size, paragraph('C')).insert(0, paragraph('B')),
        );
        expect(editor.state.doc.toString()).toBe(
            'doc(paragraph("B"), banner(g_md_banner_content(paragraph(sup("A"))), horizontal_rule), paragraph("C"))',
        );
        editor.dispatch(editor.state.tr.insertText('!', 6));
        expect(editor.state.doc.toString()).toBe(
            'doc(paragraph("B"), banner(g_md_banner_content(paragraph("!A")), horizontal_rule), paragraph("C"))',
        );
    });

    const buttonLink = '<a class="g-md-button-plugin" href="/page">Open</a>';
    it.each([
        `<p>${buttonLink}</p>`,
        `<div class="g-md-banner-plugin__actions">${buttonLink}</div>`,
    ])('should paste %s as a link outside the banner', (html) => {
        const editor = createNodeView('', (builder) => builder.use(Button).use(LinkSpecs));
        editor.pasteHTML(html, new Event('paste') as ClipboardEvent);

        const link = editor.state.doc.firstChild?.firstChild;
        expect(link?.text).toBe('Open');
        expect(link?.marks[0].attrs.href).toBe('/page');
    });

    it('should leave both banners in place when one is dropped inside the other', () => {
        const editor = createNodeView(
            [inBanner('::banner-title[One]'), inBanner('::banner-title[Two]')].join('\n\n'),
        );
        const {doc, tr} = editor.state;
        const first = doc.child(0);
        editor.dispatch(tr.delete(0, first.nodeSize).insert(1, first));
        expect(editor.state.doc.eq(doc)).toBe(true);
    });

    it('should reject nested banners pasted from HTML', () => {
        const editor = createNodeView('Before');
        const {doc} = editor.state;
        const html =
            '<div class="g-md-banner-plugin"><div class="g-md-banner-plugin"><p>Inner</p></div></div>';
        editor.pasteHTML(html, new Event('paste') as ClipboardEvent);
        expect(editor.state.doc.eq(doc)).toBe(true);
    });

    it.each([
        '::banner-title[Title]',
        ':::banner-content\nDescription\n:::',
        inActions(':button[Open]'),
        '::banner-image[](/a.png)',
    ])('should keep %j in the banner when dropped outside it', (part) => {
        const editor = createNodeView(inBanner(`Text\n\n${part}`), Button);
        const {doc, tr} = editor.state;
        const child = doc.child(0).child(1);
        const end = doc.child(0).nodeSize - 1;
        tr.delete(end - child.nodeSize, end);
        editor.dispatch(tr.insert(tr.doc.content.size, child));
        expect(editor.state.doc.eq(doc)).toBe(true);
    });

    it('should reject a second group of buttons in the same banner', () => {
        const editor = createNodeView(inBanner(inActions(':button[Open]')), Button);
        const {doc, tr} = editor.state;
        const banner = doc.child(0);
        editor.dispatch(tr.insert(banner.nodeSize - 1, banner.child(0)));
        expect(editor.state.doc.eq(doc)).toBe(true);
    });

    it('should keep a button in a banner pasted from HTML', () => {
        const editor = createNodeView('', (builder) => builder.use(Button));
        const html =
            '<div class="g-md-banner-plugin"><div class="g-md-banner-plugin__actions"><a class="g-md-button-plugin">Open</a></div></div>';
        editor.pasteHTML(html, new Event('paste') as ClipboardEvent);

        expect(editor.state.doc.firstChild?.firstChild?.firstChild?.attrs.label).toBe('Open');
    });

    it.each<BannerDimensions>([
        {height: 'auto', width: 'm'},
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

    it('should parse and serialize the buttons of the banner actions', () => {
        const markup = inBanner(
            inActions(
                ':button[A]{view="action" color="standard"} :button[B]{view="normal" color="gray"}',
            ),
        );
        const doc = markupParser.parse(markup);
        expect(doc.toString()).toBe(`doc(banner(${bannerActionsTokenName}(button, button)))`);
        expect(serializer.serialize(doc)).toBe(markup);
    });

    it.each(['1', 'text'])('should preserve a title of size %s after a visual edit', (size) => {
        const markup = [
            ':::banner{height="s" width="m"}',
            `::banner-title[Portal]{size="${size}" color="blue"}`,
            ':::banner-content\n\nFirst **paragraph**\n\nSecond paragraph\n\n:::',
            '::banner-image[Team](/team.png "Our team")',
            ':::',
        ].join('\n\n');
        const editor = createView(markup);
        editor.dispatch(editor.state.tr.insertText(' [A]', 2 + 'Portal'.length));
        const edited = serializer.serialize(editor.state.doc);
        expect(edited).toBe(markup.replace('Portal', 'Portal \\[A\\]'));
        expect(markupParser.parse(edited).eq(editor.state.doc)).toBe(true);

        const container = document.createElement('div');
        container.append(
            DOMSerializer.fromSchema(schema).serializeFragment(editor.state.doc.content),
        );
        expect(container.querySelector('.g-md-banner-title-plugin')?.textContent).toBe(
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

    it.each(['/a.png', '/b.png'])(
        'should reject a second image %s without moving it outside the banner',
        (src) => {
            const editor = createNodeView(imageBanner('/a.png'));
            const image = editor.state.schema.nodes[bannerImageTokenName].create({src});
            const {doc, tr} = editor.state;
            editor.dispatch(tr.insert(9, image));
            expect(editor.state.doc.eq(doc)).toBe(true);
        },
    );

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
        run(editor, toggleBannerPart(0, 'image', false));
        run(editor, toggleBannerPart(0, 'image', true));
        editor.dispatch(editor.state.tr.setSelection(NodeSelection.create(editor.state.doc, 8)));
        expect(pressKey(editor, {key, ctrlKey})).toBe(true);
        const {selection} = editor.state;
        expect(selection instanceof NodeSelection && selection.node.attrs.src).toBeNull();
        expect(selection.from).toBe(8);
        pressKey(editor, {key, ctrlKey});
        expect(editor.state.doc.toString()).toBe(
            'doc(banner(g_md_banner_title("Title")), paragraph("After"))',
        );
        run(editor, toggleBannerPart(0, 'image', true));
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

    const modifiers = [{}, {ctrlKey: true}, {metaKey: true}, {altKey: true}];
    it.each(modifiers)('should cross buttons with %j', (modifier) => {
        const actions = inActions(':button[A] :button[B]');
        const source = inBanner(`::banner-title[T]\n${actions}\n::banner-image[](/x)`);
        const editor = createNodeView(source, Button);
        const {doc, tr} = editor.state;
        editor.dispatch(tr.setSelection(TextSelection.create(doc, 3)));
        const node = (pos: number) => NodeSelection.create(doc, pos);
        const path = [3, 5, node(5), 6, node(6), 7, node(8)];
        for (const key of ['ArrowRight', 'ArrowLeft']) {
            for (const step of path.slice(1)) {
                expect(pressKey(editor, {key, ...modifier})).toBe(true);
                const next = typeof step === 'number' ? TextSelection.create(doc, step) : step;
                expect(editor.state.selection.eq(next)).toBe(true);
            }
            path.reverse();
        }
        expect(editor.state.doc.eq(doc)).toBe(true);
    });

    it.each(modifiers)('should protect buttons on Backspace with %j', (modifier) => {
        const editor = createNodeView(inBanner(inActions(':button[A] :button[B]')), Button);
        const {doc, tr} = editor.state;
        editor.dispatch(tr.setSelection(TextSelection.create(doc, 2)));
        pressKey(editor, {key: 'Backspace', ...modifier});
        expect(editor.state.doc.eq(doc)).toBe(true);
        pressKey(editor, {key: 'Delete', ...modifier});
        expect(editor.state.selection).toMatchObject({from: 2, to: 3});
        pressKey(editor, {key: 'Delete', ...modifier});
        expect(editor.state.doc.textContent).toBe('B');
    });

    it('should remove the buttons one by one, then their actions, on Ctrl-Backspace', () => {
        const editor = createNodeView(
            `:::banner\n::banner-title[Title]\n:::banner-content\nDescription\n:::\n${inActions(':button[A] :button[B]')}\n:::`,
            Button,
        );
        editor.dispatch(editor.state.tr.setSelection(TextSelection.create(editor.state.doc, 26)));
        for (let press = 0; press < 4; press++) {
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
        ':::banner-content\nText\n\n- One\n- Two\n:::',
        ':::banner-content\nText\n\n> Quoted **text**\n:::',
        ':::banner-content\nText\n\n:::banner-content\nNested\n:::\n:::',
        String.raw`::banner-image{src="/team.png?a=1&b=2" alt="A &amp; B \\\"team\\\"" title="[Team]"}`,
    ])('should preserve nested blocks and image attributes in %j', (part) => {
        const doc = markupParser.parse(`:::banner\n\n${part}\n\n:::`);
        expect(doc.firstChild?.firstChild?.type.name).toBe(
            part.startsWith('::banner-image') ? bannerImageTokenName : bannerContentTokenName,
        );
        expect(markupParser.parse(serializer.serialize(doc)).eq(doc)).toBe(true);
    });

    it('should preserve alignment through Markdown, keep the image off while centered and undo each change separately', () => {
        const image = '::banner-image[](/a.png)';
        const editor = createView(`:::banner\n\nText\n\n${image}\n\n:::`);
        const initial = editor.state.doc;
        run(editor, setBannerLayout(0, 'halign', 'center'));
        const centered = editor.state.doc;
        expect(serializer.serialize(centered)).not.toContain(image);
        run(editor, setBannerLayout(0, 'halign', 'end'));
        const horizontal = editor.state.doc;
        run(editor, setBannerLayout(0, 'valign', 'bottom'));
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
        ).toBe(':::banner{height="auto" width="m"}\n\n:::');
    });

    it.each([
        ':::banner\nText **with formatting**\n:::',
        ':::banner\nText!\n[link](url)\n\n:::',
        '> :::banner\n> Text\n> :::',
        '- :::banner\n  Text\n  :::',
        '> :::banner\n> :::banner-actions\n> :button[Text]\n> :::\n> :::',
        '- :::banner\n  :::banner-actions\n  :button[Text]\n  :::\n  :::',
    ])('should round trip child blocks in %j', (markup) => {
        const doc = markupParser.parse(markup);
        expect(markupParser.parse(serializer.serialize(doc)).toJSON()).toEqual(doc.toJSON());
    });

    it.each([':::banner\n- a\n- b\n:::', ':::banner\n1. a\n2. b\n:::', ':::banner\n> a\n:::'])(
        'should close the banner right after a child block in %j',
        (markup) => {
            const doc = markupParser.parse(markup);
            expect(doc.childCount).toBe(1);
            expect(doc.child(0).type.name).toBe('banner');
            expect(doc.child(0).childCount).toBe(1);
        },
    );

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
        expect(dimensions(editor)).toEqual({height: 'auto', width: 'm'});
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
        const editor = createView();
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
        expect(run(editor, toggleBannerButton(0, 0, true))).toBe(false);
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

    it('should not insert a banner where the schema does not accept it', () => {
        const boxSchema = new Schema({
            nodes: schema.spec.nodes.addToEnd('box', {
                group: 'block',
                content: 'paragraph+',
                isolating: true,
            }),
            marks: schema.spec.marks,
        });
        const {doc, box, paragraph} = boxSchema.nodes;
        const boxed = doc.create(null, box.create(null, paragraph.create()));
        const state = EditorState.create({doc: boxed, selection: TextSelection.create(boxed, 2)});
        expect(insertBanner(state)).toBe(false);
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

    function createActionsView(buttons: string) {
        const deps = new ExtensionsManager({
            extensions: (builder) =>
                builder
                    .use(BaseSchemaSpecs, {})
                    .use(ReactRendererExtension, new ReactRenderStorage())
                    .use(History, {})
                    .use(HorizontalRule, {})
                    .use(BoldSpecs)
                    .use(Autocomplete)
                    .use(CommandMenu, {actions: []})
                    .use(BaseKeymap)
                    .use(Banner)
                    .use(Button),
        }).build();
        const doc = deps.markupParser.parse(inBanner(inActions(buttons)));
        view = new EditorView(document.createElement('div'), {
            state: EditorState.create({
                schema: deps.schema,
                doc,
                plugins: deps.plugins,
                // After the first button.
                selection: TextSelection.create(doc, 3),
            }),
        });
        return view;
    }

    const actionsLabels = (editor: EditorView) => {
        const labels: string[] = [];
        editor.state.doc.firstChild?.lastChild?.forEach((button) =>
            labels.push(button.attrs.label),
        );
        return labels;
    };

    it.each([
        ['a letter', 'x'],
        ['the command menu trigger', '/'],
        ['a block input rule', '---'],
    ])('should ignore %s typed in the banner actions', (_, typed) => {
        const editor = createActionsView(':button[A] :button[B]');
        const doc = editor.state.doc;
        typeText(editor, typed);
        expect(editor.state.doc.eq(doc)).toBe(true);
    });

    it('should accept spaces between buttons without counting them as buttons', () => {
        const editor = createActionsView(':button[A] :button[B]');
        const markup = serializer.serialize(editor.state.doc);
        typeText(editor, ' x');
        const banner = editor.state.doc.child(0);
        expect(banner.child(0).child(1).text).toBe(' ');
        expect(bannerParts(banner).buttons).toEqual([0, 1]);
        expect(serializer.serialize(editor.state.doc)).toBe(markup);
    });

    it('should add no undo step when the command menu trigger is typed in the actions', () => {
        const editor = createActionsView(':button[A] :button[B]');
        editor.dispatch(editor.state.tr.setSelection(TextSelection.create(editor.state.doc, 4)));
        typeText(editor, '/');
        expect(undoDepth(editor.state)).toBe(0);
    });

    it('should keep the banner actions when pressing Enter in them', () => {
        const editor = createActionsView(':button[A] :button[B]');
        const doc = editor.state.doc;
        expect(pressKey(editor, {key: 'Enter'})).toBe(true);
        expect(editor.state.doc.eq(doc)).toBe(true);
    });

    it('should drop marks from the banner actions', () => {
        const editor = createActionsView(':button[A] :button[B]');
        const doc = editor.state.doc;
        editor.dispatch(editor.state.tr.addMark(2, 4, editor.state.schema.marks.strong.create()));
        expect(editor.state.doc.eq(doc)).toBe(true);
    });

    it('should keep the cursor before the next button when a middle button is deleted', () => {
        const editor = createActionsView(':button[A] :button[B] :button[C]');
        const {doc, tr} = editor.state;
        editor.dispatch(tr.setSelection(NodeSelection.create(doc, 3)).deleteSelection());

        expect(actionsLabels(editor)).toEqual(['A', 'C']);
        expect(editor.state.selection.$head.nodeAfter?.attrs.label).toBe('C');
    });

    it('should apply content DOM edits to the document', async () => {
        const editor = createNodeView(':::banner\nBefore\n:::');
        const paragraph = (editor.nodeDOM(0) as HTMLElement).querySelector(':scope > p');
        expect(paragraph).not.toBeNull();
        paragraph?.replaceChildren(document.createTextNode('After'));
        await expect.poll(() => editor.state.doc.firstChild?.textContent).toBe('After');
    });
});
