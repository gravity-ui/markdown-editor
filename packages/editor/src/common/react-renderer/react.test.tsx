import {useLayoutEffect} from 'react';

import {type Root, createRoot} from 'react-dom/client';
import {act} from 'react-dom/test-utils';
import {afterEach, beforeEach, describe, expect, it, onTestFinished, vi} from 'vitest';

import {Logger} from 'src/common/logger';
import {ErrorLoggerBoundary} from 'src/common/react-utils/ErrorBoundary';

import {Renderer} from './react';
import {ReactRenderStorage} from './storage';

describe('ReactRenderer', () => {
    let container: HTMLDivElement;
    let root: Root;

    beforeEach(() => {
        vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
        container = document.createElement('div');
        document.body.appendChild(container);
        root = createRoot(container);
    });

    afterEach(() => {
        act(() => root.unmount());
        container.remove();
        vi.restoreAllMocks();
        vi.unstubAllGlobals();
    });

    it.each(['renderer', 'boundary'] as const)(
        'should report a render error once to the %s logger',
        (owner) => {
            const logger = new Logger();
            const errors: Logger.ErrorData[] = [];
            logger.on('error', (data) => errors.push(data));
            const boundaryLogger = owner === 'boundary' ? logger.nested({owner}) : undefined;
            const error = new Error('Render failed');
            function BrokenItem(): never {
                throw error;
            }
            const storage = new ReactRenderStorage();
            storage.createItem('broken', () => (
                <ErrorLoggerBoundary logger={boundaryLogger}>
                    <BrokenItem />
                </ErrorLoggerBoundary>
            ));

            function handleError(event: ErrorEvent) {
                if (event.error === error) event.preventDefault();
            }
            window.addEventListener('error', handleError);
            onTestFinished(() => window.removeEventListener('error', handleError));
            vi.spyOn(console, 'error').mockImplementation(() => {});
            act(() =>
                root.render(
                    <Renderer storage={storage} logger={logger.nested({owner: 'renderer'})} />,
                ),
            );

            expect(errors).toEqual([{error, owner}]);
        },
    );

    it('should render items created between render and subscription', () => {
        const storage = new ReactRenderStorage();

        function CreateItemOnMount() {
            useLayoutEffect(() => {
                const item = storage.createItem('preview', () => <div>HTML preview</div>);
                return () => item.remove();
            }, []);
            return null;
        }

        act(() => {
            root.render(
                <>
                    <Renderer storage={storage} />
                    <CreateItemOnMount />
                </>,
            );
        });

        expect(storage.getItems()).toHaveLength(1);
        expect(container.textContent).toBe('HTML preview');
    });

    it('should keep items available across renderer remounts', () => {
        const storage = new ReactRenderStorage();
        let value = 'WYSIWYG item';
        const item = storage.createItem('wysiwyg', () => <div>{value}</div>);

        act(() => root.render(<Renderer storage={storage} />));
        expect(container.textContent).toBe('WYSIWYG item');

        value = 'Updated item';
        act(() => item.rerender());
        expect(container.textContent).toBe('Updated item');

        act(() => root.render(null));
        act(() => root.render(<Renderer storage={storage} />));
        expect(container.textContent).toBe('Updated item');

        act(() => item.remove());
        expect(container.textContent).toBe('');
    });
});
