import type {Node} from '@gravity-ui/markdown-editor/pm/model.js';
import {pType} from '@gravity-ui/markdown-editor/specs';

import {ButtonNodeAttr, buttonNodeType} from './const';

export function buttonLabel(node: Node): string {
    const label = node.attrs[ButtonNodeAttr.Label].trim();
    if (label) return label;
    const placeholder = node.type.spec.placeholder?.content;
    return (typeof placeholder === 'function' ? placeholder(node) : placeholder) ?? '';
}

export const isButton = (node: Node): boolean => node.type === buttonNodeType(node.type.schema);

/** A paragraph of buttons and spaces. */
export function isButtonRow(node: Node): boolean {
    if (node.type !== pType(node.type.schema)) return false;
    let buttons = 0;
    for (let index = 0; index < node.childCount; index++) {
        const child = node.child(index);
        if (isButton(child)) buttons++;
        else if (!child.isText || child.text?.trim()) return false;
    }
    return buttons > 0;
}
