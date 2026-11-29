import {
    type ContainerDirectiveHandler,
    type ContainerDirectiveParams,
    type DirectiveAttrs,
    directiveParser,
    registerContainerDirective,
    tokenizeBlockContent,
} from '@diplodoc/directive';
import type {PluginSimple} from 'markdown-it';
import type StateBlock from 'markdown-it/lib/rules_block/state_block';

import {columnsAttrs, columnsItemAttrs} from './attrs';
import {columnsItemTokenName, columnsTokenName} from './const';
import {columnsWidths, wrapLooseContent} from './utils';

type ItemMeta = {attrs?: DirectiveAttrs};

const isBareContainer = ({inlineContent, dests, contentTitle}: ContainerDirectiveParams) =>
    !inlineContent && !dests && !contentTitle;

const columnsHandler: ContainerDirectiveHandler = (state, params) => {
    if (!isBareContainer(params)) return false;
    const open = state.push(`${columnsTokenName}_open`, 'div', 1);
    open.map = [params.startLine, params.endLine];
    open.markup = ':::columns';
    const start = state.tokens.length;
    tokenizeBlockContent(state, params.content);
    const items = wrapLooseContent(state, start, open.level + 1);
    const attrs = items.map((item) => (item.meta as ItemMeta | null)?.attrs ?? {});
    const widths = columnsWidths(attrs.map(({width}) => width));
    items.forEach((item, index) => {
        item.attrs = Object.entries(columnsItemAttrs(attrs[index], widths[index]));
    });
    open.attrs = Object.entries(columnsAttrs(params.attrs ?? {}, attrs));
    state.push(`${columnsTokenName}_close`, 'div', -1);
    return true;
};

// The markdown-it lheading rule leaves `state.parentType` as 'paragraph' when it fails.
const parentToken = ({tokens, level}: StateBlock) =>
    tokens.findLast((token) => token.level === level - 1);

const isSectionItem = (params: ContainerDirectiveParams, state: StateBlock) =>
    isBareContainer(params) && parentToken(state)?.type === `${columnsTokenName}_open`;

const itemMeta = ({attrs}: ContainerDirectiveParams): ItemMeta => ({attrs});

export const columnsPlugin: PluginSimple = (md) => {
    md.use(directiveParser());
    registerContainerDirective(md, 'columns', columnsHandler);
    registerContainerDirective(md, {
        name: 'columns-item',
        match: isSectionItem,
        container: {tag: 'div', token: columnsItemTokenName, meta: itemMeta},
    });
};
