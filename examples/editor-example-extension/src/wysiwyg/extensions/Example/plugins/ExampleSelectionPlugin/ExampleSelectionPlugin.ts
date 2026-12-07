import {Plugin} from '@gravity-ui/markdown-editor/pm/state.js';
import {Decoration, DecorationSet} from '@gravity-ui/markdown-editor/pm/view.js';

import {exampleNodeName} from '../../ExampleSpecs/const';

export function exampleSelectionPlugin() {
    return new Plugin({
        props: {
            decorations({doc, selection: {$from, $to}}) {
                for (let depth = $from.sharedDepth($to.pos); depth > 0; depth--) {
                    if ($from.node(depth).type.name === exampleNodeName) {
                        return DecorationSet.create(doc, [
                            Decoration.node(
                                $from.before(depth),
                                $from.after(depth),
                                {},
                                {exampleActive: true},
                            ),
                        ]);
                    }
                }
                return null;
            },
        },
    });
}
