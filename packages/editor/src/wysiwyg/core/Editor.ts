import type {Node, Schema} from 'prosemirror-model';
import {EditorState, Selection} from 'prosemirror-state';
import {EditorView} from 'prosemirror-view';

import type {CommonEditor, MarkupString} from 'src/common';
import {Logger} from 'src/common/logger';
import {filterContenteditableAttributes} from 'src/common/utils/contenteditable-attributes';

import {WysiwygContentHandler} from './ContentHandler';
import type {Extension} from './ExtensionBuilder';
import {ExtensionsManager} from './ExtensionsManager';
import {SchemaDynamicModifier} from './SchemaDynamicModifier';
import type {Exporter, ExporterRegistration, ExporterStorage} from './exporters/types';
import {MarkdownParserDynamicModifier} from './markdown/MarkdownParser';
import {MarkdownSerializerDynamicModifier} from './markdown/MarkdownSerializer';
import type {TransformFn} from './markdown/ProseMirrorTransformer';
import type {ActionStorage} from './types/actions';
import type {DynamicModifiers} from './types/dynamicModifiers';
import type {MarkdownItPresetName} from './types/parser';
import {bindActions} from './utils/actions';
import {convertDynamicModifiersConfigs} from './utils/dynamicModifiers';
import {type WysiwygContenteditableAttributes, forbiddenAttributes} from './utils/input-attributes';
import {LoggerFacet} from './utils/logger';
import {logTransactionMetrics} from './utils/metrics';
import {ParserFacet} from './utils/parser';

type OnChange = (editor: WysiwygEditor) => void;

export type EscapeConfig = {
    commonEscape?: RegExp;
    startOfLineEscape?: RegExp;
};

export type WysiwygEditorOptions = {
    domElem?: Element;
    /** markdown markup */
    initialContent?: string;
    extensions?: Extension;
    exporters?: readonly ExporterRegistration[];
    /** @default 'default' */
    mdPreset?: MarkdownItPresetName;
    allowHTML?: boolean;
    linkify?: boolean;
    /** Recognize domains without a protocol, such as example.com, as links. Defaults to true. */
    fuzzyLink?: boolean;
    /** Include user information in automatic URLs, such as https://user@example.org. Defaults to true. */
    urlAuth?: boolean;
    pmTransformers?: TransformFn[];
    linkifyTlds?: string | string[];
    escapeConfig?: EscapeConfig;
    /** Call on any state change (move cursor, change selection, etc...) */
    onChange?: OnChange;
    /** Call only if document change */
    onDocChange?: OnChange;
    /**
     * Modifiers adjust the parser and serializer.
     * @internal
     */
    modifiers?: DynamicModifiers[];
    logger?: Logger.ILogger;
};

type EditorConfig = ReturnType<typeof ExtensionsManager.process>;

type EditorRuntime = {
    config: EditorConfig;
    extensions?: readonly Extension[];
    content: WysiwygContentHandler;
};

export class WysiwygEditor implements CommonEditor, ActionStorage, ExporterStorage {
    readonly #build: (extensions: readonly Extension[]) => EditorConfig;
    readonly #view: EditorView;
    #runtime: EditorRuntime;
    #escapeConfig?: EscapeConfig;

    get doc(): Node {
        return this.#view.state.doc;
    }

    get schema(): Schema {
        return this.#view.state.schema;
    }

    get dom() {
        return this.#view.dom;
    }

    get serializer() {
        return this.#runtime.config.serializer;
    }

    get parser() {
        return this.#runtime.config.markupParser;
    }

    get actions() {
        return this.#runtime.config.actions.actions;
    }

    /**
     * Used for prosemirror-dev-tools in the demo.
     * @internal
     */
    get view() {
        return this.#view;
    }

    constructor({
        domElem,
        initialContent = '',
        extensions = () => {},
        exporters,
        allowHTML,
        mdPreset,
        linkify,
        fuzzyLink,
        urlAuth,
        pmTransformers,
        linkifyTlds,
        escapeConfig,
        onChange,
        onDocChange,
        modifiers,
        logger = new Logger(),
    }: WysiwygEditorOptions) {
        const dynamicModifiersConfig = modifiers
            ? convertDynamicModifiersConfigs(modifiers)
            : undefined;
        const dynamicModifiers = dynamicModifiersConfig
            ? {
                  schema: new SchemaDynamicModifier(dynamicModifiersConfig.schema),
                  parser: new MarkdownParserDynamicModifier(dynamicModifiersConfig.parser),
                  serializer: new MarkdownSerializerDynamicModifier(
                      dynamicModifiersConfig.serializer,
                  ),
              }
            : undefined;

        this.#build = (additional) => {
            const config = ExtensionsManager.process(
                (builder) => {
                    builder.use(extensions);
                    for (const extension of additional) builder.use(extension);
                },
                {
                    // "breaks" only affects the renderer.
                    mdOpts: {html: allowHTML, linkify, breaks: true, preset: mdPreset},
                    fuzzyLink,
                    urlAuth,
                    linkifyTlds,
                    pmTransformers,
                    dynamicModifiers,
                    exporters,
                },
                logger,
            );
            config.plugins.unshift(ParserFacet.of(config.markupParser), LoggerFacet.of(logger));
            return config;
        };

