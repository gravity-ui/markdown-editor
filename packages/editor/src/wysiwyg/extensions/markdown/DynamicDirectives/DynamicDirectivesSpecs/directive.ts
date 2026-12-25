export type Directive = {
    /** Complete Markdown for this directive, including its delimiters. */
    source: string;
    /** Registered name without the leading colons. */
    name: string;
    /** Position and shape of the directive. */
    kind: 'inline' | 'leaf' | 'container';
    /** Raw text inside brackets, if present. */
    label?: string;
    /** Raw text inside parentheses, if present. */
    destination?: string;
    /** Raw text inside braces, if present. */
    attributes?: string;
    /** Markdown between the opening and closing lines of a container. */
    content?: string;
};

const parts = [
    ['label', '[', ']'],
    ['destination', '(', ')'],
    ['attributes', '{', '}'],
] as const;

// Registration can happen after parsing. Only the outer syntax belongs to the editor.
export function parseDirective(source: string): Directive | undefined {
    if (/[\r\0]/.test(source)) return undefined;
    const lines = source.split('\n');
    const directive = readHeader(lines[0]);
    if (!directive || directive.source !== lines[0]) return undefined;
    if (directive.kind !== 'container') return lines.length === 1 ? directive : undefined;
    if (findClose(1, lines.length, (line) => lines[line]) !== lines.length - 1) return undefined;
    return {...directive, source, content: lines.slice(1, -1).join('\n')};
}

export function readHeader(text: string): Directive | undefined {
    const match = /^(:{1,3})([ \t]*)([a-z][a-z0-9-]*)/.exec(text);
    if (!match) return undefined;
    const [, prefix, space, name] = match;
    const inline = prefix === ':';
    if (inline && space) return undefined;
    const kind = (['inline', 'leaf', 'container'] as const)[prefix.length - 1];
    const directive: Directive = {name, kind, source: ''};
    let pos = match[0].length;
    for (const [key, open, close] of parts) {
        if (!inline) {
            while (text[pos] === ' ' || text[pos] === '\t') pos++;
        }
        if (text[pos] !== open) continue;
        const end = findDelimiter(text, pos, open, close);
        if (end === -1) return undefined;
        directive[key] = text.slice(pos + 1, end);
        pos = end + 1;
    }
    // A bare colon followed by a word is common in prose and URLs.
    if (inline && pos === match[0].length) return undefined;
    if (!inline && text.slice(pos).trim()) return undefined;
    directive.source = inline ? text.slice(0, pos) : text;
    return directive;
}

export function findClose(
    start: number,
    end: number,
    getLine: (line: number) => string | undefined,
) {
    let depth = 1;
    let fence = '';
    for (let line = start; line < end; line++) {
        const text = getLine(line);
        if (text === undefined) break;
        const code = /^ {0,3}(`{3,}|~{3,})(.*)$/.exec(text);
        if (fence) {
            if (code && code[1].startsWith(fence) && !code[2].trim()) fence = '';
        } else if (code) {
            fence = code[1];
        } else if (/^ {0,3}:::[ \t]*$/.test(text)) {
            if (--depth === 0) return line;
        } else if (/^ {0,3}:::/.test(text) && readHeader(text.trimStart())) {
            depth++;
        }
    }
    return -1;
}

function findDelimiter(text: string, start: number, open: string, close: string) {
    let depth = 1;
    let quote = '';
    for (let pos = start + 1; pos < text.length; pos++) {
        const ch = text[pos];
        if (ch === '\n' || ch === '\r') break;
        if (ch === '\\') {
            if (text[pos + 1] === '\n') break;
            pos++;
        } else if (quote) {
            if (ch === quote) quote = '';
        } else if (open === '{' && (ch === '"' || ch === "'")) {
            quote = ch;
        } else if (ch === open) {
            depth++;
        } else if (ch === close && --depth === 0) {
            return pos;
        }
    }
    return -1;
}
