import type {ComponentProps} from 'react';

import {ThemeProvider, configure, getConfig} from '@gravity-ui/uikit';
import type * as UIKitLegacy from '@gravity-ui/uikit/legacy';
import {EditorState} from 'prosemirror-state';
import {EditorView} from 'prosemirror-view';
import {createRoot} from 'react-dom/client';
import {act} from 'react-dom/test-utils';
import {assert, expect, it, onTestFinished, vi} from 'vitest';

import {ReactRenderStorage, ReactRendererComponent} from 'src/common/react-renderer';

import {ExtensionsManager} from '../../../core';
import {wHeading1ItemData, wHeading2ItemData} from '../../../toolbars/w-heading-config';
import {BaseSchemaSpecs} from '../../base/specs';
import {getAutocompleteState} from '../Autocomplete';
import {ContextualToolbars, contextualToolbarsKey} from '../ContextualToolbars';
import {ReactRendererExtension} from '../ReactRenderer';

import type {CommandAction} from './types';

import {CommandMenu} from './index';

vi.mock('@gravity-ui/uikit/legacy', async (importOriginal) => {
    const actual = await importOriginal<typeof UIKitLegacy>();
    return {
        ...actual,
        List: (props: ComponentProps<typeof UIKitLegacy.List>) => (
            <actual.List {...props} virtualized={false} />
        ),
    };
});

it('should refilter the open slash menu when the application language changes', async () => {
    const {open, mount, typeQuery, view} = makeEditor();
    await mount();
    await open();
    await typeQuery('Heading 2');
    expect(titles()).toEqual(['Heading 2']);

    await act(async () => configure({lang: 'ru'}));
    expect(titles()).toEqual([]);
    expect(getAutocompleteState(view.state)?.active).toBe(true);
    expect(view.state.doc.textContent).toBe('/Heading 2');

    await typeQuery('Заголовок 2');
    expect(titles()).toEqual(['Заголовок 2']);
    await typeQuery('heading1');
    expect(titles()).toEqual(['Заголовок 1']);
    await typeQuery('h2');
    expect(titles()).toEqual(['Заголовок 2']);
});

it('should translate visible commands when only the fallback language changes', async () => {
    const {open, mount} = makeEditor([wHeading1ItemData]);
    configure({lang: 'fr'});
    await mount();
    await open();
    expect(titles()).toEqual(['Heading 1']);

    await act(async () => configure({fallbackLang: 'ru'}));

    expect(titles()).toEqual(['Заголовок 1']);
});

it('should refilter a query when the language changes before the renderer mounts', async () => {
    const {open, mount, typeQuery} = makeEditor();
    await open();
    await typeQuery('Heading 2');
    configure({lang: 'ru'});
    await mount();

    expect(document.querySelector('[data-qa="g-md-toolbar-command-menu"]')).not.toBeNull();
    expect(titles()).toEqual([]);
});

it('should run the matching command when Enter follows a language change', async () => {
    const run = vi.fn();
    const {open, mount, typeQuery, view} = makeEditor([
        wHeading1ItemData,
        {...wHeading2ItemData, aliases: ['heading 1'], exec: run},
    ]);
    await mount();
    await open();
    await typeQuery('Heading 1');
    expect(titles()).toEqual(['Heading 1', 'Heading 2']);

    await act(async () => {
        configure({lang: 'ru'});
        pressKey(view, 'Enter');
    });

    expect(run).toHaveBeenCalledOnce();
});

it('should navigate past repeated commands with the arrow keys', async () => {
    const run = vi.fn();
    const {open, mount, view} = makeEditor([
        wHeading1ItemData,
        wHeading1ItemData,
        {...wHeading2ItemData, exec: run},
    ]);
    await mount();
    await open();
    await act(async () => {
        pressKey(view, 'ArrowDown');
        pressKey(view, 'ArrowDown');
        pressKey(view, 'Enter');
    });
    expect(run).toHaveBeenCalledOnce();
});

it('should keep the selected command when a new preset reorders translated matches', async () => {
    const run = vi.fn();
    const {open, mount, typeQuery, setPreset, view} = makeEditor();
    configure({lang: 'ru'});
    await mount();
    await open();
    await typeQuery('Заголовок');

    await act(async () => setPreset([wHeading2ItemData, {...wHeading1ItemData, exec: run}]));
    expect(titles()).toEqual(['Заголовок 2', 'Заголовок 1']);
    await act(async () => pressKey(view, 'Enter'));
    expect(run).toHaveBeenCalledOnce();
});

