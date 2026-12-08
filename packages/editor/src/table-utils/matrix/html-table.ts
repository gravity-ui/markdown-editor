import {DOMParser} from 'prosemirror-model';
import type {EditorView} from 'prosemirror-view';

export function findHtmlTable(html: string, view?: EditorView) {
    if (!/<table[\s/>]/i.test(html)) return null;
    const container = document.createElement('template');
    container.innerHTML = html;
    const table = container.content.querySelector('table');
    if (!table) return null;
    const root = onlyContent(container.content);
    let node = root;
    while (node instanceof HTMLElement && node.matches('div, section, google-sheets-html-origin')) {
        node = onlyContent(node);
    }
    if (node !== table || !(root instanceof HTMLElement)) return {table, root: null};
    if (view && table.parentElement && !isParsedTable(view, container, table.parentElement))
        return {table, root: null};
    return {table, root};
}

function isParsedTable(view: EditorView, container: HTMLTemplateElement, wrapper: HTMLElement) {
    const parser =
        view.someProp('clipboardParser') ||
        view.someProp('domParser') ||
        DOMParser.fromSchema(view.state.schema);
    if (!parser.rules.some((rule) => rule.tag && wrapper.closest(rule.tag))) return true;
    // A wrapper rule may depend on its attributes or the paste position.
    const {content} = parser.parseSlice(container.content.cloneNode(true), {
        context: view.state.selection.$from,
    });
    return content.childCount === 1 && Boolean(content.firstChild?.type.spec.tableGeometry);
}

function onlyContent(parent: Node): Node | null {
    const nodes = Array.from(parent.childNodes).filter(
        (node) =>
            node.nodeType !== Node.COMMENT_NODE &&
            !(node.nodeType === Node.TEXT_NODE && !node.textContent?.trim()) &&
            node.nodeName !== 'META' &&
            node.nodeName !== 'STYLE',
    );
    return nodes.length === 1 ? nodes[0] : null;
}
