// @vitest-environment jsdom
import {EditorState as MarkupEditorState} from '@gravity-ui/markdown-editor/cm/state.js';
import {ExtensionsManager} from '@gravity-ui/markdown-editor/core';
import {
    BaseKeymap,
    Clipboard,
    ReactRenderStorage,
    ReactRendererExtension,
    findFakeParaPosForTextSelection,
    isGapCursorSelection,
} from '@gravity-ui/markdown-editor/extensions';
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
import {EditorView} from '@gravity-ui/markdown-editor/pm/view.js';
import {
    BaseNode,
    BaseSchemaSpecs,
    BlockquoteSpecs,
    BoldSpecs,
    CodeBlockSpecs,
    HeadingSpecs,
    LinkSpecs,
    ListsSpecs,
    boldMarkName,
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
} from './commands';
import {bannerParts} from './parts';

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

function run(editor: EditorView, command: Command) {
    return command(editor.state, editor.dispatch, editor);
}

function dimensions(editor: EditorView) {
    const {height, width} = editor.state.doc.firstChild?.attrs ?? {};
    return {height, width};
}

function createNodeView(markup: string) {
    const deps = new ExtensionsManager({
        extensions: (builder) =>
            builder
                .use(BaseSchemaSpecs, {})
                .use(ReactRendererExtension, new ReactRenderStorage())
                .use(Banner)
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

describe('Banner extension', () => {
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
        editor.dispatch(editor.state.tr.insertText(' [A]', 2 + 'Portal'.length));
        const edited = serializer.serialize(editor.state.doc);
        expect(edited).toBe(markup.replace('Portal', 'Portal \\[A\\]'));
        expect(markupParser.parse(edited).eq(editor.state.doc)).toBe(true);

        const container = document.createElement('div');
        container.append(
            DOMSerializer.fromSchema(schema).serializeFragment(editor.state.doc.content),
        );
        expect(
            container.querySelector('.g-md-banner-plugin__body > h1.g-md-banner-title-plugin')
                ?.textContent,
        ).toBe('Portal [A]');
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
        const event = new KeyboardEvent('keydown', {...init, bubbles: true, cancelable: true});
        editor.dom.dispatchEvent(event);
        expect(event.defaultPrevented).toBe(true);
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
            const press = () =>
                editor.dom.dispatchEvent(
                    new KeyboardEvent('keydown', {key: 'Delete', bubbles: true, cancelable: true}),
                );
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

    it.each([
        ['Backspace', {key: 'Backspace'}],
        ['Delete', {key: 'Delete'}],
        ['Ctrl-Backspace', {key: 'Backspace', ctrlKey: true}],
    ])('should remove the banner with all its text selected on %s', (_name, init) => {
        const editor = createNodeView(
            ':::banner\n::banner-title[Title]\n:::banner-content\nDescription\n:::\n:::\n\nAfter',
        );
        const {doc} = editor.state;
        // The core tooltip turns a selected banner into this selection.
        const all = TextSelection.between(doc.resolve(1), doc.resolve(doc.child(0).nodeSize - 1));
        editor.dispatch(editor.state.tr.setSelection(all));
        editor.dom.dispatchEvent(
            new KeyboardEvent('keydown', {...init, bubbles: true, cancelable: true}),
        );
        expect(editor.state.doc.toString()).toBe('doc(paragraph("After"))');
        expect(editor.state.selection.head).toBe(1);
    });

    it('should keep the banner when its text is selected in part', () => {
        const editor = createNodeView(
            ':::banner\n::banner-title[Title]\n:::banner-content\nDescription\n:::\n:::\n\nAfter',
        );
        editor.dispatch(
            editor.state.tr.setSelection(TextSelection.create(editor.state.doc, 2, 20)),
        );
        editor.dom.dispatchEvent(
            new KeyboardEvent('keydown', {key: 'Delete', bubbles: true, cancelable: true}),
        );
        expect(editor.state.doc.firstChild?.type.name).toBe(bannerNodeName);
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
        const event = new KeyboardEvent('keydown', {
            ...init,
            ctrlKey: true,
            bubbles: true,
            cancelable: true,
        });
        editor.dom.dispatchEvent(event);
        expect(event.defaultPrevented).toBe(gap !== null);
        const {selection} = editor.state;
        expect(isGapCursorSelection(selection) ? selection.pos : null).toBe(gap);
    });

    const imageBanner = (src: string) =>
        `:::banner\n::banner-title[Title]\n::banner-image{src="${src}"}\n:::\n\nAfter`;
    const pressKey = (editor: EditorView, key: string, ctrlKey = false) => {
        const event = new KeyboardEvent('keydown', {key, ctrlKey, bubbles: true, cancelable: true});
        editor.dom.dispatchEvent(event);
        return event.defaultPrevented;
    };

    it.each(['/a.png', ''])('should select the banner image %j on Delete before it', (src) => {
        const editor = createNodeView(imageBanner(src));
        editor.dispatch(editor.state.tr.setSelection(TextSelection.create(editor.state.doc, 7)));
        expect(pressKey(editor, 'Delete')).toBe(true);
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
        editor.dispatch(editor.state.tr.setSelection(NodeSelection.create(editor.state.doc, 8)));
        expect(pressKey(editor, key, ctrlKey)).toBe(true);
        const {selection} = editor.state;
        expect(selection instanceof NodeSelection && selection.node.attrs.src).toBeNull();
        expect(selection.from).toBe(8);
        pressKey(editor, key, ctrlKey);
        expect(editor.state.doc.toString()).toBe(
            'doc(banner(g_md_banner_title("Title")), paragraph("After"))',
        );
    });

    it.each([
        ['ArrowRight', '\n\nAfter', 11],
        ['ArrowDown', '', 10],
        ['ArrowLeft', '', 7],
    ])('should leave a selected banner image on %s', (key, after, pos) => {
        const editor = createNodeView(imageBanner('/a.png').replace('\n\nAfter', after));
        editor.dispatch(editor.state.tr.setSelection(NodeSelection.create(editor.state.doc, 8)));
        expect(pressKey(editor, key)).toBe(true);
        expect(editor.state.selection.head).toBe(pos);
        expect(isGapCursorSelection(editor.state.selection)).toBe(key === 'ArrowDown');
    });

    it('should remove the buttons one by one and leave the row on Ctrl-Backspace', () => {
        const deps = new ExtensionsManager({
            extensions: (builder) =>
                builder
                    .use(BaseSchemaSpecs, {})
                    .use(ReactRendererExtension, new ReactRenderStorage())
                    .use(Banner)
                    .use(Button)
                    .use(BaseKeymap),
        }).build();
        const markup =
            ':::banner\n::banner-title[Title]\n:::banner-content\nDescription\n:::\n:button[A]{view="action" color="blue"} :button[B]{view="normal" color="gray"}\n:::';
        view = new EditorView(document.createElement('div'), {
            state: EditorState.create({
                schema: deps.schema,
                doc: deps.markupParser.parse(markup),
                plugins: deps.plugins,
            }),
            nodeViews: deps.nodeViews,
        });
        const editor = view;
        editor.dispatch(editor.state.tr.setSelection(TextSelection.create(editor.state.doc, 27)));
        for (let press = 0; press < 6; press++) {
            const event = new KeyboardEvent('keydown', {
                key: 'Backspace',
                ctrlKey: true,
                bubbles: true,
                cancelable: true,
            });
            editor.dom.dispatchEvent(event);
            expect(event.defaultPrevented).toBe(true);
        }
        expect(deps.serializer.serialize(editor.state.doc)).not.toContain(':button');
        expect(editor.state.doc.textContent).toBe('TitleDescription');
        expect(editor.state.selection.head).toBe(21);
    });

    it('should remove an empty line after a banner on Backspace', () => {
        const editor = createNodeView(':::banner\n::banner-title[Title]\n:::');
        const {paragraph} = editor.state.schema.nodes;
        editor.dispatch(editor.state.tr.insert(9, paragraph.create()));
        editor.dispatch(editor.state.tr.setSelection(TextSelection.create(editor.state.doc, 10)));
        editor.dom.dispatchEvent(
            new KeyboardEvent('keydown', {key: 'Backspace', bubbles: true, cancelable: true}),
        );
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
        const event = new KeyboardEvent('keydown', {
            key: 'Backspace',
            bubbles: true,
            cancelable: true,
        });
        editor.dom.dispatchEvent(event);
        expect(event.defaultPrevented).toBe(true);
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
        editor.dom.dispatchEvent(
            new KeyboardEvent('keydown', {key: 'Backspace', bubbles: true, cancelable: true}),
        );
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
        const doc = markupParser.parse(source);
        expect(doc.firstChild?.attrs.alt).toBe('First\nsecond');
        expect(doc.firstChild?.attrs.title).toBe('First\r\nsecond');
        const saved = serializer.serialize(doc);
        expect(saved).toBe('::banner-image[First&#10;second](/team.png "First&#13;&#10;second")');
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
        const doc = markupParser.parse(source);
        const saved = serializer.serialize(doc);
        expect(saved).toBe(expected);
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
        ':::banner-content\n- One\n- Two\n:::',
        ':::banner-content\n> Quoted **text**\n:::',
        ':::banner-content\n:::banner-content\nNested\n:::\n:::',
        String.raw`::banner-image{src="/team.png?a=1&b=2" alt="A &amp; B \\\"team\\\"" title="[Team]"}`,
    ])('should preserve nested blocks and image attributes in %j', (part) => {
        const doc = markupParser.parse(`:::banner\n\n${part}\n\n:::`);
        expect(doc.firstChild?.firstChild?.type.name).toBe(
            part.startsWith('::banner-image') ? bannerImageTokenName : bannerContentTokenName,
        );
        expect(markupParser.parse(serializer.serialize(doc)).eq(doc)).toBe(true);
    });

    it('should preserve alignment through Markdown and undo each change separately', () => {
        const editor = createView(':::banner\n\nText\n\n:::');
        const initial = editor.state.doc;
        run(editor, setBannerLayout(0, 'halign', 'end'));
        const horizontal = editor.state.doc;
        run(editor, setBannerLayout(0, 'valign', 'bottom'));
        const aligned = editor.state.doc;
        const markup = serializer.serialize(aligned);
        expect(markup).toContain('halign="end" valign="bottom"');
        expect(markupParser.parse(markup).eq(aligned)).toBe(true);
        run(editor, undo);
        expect(editor.state.doc.eq(horizontal)).toBe(true);
        run(editor, undo);
        expect(editor.state.doc.eq(initial)).toBe(true);
        run(editor, redo);
        run(editor, redo);
        expect(editor.state.doc.eq(aligned)).toBe(true);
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
            (editor.nodeDOM(pos) as HTMLElement).querySelector(
                '.g-md-banner-plugin.ProseMirror-selectednode',
            ),
        ).not.toBeNull();
        expect(editor.state.selection).toBeInstanceOf(NodeSelection);
    });

    it('should keep the styles of node decorations when the image changes', () => {
        const editor = createNodeView(':::banner\n:::');
        const dom = editor.nodeDOM(0) as HTMLElement;
        const banner = dom.querySelector<HTMLElement>('.g-md-banner-plugin');
        dom.style.outline = '2px solid red';
        const image = 'https://example.com/a.png';
        expect(run(editor, setBannerBackground(0, {'bg-image': image}))).toBe(true);
        expect(banner?.style.backgroundImage).toContain(image);
        expect(run(editor, setBannerBackground(0, {'bg-image': null}))).toBe(true);
        expect(banner?.style.backgroundImage).toBe('');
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

    it('should apply content DOM edits to the document', async () => {
        const editor = createNodeView(':::banner\nBefore\n:::');
        const paragraph = (editor.nodeDOM(0) as HTMLElement).querySelector(
            '.g-md-banner-plugin__body > p',
        );
        expect(paragraph).not.toBeNull();
        paragraph?.replaceChildren(document.createTextNode('After'));
        await expect.poll(() => editor.state.doc.firstChild?.textContent).toBe('After');
    });
});
