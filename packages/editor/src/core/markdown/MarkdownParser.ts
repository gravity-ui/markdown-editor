import type MarkdownIt from 'markdown-it';
import type Token from 'markdown-it/lib/token';
import {Mark, type MarkType, type Node, type NodeType, type Schema} from 'prosemirror-model';

import {MarkdownEditorError} from 'src/common/MarkdownEditorError';

import {type Logger2, logger} from '../../logger';
import type {LinkMatch, Parser, ParserToken} from '../types/parser';

import {ProseMirrorTransformer, type TransformFn} from './ProseMirrorTransformer';

export type TokenAttrs = {[name: string]: unknown};

const openSuffix = '_open';
const closeSuffix = '_close';
enum TokenType {
    open = 'open',
    close = 'close',
    default = 'default',
}

type MarkdownParserOptions = {
    logger: Logger2.ILogger;
    pmTransformers: TransformFn[];
    dynamicModifier?: MarkdownParserDynamicModifier;
};

export class MarkdownParser implements Parser {
    schema: Schema;
    tokens: Record<string, ParserToken>;
    tokenizer: MarkdownIt;
    pmTransformers: TransformFn[];
    dynamicModifier: MarkdownParserDynamicModifier | null;

    private logger: Logger2.ILogger;

    constructor(
        schema: Schema,
        tokenizer: MarkdownIt,
        tokens: Record<string, ParserToken>,
        opts: MarkdownParserOptions,
    ) {
        this.schema = schema;

        this.tokens = tokens;
        this.tokenizer = tokenizer;
        this.pmTransformers = opts.pmTransformers;
        this.dynamicModifier = opts.dynamicModifier ?? null;

        this.logger = opts.logger.nested({module: 'markdown-parser'});
    }

    isPunctChar(char: string): boolean {
        return this.tokenizer.utils.isPunctChar(char);
    }

    validateLink(url: string): boolean {
        return this.tokenizer.validateLink(url);
    }

    normalizeLink(url: string): string {
        return this.tokenizer.normalizeLink(url);
    }

    normalizeLinkText(url: string): string {
        return this.tokenizer.normalizeLinkText(url);
    }

    matchLinks(text: string): Readonly<LinkMatch>[] | null {
        return this.tokenizer.linkify.match(text);
    }

    parse(src: string, markdownEnv?: object): Node;
    parse(tokens: Token[]): Node;
    parse(src: string | Token[], markdownEnv: object = {}) {
        const time = Date.now();

        try {
            const state = new MarkdownParseState(this.schema, this.tokens, this.dynamicModifier);

            let mdItTokens;
            try {
                mdItTokens = typeof src === 'string' ? this.tokenizer.parse(src, markdownEnv) : src;
                if (this.dynamicModifier) {
                    mdItTokens = this.dynamicModifier.processTokens(
                        mdItTokens,
                        typeof src === 'string' ? src : null,
                    );
                }
            } catch (cause) {
                const details = String((cause as {message?: unknown} | null)?.message ?? cause);
                const error = new MarkdownEditorError(
                    MarkdownEditorError.CODES.MarkdownParseFailed,
                    `Unable to parse your markup. Please check for errors. ${details}`,
                    {cause, details},
                );
                this.logger.error(error);
                throw error;
            }

            state.parseTokens(mdItTokens);

            let doc;

            // If after parsing there are still unclosed nodes, close them by removing them from the stack.
            do {
                doc = state.closeNode();
            } while (state.stack.length);

            const pmTransformer = new ProseMirrorTransformer(this.pmTransformers);

            return doc ? pmTransformer.transform(doc) : this.schema.topNodeType.createAndFill()!;
        } finally {
            logger.metrics({component: 'parser', event: 'parse', duration: Date.now() - time});
            this.logger.metrics({component: 'parser', event: 'parse', duration: Date.now() - time});
        }
    }
}

class MarkdownParseState {
    stack: {
        type: NodeType;
        attrs?: TokenAttrs | null;
        content: Node[];
    }[];

