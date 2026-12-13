import type {ComponentProps} from 'react';

import {LangProvider, ThemeProvider, configure, getConfig} from '@gravity-ui/uikit';
import type * as UIKitLegacy from '@gravity-ui/uikit/legacy';
import {EditorState} from 'prosemirror-state';
import {EditorView} from 'prosemirror-view';
import {createRoot} from 'react-dom/client';
import {act} from 'react-dom/test-utils';
import {expect, it, onTestFinished, vi} from 'vitest';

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

it('should display and filter slash commands in the provider language', async () => {
    const {open, render, typeQuery} = makeEditor([wHeading1ItemData, wHeading2ItemData]);
    await render('ru');
    await open();
    expect(titles()).toEqual(['Заголовок 1', 'Заголовок 2']);

    await typeQuery('Заголовок 2');
    expect(titles()).toEqual(['Заголовок 2']);
    await render('en');
    expect(titles()).toEqual([]);
    await typeQuery('Heading 2');
    expect(titles()).toEqual(['Heading 2']);

    await typeQuery('heading1');
    expect(titles()).toEqual(['Heading 1']);
    await typeQuery('h2');
    expect(titles()).toEqual(['Heading 2']);
});

it('should close the filtered slash menu when translated commands in the new preset do not match', async () => {
    const {open, render, typeQuery, view} = makeEditor([
        {...wHeading2ItemData, title: 'Custom heading', aliases: ['topic']},
    ]);
    await render('ru');
    await open();
    await typeQuery('topic');
    expect(titles()).toEqual(['Custom heading']);

    await act(async () => {
        view.dispatch(
            view.state.tr.setMeta(contextualToolbarsKey, {
                slash: [alwaysEnabled(wHeading1ItemData)],
            }),
        );
    });

    await act(async () => {
        await vi.waitFor(() => expect(getAutocompleteState(view.state)?.active).toBe(false));
    });
    expect(document.querySelector('[data-qa="g-md-toolbar-command-menu"]')).toBeNull();
});

function makeEditor(actions: CommandAction[]) {
    const {lang} = getConfig();
    configure({lang: 'en'});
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
        configure({lang});
        vi.unstubAllGlobals();
    });

    return {open, render, typeQuery, view};

    async function open() {
        await act(async () => {
            const {from, to} = view.state.selection;
            const defaultInput = () => view.state.tr.insertText('/', from, to);
            view.someProp('handleTextInput', (handle) => handle(view, from, to, '/', defaultInput));
        });
    }

    async function render(language: 'en' | 'ru') {
        await act(async () =>
            root.render(
                <ThemeProvider>
                    <LangProvider lang={language}>
                        <ReactRendererComponent storage={storage} />
                    </LangProvider>
                </ThemeProvider>,
            ),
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
