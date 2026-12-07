import {BrowserUnsupportedFeatureError} from '@diplodoc/transform/browser/minimal';
import {ThemeProvider} from '@gravity-ui/uikit';
import {type Root, createRoot} from 'react-dom/client';
import {act} from 'react-dom/test-utils';
import {afterEach, assert, beforeEach, describe, expect, it, vi} from 'vitest';

import {SplitModePreview} from '../SplitModePreview';

describe('SplitModePreview', () => {
    let container: HTMLDivElement;
    let root: Root;

    beforeEach(() => {
        vi.useFakeTimers();
        container = document.createElement('div');
        document.body.append(container);
        root = createRoot(container);
    });

    afterEach(async () => {
        await act(async () => root.unmount());
        container.remove();
        vi.useRealTimers();
        vi.restoreAllMocks();
    });

    it('should show the source as text after a render error and recover on the next edit', async () => {
        const error = new Error('Preview plugin failed');
        const reportError = vi.spyOn(console, 'error').mockImplementation(() => {});
        const source = '<i data-probe>text</i>';
        const failingPlugin = () => {
            throw error;
        };

        await act(async () => {
            root.render(
                <ThemeProvider>
                    <SplitModePreview
                        getValue={() => source}
                        extraPlugins={[{id: 'failing-plugin', plugin: failingPlugin}]}
                    />
                </ThemeProvider>,
            );
        });
        await act(async () => vi.advanceTimersByTime(200));

        expect(container.textContent).toContain(source);
        expect(container.querySelector('i[data-probe]')).toBeNull();
        expect(reportError).toHaveBeenCalledWith(error);

        await act(async () => {
            root.render(
                <ThemeProvider>
                    <SplitModePreview getValue={() => '**Recovered**'} />
                </ThemeProvider>,
            );
        });
        await act(async () => vi.advanceTimersByTime(200));

        expect(container.querySelector('strong')?.textContent).toBe('Recovered');
    });

    it('should show an unexpanded include and adjacent HTML as text', async () => {
        const source = '{% include [part](part.md) %}\n\n<i data-probe>text</i>';
        const reportError = vi.spyOn(console, 'error').mockImplementation(() => {});

        await act(async () => {
            root.render(
                <ThemeProvider>
                    <SplitModePreview getValue={() => source} allowHTML />
                </ThemeProvider>,
            );
        });
        await act(async () => vi.advanceTimersByTime(200));

        expect(container.querySelector('pre')?.textContent).toBe(source);
        expect(container.querySelector('i[data-probe]')).toBeNull();
        expect(reportError).toHaveBeenCalledWith(expect.any(BrowserUnsupportedFeatureError));
    });

    it('should sanitize HTML and preserve image dimensions from the Markdown plugin', async () => {
        const source = '<form><b>Caption</b></form>\n\n![Image](image.png =100x50)';
        await act(async () => {
            root.render(
                <ThemeProvider>
                    <SplitModePreview getValue={() => source} allowHTML />
                </ThemeProvider>,
            );
        });
        await act(async () => vi.advanceTimersByTime(200));

        expect(container.querySelector('form')).toBeNull();
        expect(container.querySelector('b')?.textContent).toBe('Caption');
        expect(container.querySelector('img')?.style.aspectRatio).toBe('100 / 50');
    });

    it('should preserve form markup when HTML sanitization is disabled', async () => {
        await act(async () => {
            root.render(
                <ThemeProvider>
                    <SplitModePreview
                        getValue={() => '<form><b>Caption</b></form>'}
                        allowHTML
                        needToSanitizeHtml={false}
                    />
                </ThemeProvider>,
            );
        });
        await act(async () => vi.advanceTimersByTime(200));

        expect(container.querySelector('form b')?.textContent).toBe('Caption');
    });

    it('should keep bare domain names as text when fuzzy links are disabled', async () => {
        await act(async () => {
            root.render(
                <ThemeProvider>
                    <SplitModePreview
                        getValue={() => 'example.com and https://example.org'}
                        linkify
                        fuzzyLink={false}
                    />
                </ThemeProvider>,
            );
        });
        await act(async () => vi.advanceTimersByTime(200));

        expect(Array.from(container.querySelectorAll('a'), (link) => link.textContent)).toEqual([
            'https://example.org',
        ]);
    });

    it('should preserve HTML block content inside a sandboxed iframe', async () => {
        await act(async () => {
            root.render(
                <ThemeProvider>
                    <SplitModePreview getValue={() => '::: html\n<h2>Preview</h2>\n:::'} />
                </ThemeProvider>,
            );
        });
        await act(async () => vi.advanceTimersByTime(200));

        const frame = container.querySelector('iframe');
        expect(frame?.getAttribute('sandbox')).toBe('allow-same-origin');
        expect(frame?.srcdoc).toContain('<h2>Preview</h2>');
    });

    it('should use the source line when a heading defines its own data-line', async () => {
        const source = 'Paragraph.\n\n## Heading {data-line=99}';
        const onHeadingEdit = vi.fn();
        await act(async () => {
            root.render(
                <ThemeProvider>
                    <SplitModePreview getValue={() => source} onHeadingEdit={onHeadingEdit} />
                </ThemeProvider>,
            );
        });
        await act(async () => vi.advanceTimersByTime(200));
        const button = container.querySelector('button[aria-label="Edit"]');
        assert(button instanceof HTMLButtonElement);

        await act(async () => button.click());

        expect(onHeadingEdit).toHaveBeenCalledWith(2, source);
    });

    it('should ignore an edit click when the source has changed', async () => {
        let source = '# Heading';
        const onHeadingEdit = vi.fn();
        await act(async () => {
            root.render(
                <ThemeProvider>
                    <SplitModePreview getValue={() => source} onHeadingEdit={onHeadingEdit} />
                </ThemeProvider>,
            );
        });
        await act(async () => vi.advanceTimersByTime(200));
        const button = container.querySelector('button[aria-label="Edit"]');
        assert(button instanceof HTMLButtonElement);

        source = 'New paragraph.\n\n# Heading';
        await act(async () => button.click());

        expect(onHeadingEdit).not.toHaveBeenCalled();
    });

    it('should keep reserved URL characters in a sanitized banner background', async () => {
        const address = 'https://cdn.example.com/a(b)/*;image.png?token=a*b&width=800';
        const source = `:::banner{bg-image="${address}"}\nBanner\n:::`;
        await act(async () => {
            root.render(
                <ThemeProvider>
                    <SplitModePreview getValue={() => source} />
                </ThemeProvider>,
            );
        });
        await act(async () => vi.advanceTimersByTime(200));

        const banner = container.querySelector('.g-md-banner-plugin');
        assert(banner instanceof HTMLElement);
        expect(banner.getAttribute('data-bg-image')).toBe(address);
        expect(banner.getAttribute('style')).toBe(
            String.raw`background-image:url("https://cdn.example.com/a\28 b\29 /\2a ;image.png?token=a\2a b&width=800")`,
        );
    });
});
