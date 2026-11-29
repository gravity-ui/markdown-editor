import type {Schema} from '@gravity-ui/markdown-editor/pm/model';
import {columnsItemTokenName} from '@gravity-ui/markdown-plugin-columns';

export const columnsNodeName = 'columns';
export const columnsNodeType = (schema: Schema) => schema.nodes[columnsNodeName];

export const columnsItemNodeName = columnsItemTokenName;
export const columnsItemNodeType = (schema: Schema) => schema.nodes[columnsItemNodeName];
