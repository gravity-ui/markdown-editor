export const NoteNode = {
    Note: 'yfm_note',
    NoteTitle: 'yfm_note_title',
    NoteContent: 'yfm_note_content',
} as const;

export type NoteNode = (typeof NoteNode)[keyof typeof NoteNode];

export const NoteAttrs = {
    Class: 'class',
    Type: 'note-type',
    Line: 'data-line',
} as const;

export type NoteAttrs = (typeof NoteAttrs)[keyof typeof NoteAttrs];
