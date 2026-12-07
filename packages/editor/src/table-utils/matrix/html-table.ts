export function findHtmlTable(html: string): {table: HTMLTableElement; standalone: boolean} | null {
    if (!/<table[\s/>]/i.test(html)) return null;
    const container = document.createElement('template');
    container.innerHTML = html;
    const table = container.content.querySelector('table');
    if (!table) return null;
    let root = onlyContent(container.content);
    while (
        (root instanceof HTMLDivElement && !root.hasAttributes()) ||
        root?.nodeName === 'GOOGLE-SHEETS-HTML-ORIGIN'
    ) {
        root = onlyContent(root);
    }
    return {table, standalone: root === table};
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
