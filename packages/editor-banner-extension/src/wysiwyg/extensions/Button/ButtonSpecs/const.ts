import type {Schema} from '@gravity-ui/markdown-editor/pm/model.js';
import {ButtonAttr} from '@gravity-ui/markdown-plugin-banner';

export const buttonNodeName = 'button';
export const buttonNodeType = (schema: Schema) => schema.nodes[buttonNodeName];

export const ButtonNodeAttr = {...ButtonAttr, Label: 'label'} as const;
