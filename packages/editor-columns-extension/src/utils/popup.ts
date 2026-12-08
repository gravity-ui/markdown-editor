import type {PopupAnchorElement} from '@gravity-ui/uikit';

/** A virtual anchor: Floating UI puts no focus guards next to the editor DOM. */
export const nodeAnchor = (element: HTMLElement): PopupAnchorElement => ({
    contextElement: element,
    getBoundingClientRect: () => element.getBoundingClientRect(),
});

export const closeUnlessAnchor =
    (anchor: Element | null | undefined, onClose: (reason?: string) => void) =>
    (open: boolean, event?: Event, reason?: string) => {
        if (open) return;
        const onAnchor =
            reason === 'outside-press' &&
            event?.target instanceof window.Node &&
            anchor?.contains(event.target);
        if (!onAnchor) onClose(reason);
    };
