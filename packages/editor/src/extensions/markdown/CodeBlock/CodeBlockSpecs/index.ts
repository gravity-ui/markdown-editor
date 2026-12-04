import type {ExtensionAuto, ExtensionNodeSpec} from '#core';
import {nodeTypeFactory} from 'src/utils/schema';

export const CodeBlockNodeAttr = {
    Lang: 'data-language',
    Markup: 'data-markup',
    Line: 'data-line',
    ShowLineNumbers: 'data-show-line-numbers',
} as const;

export const codeBlockNodeName = 'code_block';
export const codeBlockType = nodeTypeFactory(codeBlockNodeName);

export type LineNumbersOptions = {
    /**
     * Allow line numbers in codeblock.
     * Available with @diplodoc/transform v4.55.0 or higher.
     * @default true
     */
    // TODO [MAJOR]: enable by default and remove option
    enabled?: boolean;
    /**
     * By default, new code blocks are added with line numbers.
     * @default false
     */
    showByDefault?: boolean;
};

export type CodeBlockSpecsOptions = {
    /** @deprecated Register the view with builder.addNodeView() after the specs. */
    nodeview?: ExtensionNodeSpec['view'];
    /** Configure line numbers in code block */
    lineNumbers?: LineNumbersOptions;
};

const getLangOfNode = (node: Element) => {
    let result = node.getAttribute(CodeBlockNodeAttr.Lang) || '';

    if (!result) {
        const firstElementChild = node.firstElementChild;

        if (
            firstElementChild &&
            firstElementChild.nodeName.toLowerCase() === 'code' &&
            firstElementChild.classList.contains('hljs')
        ) {
            result = firstElementChild.getAttribute('class')?.split(' ')?.[1] || '';
        }
    }

    return result;
};

export const CodeBlockSpecs: ExtensionAuto<CodeBlockSpecsOptions> = (builder, opts) => {
    builder
        .addNodeSpec(codeBlockNodeName, () => ({
            attrs: {
                [CodeBlockNodeAttr.Lang]: {default: ''},
                [CodeBlockNodeAttr.Markup]: {default: '```'},
                [CodeBlockNodeAttr.Line]: {default: null},
                ...(opts.lineNumbers?.enabled
                    ? {
                          [CodeBlockNodeAttr.ShowLineNumbers]: {
                              default: opts.lineNumbers.showByDefault ? 'true' : '',
                          },
                      }
                    : {}),
            },
            content: 'text*',
            group: 'block',
            code: true,
            marks: '',
            selectable: true,
            allowSelection: false,
            parseDOM: [
                {
                    tag: 'pre',
                    preserveWhitespace: 'full',
                    getAttrs: (node) => {
                        return {
                            [CodeBlockNodeAttr.Lang]: getLangOfNode(node as Element),
                        };
                    },
                },
            ],
            toDOM({attrs}) {
                return ['pre', attrs, ['code', 0]];
            },
        }))
        .addMarkdownTokenParserSpec('code_block', () => ({
            name: codeBlockNodeName,
            type: 'block',
            noCloseToken: true,
            getAttrs: (tok) => {
                return {
                    [CodeBlockNodeAttr.Line]: tok.attrGet('data-line'),
                    [CodeBlockNodeAttr.ShowLineNumbers]: tok.info.includes('showLineNumbers')
                        ? 'true'
                        : '',
                };
            },
            prepareContent: removeNewLineAtEnd, // content of code blocks contains extra \n at the end
        }))
        .addNodeSerializerSpec(codeBlockNodeName, () => (state, node) => {
            const lang: string = node.attrs[CodeBlockNodeAttr.Lang];
            const showLineNumbers: string = opts.lineNumbers?.enabled
                ? node.attrs[CodeBlockNodeAttr.ShowLineNumbers]
                : '';

            let info = lang;

            if (showLineNumbers === 'true') {
                info += ' showLineNumbers';
            }

            // The fence must be longer than any run of the same fence character
            // in the content, otherwise such a run would close the block early.
            const fence = getCodeBlockFence(
                node.attrs[CodeBlockNodeAttr.Markup] || '',
                node.textContent,
            );

            state.write(fence + info + '\n');
            state.text(node.textContent, false);
            // Add a newline to the current content before adding closing marker
            state.write('\n');
            state.write(fence);
            state.closeBlock(node);
        });
    builder.addMarkdownTokenParserSpec('fence', () => ({
        name: codeBlockNodeName,
        type: 'block',
        noCloseToken: true,
        getAttrs: (tok) => {
            const attrs: Record<string, string | number | null> = {
                [CodeBlockNodeAttr.Markup]: tok.markup,
                [CodeBlockNodeAttr.Line]: tok.attrGet('data-line'),
            };
            if (tok.info) {
                // like in markdown-it
                // https://github.com/markdown-it/markdown-it/blob/d07d585b6b15aaee2bc8f7a54b994526dad4dbc5/lib/renderer.mjs#L36-L37
                const parts = tok.info.split(/\s+/);

                const isFirstPartForLineNumbers =
                    opts.lineNumbers?.enabled && parts[0] === 'showLineNumbers';

                attrs[CodeBlockNodeAttr.Lang] = isFirstPartForLineNumbers ? '' : parts[0];
            }
            if (opts.lineNumbers?.enabled && tok.info?.includes('showLineNumbers')) {
                attrs[CodeBlockNodeAttr.ShowLineNumbers] = 'true';
            } else {
                attrs[CodeBlockNodeAttr.ShowLineNumbers] = '';
            }

            return attrs;
        },
        prepareContent: removeNewLineAtEnd, // content of fence blocks contains extra \n at the end
    }));
    if (opts.nodeview) {
        builder.addNodeView(codeBlockNodeName, opts.nodeview);
    }

    builder.addKeymap(() => ({
        Tab: (state, dispatch) => {
            const {$anchor, $head} = state.selection;
            if ($anchor.sameParent($head) && $anchor.parent.type.name === codeBlockNodeName) {
                dispatch?.(state.tr.replaceSelectionWith(state.schema.text('\t')).scrollIntoView());
                return true;
            }
            return false;
        },
    }));
};

function removeNewLineAtEnd(content: string): string {
    return content.endsWith('\n') ? content.slice(0, content.length - 1) : content;
}

/**
 * Builds a fence that is guaranteed not to be closed by its own content.
 *
 * A fenced code block is closed by a line consisting of a run of the fence
 * character that is at least as long as the opening fence. So if the content
 * contains such a run, the fence must be made longer than the longest run.
 */
function getCodeBlockFence(markup: string, content: string): string {
    markup = markup.trim() || '```';
    const fenceChar = markup.startsWith('~') ? '~' : '`';
    let length = Math.max(markup.length, 3);

    const match = content.match(fenceChar === '~' ? /~{3,}/g : /`{3,}/g);
    if (match) {
        const longest = match.reduce((max, run) => Math.max(max, run.length), 0);
        if (longest >= length) {
            length = longest + 1;
        }
    }

    return fenceChar.repeat(length);
}
