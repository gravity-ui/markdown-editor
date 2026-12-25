import {decodeHTML} from 'entities';
import {type DefaultTreeAdapterTypes, parseFragment} from 'parse5';

const nonRenderedTags = new Set([
    'base',
    'link',
    'meta',
    'noscript',
    'script',
    'style',
    'template',
    'title',
]);

interface MatchedElements {
    sourceHtml: string;
    elements: Map<Element, DefaultTreeAdapterTypes.Element>;
}

export const matchElements = (
    sourceHtml: string,
    previewRoot: HTMLElement,
): MatchedElements | null => {
    const source = parseFragment(sourceHtml, {sourceCodeLocationInfo: true});
    const preview = Array.from(previewRoot.querySelectorAll('*')).filter(
        (element) => !nonRenderedTags.has(element.localName),
    );
    const elements = new Map<Element, DefaultTreeAdapterTypes.Element>();
    const pending = source.childNodes.reverse();
    while (pending.length) {
        const node = pending.pop();
        if (!node || !('tagName' in node)) continue;
        if (!nonRenderedTags.has(node.tagName)) {
            const element = preview[elements.size];
            if (element?.localName !== node.tagName) return null;
            elements.set(element, node);
        }
        for (let i = node.childNodes.length - 1; i >= 0; i--) pending.push(node.childNodes[i]);
    }
    return elements.size === preview.length ? {sourceHtml, elements} : null;
};

export interface PreviewCaret {
    node: Node;
    offset: number;
}

export const getPreviewCaret = (event: MouseEvent): PreviewCaret | null => {
    const doc = (event.target as Node).ownerDocument;
    if (!doc) return null;
    const position = doc.caretPositionFromPoint?.(event.clientX, event.clientY);
    if (position) return {node: position.offsetNode, offset: position.offset};
    const range = doc.caretRangeFromPoint?.(event.clientX, event.clientY);
    return range ? {node: range.startContainer, offset: range.startOffset} : null;
};

export const getElementSource = (
    {sourceHtml, elements}: MatchedElements,
    target: Element,
    caret: PreviewCaret | null,
) => {
    const location = elements.get(target)?.sourceCodeLocation;
    if (!location) return null;
    const {startOffset, endOffset} = location;
    const position =
        caret && target.contains(caret.node)
            ? getSourceOffset(sourceHtml, elements, caret)
            : undefined;

    return {
        html: sourceHtml.slice(startOffset, endOffset),
        offset: position === undefined ? target.tagName.length + 1 : position - startOffset,
        replace: (value: string) =>
            sourceHtml.slice(0, startOffset) + value + sourceHtml.slice(endOffset),
    };
};

function getSourceOffset(
    html: string,
    elements: MatchedElements['elements'],
    {node, offset}: PreviewCaret,
) {
    if (node.nodeType === Node.ELEMENT_NODE) {
        const element = elements.get(node as Element);
        return (
            element?.childNodes[offset]?.sourceCodeLocation?.startOffset ??
            element?.sourceCodeLocation?.endTag?.startOffset
        );
    }
    const parent = node.parentElement;
    if (!parent) return undefined;
    const index = Array.prototype.indexOf.call(parent.childNodes, node);
    const text = elements.get(parent)?.childNodes[index];
    if (!text || !('value' in text) || text.value !== node.nodeValue || !text.sourceCodeLocation) {
        return undefined;
    }

    // A preview caret counts decoded characters, while the source contains the full entities.
    const {startOffset, endOffset} = text.sourceCodeLocation;
    const raw = html.slice(startOffset, endOffset);
    let result = offset;
    for (const match of raw.matchAll(/&(?:#\d+|#x[\da-f]+|\w+);/gi)) {
        if (match.index >= result) break;
        result += match[0].length - decodeHTML(match[0]).length;
    }
    return startOffset + result;
}

export type ElementSource = NonNullable<ReturnType<typeof getElementSource>>;
