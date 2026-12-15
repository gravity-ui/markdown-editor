##### Getting started / Preview

## How to Add Preview for Markup Mode

Install `@gravity-ui/markdown-viewer` for the preview. The example waits 200 ms after the last edit, then uses the browser entry point of Transform 5 to convert Markdown to sanitized HTML. `MarkdownViewer` displays the result.

```tsx
import {useEffect, useState} from 'react';
import transform from '@diplodoc/transform/browser';
import {MarkdownEditorView, type RenderPreview, type RenderPreviewParams, useMarkdownEditor} from '@gravity-ui/markdown-editor';
import {MarkdownViewer, cnYFM} from '@gravity-ui/markdown-viewer';

import '@diplodoc/transform/styles';

function Preview({source, md}: {source: string; md: RenderPreviewParams['md']}) {
    const [html, setHtml] = useState('');

    useEffect(() => {
        const timer = setTimeout(() => {
            const {result} = transform(source, {
                allowHTML: md.html,
                breaks: md.breaks,
                linkify: md.linkify,
                linkifyTlds: md.linkifyTlds,
                pluginConfiguration: {
                    plugins: [{
                        id: 'editor-linkify',
                        plugin: (parser) => parser.linkify.set({
                            fuzzyLink: md.fuzzyLink ?? true,
                            urlAuth: md.urlAuth ?? true,
                        }),
                    }],
                },
            });
            setHtml(result.html);
        }, 200);
        return () => clearTimeout(timer);
    }, [source, md]);

    return <MarkdownViewer html={html} className={cnYFM({'no-list-reset': true})} />;
}

const renderPreview: RenderPreview = ({getValue, md}) => <Preview source={getValue()} md={md} />;

export function Editor() {
    const editor = useMarkdownEditor({
        initial: {mode: 'markup', splitModeEnabled: true},
        markupConfig: {renderPreview, splitMode: 'horizontal'},
    });

    return <MarkdownEditorView editor={editor} stickyToolbar={false} />;
}
```

The browser parser expects includes to be expanded by the host. For syntax highlighting, additional Markdown plugins and their runtimes, see the [split preview in the demo](https://github.com/gravity-ui/markdown-editor/blob/main/demo/src/components/SplitModePreview.tsx).
