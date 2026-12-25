import isEqual from 'es-toolkit/compat/isEqual';
import type {Fragment, Node, Schema} from 'prosemirror-model';
import {EditorState} from 'prosemirror-state';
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
import {reparseState, updateSource} from './utils/extension-history';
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

export class WysiwygEditor implements CommonEditor, ActionStorage, ExporterStorage {
    readonly #build: (extensions: readonly Extension[]) => EditorConfig;
    readonly #view: EditorView;
    readonly #contentHandler: WysiwygContentHandler;
    #config: EditorConfig;
    #extensions: readonly Extension[] = [];
    #initial?: Node;
    readonly #sources = new WeakMap<Fragment, string>();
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
        return this.#config.serializer;
    }

    get parser() {
        return this.#config.markupParser;
    }

    get actions() {
        return this.#config.actions.actions;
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

        this.#config = this.#build([]);
        const {schema, nodeViews, markViews, plugins} = this.#config;
        const parse = (markup: MarkupString) => {
            const doc = this.parser.parse(markup);
            this.#sources.set(doc.content, markup);
            return doc;
        };
        const state = EditorState.create({
            schema,
            doc: parse(initialContent),
            plugins,
        });

        this.#initial = state.doc;
        const rememberSource = (before: Node, after: Node) => {
            if (this.#initial) {
                if (this.#sources.has(after.content)) this.#initial = after;
            } else {
                this.rememberSource(before, after);
            }
        };
        const thisOnChange = () => this.tryOnChange(onChange);
        const thisOnDocChange = () => this.tryOnChange(onDocChange);

        this.#view = new EditorView(domElem ?? null, {
            state,
            nodeViews,
            markViews,
            dispatchTransaction(tr) {
                const newState = this.state.apply(tr);
                if (this.state.doc !== newState.doc) rememberSource(this.state.doc, newState.doc);
                // @ts-expect-error
                this.updateState(newState);
                thisOnChange();
                if (tr.docChanged) {
                    thisOnDocChange();
                }
                logTransactionMetrics(tr, logger);
            },
        });
        this.bindActions(this.#config);
        this.#contentHandler = new WysiwygContentHandler(this.#view, {parse});
        this.#escapeConfig = escapeConfig;
    }

    /** Replace the extensions added after the initial configuration. */
    setExtensions(extensions: readonly Extension[]): void {
        if (this.#view.isDestroyed) throw new Error('Cannot update a destroyed editor');
        if (this.#view.composing) {
            throw new Error('Finish text composition before changing extensions');
        }
        if (isEqual(this.#extensions, extensions)) return;

        const next = this.#build(extensions);
        if (this.#initial) this.rememberSource(this.#initial, this.doc);
        const markup = this.markdown(this.doc);
        const state = reparseState(
            this.#view.state,
            next.plugins,
            (doc, mapped) => this.reparse(next, doc, mapped),
            (before, after) => this.rememberSource(before, after, false),
        );
        this.#sources.set(state.doc.content, markup);
        const previous = this.#view.props;
        const config = this.#config;
        const scrollTop = this.dom.scrollTop;
        this.bindActions(next);
        this.#config = next;
        try {
            this.#view.setProps({state, nodeViews: next.nodeViews, markViews: next.markViews});
            this.#extensions = [...extensions];
            this.#initial = undefined;
        } catch (error) {
            this.#config = config;
            this.#view.update(previous);
            throw error;
        } finally {
            this.dom.scrollTop = scrollTop;
        }
    }

    action<T extends keyof WysiwygEditor.Actions>(actionName: T): WysiwygEditor.Actions[T] {
        return this.#config.actions.action(actionName);
    }

    getExporter<E extends Exporter>(name: string): E {
        return this.#config.getExporter<E>(name);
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
        if (!this.#initial) return this.markdown(this.doc);
        return this.serializer.serialize(this.doc, this.#escapeConfig);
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
        return this.#contentHandler.clear();
    }

    replace(newMarkup: MarkupString): void {
        if (!this.#initial && this.getValue() === newMarkup) return;
        this.#contentHandler.replace(newMarkup);
    }

    prepend(markup: MarkupString): void {
        return this.#contentHandler.prepend(markup);
    }

    append(markup: MarkupString): void {
        return this.#contentHandler.append(markup);
    }

    insert(markup: MarkupString): void {
        return this.#contentHandler.insert(markup);
    }

    moveCursor(position: 'start' | 'end'): void {
        return this.#contentHandler.moveCursor(position);
    }

    destroy() {
        this.#view.destroy();
    }

    private reparse(next: EditorConfig, doc: Node, mapped?: Node) {
        const source = this.#sources.get(doc.content);
        if (
            mapped &&
            doc !== this.doc &&
            (source === undefined ||
                next.serializer.serialize(mapped, this.#escapeConfig) === source)
        ) {
            return mapped;
        }
        const value = source ?? this.serializer.serialize(doc, this.#escapeConfig);
        const parsed = next.markupParser.parse(value);
        if (mapped && parsed.eq(mapped)) return mapped;
        // Markdown can drop unfinished input, such as a trailing space.
        if (!this.parser.parse(value).eq(doc)) {
            if (mapped) return mapped;
            try {
                const copy = next.schema.nodeFromJSON(doc.toJSON());
                copy.check();
                if (next.serializer.serialize(copy, this.#escapeConfig) === value) return copy;
            } catch {
                // A removed node can only be restored from Markdown.
            }
        }
        this.#sources.set(parsed.content, value);
        return parsed;
    }

    private markdown(doc: Node) {
        return this.#sources.get(doc.content) ?? this.serializer.serialize(doc, this.#escapeConfig);
    }

    private rememberSource(before: Node, after: Node, validate = true) {
        const source = this.#sources.get(before.content);
        if (source === undefined || this.#sources.has(after.content)) return;
        const original = this.serializer.serialize(before, this.#escapeConfig);
        if (source === original) return;
        const value = this.serializer.serialize(after, this.#escapeConfig);
        const patched = updateSource(source, original, value);
        if (patched !== value && (!validate || this.parser.parse(patched).eq(after)))
            this.#sources.set(after.content, patched);
    }

    private bindActions(config: EditorConfig) {
        config.actions.setActions(
            bindActions<keyof WysiwygEditor.Actions>(config.rawActions)(
                this.#view,
            ) as WysiwygEditor.Actions,
        );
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
