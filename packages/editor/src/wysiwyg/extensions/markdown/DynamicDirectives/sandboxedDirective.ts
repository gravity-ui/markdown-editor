import type {DirectiveRenderer} from './DirectiveRegistry';

export type DirectiveModules = {
    /** Accessible name for each frame. Required. */
    title: string;
    /** Self-contained ES module exporting parse(source, directive) and serialize(value, directive). Required. */
    markdown: string;
    /** Self-contained ES module with a default render function. Required. */
    view: string;
};

// The browser reloads srcdoc when the editor DOM is reattached after a mode switch.
// Each load must request a fresh channel before receiving code or document data.
const frameHtml = `<!doctype html>
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline' blob:; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">
<style>body { margin: 0; font: 14px system-ui; } button { font: inherit; }</style>
<body>
<script type="module">
async function load(source) {
    const url = URL.createObjectURL(new Blob([source], {type: 'text/javascript'}));
    try {
        return await import(url);
    } finally {
        URL.revokeObjectURL(url);
    }
}
const {port1: port, port2} = new MessageChannel();
window.parent.postMessage('DIRECTIVE_CHANNEL', '*', [port2]);
port.onmessage = async ({data}) => {
    const fail = (error) => port.postMessage({error: String(error)});
    try {
        const {directive} = data;
        const {parse, serialize} = await load(data.markdown);
        const value = await parse(directive.source, directive);
        if (typeof serialize !== 'function') throw new Error('Export a serialize function');
        const {default: render} = await load(data.view);
        const change = async (next) => {
            try {
                const source = await serialize(next, directive);
                if (typeof source !== 'string') throw new Error('Expected Markdown text');
                port.postMessage({source});
            } catch (error) {
                fail(error);
            }
        };
        const root = document.body;
        if (directive.kind === 'inline') root.style.width = 'max-content';
        await render({root, value, directive, change: data.editable ? change : undefined});
        new ResizeObserver(() => port.postMessage({height: root.offsetHeight, width: root.offsetWidth})).observe(root);
    } catch (error) {
        fail(error);
    }
};
</script>`;

export function sandboxedDirective({title, markdown, view}: DirectiveModules): DirectiveRenderer {
    return (root, directive, change) => {
        const inline = directive.kind === 'inline';
        const frame = root.ownerDocument.createElement('iframe');
        frame.title = title;
        frame.sandbox.add('allow-scripts');
        frame.referrerPolicy = 'no-referrer';
        frame.style.cssText = inline
            ? 'vertical-align: middle; max-width: 100%; border: 0; height: 24px'
            : 'display: block; width: 100%; border: 0; height: 48px';
        const host = root.ownerDocument.defaultView;
        const id = crypto.randomUUID();
        let channel: MessagePort | undefined;
        const fail = (error: string) => {
            root.replaceChildren(`${title}: ${error} (${directive.source})`);
            channel?.close();
        };
        const receive = ({data}: MessageEvent) => {
            if (typeof data?.error === 'string') {
                fail(data.error);
            } else if (Number.isFinite(data?.height)) {
                frame.style.height = `${Math.max(24, Math.min(600, data.height))}px`;
                if (inline && Number.isFinite(data.width)) {
                    frame.style.width = `${Math.max(1, data.width)}px`;
                }
            } else if (typeof data?.source === 'string' && change && !change(data.source)) {
                fail('Expected one directive with the same name and kind');
            }
        };
        const connect = (event: MessageEvent) => {
            if (event.data !== id || event.source !== frame.contentWindow || !event.ports[0]) {
                return;
            }
            channel?.close();
            channel = event.ports[0];
            channel.onmessage = receive;
            channel.postMessage({markdown, view, directive, editable: Boolean(change)});
        };
        host?.addEventListener('message', connect);
        frame.srcdoc = frameHtml.replace('DIRECTIVE_CHANNEL', id);
        root.append(frame);
        return () => {
            host?.removeEventListener('message', connect);
            channel?.close();
        };
    };
}
