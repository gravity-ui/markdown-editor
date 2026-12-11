export type MarkdownEditorErrorCode =
    (typeof MarkdownEditorError.CODES)[keyof typeof MarkdownEditorError.CODES];

export class MarkdownEditorError extends Error {
    static readonly CODES = {
        /** A failure while tokenizing Markdown or preprocessing its tokens. */
        MarkdownParseFailed: 'MARKDOWN_PARSE_FAILED',
    } as const;

    readonly code: MarkdownEditorErrorCode;
    readonly details?: string;

    constructor(
        code: MarkdownEditorErrorCode,
        message: string,
        options?: ErrorOptions & {details?: string},
    ) {
        super(message, options);
        this.name = 'MarkdownEditorError';
        this.code = code;
        this.details = options?.details;
    }
}