        const initial = this.#build([]);
        const {schema, markupParser, nodeViews, markViews, plugins} = initial;
        const state = EditorState.create({
            schema,
            doc: markupParser.parse(initialContent),
            plugins,
        });

        const thisOnChange = () => this.tryOnChange(onChange);
        const thisOnDocChange = () => this.tryOnChange(onDocChange);

        this.#view = new EditorView(domElem ?? null, {
            state,
            nodeViews,
            markViews,
            dispatchTransaction(tr) {
                const newState = this.state.apply(tr);
                // @ts-expect-error
                this.updateState(newState);
                thisOnChange();
                if (tr.docChanged) {
                    thisOnDocChange();
                }
                logTransactionMetrics(tr, logger);
            },
        });
        this.#runtime = this.bindConfig(initial, state.doc, initialContent);
        this.#escapeConfig = escapeConfig;
    }

    /**
     * Replace the runtime extensions after the initial ones. A new schema starts
     * a fresh plugin state and undo history. An optional source overrides the current Markdown.
     */
    setExtensions(extensions: readonly Extension[], source?: string): void {
        if (this.#view.isDestroyed) throw new Error('Cannot update a destroyed editor');
        if (this.#view.composing) {
            throw new Error('Finish text composition before changing extensions');
        }
        const current = this.#runtime.extensions ?? [];
        if (
            current.length === extensions.length &&
            current.every((ext, i) => ext === extensions[i])
        ) {
            return;
        }

        // The original source can contain syntax that the old serializer would escape.
        const markup = source ?? this.#runtime.content.source ?? this.getValue();
        const next = this.#build(extensions);
        const doc = next.markupParser.parse(markup);
        doc.check();
        const {selection} = this.#view.state;
        const state = EditorState.create({
            doc,
            plugins: next.plugins,
            selection:
                selection.to <= doc.content.size
                    ? selection.getBookmark().resolve(doc)
                    : Selection.atEnd(doc),
        });
        const previous = this.#view.props;
        const runtime = this.#runtime;
        const scrollTop = this.dom.scrollTop;
        this.#runtime = this.bindConfig(next, doc, markup, [...extensions]);
        try {
            this.#view.setProps({state, nodeViews: next.nodeViews, markViews: next.markViews});
        } catch (error) {
            this.#runtime = runtime;
            this.#view.update(previous);
            throw error;
        } finally {
            this.dom.scrollTop = scrollTop;
        }
    }

    action<T extends keyof WysiwygEditor.Actions>(actionName: T): WysiwygEditor.Actions[T] {
        return this.#runtime.config.actions.action(actionName);
    }

    getExporter<E extends Exporter>(name: string): E {
        return this.#runtime.config.getExporter<E>(name);
    }

    setInputAttributes(attributes?: WysiwygContenteditableAttributes): void {
        if (this.#view.isDestroyed) return;
        this.#view.setProps({
            attributes: filterContenteditableAttributes(attributes, forbiddenAttributes),
        });
    }

    focus() {
        return this.#view.focus();
    }

    hasFocus() {
        return this.#view.hasFocus();
    }

    getValue(): MarkupString {
        const source = this.#runtime.content.source;
        if (this.#runtime.extensions && source !== undefined) return source;
        return this.#runtime.config.serializer.serialize(this.#view.state.doc, this.#escapeConfig);
    }

    isEmpty(): boolean {
        const {doc} = this.#view.state;
        return (
            doc.childCount === 1 &&
            doc.firstChild?.type.name === 'paragraph' &&
            doc.firstChild.childCount === 0
        );
    }

    clear(): void {
        return this.#runtime.content.clear();
    }

    replace(newMarkup: MarkupString): void {
        return this.#runtime.content.replace(newMarkup);
    }

    prepend(markup: MarkupString): void {
        return this.#runtime.content.prepend(markup);
    }

    append(markup: MarkupString): void {
        return this.#runtime.content.append(markup);
    }

    insert(markup: MarkupString): void {
        return this.#runtime.content.insert(markup);
    }

    moveCursor(position: 'start' | 'end'): void {
        return this.#runtime.content.moveCursor(position);
    }

    destroy() {
        this.#view.destroy();
    }

    private bindConfig(
        config: EditorConfig,
        doc: Node,
        markup: string,
        extensions?: readonly Extension[],
    ): EditorRuntime {
        config.actions.setActions(
            bindActions<keyof WysiwygEditor.Actions>(config.rawActions)(
                this.#view,
            ) as WysiwygEditor.Actions,
        );
        return {
            config,
            extensions,
            content: new WysiwygContentHandler(this.#view, config.markupParser, {doc, markup}),
        };
    }

    private tryOnChange(cb?: OnChange) {
        if (cb) {
            try {
                cb(this);
            } catch (err) {
                console.error(err);
            }
        }
    }
}

declare global {
    namespace WysiwygEditor {
        interface Actions {}
    }
}
