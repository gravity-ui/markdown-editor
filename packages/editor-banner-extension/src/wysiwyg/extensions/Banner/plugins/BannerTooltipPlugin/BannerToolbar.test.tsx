// @vitest-environment jsdom
import {EditorState} from '@gravity-ui/markdown-editor/pm/state';
import {EditorView} from '@gravity-ui/markdown-editor/pm/view';
import {ExtensionsManager} from '@gravity-ui/markdown-editor/wysiwyg/core';
import {BaseSchemaSpecs} from '@gravity-ui/markdown-editor/wysiwyg/extensions/specs';
import {ThemeProvider, configure, getConfig} from '@gravity-ui/uikit';
import {createRoot} from 'react-dom/client';
import {act} from 'react-dom/test-utils';
import {expect, it, onTestFinished, vi} from 'vitest';

import {BannerSpecs} from '../../BannerSpecs';

import {BannerTitleToolbar} from './BannerTitleToolbar';
import {BannerToolbar} from './BannerToolbar';

it('should translate both mounted banner toolbars when the app language changes', () => {
    const {markupParser: parser, actions} = new ExtensionsManager({
        extensions: (builder) => builder.use(BaseSchemaSpecs, {}).use(BannerSpecs),
    }).buildDeps();
    const markup = () => ':::banner\n::banner-title[Title]{size="2"}\n:::';
    const doc = parser.parse(markup());
    const view = new EditorView(null, {state: EditorState.create({doc})});
    const banner = {view, node: doc.child(0), pos: 0, block: null, markup, parser};
    const title = {view, node: banner.node.child(0), pos: 1, actions};

    const container = document.createElement('div');
    const root = createRoot(container);
    const {lang} = getConfig();
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
    onTestFinished(() => {
        act(() => root.unmount());
        view.destroy();
        configure({lang});
        vi.unstubAllGlobals();
    });

    configure({lang: 'en'});
    act(() =>
        root.render(
            <ThemeProvider>
                <BannerToolbar {...banner} />
                <BannerTitleToolbar {...title} />
            </ThemeProvider>,
        ),
    );

    const labels = () => [
        container.querySelector('[data-toolbar-item="banner-settings"]')?.ariaLabel,
        container.querySelector('[data-toolbar-item="banner-remove"]')?.ariaLabel,
        container.querySelector('[role="toolbar"]')?.ariaLabel,
        container.querySelector('[data-qa="g-md-banner-title-size"]')?.textContent,
    ];
    expect(labels()).toEqual(['Settings', 'Delete', 'Title', 'Heading 2']);

    act(() => configure({lang: 'ru'}));
    expect(labels()).toEqual(['Настройки', 'Удалить', 'Заголовок', 'Заголовок 2']);
});
