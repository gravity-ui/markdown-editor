import type {ExtensionDeps} from '#core';

import {yfmTableDndPlugin} from './plugins/dnd-plugin';
import {yfmTableFocusPlugin} from './plugins/focus-plugin';
import {yfmTableHeaderRowsPlugin} from './plugins/header-rows-plugin';
import type {YfmTableControlsPluginsOpts} from './types';

export type {YfmTableControlsPluginsOpts};

export const yfmTableControlsPlugins =
    (opts: YfmTableControlsPluginsOpts) => (_deps: ExtensionDeps) => [
        yfmTableFocusPlugin(opts),
        yfmTableDndPlugin(),
        ...(opts.headerRowsEnabled ? [yfmTableHeaderRowsPlugin()] : []),
    ];
