/* eslint-disable no-console */
import type {Node} from 'prosemirror-model';
import {expect} from 'vitest';

import type {Parser, Serializer} from '../src/wysiwyg/core';

export function createMarkupChecker({
    parser,
    serializer,
    markdownEnv,
}: {
    parser: Parser;
    serializer: Serializer;
    markdownEnv?: object;
}) {
    function parse(text: string, doc: Node, {json}: {json?: boolean} = {}) {
        const parsed = parser.parse(text, {...markdownEnv});
        if (json) expect(parsed).toMatchNodeJson(doc);
        else expect(parsed).toMatchNode(doc);
    }

    function serialize(doc: Node, text: string) {
        if (serializer.serialize(doc) !== text)
            console.log(JSON.stringify(doc.toJSON()), serializer.serialize(doc), text);
        expect(serializer.serialize(doc)).toBe(text);
    }

    function same(text: string, doc: Node) {
        parse(text, doc);
        serialize(doc, text);
    }

    return {same, parse, serialize};
}
