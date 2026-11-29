export const editorFenceInfo = 'editor-in-editor';

export function formatEditorBlock(markup: string) {
    const runs = markup.match(/`+/g) ?? [];
    const fence = '`'.repeat(runs.reduce((size, run) => Math.max(size, run.length + 1), 3));
    return [fence + editorFenceInfo, markup, fence].join('\n');
}
