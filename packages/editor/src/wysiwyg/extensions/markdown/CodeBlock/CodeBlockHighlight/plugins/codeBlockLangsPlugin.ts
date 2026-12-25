import capitalize from 'es-toolkit/compat/capitalize';
import type {HLJSApi, LanguageFn} from 'highlight.js';
import type {createLowlight} from 'lowlight' with {'resolution-mode': 'import'};
import type {Node} from 'prosemirror-model';
import {type EditorState, Plugin, PluginKey} from 'prosemirror-state';

import {getChangedRanges, isNonStructuralTr} from 'src/wysiwyg/utils/transaction';

import {codeBlockNodeName} from '../../CodeBlockSpecs';
import {PlainTextLang} from '../const';

export type HighlightLangMap = Record<string, LanguageFn>;

export type Lowlight = ReturnType<typeof createLowlight>;
export type LLRoot = ReturnType<Lowlight['highlight']>;

type LangItem = {
    value: string;
    content: string;
};

type CodeBlockLangsState = {
    langItems: LangItem[] | null;
    aliasMapping: Record<string, string>;
    lowlight: Lowlight | null;
    loaded: boolean;
};

// A null state means the document has no code blocks and languages are not needed yet.
export const codeBlockLangsPluginKey = new PluginKey<CodeBlockLangsState | null>(
    'code_block_langs',
);

const pendingState: CodeBlockLangsState = {
    langItems: [],
    aliasMapping: {},
    lowlight: null,
    loaded: false,
};

const unavailableState: CodeBlockLangsState = {...pendingState, langItems: null};

export function getCodeBlockLangsState(state: EditorState): CodeBlockLangsState {
    return codeBlockLangsPluginKey.getState(state) ?? pendingState;
}

export function codeBlockLangsPlugin(
    langsConfig: HighlightLangMap | undefined,
    logger: {log: (msg: string) => void},
) {
    return new Plugin<CodeBlockLangsState | null>({
        key: codeBlockLangsPluginKey,
        state: {
            init: (_config, {doc}) => (hasCodeBlock(doc) ? pendingState : null),
            apply: (tr, state) => {
                const meta = tr.getMeta(codeBlockLangsPluginKey);
                if (meta) return meta as CodeBlockLangsState;
                if (state && state !== pendingState) return state;
                if (!tr.docChanged || isNonStructuralTr(tr)) return state;

                // Until the first block appears, only the changed ranges can contain one.
                return hasCodeBlock(tr.doc, state ? undefined : getChangedRanges(tr))
                    ? pendingState
                    : null;
            },
        },
        view: (view) => {
            const win = view.dom.ownerDocument.defaultView ?? window;
            let status: 'idle' | 'pending' | 'stopped' = 'idle';
            let retryTimer: number | undefined;

            const needsLanguages = () =>
                codeBlockLangsPluginKey.getState(view.state) === pendingState;

            function loadIfNeeded() {
                if (status !== 'idle' || !needsLanguages()) return;
                status = 'pending';
                load();
            }

            async function load() {
                let modules;
                try {
                    // Webpack and Rspack treat imports inside try as optional dependencies.
                    modules = await Promise.all([
                        import('highlight.js/lib/core'),
                        import('lowlight'),
                    ]);
                } catch (error) {
                    if (status === 'stopped') return;
                    const code =
                        error && typeof error === 'object' && 'code' in error
                            ? error.code
                            : undefined;
                    if (code !== 'MODULE_NOT_FOUND' && code !== 'ERR_MODULE_NOT_FOUND') {
                        onImportError();
                        return;
                    }
                }
                if (status === 'stopped') return;
                status = 'idle';
                if (!needsLanguages()) return;

                try {
                    let languages = unavailableState;
                    if (modules) {
                        const [{default: hljs}, {all, createLowlight}] = modules;
                        languages = initLanguages({...all, ...langsConfig}, hljs, createLowlight);
                    }
                    view.dispatch(view.state.tr.setMeta(codeBlockLangsPluginKey, languages));
                } catch {
                    status = 'stopped';
                    logger.log('Skip code_block highlighting');
                }
            }

            function onImportError() {
                logger.log('Failed to load code_block languages');
                // FIXME: Native ESM can cache a failed module URL, so only some loaders refetch it.
                if (!win.navigator.onLine) {
                    win.addEventListener('online', retry, {once: true});
                } else if (retryTimer === undefined) {
                    retryTimer = win.setTimeout(retry, 1000);
                } else {
                    // After one automatic retry, wait for the next edit.
                    retryTimer = win.setTimeout(() => {
                        status = 'idle';
                    }, 1000);
                }
            }

            function retry() {
                status = 'idle';
                loadIfNeeded();
            }

            loadIfNeeded();
            return {
                update(current, previous) {
                    if (current.state.doc !== previous.doc) loadIfNeeded();
                },
                destroy() {
                    status = 'stopped';
                    win.clearTimeout(retryTimer);
                    win.removeEventListener('online', retry);
                },
            };
        },
    });
}

function hasCodeBlock(doc: Node, ranges = [{from: 0, to: doc.content.size}]) {
    return ranges.some(({from, to}) => {
        let found = false;
        doc.nodesBetween(from, to, (node) => {
            if (node.type.name === codeBlockNodeName) found = true;
            return !found && !node.isTextblock;
        });
        return found;
    });
}

function initLanguages(
    langs: HighlightLangMap,
    hljs: HLJSApi,
    create: typeof createLowlight,
): CodeBlockLangsState {
    const lowlight = create();

    const langItems: LangItem[] = [];
    const aliasMapping: Record<string, string> = {};

    for (const lang of Object.keys(langs)) {
        try {
            lowlight.register(lang, langs[lang]);
            const {name, aliases} = langs[lang](hljs);
            langItems.push({value: lang, content: name || capitalize(lang)});
            for (const alias of aliases ?? []) {
                aliasMapping[alias] = lang;
            }
        } catch {
            // A broken custom grammar should not disable the other languages.
        }
    }

    langItems.sort(sortLangs);

    return {langItems, aliasMapping, lowlight, loaded: true};
}

function sortLangs(a: LangItem, b: LangItem): number {
    // plaintext always goes first
    if (a.value === PlainTextLang) return -1;
    if (b.value === PlainTextLang) return 1;
    return 0;
}
