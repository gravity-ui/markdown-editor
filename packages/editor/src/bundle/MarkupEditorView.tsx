import {memo} from 'react';

import type {QAProps} from '@gravity-ui/uikit';

import {type ClassNameProps, cn} from '../classname';
import {globalLogger} from '../logger';
import {ReactRendererComponent} from '../modules/react-renderer';
import {useRenderTime} from '../react-utils/hooks';

import {MarkupEditorComponent} from './MarkupEditorComponent';
import {ToolbarView} from './ToolbarView';
import type {MarkupEditorHost} from './markup/editor-host';
import {MarkupToolbarContextProvider} from './toolbar/markup/context';
import type {MToolbarData, MToolbarItemData, ToolbarDisplay} from './toolbar/types';
import type {MarkdownEditorSplitMode, MarkupContenteditableAttributes} from './types';

import './MarkupEditorView.scss';

const b = cn('markup-editor');

export type MarkupEditorViewProps = ClassNameProps &
    QAProps & {
        editor: MarkupEditorHost;
        autofocus?: boolean;
        contenteditableAttributes?: MarkupContenteditableAttributes;
        toolbarConfig: MToolbarData;
        settingsVisible?: boolean;
        toolbarVisible?: boolean;
        stickyToolbar?: boolean;
        toolbarClassName?: string;
        // TODO(major): Remove splitMode and splitModeEnabled.
        splitMode?: MarkdownEditorSplitMode;
        splitModeEnabled: boolean;
        hiddenActionsConfig?: MToolbarItemData[];
        children?: React.ReactNode;
        toolbarDisplay?: ToolbarDisplay;
    };

export const MarkupEditorView = memo<MarkupEditorViewProps>((props) => {
    const {
        editor,
        autofocus,
        contenteditableAttributes,
        settingsVisible,
        toolbarVisible,
        toolbarConfig,
        hiddenActionsConfig,
        qa,
        className,
        toolbarClassName,
        children,
        stickyToolbar = true,
        toolbarDisplay,
    } = props;
    useRenderTime((time) => {
        globalLogger.metrics({
            component: 'markup-editor',
            event: 'render',
            duration: time,
        });
        editor.logger.metrics({
            component: 'markup-editor',
            event: 'render',
            duration: time,
        });
    });

    return (
        <div className={b({toolbar: toolbarVisible}, [className])} data-qa={qa}>
            {toolbarVisible ? (
                <MarkupToolbarContextProvider
                    value={{
                        uploadHandler: editor.fileUploadHandler,
                        needToSetDimensionsForUploadedImages:
                            editor.needToSetDimensionsForUploadedImages,
                    }}
                >
                    <ToolbarView
                        qa="g-md-toolbar-main"
                        editor={editor}
                        editorMode="markup"
                        toolbarEditor={editor}
                        hiddenActionsConfig={hiddenActionsConfig}
                        stickyToolbar={stickyToolbar}
                        toolbarConfig={toolbarConfig}
                        settingsVisible={settingsVisible}
                        className={b('toolbar', [toolbarClassName])}
                        toolbarDisplay={toolbarDisplay}
                    >
                        {children}
                    </ToolbarView>
                </MarkupToolbarContextProvider>
            ) : null}
            <MarkupEditorComponent
                autofocus={autofocus}
                editor={editor}
                contenteditableAttributes={contenteditableAttributes}
                className={b('editor', {'toolbar-visible': toolbarVisible})}
            >
                <ReactRendererComponent storage={editor.renderStorage} />
            </MarkupEditorComponent>
        </div>
    );
});
MarkupEditorView.displayName = 'MarkupEditorView';
