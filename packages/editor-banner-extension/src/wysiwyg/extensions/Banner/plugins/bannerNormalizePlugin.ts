import {Fragment, type Node} from '@gravity-ui/markdown-editor/pm/model.js';
import {Plugin} from '@gravity-ui/markdown-editor/pm/state.js';
import {BaseNode, imageNodeName} from '@gravity-ui/markdown-editor/specs';
import {
    bannerContentTokenName,
    bannerImageTokenName,
    bannerTitleTokenName,
} from '@gravity-ui/markdown-plugin-banner';

import {bannerNodeName} from '../BannerSpecs/const';

// Outside a banner a part becomes the content it holds, as in Markdown parsing.
const unwrapPart: Record<string, (part: Node) => Fragment> = {
    [bannerTitleTokenName]: (title) =>
        title.childCount
            ? Fragment.from(title.type.schema.nodes[BaseNode.Paragraph].create(null, title.content))
            : Fragment.empty,
    [bannerContentTokenName]: (content) => content.content,
    [bannerImageTokenName]: ({attrs: {src, alt, title}, type: {schema}}) => {
        const image = schema.nodes[imageNodeName];
        return src && image
            ? Fragment.from(
                  schema.nodes[BaseNode.Paragraph].create(null, image.create({src, alt, title})),
              )
            : Fragment.empty;
    },
};

export const bannerNormalizePlugin = () =>
    new Plugin({
        appendTransaction: (_transactions, oldState, {doc, tr}) => {
            const start = doc.content.findDiffStart(oldState.doc.content);
            if (start === null) return null;
            const end = Math.max(start, doc.content.findDiffEnd(oldState.doc.content)?.a ?? start);
            // The neighbours of the change: a deletion can leave a part next to it outside a banner.
            const from = Math.max(0, start - 1);
            const to = Math.min(doc.content.size, end + 1);
            doc.nodesBetween(from, to, (node, pos) => {
                if (node.type.name === bannerNodeName) return false;
                const unwrap = unwrapPart[node.type.name];
                if (!unwrap) return !node.isTextblock;
                tr.replaceWith(
                    tr.mapping.map(pos),
                    tr.mapping.map(pos + node.nodeSize),
                    unwrap(node),
                );
                return false;
            });
            return tr.docChanged ? tr : null;
        },
    });
