import {DOMParser, Fragment, type Schema} from 'prosemirror-model';

import {CheckboxAttr, checkboxInputType, checkboxLabelType} from './const';

export function getCheckboxContent(node: Node, schema: Schema): Fragment {
    if (!(node instanceof HTMLElement)) return Fragment.empty;

    const input =
        node instanceof HTMLInputElement ? node : node.querySelector('input[type=checkbox]');
    if (input instanceof HTMLInputElement) {
        const sibling = input.nextElementSibling;
        const label =
            input.labels?.[0] ?? (sibling?.matches('label, div.checkbox > span') ? sibling : null);
        return createCheckboxContent(schema, input.checked, label);
    }

    // Editor clipboard HTML uses div[type=checkbox] or omits it for a partial selection.
    const first = node.firstElementChild;
    const editorInput = first?.matches('div[type=checkbox]') ? first : null;
    const label = editorInput ? editorInput.nextElementSibling : first;
    if (!label?.matches('span')) return Fragment.empty;

    return createCheckboxContent(
        schema,
        editorInput?.getAttribute(CheckboxAttr.Checked) === 'true',
        label,
    );
}

function createCheckboxContent(schema: Schema, checked: boolean, label: Element | null): Fragment {
    const input = checkboxInputType(schema).create({
        [CheckboxAttr.Checked]: checked ? 'true' : null,
    });
    const topNode = checkboxLabelType(schema).create();
    const content = label
        ? DOMParser.fromSchema(schema).parse(withoutCheckboxInputs(label), {
              topNode,
              preserveWhitespace: label.matches('span'),
          })
        : topNode;
    return Fragment.from([input, content]);
}

function withoutCheckboxInputs(label: Element): Element {
    if (!label.querySelector('input[type=checkbox]')) return label;

    const copy = label.cloneNode(true) as Element;
    copy.querySelectorAll('input[type=checkbox]').forEach((el) => el.remove());
    return copy;
}
