import type {Draft} from './modules';

export const rating: Draft = {
    name: 'rating',
    sample: ':rating[3]',
    markdown: `export default function markdown(md, {directiveParser, registerInlineDirective}) {
    md.use(directiveParser());
    registerInlineDirective(md, 'rating', (state, {content}) => {
        if (!/^[1-5]$/.test(content?.raw)) return false;
        state.push('rating', 'span', 0).content = content.raw;
        return true;
    });
    md.renderer.rules.rating = (tokens, i) => {
        const score = Number(tokens[i].content);
        return '★'.repeat(score) + '☆'.repeat(5 - score);
    };
}`,
    editor: `export default function rating(builder) {
    builder.addNodeSpec('rating', () => ({
        inline: true,
        group: 'inline',
        attrs: {score: {}},
        toDOM: node => ['span', {'data-rating': node.attrs.score}, '★'.repeat(node.attrs.score)],
        parseDOM: [{
            tag: 'span[data-rating]',
            getAttrs: el => /^[1-5]$/.test(el.dataset.rating) ? {score: Number(el.dataset.rating)} : false
        }]
    }));
    builder.addMarkdownTokenParserSpec('rating', () => ({
        type: 'node', name: 'rating',
        getAttrs: token => ({score: Number(token.content)})
    }));
    builder.addNodeSerializerSpec('rating', () => (state, node) => {
        state.write(':rating[' + node.attrs.score + ']');
    });
    builder.addAction('setRating', () => ({
        isEnable: () => true,
        run(state, dispatch, view, {pos, score}) {
            dispatch(state.tr.setNodeAttribute(pos, 'score', score));
        }
    }));
    builder.addNodeView('rating', ({actions}) => (node, view, getPos) => {
        const dom = document.createElement('span');
        for (let score = 1; score <= 5; score++) {
            const star = document.createElement('button');
            star.type = 'button';
            star.textContent = '★';
            star.style.cssText = 'font-size: 20px; border: 0; background: none; cursor: pointer';
            star.style.color = score <= node.attrs.score ? '#d87d00' : '#a2a5ad';
            star.setAttribute('aria-label', 'Rate ' + score);
            star.setAttribute('aria-pressed', String(score === node.attrs.score));
            star.onclick = () => {
                const pos = getPos();
                if (view.editable && pos !== undefined) actions.action('setRating').run({pos, score});
            };
            dom.append(star);
        }
        return {dom, stopEvent: () => true};
    });
    builder.addKeymap(({schema}) => ({
        'Alt-Shift-r': (state, dispatch) => {
            const node = schema.nodes.rating.create({score: 3});
            dispatch?.(state.tr.replaceSelectionWith(node));
            return true;
        }
    }));
}`,
};

export const toggle: Draft = {
    name: 'toggle',
    sample: '::toggle{state=off}',
    markdown: `export default function markdown(md, {directiveParser, registerLeafBlockDirective}) {
    md.use(directiveParser());
    registerLeafBlockDirective(md, 'toggle', (state, {attrs}) => {
        if (!['on', 'off'].includes(attrs?.state)) return false;
        state.push('toggle', 'div', 0).content = attrs.state;
        return true;
    });
    md.renderer.rules.toggle = (tokens, i) =>
        tokens[i].content === 'on' ? '<p>Enabled</p>' : '<p>Disabled</p>';
}`,
    editor: `export default function toggle(builder) {
    builder.addNodeSpec('toggle', () => ({
        group: 'block',
        attrs: {enabled: {}},
        toDOM: node => ['div', {'data-toggle': String(node.attrs.enabled)}, node.attrs.enabled ? 'Enabled' : 'Disabled'],
        parseDOM: [{tag: 'div[data-toggle]', getAttrs: el => ({enabled: el.dataset.toggle === 'true'})}]
    }));
    builder.addMarkdownTokenParserSpec('toggle', () => ({
        type: 'node', name: 'toggle',
        getAttrs: token => ({enabled: token.content === 'on'})
    }));
    builder.addNodeSerializerSpec('toggle', () => (state, node) => {
        state.write('::toggle{state=' + (node.attrs.enabled ? 'on' : 'off') + '}');
        state.closeBlock(node);
    });
    builder.addNodeView('toggle', () => (node, view, getPos) => {
        const dom = document.createElement('button');
        dom.type = 'button';
        dom.textContent = node.attrs.enabled ? 'Enabled' : 'Disabled';
        dom.onclick = () => {
            const pos = getPos();
            if (view.editable && pos !== undefined) {
                view.dispatch(view.state.tr.setNodeAttribute(pos, 'enabled', !node.attrs.enabled));
            }
        };
        return {dom, stopEvent: () => true};
    });
}`,
};

export const panel: Draft = {
    name: 'panel',
    sample: ':::panel\n\nEdit **this text** inside the panel.\n\n:::',
    markdown: `export default function markdown(md, {directiveParser, registerContainerDirective}) {
    md.use(directiveParser());
    registerContainerDirective(md, {
        name: 'panel',
        match: ({attrs, inlineContent, dests, contentTitle}) =>
            !attrs && !inlineContent && !dests && !contentTitle,
        container: {tag: 'aside', token: 'panel', attrs: {'data-panel': 'true'}}
    });
}`,
    editor: `export default function panel(builder) {
    builder.addNodeSpec('panel', () => ({
        group: 'block',
        content: 'block+',
        defining: true,
        toDOM: () => ['aside', {'data-panel': 'true'}, 0],
        parseDOM: [{tag: 'aside[data-panel]'}]
    }));
    builder.addMarkdownTokenParserSpec('panel', () => ({type: 'block', name: 'panel'}));
    builder.addNodeSerializerSpec('panel', () => (state, node) => {
        state.write(':::panel');
        state.closeBlock(node);
        state.renderContent(node);
        state.write(':::');
        state.closeBlock(node);
    });
    builder.addNodeView('panel', () => () => {
        const dom = document.createElement('aside');
        dom.style.cssText = 'border-left: 4px solid #527bea; padding: 8px 16px; background: #527bea12';
        return {dom, contentDOM: dom};
    });
}`,
};
