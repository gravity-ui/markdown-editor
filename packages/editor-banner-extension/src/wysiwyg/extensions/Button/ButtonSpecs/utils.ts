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

export const isButtonRow = (node: Node): boolean =>
    node.type === pType(node.type.schema) &&
    node.children.some(isButton) &&
    node.children.every((child) => isButton(child) || (child.isText && !child.text?.trim()));
