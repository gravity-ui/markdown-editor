import {PluginKey} from '@gravity-ui/markdown-editor/pm/state.js';
import type {DecorationSet} from '@gravity-ui/markdown-editor/pm/view.js';

const key = new PluginKey<DecorationSet>('gpt-widget');
export {key as pluginKey};

export type GptWidgetMeta =
    | {
          action: 'show';
          from: number;
          to: number;
      }
    | {
          action: 'hide';
      };
