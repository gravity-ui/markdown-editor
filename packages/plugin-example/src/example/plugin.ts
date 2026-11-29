import type {PluginSimple} from 'markdown-it';

import {exampleAttrs} from './attrs';
import {exampleMarker, exampleTokenName} from './const';

export const examplePlugin: PluginSimple = (md) => {
    md.block.ruler.before(
        'fence',
        exampleTokenName,
        (state, line, _end, silent) => {
            if (state.sCount[line] - state.blkIndent >= 4) return false;
            const source = state.src.slice(
                state.bMarks[line] + state.tShift[line],
                state.eMarks[line],
            );
            if (source !== exampleMarker && !source.startsWith(exampleMarker + ' ')) return false;
            if (silent) return true;
            const open = state.push(exampleTokenName + '_open', 'p', 1);
            // Keep the literal text on the same line as the opening tag.
            open.block = false;
            open.map = [line, line + 1];
            open.attrs = Object.entries(exampleAttrs);
            const body = source.slice(exampleMarker.length + 1);
            if (body) {
                const text = state.push('text', '', 0);
                text.content = body;
            }
            state.push(exampleTokenName + '_close', 'p', -1);
            // Markdown-it reads the next line from the shared parser state.
            Object.assign(state, {line: line + 1});
            return true;
        },
        {alt: ['paragraph', 'reference', 'blockquote', 'list']},
    );
};
