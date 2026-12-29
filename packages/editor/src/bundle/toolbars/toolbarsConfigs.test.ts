import {beforeEach, describe, expect, it, vi} from 'vitest';

import {ToolbarDataType} from 'src/common/toolbar/types';
import {ActionName, ToolbarName} from 'src/common/toolbars/constants';
import type {ToolbarsPreset} from 'src/common/toolbars/types';
import {filterActions} from 'src/wysiwyg/extensions/behavior/CommandMenu/handler';

import type {MarkdownEditorPreset} from '../types';

import {
    createSelectionToolbarConfig,
    createSlashToolbarConfig,
    getContextualToolbarsConfig,
} from './contextual';
import {boldItemWysiwyg, textContextItemWisywig} from './items';
import {commonmark, defaultPreset, full, yfm, zero} from './presets';
import {getToolbarsConfigs} from './toolbarsConfigs';

const presets = {zero, commonmark, default: defaultPreset, yfm, full};
const A = ActionName;
const legacySelectionIds: Record<MarkdownEditorPreset, string[][]> = {
    zero: [],
    commonmark: [[A.text], [A.bold, A.italic, A.codeInline], [A.link]],
    default: [[A.text], [A.bold, A.italic, A.strike, A.codeInline], [A.link]],
    yfm: [[A.text], [A.bold, A.italic, A.strike, A.mono, A.codeInline], [A.link]],
    full: [
        [A.text],
        [A.bold, A.italic, A.underline, A.strike, A.mono, A.mark, A.codeInline],
        [A.colorify, A.link, A.footnote],
    ],
};
const legacySlashBlocks = [
    A.paragraph,
    A.heading1,
    A.heading2,
    A.heading3,
    A.heading4,
    A.heading5,
    A.heading6,
    A.bulletList,
    A.orderedList,
    A.sinkListItem,
    A.liftListItem,
    A.link,
    A.quote,
];
const legacyYfmSlashIds = [...legacySlashBlocks, A.yfmNote, A.yfmCut, A.codeBlock, A.checkbox];
const legacySlashIds: Record<MarkdownEditorPreset, string[]> = {
    zero: [],
    commonmark: [...legacySlashBlocks, A.codeBlock, A.horizontalRule],
    default: [...legacySlashBlocks, A.codeBlock, A.horizontalRule],
    yfm: [...legacyYfmSlashIds, A.table, A.image, A.horizontalRule, A.file, A.tabs],
    full: [
        ...legacyYfmSlashIds,
        A.table,
        A.image,
        A.horizontalRule,
        A.emoji,
        A.footnote,
        A.file,
        A.tabs,
    ],
};

describe('Toolbar configuration priority', () => {
    it('should use toolbarsPreset before the editor preset', () => {
        const result = getToolbarsConfigs({
            preset: 'full',
            toolbarsPreset: {items: {}, orders: {}},
        });

        expect(result).toEqual({
            markupToolbarConfig: [[]],
            wysiwygToolbarConfig: [[]],
            markupHiddenActionsConfig: [],
            wysiwygHiddenActionsConfig: [],
        });
    });
});

describe('Unknown toolbar item types', () => {
    const items = {
        ...full.items,
        legacy: {view: {type: 'list-b' as ToolbarDataType}},
        custom: {view: {type: 'constructor' as ToolbarDataType}},
    };

    beforeEach(() => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
        return () => warn.mockRestore();
    });

    it('should warn and skip unknown items in the main toolbar and hidden menu', () => {
        const orders = {
            [ToolbarName.markupMain]: [[A.bold], ['custom'], [A.italic]],
            [ToolbarName.wysiwygHidden]: [[{id: 'legacy', items: [A.bold]}, A.italic]],
        };
        const config = getToolbarsConfigs({preset: 'full', toolbarsPreset: {items, orders}});

        expect(config.markupToolbarConfig).toMatchObject([[{id: A.bold}], [{id: A.italic}]]);
        expect(config.wysiwygHiddenActionsConfig).toMatchObject([{id: A.italic}]);
        expect(console.warn).toHaveBeenCalledWith(
            'Toolbar item "custom" has unknown type "constructor".',
        );
        expect(console.warn).toHaveBeenCalledWith(
            'Toolbar item "legacy" has unknown type "list-b".',
        );
    });

    it('should keep valid actions in a list and skip lists with no valid actions', () => {
        const orders = {
            [ToolbarName.wysiwygSelection]: [
                [{id: 'heading', items: ['custom', A.heading1]}],
                [{id: 'heading', items: ['custom']}],
            ],
        };

        expect(createSelectionToolbarConfig({items, orders})).toMatchObject([
            [{id: 'heading', data: [{id: A.heading1}]}],
        ]);
    });
});

