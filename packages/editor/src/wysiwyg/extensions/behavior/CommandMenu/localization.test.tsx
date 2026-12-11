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
import {ReactRendererExtension} from '../ReactRenderer';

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
    const {lang} = getConfig();
    configure({lang: 'en'});
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
    const editorElement = document.body.appendChild(document.createElement('div'));
    const rendererElement = document.body.appendChild(document.createElement('div'));
    const root = createRoot(rendererElement);
    const storage = new ReactRenderStorage();
    const actions = [wHeading1ItemData, wHeading2ItemData].map((action) => ({
        ...action,
        isEnable: () => true,
    }));
    const {schema, plugins} = new ExtensionsManager({
        extensions: (builder) =>
            builder
                .use(BaseSchemaSpecs, {})
                .use(ReactRendererExtension, storage)
                .use(CommandMenu, {actions}),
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

    await render('ru');
    await act(async () => {
        const {from, to} = view.state.selection;
        view.someProp('handleTextInput', (handle) => handle(view, from, to, '/'));
    });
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

    function titles() {
        return Array.from(
            document.querySelectorAll('.g-md-command-menu__item-title'),
            (item) => item.textContent,
        );
    }
});
