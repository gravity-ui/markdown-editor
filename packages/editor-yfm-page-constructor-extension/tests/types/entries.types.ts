import type {ToolbarItemView, ToolbarItemWysiwyg} from '@gravity-ui/markdown-editor/toolbars';
import type {ExtensionAuto} from '@gravity-ui/markdown-editor/wysiwyg/core';
import type {WToolbarSingleItemData} from '@gravity-ui/markdown-editor/wysiwyg/toolbars';

import * as root from '@gravity-ui/markdown-editor-yfm-page-constructor-extension';
import * as wysiwyg from '@gravity-ui/markdown-editor-yfm-page-constructor-extension/wysiwyg';
import {
    YfmPageConstructorSpecsExtension,
    yfmPageConstructorNodeName,
} from '@gravity-ui/markdown-editor-yfm-page-constructor-extension/wysiwyg/specs';

export function shouldProvideTheExtension() {
    const transformerOptions: wysiwyg.YfmPageConstructorTransformerOptions = false;
    const options: root.YfmPageConstructorExtensionOptions = {transformerOptions};
    const extension: ExtensionAuto<wysiwyg.YfmPageConstructorExtensionOptions> =
        root.YfmPageConstructorExtension;
    return {options, extension};
}

export function shouldProvideTheSamePublicApiForWysiwyg() {
    const entry: typeof root = wysiwyg;
    const view: ToolbarItemView = entry.pageConstructorItemView;
    const action: ToolbarItemWysiwyg = entry.pageConstructorItemWysiwyg;
    const item: WToolbarSingleItemData = entry.wYfmPageConstructorItemData;
    return {view, action, item};
}

export function shouldProvidePageConstructorSpecs() {
    const specs: ExtensionAuto = YfmPageConstructorSpecsExtension;
    const node: 'yfm-page-constructor' = yfmPageConstructorNodeName;
    return {specs, node};
}
