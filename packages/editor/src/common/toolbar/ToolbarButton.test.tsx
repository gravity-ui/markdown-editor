import {ThemeProvider, configure, getConfig} from '@gravity-ui/uikit';
import {createRoot} from 'react-dom/client';
import {act} from 'react-dom/test-utils';
import {expect, it, onTestFinished, vi} from 'vitest';

import {i18n} from 'src/i18n/menubar';

import {ToolbarButtonView} from './ToolbarButton';

it('should update a custom label and its open tooltip when only the fallback language changes', async () => {
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
    const {lang, fallbackLang} = getConfig();
    const container = document.body.appendChild(document.createElement('div'));
    const root = createRoot(container);
    onTestFinished(() => {
        act(() => root.unmount());
        container.remove();
        vi.useRealTimers();
        configure({lang, fallbackLang});
        vi.unstubAllGlobals();
    });

    configure({lang: 'de', fallbackLang: 'en'});
    vi.useFakeTimers();
    act(() =>
        root.render(
            <ThemeProvider>
                <ToolbarButtonView
                    title={() => i18n('bold')}
                    hint={() => i18n('italic')}
                    enabled
                    active={false}
                    onClick={() => {}}
                >
                    B
                </ToolbarButtonView>
            </ThemeProvider>,
        ),
    );
    const button = container.querySelector('button');
    expect(button?.getAttribute('aria-label')).toBe('Bold');

    await act(async () => {
        button?.dispatchEvent(new MouseEvent('mouseenter'));
        await vi.runAllTimersAsync();
    });
    const hint = document.querySelector('.g-action-tooltip__description');
    expect(hint?.textContent).toBe('Italic');

    act(() => configure({fallbackLang: 'ru'}));
    expect(button?.getAttribute('aria-label')).toBe('Жирный');
    expect(hint?.textContent).toBe('Курсив');
});
