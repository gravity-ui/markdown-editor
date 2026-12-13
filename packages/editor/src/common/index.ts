export {MarkdownEditorError, type MarkdownEditorErrorCode} from './MarkdownEditorError';

export type MarkupString = string & {};

export interface CommonEditor extends ContentHandler {
    focus(): void;
    hasFocus(): boolean;
    getValue(): MarkupString;
    isEmpty(): boolean; // TODO[major]: move isEmpty() to ContentHandler interface
}

export interface ContentHandler {
    clear(): void;
    replace(newMarkup: MarkupString): void;
    prepend(markup: MarkupString): void;
    append(markup: MarkupString): void;
    moveCursor(position: 'start' | 'end'): void;
    insert(markup: MarkupString): void;
}

export {Logger} from './logger';
export {NAMESPACE} from './utils/classname';
export type {FileUploadHandler} from './utils/upload';
