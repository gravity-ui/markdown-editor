import {StrictMode, useLayoutEffect} from 'react';

import {VERSION} from '@gravity-ui/markdown-editor/_/version.js';
import {useUpdate} from 'react-use';

import {useEditorHandle} from '../hooks/useEditorHandle';
import {useMarkdownEditorValue} from '../hooks/useMarkdownEditorValue';
import {useWysiwygEditorView} from '../hooks/useWysiwygEditorView';
import {block} from '../utils/cn';
import type {PlaygroundEditor, WysiwygPlaygroundEditor} from '../utils/editor';

import {PMSelection} from './PMSelection';
import {ProseMirrorDevTools} from './ProseMirrorDevTools';

import './Playground.scss';

export const b = block('playground');

export type RenderFn = (props: {className?: string}) => React.ReactNode;

export type PlaygroundLayoutProps = {
    title?: string;
    /** Editor for live Markdown output and editor tools. */
    editor: PlaygroundEditor;
    devTools?: boolean;
    view: RenderFn;
    viewHeight?: React.CSSProperties['height'];
    viewWidth?: React.CSSProperties['width'];
    actions?: RenderFn;
    style?: React.CSSProperties;
};

export const PlaygroundLayout: React.FC<PlaygroundLayoutProps> = function PlaygroundLayout(props) {
    const {editor, devTools = true} = props;

    const forceRender = useUpdate();
    const hasWysiwyg = 'currentMode' in editor || !('previewVisible' in editor);
    const wysiwygEditor =
        hasWysiwyg && (!('currentMode' in editor) || editor.currentMode === 'wysiwyg')
            ? editor
            : undefined;
    const view = useWysiwygEditorView(wysiwygEditor);

    useEditorHandle(editor);

    useLayoutEffect(() => {
        if (!('currentMode' in editor)) return undefined;
        editor.on('change-editor-mode', forceRender);
        return () => {
            editor.off('change-editor-mode', forceRender);
        };
    }, [editor, forceRender]);

    return (
        <div className={b()} style={props.style}>
            <div className={b('header')}>
                {props.title ?? 'Markdown Editor Playground'}
                <span className={b('version')}>{VERSION}</span>
            </div>

            <div className={b('actions')}>{props.actions?.({})}</div>

            <hr />
            <div className={b('editor-markup')}>
                <StrictMode>
                    <div
                        className={b('editor')}
                        style={{
                            height: props.viewHeight ?? 'initial',
                            width: props.viewWidth ?? 'initial',
                        }}
                    >
                        {props.view({className: b('editor-view')})}

                        {devTools && view && <ProseMirrorDevTools view={view} />}
                        {wysiwygEditor && view && (
                            <PMSelection
                                editor={wysiwygEditor}
                                view={view}
                                className={b('pm-selection')}
                            />
                        )}
                    </div>
                </StrictMode>

                {hasWysiwyg && (
                    <>
                        <hr />
                        <div className={b('preview')} style={{width: props.viewWidth ?? 'initial'}}>
                            {wysiwygEditor && <MarkupOutput editor={wysiwygEditor} />}
                        </div>
                    </>
                )}
            </div>
        </div>
    );
};

function MarkupOutput({editor}: {editor: WysiwygPlaygroundEditor}) {
    const value = useMarkdownEditorValue(editor);
    return <pre className={b('markup')}>{value}</pre>;
}
