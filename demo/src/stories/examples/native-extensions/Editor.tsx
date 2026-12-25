import {useRef, useState} from 'react';

import {MarkdownEditorView, useMarkdownEditor} from '@gravity-ui/markdown-editor';
import {MarkdownViewer} from '@gravity-ui/markdown-viewer';
import {Button, Flex} from '@gravity-ui/uikit';
import MarkdownIt from 'markdown-it';

import {PlaygroundLayout} from '../../../components/PlaygroundLayout';

import {Extensions} from './Extensions';
import type {Installed} from './modules';

export function NativeExtensionsDemo() {
    const [saved, setSaved] = useState<string>();
    const [initial] = useState(() => createPreview([]));
    const preview = useRef(initial);
    const editor = useMarkdownEditor({
        preset: 'commonmark',
        initial: {
            mode: 'wysiwyg',
            markup: 'Rate this example :rating[3] out of five.',
            splitModeEnabled: true,
        },
        markupConfig: {
            splitMode: 'horizontal',
            renderPreview: ({getValue}) => (
                <MarkdownViewer html={preview.current.render(getValue())} qa="demo-md-preview" />
            ),
        },
    });

    return (
        <PlaygroundLayout
            title="Native extensions"
            editor={editor}
            devTools={false}
            actions={() => (
                <Flex direction="column" gap="spacing-3" style={{width: '100%'}}>
                    <Extensions
                        apply={(entries) => {
                            const next = createPreview(entries);
                            next.render(editor.getValue());
                            editor.setWysiwygExtensions(entries.map((entry) => entry.extension));
                            preview.current = next;
                        }}
                        insert={(sample) => {
                            if (sample.startsWith('::')) editor.append(sample);
                            else editor.insert(sample);
                        }}
                    />
                    <Flex gap="spacing-2" wrap>
                        <Button onClick={() => editor.setEditorMode('wysiwyg')}>Visual</Button>
                        <Button onClick={() => editor.setEditorMode('markup')}>
                            Markdown & preview
                        </Button>
                        <Button onClick={() => setSaved(editor.getValue())}>Save</Button>
                        <Button
                            disabled={saved === undefined}
                            onClick={() => {
                                if (saved !== undefined) editor.replace(saved);
                            }}
                        >
                            Reopen saved
                        </Button>
                    </Flex>
                </Flex>
            )}
            view={({className}) => (
                <MarkdownEditorView
                    editor={editor}
                    className={className}
                    qa="demo-md-editor"
                    stickyToolbar={false}
                />
            )}
        />
    );
}

function createPreview(extensions: Installed[]) {
    const md = new MarkdownIt('commonmark', {html: false});
    for (const extension of extensions) md.use(extension.markdown);
    return md;
}
