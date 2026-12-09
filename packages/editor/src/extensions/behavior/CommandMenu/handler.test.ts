import {Schema} from 'prosemirror-model';
import {describe, expect, it} from 'vitest';

import {getCommandMenu} from './handler';

const schema = new Schema({
    nodes: {
        doc: {content: 'block+'},
        paragraph: {group: 'block', content: 'text*'},
        title: {content: 'text*', commandMenu: false},
        box: {group: 'block', content: '(paragraph | title)+', commandMenu: ['paragraph']},
        text: {},
    },
});

// "a" at 1 in a paragraph; a box with "b" at 5 in a paragraph and "c" at 8 in a title.
const doc = schema.node('doc', null, [
    schema.node('paragraph', null, schema.text('a')),
    schema.node('box', null, [
        schema.node('paragraph', null, schema.text('b')),
        schema.node('title', null, schema.text('c')),
    ]),
]);

describe('Command menu', () => {
    it.each([
        [1, undefined],
        [5, ['paragraph']],
        [8, false],
    ])('should take the closest command menu setting at %i', (pos, commandMenu) => {
        expect(getCommandMenu(doc.resolve(pos))).toEqual(commandMenu);
    });
});
