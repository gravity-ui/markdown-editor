import type {NodeType} from '@gravity-ui/markdown-editor/pm/model';
import {NodeSelection, Plugin} from '@gravity-ui/markdown-editor/pm/state';
import type {ExtensionDeps} from '@gravity-ui/markdown-editor/wysiwyg/core';
import {BaseTooltipPlugin} from '@gravity-ui/markdown-editor/wysiwyg/react-utils';
import {bannerImageTokenName, bannerTitleTokenName} from '@gravity-ui/markdown-plugin-banner';

import {bannerNodeType} from '../../BannerSpecs';

import {BannerTitleToolbar} from './BannerTitleToolbar';
import {BannerToolbar, type BannerToolbarOptions} from './BannerToolbar';

export {bannerArrowKeymap, bannerKeymap} from './keymap';

class BannerTooltipView extends BaseTooltipPlugin.BaseTooltipPluginView {
    protected setCurrentNode(nodeType: NodeType) {
        const {selection} = this.view.state;
        if (
            selection instanceof NodeSelection &&
            selection.node.type.name === bannerImageTokenName
        ) {
            this.currentNode = null;
            return;
        }
        super.setCurrentNode(nodeType);
    }
}

export const bannerTooltipPlugin = (
    {serializer, markupParser}: ExtensionDeps,
    options: BannerToolbarOptions = {},
) =>
    new Plugin({
        view: (view) =>
            new BannerTooltipView(view, {
                idPrefix: 'banner-tooltip',
                nodeType: bannerNodeType(view.state.schema),
                popupPlacement: ['bottom', 'top'],
                content: (editorView, {node, pos, dom}) => {
                    const markup = () => {
                        const {doc} = editorView.state;
                        return serializer.serialize(doc.type.create(null, doc.nodeAt(pos) ?? node));
                    };

                    return (
                        <BannerToolbar
                            view={editorView}
                            node={node}
                            pos={pos}
                            block={dom}
                            markup={markup}
                            parser={markupParser}
                            {...options}
                        />
                    );
                },
            }),
    });

export const bannerTitleTooltipPlugin = ({actions}: ExtensionDeps) =>
    new Plugin({
        view: (view) =>
            new BaseTooltipPlugin.BaseTooltipPluginView(view, {
                idPrefix: 'banner-title-tooltip',
                nodeType: view.state.schema.nodes[bannerTitleTokenName],
                content: (editorView, {node, pos}) => (
                    <BannerTitleToolbar view={editorView} actions={actions} node={node} pos={pos} />
                ),
            }),
    });
