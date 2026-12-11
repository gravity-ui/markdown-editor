import type {QAProps} from '@gravity-ui/uikit';

import {ReactRendererComponent} from 'src/common/react-renderer';
import {useRenderTime} from 'src/common/react-utils/hooks';
import type {ToolbarDisplay} from 'src/common/toolbar/types';
import {type ClassNameProps, cn} from 'src/common/utils/classname';
import type {WToolbarData, WToolbarItemData} from 'src/wysiwyg/toolbars/types';

import type {EditorInt} from './Editor';
import {ToolbarView} from './ToolbarView';
import {WysiwygEditorComponent} from './WysiwygEditorComponent';
import type {WysiwygContenteditableAttributes} from './types';

import './WysiwygEditorView.scss';

const b = cn('wysiwyg-editor');

export type WysiwygEditorViewProps = ClassNameProps &
    QAProps & {
        editor: EditorInt;
        autofocus?: boolean;
        contenteditableAttributes?: WysiwygContenteditableAttributes;
        settingsVisible?: boolean;
        toolbarConfig: WToolbarData;
        toolbarVisible?: boolean;
        stickyToolbar?: boolean;
        toolbarClassName?: string;
        hiddenActionsConfig?: WToolbarItemData[];
        children?: React.ReactNode;
        toolbarDisplay?: ToolbarDisplay;
    };

export const WysiwygEditorView: React.FC<WysiwygEditorViewProps> = (props) => {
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
        editor.logger.metrics({
            component: 'wysiwyg-editor',
            event: 'render',
            duration: time,
        });
    });

    return (
        <div className={b({toolbar: toolbarVisible}, [className])} data-qa={qa}>
            {toolbarVisible ? (
                <ToolbarView
                    qa="g-md-toolbar-main"
                    editor={editor}
                    editorMode="wysiwyg"
                    toolbarEditor={editor}
                    stickyToolbar={stickyToolbar}
                    toolbarConfig={toolbarConfig}
                    hiddenActionsConfig={hiddenActionsConfig}
                    settingsVisible={settingsVisible}
                    className={b('toolbar', [toolbarClassName])}
                    toolbarDisplay={toolbarDisplay}
                >
                    {children}
                </ToolbarView>
            ) : null}
            <WysiwygEditorComponent
                autofocus={autofocus}
                editor={editor}
                contenteditableAttributes={contenteditableAttributes}
                className={b('editor')}
            >
                <ReactRendererComponent storage={editor.renderStorage} />
            </WysiwygEditorComponent>
        </div>
    );
};
WysiwygEditorView.displayName = 'MarkdownWysiwgEditorView';
