export const TabsNode = {
    // tabs panel is common for tabs and radio tabs
    TabPanel: 'yfm_tab_panel',

    Tab: 'yfm_tab',
    TabsList: 'yfm_tabs_list',
    Tabs: 'yfm_tabs',

    RadioTabs: 'yfm_radio_tabs',
    RadioTab: 'yfm_radio_tab',
    RadioTabInput: 'yfm_radio_tab_input',
    RadioTabLabel: 'yfm_radio_tab_label',
} as const;

export type TabsNode = (typeof TabsNode)[keyof typeof TabsNode];

export const TabsAttrs = {
    class: 'class',
    dataDiplodocGroup: 'data-diplodoc-group',
    dataDiplodocVariant: 'data-diplodoc-variant',
} as const;

export type TabsAttrs = (typeof TabsAttrs)[keyof typeof TabsAttrs];

export const TabsListAttrs = {
    class: 'class',
    role: 'role',
} as const;

export type TabsListAttrs = (typeof TabsListAttrs)[keyof typeof TabsListAttrs];

export const TabAttrs = {
    id: 'id',
    class: 'class',
    role: 'role',
    ariaControls: 'aria-controls',
    ariaSelected: 'aria-selected',
    tabindex: 'tabindex',
    dataDiplodocKey: 'data-diplodoc-key',
    dataDiplodocid: 'data-diplodoc-id',
    dataDiplodocIsActive: 'data-diplodoc-is-active',
    dataDiplodocVerticalTab: 'data-diplodoc-vertical-tab',
} as const;

export type TabAttrs = (typeof TabAttrs)[keyof typeof TabAttrs];

export const TabPanelAttrs = {
    id: 'id',
    class: 'class',
    role: 'role',
    dataTitle: 'data-title',
    ariaLabelledby: 'aria-labelledby',
} as const;

export type TabPanelAttrs = (typeof TabPanelAttrs)[keyof typeof TabPanelAttrs];
