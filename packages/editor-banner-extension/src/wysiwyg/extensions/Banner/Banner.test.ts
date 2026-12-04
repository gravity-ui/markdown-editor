// @vitest-environment jsdom
import {GapCursorSelection} from '@gravity-ui/markdown-editor';
import {EditorState as MarkupEditorState} from '@gravity-ui/markdown-editor/cm/state.js';
import {ExtensionsManager, bindActions} from '@gravity-ui/markdown-editor/core';
import {
    Autocomplete,
    BaseKeymap,
    Blockquote,
    Bold,
    Clipboard,
    CommandMenu,
    History,
    HorizontalRule,
    Link,
    Mark,
    ReactRenderStorage,
    ReactRendererExtension,
    Selection as SelectionExtension,
} from '@gravity-ui/markdown-editor/extensions';
import {FoldingHeading} from '@gravity-ui/markdown-editor/extensions/additional/FoldingHeading/index.js';
import {baseKeymap, lift} from '@gravity-ui/markdown-editor/pm/commands.js';
import {history, redo, undo, undoDepth} from '@gravity-ui/markdown-editor/pm/history.js';
import {DOMParser, DOMSerializer, Fragment} from '@gravity-ui/markdown-editor/pm/model.js';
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
    bannerTitleClassName,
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
} from './commands';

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

