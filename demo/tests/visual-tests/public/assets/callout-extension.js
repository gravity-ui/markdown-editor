const attrs = {
    class: 'callout',
    style: 'padding: 12px 16px; border-left: 4px solid var(--g-color-line-info)',
};

export default () => (builder) => {
    builder
        .addNodeSpec('callout', () => ({
            group: 'block',
            content: 'block+',
            parseDOM: [{tag: 'div.callout'}],
            toDOM: () => ['div', attrs, 0],
        }))
        .addMarkdownTokenParserSpec('callout', () => ({name: 'callout', type: 'block'}))
        .addNodeSerializerSpec('callout', () => (state, node) => {
            state.write(':::callout');
            state.ensureNewLine();
            state.closeBlock(node);
            state.renderContent(node);
            state.write(':::');
            state.closeBlock(node);
        });
};
