import {log} from '@diplodoc/transform/log';
import yfmTable from '@diplodoc/transform/plugins/table';
import type {TableAttrs, YfmTablePluginOptions} from '@diplodoc/transform/plugins/table/types';

import type {ExtensionAuto, ParserToken} from '#core';

import {YfmTableAttr, YfmTableNode} from './const';
import {getCellAlignmentAxes, getLegacyCellAlignment} from './utils';

const parserTokens: Record<YfmTableNode, ParserToken> = {
    [YfmTableNode.Table]: {
        name: YfmTableNode.Table,
        type: 'block',
        getAttrs: (token) => {
            return {
                [YfmTableAttr.HeaderRows]: token.meta?.headerRows || 0,
            };
        },
    },

    [YfmTableNode.Body]: {name: YfmTableNode.Body, type: 'block'},

    [YfmTableNode.Row]: {name: YfmTableNode.Row, type: 'block'},

    [YfmTableNode.Cell]: {
        name: YfmTableNode.Cell,
        type: 'block',
        getAttrs: (token) => {
            const attrs = Object.fromEntries(token.attrs || []);
            const rawAttrs = token.meta?.rawAttrs as TableAttrs | undefined;
            const legacy =
                (rawAttrs?.align && getLegacyCellAlignment(`cell-align-${rawAttrs.align}`)) ||
                String(attrs.class ?? '')
                    .split(/\s+/)
                    .map(getLegacyCellAlignment)
                    .find(Boolean);
            const {halign, valign} = getCellAlignmentAxes(attrs, legacy);
            return {
                ...attrs,
                [YfmTableAttr.CellHAlign]: halign,
                [YfmTableAttr.CellVAlign]: valign,
            };
        },
    },
};

export type YfmTableParserOptions = Pick<
    YfmTablePluginOptions,
    | 'table_ignoreSplittersInBlockCode'
    | 'table_ignoreSplittersInBlockMath'
    | 'table_ignoreSplittersInInlineCode'
    | 'table_ignoreSplittersInInlineMath'
>;

export const YfmTableParserSpecs: ExtensionAuto<YfmTableParserOptions> = (builder, options) => {
    /* eslint-disable camelcase */
    const {
        table_ignoreSplittersInBlockCode,
        table_ignoreSplittersInBlockMath,
        table_ignoreSplittersInInlineCode,
        table_ignoreSplittersInInlineMath,
    } = options;
    /* eslint-enable camelcase */

    builder
        .configureMd((md) =>
            md.use(yfmTable, {
                log,
                /* eslint-disable camelcase */
                table_ignoreSplittersInBlockCode,
                table_ignoreSplittersInBlockMath,
                table_ignoreSplittersInInlineCode,
                table_ignoreSplittersInInlineMath,
                /* eslint-enable camelcase */
            }),
        )
        .addMarkdownTokenParserSpec('yfm_table', () => parserTokens[YfmTableNode.Table])
        .addMarkdownTokenParserSpec('yfm_tbody', () => parserTokens[YfmTableNode.Body])
        .addMarkdownTokenParserSpec('yfm_tr', () => parserTokens[YfmTableNode.Row])
        .addMarkdownTokenParserSpec('yfm_td', () => parserTokens[YfmTableNode.Cell]);
};
