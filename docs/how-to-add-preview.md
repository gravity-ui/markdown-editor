##### Getting started / Preview

## How to Add Preview for Markup Mode

Use the browser entry point of Transform 5 to render the editor's current Markdown. It sanitizes the HTML before the preview displays it. The editor calls `renderPreview` when the source changes.

```tsx
import transform from '@diplodoc/transform/browser';
import {MarkdownEditorView, type RenderPreview, useMarkdownEditor} from '@gravity-ui/markdown-editor';
import {YfmStaticView} from '@gravity-ui/markdown-editor/view';

import '@diplodoc/transform/styles';

const renderPreview: RenderPreview = ({getValue, md}) => {
    const source = getValue();
    try {
        const {html} = transform(source, {
            allowHTML: md.html,
            breaks: md.breaks,
            linkify: md.linkify,
            linkifyTlds: md.linkifyTlds,
            pluginConfiguration: {
                plugins: [{
                    id: 'editor-linkify',
                    plugin: (parser) => parser.linkify.set({fuzzyLink: md.fuzzyLink ?? true}),
                }],
            },
        }).result;
        return <YfmStaticView html={html} mods={{'no-list-reset': true}} />;
    } catch (error) {
        console.error(error);
        return <pre>{source}</pre>;
    }
};

export function Editor() {
    const editor = useMarkdownEditor({
        initial: {mode: 'markup', splitModeEnabled: true},
        markupConfig: {renderPreview, splitMode: 'horizontal'},
    });

    return <MarkdownEditorView editor={editor} />;
}
```

The browser parser expects includes to be expanded by the host. For syntax highlighting, additional Markdown plugins and their runtimes, see the [split preview in the demo](https://github.com/gravity-ui/markdown-editor/blob/main/demo/src/components/SplitModePreview.tsx).