    // TODO(major): Store marks per stack frame. Check custom inline node serializers first.
    private marks: readonly Mark[] = Mark.none;
    private readonly schema: Schema;
    private readonly tokens: Record<string, ParserToken>;
    private readonly dynamicModifier: MarkdownParserDynamicModifier | null;

    constructor(
        schema: Schema,
        tokens: Record<string, ParserToken>,
        dynamicModifier: MarkdownParserDynamicModifier | null,
    ) {
        this.schema = schema;
        this.tokens = tokens;
        this.dynamicModifier = dynamicModifier;
        this.stack = [{type: schema.topNodeType, content: []}];
    }

    parseTokens(tokens: Token[]) {
        for (let i = 0; i < tokens.length; i++) {
            const token = tokens[i];

            if (this.handlePrimitiveToken(token)) continue;

            const tokenSpec = this.getTokenSpec(token);

            if (tokenSpec.ignore) continue;

            const attrs =
                tokenSpec.type === 'node' ||
                tokenSpec.noCloseToken ||
                this.getTokenType(token) === TokenType.open
                    ? this.getTokenAttrs(token, tokenSpec, tokens, i)
                    : undefined;

            this.handleToken(token, tokenSpec, attrs);
        }
    }

    closeNode() {
        this.marks = Mark.none;
        const info = this.stack.pop();
        if (info) {
            return this.addNode(info.type, info.attrs, info.content);
        }

        return null;
    }

    private top() {
        return this.stack[this.stack.length - 1];
    }

    private push(elt: Node) {
        if (this.stack.length) this.top().content.push(elt);
    }

    //#region helpers

    private getTokenAttrs(
        token: Token,
        tokenSpec: ParserToken,
        tokenStream: Token[],
        i: number,
    ): TokenAttrs | null | undefined {
        let attrs: TokenAttrs | null | undefined = {};

        if (tokenSpec.getAttrs) {
            attrs = tokenSpec.getAttrs(token, tokenStream, i);
        } else if (tokenSpec.attrs instanceof Function) {
            attrs = tokenSpec.attrs(token);
        } else {
            attrs = tokenSpec.attrs;
        }

        if (this.dynamicModifier) {
            attrs = this.dynamicModifier.processAttrs(token, attrs ?? {});
        }

        return attrs;
    }

    private getTokenSpec(token: Token) {
        // Matching the pm-node meta-attribute which is set in the plugin for markdown-it
        let tokName = (token.meta?.['pm-node'] as string) || token.type;

        // Cropping _open and _close from node name end
        // e.g. paragraph_open -> paragraph
        tokName = cropNodeName(tokName, openSuffix, closeSuffix);

        let tokenSpec: ParserToken | undefined;
        if (Object.prototype.hasOwnProperty.call(this.tokens, tokName)) {
            tokenSpec = this.tokens[tokName];
        }

        if (!tokenSpec) {
            throw new RangeError(`No token spec for token: ${JSON.stringify(token)}`);
        }

        return tokenSpec;
    }

    // Getting token type from its name
    // e.g. "paragraph_open" - is opening token for paragraph
    private getTokenType({type}: Token): keyof typeof TokenType {
        if (type.endsWith(openSuffix)) return TokenType.open;
        if (type.endsWith(closeSuffix)) return TokenType.close;

        return TokenType.default;
    }

    //#endregion

    //#region token handlers

    // Self-explanatory
    private handlePrimitiveToken(token: Token) {
        switch (token.type) {
            case 'text':
                this.addText(token.content);
                return true;
            case 'inline':
                this.parseTokens(token.children || []);
                return true;
            case 'softbreak':
                // TODO: move all primitive token's handlers to extensions
                if (this.tokens.softbreak) return false;
                this.addText('\n');
                return true;
        }

        return false;
    }

