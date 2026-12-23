import type {SerializerNodeToken} from '#core';

import {ImageAttr} from './const';

export function imageToMarkdown(): SerializerNodeToken {
    return (state, node) => {
        const {attrs} = node;
        let result = '![';

        if (attrs[ImageAttr.Alt]) result += state.esc(attrs[ImageAttr.Alt]);

        result += '](';

        if (attrs[ImageAttr.Src]) result += attrs[ImageAttr.Src].replace(/[\\()<]/g, '\\$&');

        if (attrs[ImageAttr.Title]) {
            result += ` "${attrs[ImageAttr.Title].replace(/[\\"]/g, '\\$&')}"`;
        }

        result += ')';

        state.write(result);
    };
}