function typeText(editor: EditorView, typed: string) {
    for (const text of typed) {
        const {from, to} = editor.state.selection;
        if (!editor.someProp('handleTextInput', (handle) => handle(editor, from, to, text))) {
            editor.dispatch(editor.state.tr.insertText(text, from, to));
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
        expect(doc.firstChild?.attrs).toEqual({height, width, ...bannerBackgroundDefaults});
        expect(serializer.serialize(doc)).toBe(source);
        const container = document.createElement('div');
        container.append(DOMSerializer.fromSchema(schema).serializeFragment(doc.content));
        expect(DOMParser.fromSchema(schema).parse(container).toJSON()).toEqual(doc.toJSON());
    });

    it('should parse and serialize the document tree', () => {
        const {doc, p, b, banner, content} = builders<'doc' | 'p' | 'banner' | 'content', 'b'>(
            schema,
            {
                doc: {nodeType: BaseNode.Doc},
                p: {nodeType: BaseNode.Paragraph},
                b: {markType: boldMarkName},
                banner: {nodeType: bannerNodeName, height: 'm', width: 's'},
                content: {nodeType: bannerContentTokenName},
            },
        );
        const markup =
            ':::banner{height="m" width="s"}\n\n:::banner-content\n\nKeep **text**\n\n:::\n\n:::\n\nAfter';
        const expected = doc(banner(content(p('Keep ', b('text')))), p('After'));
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
        ['Enter', 4],
        ['Delete', 7],
        ['Backspace', 10],
    ] as const)('should keep the title and description when pressing %s', (key, cursor) => {
        const editor = createNodeView(
            ':::banner\n::banner-title[Title]\n:::banner-content\nDescription\n:::\n:::',
        );
        const {doc, tr} = editor.state;
        editor.dispatch(tr.setSelection(TextSelection.create(doc, cursor)));
        editor.dom.dispatchEvent(
            new KeyboardEvent('keydown', {key, bubbles: true, cancelable: true}),
        );
        expect(editor.state.doc.eq(doc)).toBe(true);
    });

    it('should allow typing into an empty description after reopening it', () => {
        const editor = createView(':::banner\n:::banner-content\n:::\n:::');
        const {doc, tr} = editor.state;
        expect(markupParser.parse(serializer.serialize(doc)).eq(doc)).toBe(true);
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

    it('should preserve empty banner directives', () => {
        const parts = ['::banner-title[]', ':::banner-content\n\n:::', '::banner-image[]()'];
        const markup = [':::banner{height="s" width="m"}', ...parts, ':::'].join('\n\n');
        expect(serializer.serialize(markupParser.parse(markup))).toBe(markup);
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

    it('should use the same defaults in the schema and parser', () => {
        const defaults = {...bannerDefaults, ...bannerBackgroundDefaults};
        expect(schema.nodes.banner.create().attrs).toEqual(defaults);
        expect(markupParser.parse(':::banner\n:::').firstChild?.attrs).toEqual(defaults);
    });

    it('should preserve query delimiters in background image markup', () => {
        const source =
            ':::banner{height="s" width="m" bg-image="https://cdn.example.com/a.png?w=1200&q=80"}\n\n:::';
        expect(serializer.serialize(markupParser.parse(source))).toBe(source);
    });

    it('should insert the same dimensions in both editor modes', () => {
        const state = MarkupEditorState.create();
        let markup = '';
        insertBannerMarkup({
            state,
            dispatch: (tr) => {
                markup = tr.state.doc.toString();
            },
        });
        expect(markupParser.parse(markup).firstChild?.attrs).toEqual(
            schema.nodes.banner.create().attrs,
        );
    });

    it('should skip an unsupported attribute and use the default for an unsupported value', () => {
        expect(
            serializer.serialize(markupParser.parse(':::banner{height="xl" color="red"}\n:::')),
        ).toBe(':::banner{height="s" width="m"}\n\n:::');
    });

    it.each([
        ':::banner\n:::banner-content\nText **with formatting**\n:::\n:::',
        ':::banner\n:::banner-content\nText!\n[link](url)\n:::\n:::',
        '> :::banner\n> :button[Text]\n> :::',
        '- :::banner\n  :button[Text]\n  :::',
    ])('should round trip child blocks in %j', (markup) => {
        const doc = markupParser.parse(markup);
        expect(markupParser.parse(serializer.serialize(doc)).toJSON()).toEqual(doc.toJSON());
    });

    it.each([':::banner\n- a\n- b\n:::', ':::banner\n1. a\n2. b\n:::', ':::banner\n> a\n:::'])(
        'should close the banner right after a dropped child block in %j',
        (markup) => {
            const doc = markupParser.parse(`${markup}\n\nAfter`);
            expect(doc.childCount).toBe(2);
            expect(doc.child(0).type.name).toBe('banner');
            expect(doc.child(0).toString()).toBe('banner(paragraph)');
            expect(doc.child(1).textContent).toBe('After');
        },
    );

    it('should put the image last in the document and in the markup', () => {
        const parts = [
            '::banner-title[Title]',
            ':::banner-content\n\nDescription\n\n:::',
            ':button[Buttons]{view="action" color="standard"}',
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
            inBanner('# Heading\n\n- item\n\n> quote\n\n```\ncode\n```\n\n:button[Text]'),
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
        [
            'two button rows',
            () => [schema.nodes.paragraph.create(), schema.nodes.paragraph.create()],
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
            inBanner(':::banner-content\nText\n:::'),
            'Text',
            'start',
            [baseKeymap.Backspace],
        ],
        [
            'Enter in an empty description paragraph',
            inBanner(':::banner-content\nA\n\nB\n:::'),
            'A',
            'end',
            [baseKeymap.Enter, baseKeymap.Enter],
        ],
        [
            'lift in a description paragraph',
            inBanner(':::banner-content\nText\n:::'),
            'Text',
            'start',
            [lift],
        ],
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
    ])('should drop %j from a banner and keep the banner', (block) => {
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
        expect(doc.toString()).toBe(
            `doc(banner(${bannerTitleTokenName}("Title")), paragraph("After"))`,
        );
    });

    it('should preserve child blocks when changing dimensions', () => {
        const editor = createView(':::banner\n:::banner-content\nKeep **text**\n:::\n:::');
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

    it('should insert a banner and undo the insertion', () => {
        const editor = createView('');
        editor.dispatch(editor.state.tr.setSelection(TextSelection.create(editor.state.doc, 1)));
        expect(run(editor, insertBanner)).toBe(true);
        expect(editor.state.doc.firstChild?.type.name).toBe('banner');
        expect(dimensions(editor)).toEqual(bannerDefaults);
        expect(undo(editor.state, editor.dispatch)).toBe(true);
        expect(editor.state.doc.firstChild?.type.name).toBe('paragraph');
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
        const {doc, selection} = editor.state;
        const banner = doc.child(pos === 1 ? 0 : 1);
        expect(doc.textContent.replace(banner.textContent, '')).toBe('abc');
        expect(selection.$from.node(1)).toBe(banner);
    });

    it('should insert a banner with a title, a description and the first button', () => {
        const deps = new ExtensionsManager({
            extensions: (builder) =>
                builder.use(BaseSchemaSpecs, {}).use(BannerSpecs).use(ButtonSpecs),
        }).buildDeps();
        let markup = '';
        insertBannerMarkup({
            state: MarkupEditorState.create(),
            dispatch: (tr) => {
                markup = tr.state.doc.toString();
            },
        });
        const empty = deps.markupParser.parse('');
        let doc = empty;
        insertBanner(
            EditorState.create({doc: empty, selection: TextSelection.atStart(empty)}),
            (tr) => {
                doc = tr.doc;
                expect(tr.selection.content().content.firstChild?.textContent).toBe(
                    doc.firstChild?.firstChild?.textContent,
                );
            },
        );
        expect(deps.serializer.serialize(doc)).toBe(markup.trim());
        expect(markup).toContain(':::banner-content');
        expect(markup).toContain(':button[');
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
                doc: deps.markupParser.parse(':::banner\n:::banner-content\nOne\n\nTwo\n:::\n:::'),
                plugins: deps.plugins,
            }),
        });
        view = editor;
        // From "ne" in the first paragraph to "Tw" in the second one.
        editor.dispatch(
            editor.state.tr.setSelection(TextSelection.create(editor.state.doc, 4, 10)),
        );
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

    it.each([
        ['outside a banner', 'Before', ['undo', 'bold', 'mark', 'quote']],
        ['in the banner title', 'Title', ['undo']],
        ['in the banner description', 'Description', ['undo', 'bold']],
        ['in the banner button paragraph', 'Buttons', ['undo']],
    ])('should enable only the allowed actions %s', (_, text, expected) => {
        const deps = new ExtensionsManager({
            extensions: (builder) =>
                builder
                    .use(BaseSchemaSpecs, {})
                    .use(ReactRendererExtension, new ReactRenderStorage())
                    .use(History, {})
                    .use(Bold, {})
                    .use(Mark)
                    .use(Blockquote, {})
                    .use(Banner)
                    .use(Button),
        }).build();
        const doc = deps.markupParser.parse(
            'Before\n\n' +
                inBanner(
                    '::banner-title[Title]\n\n:::banner-content\nDescription\n:::\n\n:button[Buttons]',
                ),
        );
        let pos = 0;
        doc.descendants((node, nodePos) => {
            if ((node.text ?? node.attrs.label) === text) pos = nodePos + 1;
        });
        view = new EditorView(document.createElement('div'), {
            state: EditorState.create({
                schema: deps.schema,
                doc,
                plugins: deps.plugins,
                selection: TextSelection.create(doc, pos),
            }),
        });
        view.dispatch(view.state.tr.insertText('x'));
        const actions = bindActions(deps.rawActions)(view);
        expect(
            ['undo', 'bold', 'mark', 'quote'].filter((name) => actions[name].isEnable()),
        ).toEqual(expected);
    });

    function selectBannerPart(markup: string, part = bannerImageTokenName) {
        const deps = new ExtensionsManager({
            extensions: (builder) =>
                builder
                    .use(BaseSchemaSpecs, {})
                    .use(ReactRendererExtension, new ReactRenderStorage())
                    .use(History, {})
                    .use(HorizontalRule, {})
                    .use(Clipboard, {})
                    .use(Banner),
        }).build();
        view = new EditorView(document.createElement('div'), {
            state: EditorState.create({
                schema: deps.schema,
                doc: deps.markupParser.parse(inBanner(markup)),
                plugins: deps.plugins,
            }),
        });
        // A history entry for `undo`.
        run(view, setBannerDimension(0, 'height', 'l'));
        let pos = 0;
        view.state.doc.descendants((node, nodePos) => {
            if (node.type.name === part) pos = nodePos;
        });
        view.dispatch(view.state.tr.setSelection(NodeSelection.create(view.state.doc, pos)));
        return {editor: view, rawActions: deps.rawActions};
    }

    it('should disable the actions that replace the selected banner image with a block', () => {
        const {editor, rawActions} = selectBannerPart('::banner-image[Team](/team.png)');
        const actions = bindActions(rawActions)(editor);
        expect(['undo', 'hRule'].filter((name) => actions[name].isEnable())).toEqual(['undo']);
    });

    it.each<[string, Command, string]>([
        ['Enter', baseKeymap.Enter, bannerImageTokenName],
        [
            'paste',
            (_state, _dispatch, editor) => {
                const clipboardData = {
                    getData: (type: string) => (type === 'text/plain' ? 'Pasted' : ''),
                    types: ['text/plain'],
                    files: [],
                    items: [],
                };
                const event = {clipboardData, preventDefault() {}} as unknown as ClipboardEvent;
                return Boolean(
                    editor?.someProp('handleDOMEvents', (handlers) =>
                        handlers.paste?.(editor, event),
                    ),
                );
            },
            bannerImageTokenName,
        ],
    ])('should keep the banner whole on %s over the selected banner image', (_, command, last) => {
        const {editor} = selectBannerPart(
            '::banner-image[Team](/team.png)\n\n::banner-title[Title]',
        );
        run(editor, command);
        expect(editor.state.doc.toString()).toBe(
            `doc(banner(${bannerTitleTokenName}("Title"), ${last}))`,
        );
    });

    it('should ignore typing over the selected banner image', () => {
        const {editor} = selectBannerPart(
            '::banner-image[Team](/team.png)\n\n::banner-title[Title]',
        );
        const before = editor.state.doc;
        typeText(editor, 'x');
        expect(editor.state.doc.eq(before)).toBe(true);
    });

    it('should keep the banner whole on typing over the selected banner title', () => {
        const {editor} = selectBannerPart(
            '::banner-title[Title]\n\n:::banner-content\nDescription\n:::',
            bannerTitleTokenName,
        );
        const before = editor.state.doc;
        editor.dispatch(editor.state.tr.insertText('x'));
        expect(editor.state.doc.eq(before)).toBe(true);
    });

    it.each([
        ['---', 2, '---Title'],
        [' [a](/b) ', 7, 'Title [a](/b) '],
    ])('should keep %j typed in the banner title as text', (typed, pos, expected) => {
        const deps = new ExtensionsManager({
            extensions: (builder) =>
                builder
                    .use(BaseSchemaSpecs, {})
                    .use(CodeSpecs)
                    .use(ReactRendererExtension, new ReactRenderStorage())
                    .use(HorizontalRule, {})
                    .use(Link, {})
                    .use(Banner),
        }).build();
        const doc = deps.markupParser.parse(inBanner('::banner-title[Title]'));
        const editor = new EditorView(document.createElement('div'), {
            state: EditorState.create({
                schema: deps.schema,
                doc,
                plugins: deps.plugins,
                selection: TextSelection.create(doc, pos),
            }),
        });
        view = editor;
        typeText(editor, typed);
        expect(editor.state.doc.toString()).toBe(
            `doc(banner(${bannerTitleTokenName}(${JSON.stringify(expected)})))`,
        );
    });

    it('should delete the selected banner image on Backspace', () => {
        const {editor} = selectBannerPart(
            '::banner-image[Team](/team.png)\n\n::banner-title[Title]',
        );
        run(editor, baseKeymap.Backspace);
        expect(editor.state.doc.toString()).toBe(`doc(banner(${bannerTitleTokenName}("Title")))`);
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
        expect(description(editor).toString()).toBe(
            `${bannerContentTokenName}(paragraph(strong("b"), " m s p  end"))`,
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

    it.each([true, false])(
        'should drop a folding heading from the banner description',
        (foldingFirst) => {
            const editor = createDescriptionView(
                inBanner(':::banner-content\n#+ Heading\n\nText\n:::'),
                {foldingFirst},
            );
            expect(description(editor).toString()).toBe(
                `${bannerContentTokenName}(paragraph("Text"))`,
            );
        },
    );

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
            'paragraph("Description")',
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
            'paragraph(strong("Des"), "cription")',
        ],
        [
            'a folding heading',
            (editor) =>
                editor.dispatch(
                    editor.state.tr
                        .setNodeMarkup(2, editor.state.schema.nodes.heading, {level: 2})
                        .setNodeAttribute(2, YfmHeadingAttr.Folding, true),
                ),
            'paragraph',
        ],
    ])('should remove %s from the banner description', (_, change, expected) => {
        const editor = createDescriptionView(inBanner(':::banner-content\nDescription\n:::'));
        change(editor);
        expect(description(editor).toString()).toBe(`${bannerContentTokenName}(${expected})`);
    });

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
        expect(editor.state.doc.childCount).toBe(1);
        expect(editor.state.doc.firstChild?.type.name).toBe(bannerNodeName);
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

    function createButtonRowView(buttons: string) {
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
        const doc = deps.markupParser.parse(inBanner(buttons));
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

    const rowLabels = (editor: EditorView) => {
        const labels: string[] = [];
        editor.state.doc.firstChild?.lastChild?.forEach((child) =>
            labels.push(child.isText ? JSON.stringify(child.text) : child.attrs.label),
        );
        return labels;
    };

    it.each([
        ['a letter', 'x'],
        ['the command menu trigger', ' /'],
        ['a block input rule', '---'],
    ])('should drop %s typed in the banner button row', (_, typed) => {
        const editor = createButtonRowView(':button[A] :button[B]');
        const doc = editor.state.doc;
        typeText(editor, typed);
        expect(editor.state.doc.eq(doc)).toBe(true);
    });

    it('should add no undo step when the command menu trigger is typed in the button row', () => {
        const editor = createButtonRowView(':button[A] :button[B]');
        editor.dispatch(editor.state.tr.setSelection(TextSelection.create(editor.state.doc, 4)));
        typeText(editor, '/');
        expect(undoDepth(editor.state)).toBe(0);
    });

    it('should keep the banner button row when pressing Enter in it', () => {
        const editor = createButtonRowView(':button[A] :button[B]');
        const doc = editor.state.doc;
        editor.dom.dispatchEvent(
            new KeyboardEvent('keydown', {key: 'Enter', bubbles: true, cancelable: true}),
        );
        expect(editor.state.doc.eq(doc)).toBe(true);
    });

    it('should drop marks from the banner button row', () => {
        const editor = createButtonRowView(':button[A] :button[B]');
        const doc = editor.state.doc;
        editor.dispatch(editor.state.tr.addMark(2, 5, editor.state.schema.marks.strong.create()));
        expect(editor.state.doc.eq(doc)).toBe(true);
    });

    it('should keep the first three buttons of the button row separated by spaces', () => {
        const editor = createButtonRowView(':button[A] :button[B]');
        const button = (label: string) => editor.state.schema.nodes.button.create({label});
        const end = editor.state.doc.resolve(3).end();
        editor.dispatch(
            editor.state.tr.insert(end, [button('C'), button('D')]).insertText('x ', 3),
        );
        expect(rowLabels(editor)).toEqual(['A', '" "', 'B', '" "', 'C']);
    });

    it('should apply content DOM edits to the document', async () => {
        const editor = createNodeView(':::banner\n:::banner-content\nBefore\n:::\n:::');
        const paragraph = (editor.nodeDOM(0) as HTMLElement).querySelector('p');
        expect(paragraph).not.toBeNull();
        paragraph?.replaceChildren(document.createTextNode('After'));
        await expect.poll(() => editor.state.doc.firstChild?.textContent).toBe('After');
    });

    const endOf = (doc: EditorState['doc'], label: string) => {
        let end = 0;
        doc.descendants((node, pos) => {
            if ((node.text ?? node.attrs.label) === label) end = pos + node.nodeSize;
        });
        return end;
    };

    function createPasteView(markup: string, cursorAfter: string) {
        const deps = new ExtensionsManager({
            extensions: (builder) =>
                builder
                    .use(BaseSchemaSpecs, {})
                    .use(ReactRendererExtension, new ReactRenderStorage())
                    .use(BlockquoteSpecs)
                    .use(ListsSpecs)
                    .use(History, {})
                    .use(Clipboard, {})
                    .use(Banner)
                    .use(Button),
        }).build();
        const doc = deps.markupParser.parse(markup);
        view = new EditorView(document.createElement('div'), {
            state: EditorState.create({
                schema: deps.schema,
                doc,
                plugins: deps.plugins,
                selection: TextSelection.create(doc, endOf(doc, cursorAfter)),
            }),
        });
        return view;
    }

    function pasteData(editor: EditorView, data: Record<string, string>) {
        const clipboardData = {
            getData: (type: string) => data[type] ?? '',
            types: Object.keys(data),
            files: [],
            items: [],
        };
        const event = {clipboardData, preventDefault() {}} as unknown as ClipboardEvent;
        return editor.someProp('handleDOMEvents', (handlers) => handlers.paste?.(editor, event));
    }

    const pasteHtml = (editor: EditorView, html: string) =>
        editor.pasteHTML(html, new Event('paste') as ClipboardEvent);

    const listHtml = '<ul><li><p>one</p></li><li><blockquote><p>two</p></blockquote></li></ul>';

    it.each<[string, string, (editor: EditorView) => void, string, string]>([
        [
            'Markdown',
            'description',
            (editor) => pasteData(editor, {'text/yfm': '- one\n\n> two'}),
            ':::banner-content\nText\n:::',
            `${bannerContentTokenName}(paragraph("Text"), paragraph("one"), paragraph("two"))`,
        ],
        [
            'HTML',
            'description',
            (editor) => pasteHtml(editor, listHtml),
            ':::banner-content\nText\n:::',
            `${bannerContentTokenName}(paragraph("Textone"), paragraph("two"))`,
        ],
        [
            'plain text',
            'title',
            (editor) => pasteData(editor, {'text/plain': 'one\ntwo\n\nthree'}),
            '::banner-title[Text]',
            `${bannerTitleTokenName}("Textone two three")`,
        ],
        [
            'HTML',
            'title',
            (editor) => pasteHtml(editor, listHtml),
            '::banner-title[Text]',
            `${bannerTitleTokenName}("Textone two")`,
        ],
    ])(
        'should paste the text of %s blocks into the banner %s',
        (_, _target, paste, markup, expected) => {
            const editor = createPasteView(inBanner(markup), 'Text');
            paste(editor);
            expect(editor.state.doc.firstChild?.firstChild?.toString()).toBe(expected);
        },
    );

    it('should paste only the buttons into the banner button row', () => {
        const editor = createPasteView(inBanner(':button[A] :button[B]'), 'A');
        const button = (label: string) => schema.nodes.button.create({label});
        const row = schema.nodes.paragraph.create(null, [
            button('C'),
            schema.text(' text '),
            button('D'),
        ]);
        const container = document.createElement('div');
        container.append(DOMSerializer.fromSchema(schema).serializeFragment(Fragment.from(row)));
        pasteData(editor, {'text/plain': 'text'});
        expect(rowLabels(editor)).toEqual(['A', '" "', 'B']);
        pasteHtml(editor, container.innerHTML);
        expect(rowLabels(editor)).toEqual(['A', '" "', 'C', '" "', 'D']);
    });

    it('should ignore a paste with nothing for the banner over the selected banner image', () => {
        const {editor} = selectBannerPart(
            '::banner-image[Team](/team.png)\n\n::banner-title[Title]',
        );
        const before = editor.state.doc;
        pasteData(editor, {'text/yfm': 'One\n\n---'});
        expect(editor.state.doc).toBe(before);
    });

    it('should paste a folding heading into the banner description as a paragraph', () => {
        const editor = createDescriptionView(inBanner(':::banner-content\nText\n:::'), {pos: 7});
        pasteData(editor, {'text/yfm': '#+ Fold\n\nOne'});
        expect(description(editor).toString()).toBe(
            `${bannerContentTokenName}(paragraph("TextFold"), paragraph("One"))`,
        );
    });

    it('should remove banner parts pasted outside a banner', () => {
        const editor = createPasteView('Text', 'Text');
        pasteHtml(editor, `<p>One</p><h2 class="${bannerTitleClassName}">Title</h2><p>Two</p>`);
        expect(editor.state.doc.toString()).toBe('doc(paragraph("TextOne"), paragraph("Two"))');
    });

    it('should remove a banner part inserted outside a banner', () => {
        const editor = createPasteView('Text', 'Text');
        const {schema: editorSchema} = editor.state;
        const title = editorSchema.nodes[bannerTitleTokenName].create(null, editorSchema.text('T'));
        editor.dispatch(editor.state.tr.insert(0, title));
        expect(editor.state.doc.toString()).toBe('doc(paragraph("Text"))');
    });

    it('should paste buttons copied in the editor into the banner button row', () => {
        const editor = createPasteView(inBanner(':button[Z]'), 'Z');
        const button = (label: string) => `:button[${label}]{view="action" color="standard"}`;
        pasteData(editor, {'text/yfm': `${button('A')} ${button('B')}`});
        expect(rowLabels(editor)).toEqual(['Z', '" "', 'A', '" "', 'B']);
    });

    it('should leave a paste that fails to parse unchanged', () => {
        vi.spyOn(console, 'error').mockImplementation(() => {});
        const editor = createPasteView(inBanner(':::banner-content\nText\n:::'), 'Text');
        const {doc} = editor.state;
        expect(pasteData(editor, {'text/yfm': '| a | b |\n|---|---|\n| 1 | 2 |'})).toBeFalsy();
        expect(editor.state.doc).toBe(doc);
    });

    it('should undo a paste into the banner description in one step', () => {
        const editor = createPasteView(inBanner(':::banner-content\nText\n:::'), 'Text');
        const {doc} = editor.state;
        pasteData(editor, {'text/yfm': '- one\n\n> two'});
        expect(editor.state.doc.eq(doc)).toBe(false);
        undo(editor.state, editor.dispatch);
        expect(editor.state.doc.eq(doc)).toBe(true);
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