    private handleMark(token: Token, tokenSpec: ParserToken, attrs?: TokenAttrs | null) {
        const schemaSpec = this.schema.marks[tokenSpec.name];

        if (tokenSpec.noCloseToken) {
            this.openMark(schemaSpec.create(attrs));
            let {content} = token;
            if (!tokenSpec.code) content = withoutTrailingNewline(content);
            this.addText(content);
            this.closeMark(schemaSpec);

            return;
        }

        switch (this.getTokenType(token)) {
            case 'open': {
                this.openMark(schemaSpec.create(attrs));

                break;
            }
            case 'close': {
                this.closeMark(schemaSpec);

                break;
            }
        }
    }

    private getNodeSchema(tokenSpec: ParserToken) {
        const spec = this.schema.nodes[tokenSpec.name];
        return spec;
    }

    private handleNode(_token: Token, tokenSpec: ParserToken, attrs?: TokenAttrs | null) {
        const schemaSpec = this.getNodeSchema(tokenSpec);

        // Adding node as is, becasuse it doesn't contain content.
        this.addNode(schemaSpec, attrs);
    }

    private handleBlock(token: Token, tokenSpec: ParserToken, attrs?: TokenAttrs | null) {
        const schemaSpec = this.getNodeSchema(tokenSpec);

        if (tokenSpec.noCloseToken) {
            this.openNode(schemaSpec, attrs);

            if (tokenSpec.contentField === 'children' && token.children?.length) {
                this.parseTokens(token.children);
            } else {
                let {content} = token;
                if (tokenSpec.prepareContent) {
                    content = tokenSpec.prepareContent(content);
                }
                this.addText(content);
            }

            this.closeNode();
            return;
        }

        switch (this.getTokenType(token)) {
            case 'open': {
                this.openNode(schemaSpec, attrs);

                break;
            }
            case 'close': {
                this.closeNode();

                break;
            }
        }
    }

    private handleToken(token: Token, tokenSpec: ParserToken, attrs?: TokenAttrs | null) {
        switch (tokenSpec.type) {
            case 'mark':
                this.handleMark(token, tokenSpec, attrs);
                break;
            case 'node':
                this.handleNode(token, tokenSpec, attrs);
                break;
            case 'block':
                this.handleBlock(token, tokenSpec, attrs);
                break;
        }
    }

    //#endregion

    //#region state methods

    private addNode(type: NodeType, attrs?: TokenAttrs | null, content?: Node[]) {
        let node = type.createAndFill(attrs, content, this.marks);
        if (!node) {
            return null;
        }

        if (this.dynamicModifier) {
            node = this.dynamicModifier.processNodes(node);
        }

        this.push(node);

        return node;
    }

    private openNode(type: NodeType, attrs?: TokenAttrs | null) {
        this.stack.push({type, attrs, content: []});
    }

    private addText(text: string) {
        if (!text) return;
        const nodes = this.top().content;
        const last = nodes[nodes.length - 1];
        const node = this.schema.text(text, this.marks);
        let merged;
        if (last && (merged = maybeMerge(last, node))) nodes[nodes.length - 1] = merged;
        else nodes.push(node);
    }

    // Adding mark to a set of open marks
    private openMark(mark: Mark) {
        this.marks = mark.addToSet(this.marks);
    }

    private closeMark(mark: MarkType) {
        this.marks = mark.removeFromSet(this.marks);
    }

    //#endregion
}

/**
 * Remove suffixes from the node name.
 * Crops specified `openSuffix` and `closeSuffix` from the end of the given `tokName`.
 */
function cropNodeName(tokName: string, openSuffix: string, closeSuffix: string): string {
    const regex = new RegExp(`(${openSuffix})$|(${closeSuffix})$`);
    return tokName.replace(regex, '');
}

// Checking if these are two text nodes and they have the same marks, then it merges them into one.
function maybeMerge(a: Node, b: Node) {
    if (a.isText && b.isText && Mark.sameSet(a.marks, b.marks)) {
        // Somehow this method is not in typings but it exists.
        // @ts-expect-error
        return a.withText(a.text + b.text);
    }
}

