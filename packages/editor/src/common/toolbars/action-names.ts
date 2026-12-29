const names = [
    'bold',
    'bulletList',
    'checkbox',
    'codeBlock',
    'codeInline',
    'colorify',
    'emoji',
    'file',
    'filePopup',
    'footnote',
    'gpt',
    'heading1',
    'heading2',
    'heading3',
    'heading4',
    'heading5',
    'heading6',
    'emptyRow',
    'horizontalRule',
    'image',
    'imagePopup',
    'italic',
    'liftListItem',
    'link',
    'mark',
    'mono',
    'orderedList',
    'paragraph',
    'quote',
    'redo',
    'sinkListItem',
    'strike',
    'table',
    'tabs',
    'text',
    'underline',
    'undo',
    'yfmCut',
    'yfmNote',
] as const;

type ItemsType<L extends readonly string[]> = L extends readonly (infer T)[] ? T : never;

const namesObj = names.reduce<Record<ItemsType<typeof names>, string>>(
    (obj, val) => {
        obj[val] = val;
        return obj;
    },
    {} as Record<ItemsType<typeof names>, string>,
);

export const ActionName: Readonly<typeof namesObj> = namesObj;
