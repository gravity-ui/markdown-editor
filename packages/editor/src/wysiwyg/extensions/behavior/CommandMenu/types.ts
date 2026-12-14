import type {ToolbarItemData} from 'src/common/toolbar';

import type {ActionStorage} from '../../../core';

export type CommandAction = ToolbarItemData<ActionStorage>;
export type Config = CommandAction[];