it.each([
    {change: 'replaces', expected: ['new'], text: ''},
    {change: 'removes', expected: [], text: '/h1'},
])(
    'should use the current preset when it $change the clicked command',
    async ({change, expected, text}) => {
        const calls: string[] = [];
        const {open, mount, typeQuery, setPreset, view} = makeEditor([
            {...wHeading1ItemData, exec: () => calls.push('old')},
        ]);
        await mount();
        await open();
        await typeQuery('h1');

        const item = document.querySelector<HTMLElement>('.g-md-command-menu__item-title');
        assert(item);
        const preset =
            change === 'removes'
                ? []
                : [
                      {...wHeading2ItemData, aliases: ['h1'], exec: () => calls.push('other')},
                      {...wHeading1ItemData, exec: () => calls.push('new')},
                  ];
        item.addEventListener('click', () => setPreset(preset), {capture: true, once: true});
        await act(async () => item.click());

        expect(calls).toEqual(expected);
        expect(view.state.doc.textContent).toBe(text);
    },
);

it('should close the filtered slash menu when translated commands in the new preset do not match', async () => {
    const {open, mount, typeQuery, setPreset, view} = makeEditor([
        {...wHeading2ItemData, title: 'Custom heading', aliases: ['topic']},
    ]);
    await mount();
    await open();
    await typeQuery('topic');
    expect(titles()).toEqual(['Custom heading']);

    await act(async () => setPreset([wHeading1ItemData]));

    await act(async () => {
        await vi.waitFor(() => expect(getAutocompleteState(view.state)?.active).toBe(false));
    });
    expect(document.querySelector('[data-qa="g-md-toolbar-command-menu"]')).toBeNull();
    expect(view.state.doc.textContent).toBe('/topic');
});

function makeEditor(actions: CommandAction[] = [wHeading1ItemData, wHeading2ItemData]) {
    const initialConfig = getConfig();
    configure({lang: 'en', fallbackLang: 'en'});
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
    const editorElement = document.body.appendChild(document.createElement('div'));
    const rendererElement = document.body.appendChild(document.createElement('div'));
    const root = createRoot(rendererElement);
    const storage = new ReactRenderStorage();
    const {schema, plugins} = new ExtensionsManager({
        extensions: (builder) =>
            builder
                .use(BaseSchemaSpecs, {})
                .use(ReactRendererExtension, storage)
                .use(ContextualToolbars)
                .use(CommandMenu, {actions: actions.map(alwaysEnabled)}),
    }).build();
    const view = new EditorView(editorElement, {state: EditorState.create({schema, plugins})});

    onTestFinished(async () => {
        await act(async () => {
            view.destroy();
            root.unmount();
        });
        editorElement.remove();
        rendererElement.remove();
        configure(initialConfig);
        vi.unstubAllGlobals();
    });

    return {open, mount, typeQuery, setPreset, view};

    async function open() {
        await act(async () => {
            const {from, to} = view.state.selection;
            const defaultInput = () => view.state.tr.insertText('/', from, to);
            view.someProp('handleTextInput', (handle) => handle(view, from, to, '/', defaultInput));
        });
    }

    async function mount() {
        await act(async () =>
            root.render(
                <ThemeProvider>
                    <ReactRendererComponent storage={storage} />
                </ThemeProvider>,
            ),
        );
    }

    function setPreset(preset: CommandAction[]) {
        view.dispatch(
            view.state.tr.setMeta(contextualToolbarsKey, {slash: preset.map(alwaysEnabled)}),
        );
    }

    async function typeQuery(text: string) {
        await act(async () =>
            view.dispatch(view.state.tr.insertText(text, 2, view.state.selection.to)),
        );
    }
}

function alwaysEnabled(action: CommandAction): CommandAction {
    return {...action, isEnable: () => true};
}

function titles() {
    return Array.from(
        document.querySelectorAll('.g-md-command-menu__item-title'),
        (item) => item.textContent,
    );
}

function pressKey(view: EditorView, key: string) {
    view.someProp('handleKeyDown', (handle) => handle(view, new KeyboardEvent('keydown', {key})));
}
