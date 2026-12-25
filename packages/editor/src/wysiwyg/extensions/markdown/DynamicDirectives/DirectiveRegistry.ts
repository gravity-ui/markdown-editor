import {EventEmitter} from 'src/common/utils/event-emitter';

import {parseDirective} from './DynamicDirectivesSpecs/DynamicDirectivesSpecs';

export type DirectiveRenderer = (
    root: HTMLElement,
    body: string,
    change?: (body: string) => void,
) => void | (() => void);

export class DirectiveRegistry {
    readonly #renderers = new Map<string, DirectiveRenderer>();
    readonly #events = new EventEmitter<Record<string, void>>();

    register(name: string, render: DirectiveRenderer) {
        if (!/^[a-z][a-z0-9-]*$/.test(name)) throw new Error('Invalid directive name');
        if (this.#renderers.has(name)) throw new Error(`Directive already registered: ${name}`);
        this.#renderers.set(name, render);
        let registered = true;
        this.#events.emit(name);
        return () => {
            if (!registered) return;
            registered = false;
            this.#renderers.delete(name);
            this.#events.emit(name);
        };
    }

    mount(root: HTMLElement, source: string, onChange?: (source: string) => void) {
        const match = parseDirective(source);
        if (!match) throw new Error('Invalid directive source');
        const [, name, body] = match;
        let dispose: (() => void) | undefined;
        const refresh = () => {
            dispose?.();
            const render = this.#renderers.get(name);
            if (!render) {
                root.replaceChildren(source);
                dispose = undefined;
                return;
            }
            const container = root.ownerDocument.createElement('div');
            root.replaceChildren(container);
            const cleanup = render(
                container,
                body,
                onChange &&
                    ((value) => {
                        if (
                            container.parentNode === root &&
                            typeof value === 'string' &&
                            !/[\r\n]/.test(value)
                        ) {
                            onChange(`::ext-${name}[${value}]`);
                        }
                    }),
            );
            dispose = () => {
                container.remove();
                cleanup?.();
            };
        };
        this.#events.on(name, refresh);
        refresh();
        return () => {
            this.#events.off(name, refresh);
            dispose?.();
        };
    }
}
