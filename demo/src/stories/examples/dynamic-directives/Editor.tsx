import {useState} from 'react';

import {MarkdownEditorView, useMarkdownEditor} from '@gravity-ui/markdown-editor';
import {
    DirectiveRegistry,
    DynamicDirectives,
    dynamicDirectivePlugin,
} from '@gravity-ui/markdown-editor/wysiwyg/extensions';
import {MarkdownViewer, useViewerEffect} from '@gravity-ui/markdown-viewer';
import {Button, Flex} from '@gravity-ui/uikit';
import MarkdownIt from 'markdown-it';

import {PlaygroundLayout} from '../../../components/PlaygroundLayout';

import {Extensions} from './Extensions';
import {poll, rating} from './examples';

const md = new MarkdownIt('commonmark', {html: false}).use(dynamicDirectivePlugin);

export function DynamicDirectivesDemo() {
    const [registry] = useState(() => new DirectiveRegistry());
    const [saved, setSaved] = useState<string>();
    const editor = useMarkdownEditor(
        {
            preset: 'commonmark',
            initial: {
                mode: 'wysiwyg',
                markup: `Rate this example ${rating.source} out of five.\n\n${poll.source}`,
                splitModeEnabled: true,
            },
            wysiwygConfig: {extensions: (builder) => builder.use(DynamicDirectives, registry)},
            markupConfig: {
                splitMode: 'horizontal',
                renderPreview: ({getValue}) => (
                    <MarkdownViewer html={md.render(getValue())} qa="demo-md-preview">
                        <PreviewDirectives registry={registry} />
                    </MarkdownViewer>
                ),
            },
        },
        [registry],
    );

    return (
        <PlaygroundLayout
            title="Dynamic directives"
            editor={editor}
            devTools={false}
            actions={() => (
                <Flex direction="column" gap="spacing-3" style={{width: '100%'}}>
                    <Extensions
                        registry={registry}
                        insert={({kind, source}) => {
                            if (kind === 'inline') editor.insert(source);
                            else editor.append(source);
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

function PreviewDirectives({registry}: {registry: DirectiveRegistry}) {
    useViewerEffect(
        ({root}) => {
            const unmount = Array.from(
                root.querySelectorAll<HTMLElement>('[data-dynamic-directive]'),
                (element) => registry.mount(element, element.textContent ?? ''),
            );
            return () => unmount.forEach((dispose) => dispose());
        },
        [registry],
    );
    return null;
}
