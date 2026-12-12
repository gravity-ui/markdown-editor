import {cn} from 'src/common/utils/classname';
import type {ValueOf} from 'src/common/utils/helpers';

import {nodeTypeFactory} from '../../../../utils/schema';

export const CheckboxNode = {
    Checkbox: 'checkbox',
    Input: 'checkbox_input',
    Label: 'checkbox_label',
} as const;

export type CheckboxNode = ValueOf<typeof CheckboxNode>;

export const CheckboxAttr = {
    Class: 'class',
    Type: 'type',
    Id: 'id',
    Checked: 'checked',
    For: 'for',
    Line: 'data-line',
    Tight: 'data-tight',
} as const;

// TODO [MAJOR]: remove custom classname
export const b = cn('checkbox');

export const checkboxType = nodeTypeFactory(CheckboxNode.Checkbox);
export const checkboxLabelType = nodeTypeFactory(CheckboxNode.Label);
export const checkboxInputType = nodeTypeFactory(CheckboxNode.Input);

export const CHECKBOX_OPEN_TOKEN = 'checkbox_open';
export const CHECKBOX_CLOSE_TOKEN = 'checkbox_close';
