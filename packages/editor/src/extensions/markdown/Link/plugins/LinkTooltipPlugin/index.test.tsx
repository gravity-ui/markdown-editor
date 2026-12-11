import {ThemeProvider} from '@gravity-ui/uikit';
import {EditorState, TextSelection} from 'prosemirror-state';
import {builders} from 'prosemirror-test-builder';
import {EditorView} from 'prosemirror-view';
import {type Root, createRoot} from 'react-dom/client';
import {Simulate, act} from 'react-dom/test-utils';
import {afterEach, assert, beforeEach, describe, expect, it, vi} from 'vitest';

import {ExtensionsManager} from '../../../../../core';
import {ReactRenderStorage, ReactRendererComponent} from '../../../../../modules/react-renderer';
import {BaseNode, BaseSchemaSpecs} from '../../../../base/specs';
import {ReactRendererExtension} from '../../../../behavior/ReactRenderer';
import {BoldSpecs, boldType} from '../../../Bold/BoldSpecs';
import {ImageSpecs} from '../../../Image/ImageSpecs';
import {LinkAttr, LinkSpecs, linkType} from '../../LinkSpecs';
import {addEmptyLink} from '../../actions/linkEnhanceActions';

import {linkTooltipPlugin} from './index';

describe('link tooltip URL editing', () => {
    let deps: ReturnType<ExtensionsManager['build']>;
    let view: EditorView;
    let root: Root;
    let editorContainer: HTMLDivElement;
    let rendererContainer: HTMLDivElement;
    let linkPosition: number;
    let updatePosition: number;

    beforeEach(async () => {
        vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
        const storage = new ReactRenderStorage();
        deps = new ExtensionsManager({
            extensions: (builder) =>
                builder
                    .use(BaseSchemaSpecs, {})
                    .use(LinkSpecs)
                    .use(BoldSpecs)
                    .use(ImageSpecs)
                    .use(ReactRendererExtension, storage)
                    .addPlugin(linkTooltipPlugin),
        }).build();
        const {doc, p} = builders(deps.schema, {p: {nodeType: BaseNode.Paragraph}});
        const documentNode = doc(p('before <from>a<to> after'), p('other<update>'));
        linkPosition = documentNode.tag.from;
        updatePosition = documentNode.tag.update;
        editorContainer = document.createElement('div');
        rendererContainer = document.createElement('div');
        document.body.append(editorContainer, rendererContainer);
        root = createRoot(rendererContainer);
        view = new EditorView(editorContainer, {
            state: EditorState.create({
                schema: deps.schema,
                doc: documentNode,
                selection: TextSelection.create(
                    documentNode,
                    documentNode.tag.from,
                    documentNode.tag.to,
                ),
                plugins: deps.plugins,
            }),
        });

        await act(async () => {
            root.render(
                <ThemeProvider>
                    <ReactRendererComponent storage={storage} />
                </ThemeProvider>,
            );
            addEmptyLink(view.state, (tr) => view.dispatch(tr));
        });
    });

    afterEach(async () => {
        await act(async () => {
            view.destroy();
            root.unmount();
        });
        editorContainer.remove();
        rendererContainer.remove();
        vi.unstubAllGlobals();
        vi.restoreAllMocks();
    });

    it('should preserve and save the typed URL after an unrelated editor update', async () => {
        const input = document.querySelector<HTMLInputElement>('.g-md-link-tooltip-view input');
        if (!input) throw new Error('Link tooltip input is missing');

        await act(async () => {
            input.value = 'https://example.com';
            Simulate.change(input);
        });
        expect(input.value).toBe('https://example.com');

        await act(async () => {
            view.dispatch(view.state.tr.insertText('!', updatePosition));
        });
        expect(input.value).toBe('https://example.com');

        expect(document.activeElement).toBe(input);
        await act(async () => Simulate.keyDown(input, {key: 'Enter'}));
        expect(deps.serializer.serialize(view.state.doc)).toBe(
            'before [a](https://example.com) after\n\nother!',
        );
        expect(document.querySelector('.g-md-link-tooltip-view')).toBeNull();
        expect(document.activeElement).toBe(view.dom);
    });

    it.each([
        {edge: 'start', offset: 0},
        {edge: 'end', offset: 1},
    ])(
        'should reopen and edit a saved single-character link when clicked at its $edge',
        async ({offset}) => {
            const originalUrl = 'https://example.com';
            const updatedUrl = 'https://example.org';
            const input = document.querySelector<HTMLInputElement>('.g-md-link-tooltip-view input');
            assert(input);
            await act(async () => {
                input.value = originalUrl;
                Simulate.change(input);
            });
            await act(async () => Simulate.keyDown(input, {key: 'Enter'}));

            await clickLinkAt(linkPosition + offset);

            const reopenedInput = document.querySelector<HTMLInputElement>(
                '.g-md-link-tooltip-view input',
            );
            assert(reopenedInput);
            expect(reopenedInput.value).toBe(originalUrl);
            await act(async () => {
                reopenedInput.value = updatedUrl;
                Simulate.change(reopenedInput);
            });
            await act(async () => Simulate.keyDown(reopenedInput, {key: 'Enter'}));
            expect(view.dom.querySelector('a')?.getAttribute('href')).toBe(updatedUrl);
            expect(document.querySelector('.g-md-link-tooltip-view')).toBeNull();
        },
    );

    it('should open a saved link when a focus listener changes the document', async () => {
        const url = 'https://example.com';
        const tr = view.state.tr.addMark(
            linkPosition,
            linkPosition + 1,
            linkType(deps.schema).create({[LinkAttr.Href]: url}),
        );
        await act(async () => view.dispatch(tr.setSelection(TextSelection.create(tr.doc, 1))));
        expect(view.hasFocus()).toBe(false);
        view.dom.addEventListener(
            'focus',
            () => view.dispatch(view.state.tr.insertText('!', updatePosition)),
            {once: true},
        );

        await clickLinkAt(linkPosition);

        expect(deps.serializer.serialize(view.state.doc)).toBe(
            'before [a](https://example.com) after\n\nother!',
        );
        expect(
            document.querySelector<HTMLInputElement>('.g-md-link-tooltip-view input')?.value,
        ).toBe(url);
    });

    it('should open a saved link made of one composed character', async () => {
        const url = 'https://example.com';
        const text = '👩‍💻';
        const mark = linkType(deps.schema).create({[LinkAttr.Href]: url});
        const tr = view.state.tr.replaceWith(
            linkPosition,
            linkPosition + 1,
            deps.schema.text(text, [mark]),
        );
        await act(async () => view.dispatch(tr.setSelection(TextSelection.create(tr.doc, 1))));

        expect(view.dom.querySelector('a')?.textContent).toBe(text);
        await clickLinkAt(linkPosition);
        expect(
            document.querySelector<HTMLInputElement>('.g-md-link-tooltip-view input')?.value,
        ).toBe(url);
    });

    it('should update the URL across formatted parts of a composed character', async () => {
        const url = 'https://example.com';
        const updatedUrl = 'https://example.org';
        const link = linkType(deps.schema).create({[LinkAttr.Href]: url});
        const bold = boldType(deps.schema).create();
        const tr = view.state.tr.replaceWith(linkPosition, linkPosition + 1, [
            deps.schema.text('e', [link]),
            deps.schema.text('\u0301', [link, bold]),
        ]);
        await act(async () => view.dispatch(tr.setSelection(TextSelection.create(tr.doc, 1))));

        await clickLinkAt(linkPosition);
        const input = document.querySelector<HTMLInputElement>('.g-md-link-tooltip-view input');
        assert(input);
        await act(async () => {
            input.value = updatedUrl;
            Simulate.change(input);
        });
        await act(async () => Simulate.keyDown(input, {key: 'Enter'}));

        const anchors = [...view.dom.querySelectorAll('a')];
        expect(anchors.map((anchor) => anchor.getAttribute('href'))).toEqual([updatedUrl]);
        expect(anchors[0]?.textContent).toBe('e\u0301');
        expect(anchors[0]?.querySelector('strong')?.textContent).toBe('\u0301');
    });

    it('should close the link tooltip when typing moves the cursor past the link', async () => {
        const linkEnd = linkPosition + 1;
        const mark = linkType(deps.schema).create({[LinkAttr.Href]: 'https://example.com'});
        const tr = view.state.tr.addMark(linkPosition, linkEnd, mark);
        await act(async () => view.dispatch(tr.setSelection(TextSelection.create(tr.doc, 1))));

        await clickLinkAt(linkEnd);
        expect(document.querySelector('.g-md-link-tooltip-view input')).not.toBeNull();
        const input = view.state.tr.insertText('!', linkEnd);
        expect(input.selectionSet).toBe(false);
        await act(async () => view.dispatch(input));

        expect(view.state.selection.from).toBe(linkEnd + 1);
        expect(document.querySelector('.g-md-link-tooltip-view input')).toBeNull();
    });

    async function clickLinkAt(pos: number) {
        const anchor = view.dom.querySelector('a');
        assert(anchor);
        vi.spyOn(view, 'posAtCoords').mockReturnValue({pos, inside: linkPosition});
        // ProseMirror invokes handleClick on mouseup after tracking mousedown.
        await act(async () => {
            anchor.dispatchEvent(new MouseEvent('mousedown', {bubbles: true}));
            anchor.dispatchEvent(new MouseEvent('mouseup', {bubbles: true}));
        });
    }
});
