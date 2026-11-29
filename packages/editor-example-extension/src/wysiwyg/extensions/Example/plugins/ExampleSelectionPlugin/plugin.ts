import {Plugin} from '@gravity-ui/markdown-editor/pm/state.js';
import {Decoration, DecorationSet} from '@gravity-ui/markdown-editor/pm/view.js';

import {exampleNodeName} from '../../ExampleSpecs/const';

export function exampleSelectionPlugin() {
    return new Plugin({
        props: {
            decorations({doc, selection: {$from, $to}}) {
                if ($from.parent.type.name !== exampleNodeName || !$from.sameParent($to))
                    return null;
                return DecorationSet.create(doc, [
                    Decoration.node($from.before(), $from.after(), {}, {exampleActive: true}),
                ]);
            },
        },
    });
}
