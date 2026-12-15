import {EditorState} from '@codemirror/state';
import {expect, it} from 'vitest';

import {insertImages} from './inline';

it('should insert image dimensions after the destination and title', () => {
    let state = EditorState.create();
    const insert = insertImages([
        {url: 'one.png', alt: 'One', title: 'Title', width: '200', height: '100'},
        {url: 'two.png', height: '50'},
        {url: 'three.png'},
    ]);
    insert({
        state,
        dispatch: (tr) => {
            state = tr.state;
        },
    });

    expect(state.doc.toString()).toBe(
        '![One](one.png "Title"){width="200" height="100"} ![](two.png){height="50"} ![](three.png)',
    );
});
