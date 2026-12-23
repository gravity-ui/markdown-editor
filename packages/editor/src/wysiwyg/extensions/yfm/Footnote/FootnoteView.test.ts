import {EditorState, NodeSelection} from 'prosemirror-state';
import {EditorView} from 'prosemirror-view';
import {afterEach, describe, expect, it} from 'vitest';

import {ReactRenderStorage} from 'src/common/react-renderer';

import {ExtensionsManager} from '../../../core';
import {CommonMarkSpecsPreset} from '../../../presets/commonmark-specs';
import {ReactRendererExtension} from '../../behavior/ReactRenderer';

import {footnoteType} from './FootnoteSpecs';
import {footnoteDefinitions} from './definitions';

import {Footnote} from '.';

let view: EditorView | undefined;
afterEach(() => {
    view?.destroy();
    view = undefined;
    document.body.replaceChildren();
});

function mount(markup: string, editable = true) {
    const storage = new ReactRenderStorage();
    const config = new ExtensionsManager({
        extensions: (builder) =>
            builder
                .use(CommonMarkSpecsPreset, {})
                .use(ReactRendererExtension, storage)
                .use(Footnote),
    }).build();
    const host = document.createElement('div');
    document.body.append(host);
    view = new EditorView(host, {
        state: EditorState.create({
            doc: config.markupParser.parse(markup),
            plugins: config.plugins,
        }),
        nodeViews: config.nodeViews,
        editable: () => editable,
    });
    return {view, storage};
}

describe('Footnote view', () => {
    it('should expose a keyboard marker and an accessible formatted description', () => {
        mount('Text[*](*note).\n\n[*note]: **Bold** and [link](https://example.com).');
        const marker = document.querySelector<HTMLButtonElement>('.g-md-footnote__marker')!;
        const tooltip = document.querySelector<HTMLElement>('[role="tooltip"]')!;
        expect(marker.tagName).toBe('BUTTON');
        expect(marker.getAttribute('aria-describedby')).toBe(tooltip.id);
        expect(tooltip.hidden).toBe(true);
        marker.focus();
        expect(tooltip.hidden).toBe(false);
        expect(tooltip.querySelector('strong')?.textContent).toBe('Bold');
        expect(tooltip.querySelector('a')?.getAttribute('href')).toBe('https://example.com');
        marker.dispatchEvent(new KeyboardEvent('keydown', {key: 'Escape', bubbles: true}));
        expect(tooltip.hidden).toBe(true);
    });

    it('should dismiss a hovered tooltip with Escape outside the marker', () => {
        mount('[*](*note)\n\n[*note]: Text');
        const note = document.querySelector<HTMLElement>('.g-md-footnote')!;
        const tooltip = note.querySelector<HTMLElement>('[role="tooltip"]')!;
        note.dispatchEvent(new MouseEvent('mouseenter'));
        expect(tooltip.hidden).toBe(false);
        document.dispatchEvent(new KeyboardEvent('keydown', {key: 'Escape', bubbles: true}));
        expect(tooltip.hidden).toBe(true);
        note.dispatchEvent(new MouseEvent('mouseleave'));
        note.dispatchEvent(new MouseEvent('mouseenter'));
        expect(tooltip.hidden).toBe(false);
    });

    it('should update shared content and remove rendered items on destroy', () => {
        const {view: editor, storage} = mount('[*](*note)[Again](*note)\n\n[*note]: First');
        expect(
            [...document.querySelectorAll('.g-md-footnote__marker')].map(
                (element) => element.textContent,
            ),
        ).toEqual(['*', 'Again']);
        editor.dispatch(
            editor.state.tr.insert(
                1,
                footnoteType(editor.state.schema).create({key: 'note', label: '*'}),
            ),
        );
        expect(
            [...document.querySelectorAll('.g-md-footnote__marker')].map(
                (element) => element.textContent,
            ),
        ).toEqual(['*', '*', 'Again']);
        const definition = footnoteDefinitions(editor.state.doc).get('note')!;
        editor.dispatch(
            editor.state.tr.setNodeMarkup(definition.pos, undefined, {
                ...definition.node.attrs,
                content: '**Updated**',
            }),
        );
        expect(
            [...document.querySelectorAll('.g-md-footnote__content strong')].map(
                (element) => element.textContent,
            ),
        ).toEqual(['Updated', 'Updated', 'Updated']);
        expect(storage.getItems()).toHaveLength(3);
        editor.destroy();
        view = undefined;
        expect(storage.getItems()).toHaveLength(0);
    });

    it('should allow reading footnotes without opening an editor in read-only mode', () => {
        const {storage} = mount('[*](*note)\n\n[*note]: Text', false);
        const marker = document.querySelector<HTMLButtonElement>('.g-md-footnote__marker')!;
        marker.focus();
        marker.click();
        expect(document.querySelector<HTMLElement>('[role="tooltip"]')?.hidden).toBe(false);
        expect(storage.getItems()[0].render()).toBeNull();
    });

    it('should show the explanation without opening the form when keyboard selects a reference', () => {
        const {view: editor, storage} = mount('A[*](*note)b\n\n[*note]: Text');
        editor.focus();
        editor.dispatch(editor.state.tr.setSelection(NodeSelection.create(editor.state.doc, 2)));
        const tooltip = document.querySelector<HTMLElement>('[role="tooltip"]')!;
        expect(tooltip.hidden).toBe(false);
        expect(storage.getItems()[0].render()).toBeNull();
        const enter = new KeyboardEvent('keydown', {key: 'Enter', bubbles: true, cancelable: true});
        editor.dom.dispatchEvent(enter);
        expect(enter.defaultPrevented).toBe(true);
        expect(storage.getItems()[0].render()).not.toBeNull();
        expect(editor.state.doc.childCount).toBe(2);
    });

    it('should not open the form with Enter in read-only mode', () => {
        const {view: editor, storage} = mount('A[*](*note)b\n\n[*note]: Text', false);
        editor.dispatch(editor.state.tr.setSelection(NodeSelection.create(editor.state.doc, 2)));
        editor.dom.dispatchEvent(new KeyboardEvent('keydown', {key: 'Enter', bubbles: true}));
        expect(storage.getItems()[0].render()).toBeNull();
    });

    it('should render nested references as text and report a missing definition', () => {
        mount(
            '[*](*note) [label](*missing)\n\n[*note]: See [inner](*other)\n\n[*other]: Inner text',
        );
        const notes = document.querySelectorAll<HTMLElement>('.g-md-footnote');
        const nested = notes[0].querySelector('.g-md-footnote__term');
        expect(nested?.textContent).toBe('inner');
        expect(notes[0].querySelector('a')).toBeNull();
        expect(notes[1].classList.contains('g-md-footnote_unresolved')).toBe(true);
        expect(notes[1].querySelector('[role="tooltip"]')?.textContent).toMatch(
            /definition|определения/,
        );
    });
});
