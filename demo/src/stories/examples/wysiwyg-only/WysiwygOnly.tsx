import {useState} from 'react';

import {
    MarkdownWysiwygEditorView,
    ToolbarDataType,
    type ToolbarsPreset,
    useMarkdownWysiwygEditor,
} from '@gravity-ui/markdown-editor';
import {ToolbarName, wysiwygToolbarsPresets} from '@gravity-ui/markdown-editor/toolbars';
import {Button} from '@gravity-ui/uikit';

import {PlaygroundLayout} from '../../../components/PlaygroundLayout';

const brokenPreset: ToolbarsPreset = {
    items: {
        broken: {
            view: {type: ToolbarDataType.ReactComponent},
            wysiwyg: {width: 100, component: BrokenToolbarItem},
        },
    },
    orders: {[ToolbarName.wysiwygMain]: [['broken']]},
};

export function WysiwygOnly({
    mobile = false,
    initialMarkup = '## WYSIWYG editor\n\nEdit this text, then try error recovery.',
    viewWidth,
}: {
    mobile?: boolean;
    initialMarkup?: string;
    viewWidth?: React.CSSProperties['width'];
}) {
    const [broken, setBroken] = useState(false);
    const editor = useMarkdownWysiwygEditor(
        {
            initial: {markup: initialMarkup},
            mobile,
        },
        [mobile, initialMarkup],
    );

    return (
        <PlaygroundLayout
            editor={editor}
            viewWidth={viewWidth}
            view={({className}) => (
                <MarkdownWysiwygEditorView
                    editor={editor}
                    qa="demo-md-editor"
                    className={className}
                    stickyToolbar
                    toolbarsPreset={broken ? brokenPreset : wysiwygToolbarsPresets.full}
                />
            )}
            actions={() => (
                <Button disabled={broken} onClick={() => setBroken(true)}>
                    Fail toolbar
                </Button>
            )}
        />
    );
}

function BrokenToolbarItem(): never {
    throw new Error('Toolbar rendering failed');
}