function withoutTrailingNewline(str: string) {
    return str[str.length - 1] === '\n' ? str.slice(0, str.length - 1) : str;
}

export type ProcessToken = (
    token: Token,
    index: number,
    rawMarkup: string | null,
    allowedAttrs?: string[],
) => Token;
export type ProcessNodeAttrs = (
    token: Token,
    attrs: TokenAttrs,
    allowedAttrs?: string[],
) => TokenAttrs;
export type ProcessNode = (node: Node) => Node;

export interface ElementProcessor {
    processToken?: ProcessToken[];
    processNodeAttrs?: ProcessNodeAttrs[];
    processNode?: ProcessNode[];
}

export interface MarkdownParserDynamicModifierConfig {
    [elementType: string]: ElementProcessor;
}

/**
 * Class MarkdownParserDynamicModifier
 *
 * Provides a mechanism for dynamic modification of tokens and node attributes during parsing by a MarkdownParser.
 * It allows sequential processing of element types by applying a series of custom handlers:
 *
 *    - `processToken`: An array of handlers that process tokens sequentially, each passing the result to the next.
 *
 *    - `processNodeAttrs`: An array of handlers that modify and process node attributes.
 *
 *    - `processNode`: An array of handlers that process and modify the resulting ProseMirror nodes.
 *
 * Example:
 * ```ts
 * const dynamicModifier = new MarkdownParserDynamicModifier({
 *     paragraph: {
 *         processToken: [
 *             (token, index, rawMarkup, allowedAttrs) => {
 *                 token.attrSet('data-prefix', 'prefix-value');
 *                 return token;
 *             },
 *             (token) => {
 *                 console.log(`Processing token: ${token.type}`);
 *                 return token;
 *             },
 *         ],
 *         processNodeAttrs: [
 *             (token, attrs) => {
 *                 attrs['data-paragraph'] = token.attrGet('data-prefix');
 *                 return attrs;
 *             },
 *             (token, attrs) => {
 *                 console.log(`Processing attrs for token: ${token.type}`);
 *                 return attrs;
 *             },
 *         ],
 *         processNode: [
 *             (node) => {
 *                 console.log(`Processing node: ${node.type}`);
 *                 return node;
 *             },
 *         ],
 *     },
 * });
 * ```
 *
 * This class extends the functionality of a MarkdownParser for scenarios such as:
 * - Adding default attributes to specific elements.
 * - Modifying token metadata.
 * - Logging or customizing processing steps for debugging.
 */
export class MarkdownParserDynamicModifier {
    private elementProcessors: Map<string, ElementProcessor>;

    constructor(config: MarkdownParserDynamicModifierConfig) {
        this.elementProcessors = new Map(Object.entries(config));
    }

    processTokens(tokens: Token[], rawMarkup: string | null): Token[] {
        return tokens.map((token, index) => {
            const processor = this.elementProcessors.get(cropNodeName(token.type, openSuffix, ''));

            const processedToken =
                processor?.processToken?.reduce((currentToken, process) => {
                    return process(currentToken, index, rawMarkup);
                }, token) || token;

            if (processedToken.children) {
                processedToken.children = this.processTokens(processedToken.children, rawMarkup);
            }

            return processedToken;
        });
    }

    processAttrs(token: Token, attrs: TokenAttrs): TokenAttrs {
        const processor = this.elementProcessors.get(cropNodeName(token.type, openSuffix, ''));
        if (!processor || !processor.processNodeAttrs || processor.processNodeAttrs.length === 0) {
            return attrs;
        }

        return processor.processNodeAttrs.reduce((currentAttrs, process) => {
            return process(token, currentAttrs);
        }, attrs);
    }

    processNodes(node: Node): Node {
        const processor = this.elementProcessors.get(node.type.name);
        if (!processor || !processor.processNode || processor.processNode.length === 0) {
            return node;
        }

        return processor.processNode.reduce((currentNode, process) => {
            return process(currentNode);
        }, node);
    }
}
