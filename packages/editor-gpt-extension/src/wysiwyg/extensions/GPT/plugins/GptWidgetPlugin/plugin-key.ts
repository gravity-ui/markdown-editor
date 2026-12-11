import {PluginKey} from '@gravity-ui/markdown-editor/pm/state.js';
import type {DecorationSet} from '@gravity-ui/markdown-editor/pm/view.js';

export const pluginKey = new PluginKey<DecorationSet>('gpt-widget');

export type GptWidgetMeta =
    | {
          action: 'show';
          from: number;
          to: number;
      }
    | {
          action: 'hide';
      };
