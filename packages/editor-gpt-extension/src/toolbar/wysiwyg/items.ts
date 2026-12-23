import type {ToolbarItemWysiwyg} from '@gravity-ui/markdown-editor/toolbars';

import {gptItemView} from '../view/items';

export const gptItemWysiwyg: ToolbarItemWysiwyg = {
    hintWhenDisabled: false,
    exec: (e) => e.actions.addGptWidget.run({}),
    isActive: (e) => e.actions.addGptWidget.isActive(),
    isEnable: (e) => e.actions.addGptWidget.isEnable(),
};

export const toolbarGptItem = {view: gptItemView, wysiwyg: gptItemWysiwyg};
