import type {ValueOf} from 'src/common/utils/helpers';

export const NoteNode = {
    Note: 'yfm_note',
    NoteTitle: 'yfm_note_title',
    NoteContent: 'yfm_note_content',
} as const;

export type NoteNode = ValueOf<typeof NoteNode>;

export const NoteAttrs = {
    Class: 'class',
    Type: 'note-type',
    Line: 'data-line',
} as const;

export type NoteAttrs = ValueOf<typeof NoteAttrs>;