describe('Contextual toolbar presets', () => {
    it.each(Object.keys(presets) as MarkdownEditorPreset[])(
        'should preserve the default selection and slash actions for %s',
        (preset) => {
            const selection = createSelectionToolbarConfig(preset);
            expect(selection.map((group) => group.map(({id}) => id))).toEqual(
                legacySelectionIds[preset],
            );
            expect(createSlashToolbarConfig(preset).map(({id}) => id)).toEqual(
                legacySlashIds[preset],
            );
        },
    );

    it('should preserve heading aliases and previews in the slash toolbar', () => {
        const commands = createSlashToolbarConfig('full');
        for (let level = 1; level <= 6; level++) {
            const matches = filterActions(commands, `h${level}`);
            expect(matches).toHaveLength(1);
            expect(matches[0].id).toBe(`heading${level}`);
            expect(matches[0].preview).toBeDefined();
        }
    });

    it('should flatten list buttons and ignore components and markup-only actions', () => {
        const preset: ToolbarsPreset = {
            items: {
                ...full.items,
                markupOnly: {view: full.items.bold.view, markup: full.items.bold.markup},
            },
            orders: {
                [ToolbarName.wysiwygSlash]: [
                    [{id: 'heading', items: [ActionName.heading2, ActionName.heading1]}],
                    [ActionName.colorify, 'markupOnly', ActionName.paragraph],
                ],
            },
        };
        expect(createSlashToolbarConfig(preset).map(({id}) => id)).toEqual([
            ActionName.heading2,
            ActionName.heading1,
            ActionName.paragraph,
        ]);
    });

    it('should distinguish omitted contextual orders from explicitly empty toolbars', () => {
        expect(getContextualToolbarsConfig()).toEqual({selection: undefined, slash: undefined});
        expect(getContextualToolbarsConfig({items: {}, orders: {}})).toEqual({
            selection: undefined,
            slash: undefined,
        });
        expect(
            getContextualToolbarsConfig({
                items: {},
                orders: {
                    [ToolbarName.wysiwygSelection]: [],
                    [ToolbarName.wysiwygSlash]: [],
                },
            }),
        ).toEqual({selection: [], slash: []});
    });

    it('should skip popup buttons and components nested in slash lists', () => {
        const preset: ToolbarsPreset = {
            items: {
                ...full.items,
                popup: {
                    view: {...full.items.bold.view, type: ToolbarDataType.ButtonPopup},
                    wysiwyg: {...full.items.bold.wysiwyg, renderPopup: () => null},
                },
                component: {
                    view: {type: ToolbarDataType.ReactComponent},
                    wysiwyg: {
                        ...full.items.bold.wysiwyg,
                        component: () => null,
                        width: 20,
                    },
                },
            },
            orders: {
                [ToolbarName.wysiwygSlash]: [
                    [{id: 'heading', items: ['popup', 'component', ActionName.heading1]}],
                ],
            },
        };
        expect(createSlashToolbarConfig(preset).map(({id}) => id)).toEqual([ActionName.heading1]);
    });

    it('should ignore slash list buttons without an explicit item order', () => {
        const preset: ToolbarsPreset = {
            items: full.items,
            orders: {[ToolbarName.wysiwygSlash]: [['heading', ActionName.paragraph]]},
        };
        expect(createSlashToolbarConfig(preset).map(({id}) => id)).toEqual([ActionName.paragraph]);
    });

    it('should preserve selection conditions and custom component props', () => {
        expect(getContextualToolbarsConfig(full).selection?.[0][0]).toEqual(
            expect.objectContaining({props: {disablePortal: true}}),
        );
        const preset: ToolbarsPreset = {
            items: {
                ...full.items,
                enabledBold: {
                    view: full.items.bold.view,
                    wysiwyg: {...boldItemWysiwyg, condition: 'enabled'},
                },
                text: {
                    ...full.items.text,
                    wysiwyg: {...textContextItemWisywig, props: {disablePortal: false}},
                },
            },
            orders: {
                ...full.orders,
                [ToolbarName.wysiwygSelection]: [
                    ['enabledBold', ActionName.text],
                    ...(full.orders[ToolbarName.wysiwygSelection] ?? []).slice(1),
                ],
            },
        };
        const config = getContextualToolbarsConfig(preset).selection;
        expect(config?.[0][0].condition).toBe('enabled');
        expect(config?.[0][1]).toEqual(
            expect.objectContaining({
                condition: expect.any(Function),
                props: {disablePortal: false},
            }),
        );
    });
});
