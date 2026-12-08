import {BaseTooltipPlugin} from '@gravity-ui/markdown-editor';
import type {ExtensionDeps} from '@gravity-ui/markdown-editor/core';
import type {NodeType} from '@gravity-ui/markdown-editor/pm/model';
import {NodeSelection, Plugin} from '@gravity-ui/markdown-editor/pm/state';

import {columnsItemNodeType, columnsNodeType} from '../../ColumnsSpecs';

import {ColumnsToolbar} from './ColumnsToolbar';

// The menu of a selected column replaces the toolbar of its section.
class ColumnsTooltipView extends BaseTooltipPlugin.BaseTooltipPluginView {
    protected setCurrentNode(type: NodeType) {
        const {selection, schema} = this.view.state;
        if (
            selection instanceof NodeSelection &&
            selection.node.type === columnsItemNodeType(schema)
        ) {
            this.currentNode = null;
            this.manualHidden = false;
            this.stopTrackingViewFocus();
            return;
        }
        super.setCurrentNode(type);
    }
}

export const columnsTooltipPlugin = ({serializer}: ExtensionDeps) =>
    new Plugin({
        view: (view) =>
            new ColumnsTooltipView(view, {
                idPrefix: 'columns-tooltip',
                nodeType: columnsNodeType(view.state.schema),
                popupPlacement: ['bottom', 'top'],
                content: (editorView, {node, pos}) => {
                    const markup = () => {
                        const {doc} = editorView.state;
                        return serializer.serialize(doc.type.create(null, doc.nodeAt(pos) ?? node));
                    };
                    return (
                        <ColumnsToolbar view={editorView} node={node} pos={pos} markup={markup} />
                    );
                },
            }),
    });
