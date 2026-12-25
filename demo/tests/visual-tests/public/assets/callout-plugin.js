export default ({directive}) =>
    (md) => {
        md.use(directive.directiveParser());
        directive.registerContainerDirective(md, {
            name: 'callout',
            match: ({attrs, dests, inlineContent}) => !attrs && !dests && !inlineContent,
            container: {
                tag: 'div',
                token: 'callout',
                attrs: {
                    class: 'callout',
                    style: 'padding: 12px 16px; border-left: 4px solid var(--g-color-line-info)',
                },
            },
        });
    };
