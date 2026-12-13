import type {ReactElement} from 'react';

import {Provider} from '@gravity-ui/uikit';
import {renderToStaticMarkup} from 'react-dom/server';
import {describe, expect, it, vi} from 'vitest';

import {FileForm} from './FileForm';
import {ImageForm} from './ImageForm';

describe('upload hints', () => {
    const commonImageProps = {
        onSubmit: vi.fn(),
        onCancel: vi.fn(),
        onAttach: () => {},
    };

    it('should display a custom image upload hint', () => {
        const html = renderMarkup(
            <ImageForm {...commonImageProps} uploadHint="custom image hint" />,
        );

        expect(html).toContain('custom image hint');
    });

    it('should allow choosing a single file', () => {
        const container = document.createElement('div');
        container.innerHTML = renderMarkup(<ImageForm {...commonImageProps} multiple={false} />);
        expect(container.querySelector<HTMLInputElement>('input[type=file]')?.multiple).toBe(false);
    });

    it('should limit the file types', () => {
        const container = document.createElement('div');
        container.innerHTML = renderMarkup(
            <ImageForm {...commonImageProps} accept="image/png,image/webp" />,
        );
        expect(container.querySelector('input[type=file]')?.getAttribute('accept')).toBe(
            'image/png,image/webp',
        );
    });

    it('should render just the labelled link field when no extra fields are requested', () => {
        const container = document.createElement('div');
        container.innerHTML = renderMarkup(
            <ImageForm {...commonImageProps} onAttach={undefined} fields={[]} />,
        );
        const inputs = container.querySelectorAll('input');
        expect(inputs).toHaveLength(1);
        const labelId = inputs[0].getAttribute('aria-labelledby');
        expect(container.querySelector(`[id="${labelId}"]`)?.textContent).toBeTruthy();
    });

    it('should display a custom file upload hint', () => {
        const html = renderMarkup(<FileForm {...commonImageProps} uploadHint="custom file hint" />);

        expect(html).toContain('custom file hint');
    });
});

function renderMarkup(element: ReactElement) {
    return renderToStaticMarkup(<Provider>{element}</Provider>);
}
