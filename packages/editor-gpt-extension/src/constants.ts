import {cn} from '@gravity-ui/markdown-editor/_/common/utils/classname.js';
import type {PopupPlacement} from '@gravity-ui/uikit';

export const WIDGET_DECO_CLASS_NAME = cn('gpt-widget-deco')();
export const WIDGET_DECO_SPEC_FLAG = 'gpt_widget_deco';
export const gptPopupPlacement: PopupPlacement = ['bottom-start', 'top-start'];

export const gptHotKeys = {
    openGptKey: 'Mod-shift-y',
    openGptKeyTooltip: 'Mod+shift+y',
    presetsKey: (key: string) => `Control+${key}`,
    tryAgainGpt: 'Control+t',
    freshStartGpt: 'Control+r',
    applyResultGpt: 'Enter',
    closeGpt: 'Escape',
} as const;
