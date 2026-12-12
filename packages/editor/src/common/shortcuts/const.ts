export const ModKey = {
    Mod: 'mod',
    Alt: 'alt',
    Option: 'alt',
    Cmd: 'cmd',
    Ctrl: 'ctrl',
    Control: 'ctrl',
    Shift: 'shift',
    Tab: 'tab',
} as const;

export type ModKey = (typeof ModKey)[keyof typeof ModKey];

export const Key = {
    Enter: 'Enter',
    Esc: 'Escape',
} as const;

export type Key = (typeof Key)[keyof typeof Key];

export const Action = {
    __debug: '__debug__',

    Cancel: 'cancel',
    Submit: 'submit',
    ToggleTabFocusMode: 'toggle-tab-focus-mode',

    Undo: 'undo',
    Redo: 'redo',

    Bold: 'bold',
    Italic: 'italic',
    Underline: 'underline',
    Strike: 'strike',
    Code: 'code',
    Link: 'link',

    Text: 'text',
    Heading1: 'h1',
    Heading2: 'h2',
    Heading3: 'h3',
    Heading4: 'h4',
    Heading5: 'h5',
    Heading6: 'h6',

    EmptyRow: 'EmptyRow',

    BulletList: 'ulist',
    OrderedList: 'olist',

    LiftListItem: 'list__action_lift',
    SinkListItem: 'list__action_sink',

    Quote: 'quote',
    CodeBlock: 'codeblock',

    Cut: 'cut',
    Note: 'note',
} as const;

export type Action = (typeof Action)[keyof typeof Action];
