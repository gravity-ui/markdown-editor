import {ThemeProvider, configure, getConfig} from '@gravity-ui/uikit';
import {createRoot} from 'react-dom/client';
import {act} from 'react-dom/test-utils';
import {expect, it, onTestFinished, vi} from 'vitest';

import {i18n} from 'src/i18n/menubar';

import {ToolbarButtonView} from './ToolbarButton';

it('should update a custom toolbar label when the application language changes', () => {
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
    const {lang} = getConfig();
    const container = document.createElement('div');
    const root = createRoot(container);
    onTestFinished(() => {
        act(() => root.unmount());
        configure({lang});
        vi.unstubAllGlobals();
    });

    configure({lang: 'en'});
    const title = Object.assign(() => i18n('bold'), {renderLabel: () => null});
    act(() =>
        root.render(
            <ThemeProvider>
                <ToolbarButtonView title={title} enabled active={false} onClick={() => {}}>
                    B
                </ToolbarButtonView>
            </ThemeProvider>,
        ),
    );
    const button = container.querySelector('button');
    expect(button?.getAttribute('aria-label')).toBe('Bold');

    act(() => configure({lang: 'ru'}));
    expect(button?.getAttribute('aria-label')).toBe('Жирный');
});
