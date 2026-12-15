import MarkdownIt from 'markdown-it';
import {describe, expect, it} from 'vitest';

import {
    bannerHeights,
    bannerPlugin,
    bannerTokenName,
    bannerWidths,
    buttonPlugin,
    buttonTokenName,
} from '../index';

import {
    bannerActionsTokenName,
    bannerContentTokenName,
    bannerImageTokenName,
    bannerTitleTokenName,
} from './const';
import {bannerTitle} from './utils';

const md = new MarkdownIt().use(bannerPlugin);
const bannerOpen = `${bannerTokenName}_open`;
const bannerClose = `${bannerTokenName}_close`;
const inBanner = (part: string) => `:::banner\n${part}\n:::`;
const parsePart = (part: string) => md.parse(inBanner(part), {}).slice(1, -1);
const renderPart = (part: string) => md.renderer.render(parsePart(part), md.options, {});
const scriptUrl = ['javascript', 'alert(1)'].join(':');

const html = (height: string, width: string) =>
    `<div class="g-md-banner-plugin g-md-banner-plugin_height_${height} g-md-banner-plugin_width_${width}" data-height="${height}" data-width="${width}"></div>\n`;

describe('Banner title Markdown', () => {
    it.each([1, 2, 3, 4, 5, 6])('should accept numeric and string heading size %i', (size) => {
        expect(bannerTitle({size})).toEqual({size, color: 'auto'});
        expect(bannerTitle({size: String(size)})).toEqual({size, color: 'auto'});
    });

    it.each(['02', '2.0', ' 2', 0, 7, true, null, {}])(
        'should use the default for unsupported heading size %j',
        (size) => {
            expect(bannerTitle({size})).toEqual({size: 2, color: 'auto'});
        },
    );

    it('should render a plain text title as a native heading', () => {
        const markup =
            '::banner-title[Text &amp; **bold** <img src=x> \\[A\\]]{size="1" color="blue"}';
        const tokens = parsePart(markup);
        expect(tokens.map((token) => token.type)).toEqual([
            `${bannerTitleTokenName}_open`,
            'text',
            `${bannerTitleTokenName}_close`,
        ]);
        expect(tokens[0].tag).toBe('h1');
        expect(tokens[0].attrGet('data-color')).toBe('blue');
        expect(tokens[0].attrGet('role')).toBeNull();
        expect(tokens[0].attrGet('aria-level')).toBeNull();
        expect(renderPart(markup)).toBe(
            '<h1 class="g-md-banner-title-plugin g-md-banner-title-plugin_size_1 g-md-banner-title-plugin_color_blue" data-size="1" data-color="blue">\n' +
                'Text &amp;amp; **bold** &lt;img src=x&gt; [A]</h1>\n',
        );
    });

    it.each([
        ['', 'h2'],
        ['{size="text"}', 'p'],
        ['{size="3"}', 'h3'],
        ['{size="7"}', 'h2'],
    ])('should pick the title tag for the attributes %s', (attrs, tag) => {
        expect(parsePart(`::banner-title[Title]${attrs}`)[0].tag).toBe(tag);
    });

    it('should preserve empty title tokens without rendering a heading', () => {
        const tokens = parsePart('::banner-title[   ]');
        expect(tokens.map((token) => token.type)).toEqual([
            `${bannerTitleTokenName}_open`,
            `${bannerTitleTokenName}_close`,
        ]);
        expect(tokens.every((token) => token.hidden)).toBe(true);
        expect(renderPart('::banner-title[   ]')).toBe('');
    });
});

describe('Banner content Markdown', () => {
    it('should preserve formatting and resolve document references in content', () => {
        const markup =
            ':::banner\n:::banner-content\nFirst **paragraph**\n\n[Second][ref]\n:::\n:::\n\n[ref]: /page';
        const rendered = md.render(markup);
        expect(rendered).toContain('<p>First <strong>paragraph</strong></p>');
        expect(rendered).toContain('<p><a href="/page">Second</a></p>');
    });

    it('should keep parts after a paragraph only inside their banner', () => {
        const part = '::banner-title[Title]';
        const rendered = md.render(inBanner(`Text\n\n${part}`) + `\n\n> Text\n>\n> ${part}`);
        expect(rendered.match(/<h2 /g)).toHaveLength(1);
        expect(rendered).toContain('<blockquote>\n<p>Text</p>\n<p>::banner-title[Title]</p>');
    });

    it('should ignore content attributes and keep the following actions inside the banner', () => {
        const markup =
            ':::banner\n:::banner-content{size="1"}\nDescription\n:::\n\n:::banner-actions\n:button[Open](/page)\n:::\n:::';
        const tokens = new MarkdownIt().use(bannerPlugin).use(buttonPlugin).parse(markup, {});
        expect(tokens.map((token) => token.type)).toEqual([
            bannerOpen,
            `${bannerContentTokenName}_open`,
            'paragraph_open',
            'inline',
            'paragraph_close',
            `${bannerContentTokenName}_close`,
            `${bannerActionsTokenName}_open`,
            buttonTokenName,
            `${bannerActionsTokenName}_close`,
            bannerClose,
        ]);
        expect(tokens[1].attrs).toEqual([['class', 'g-md-banner-content-plugin']]);
    });

    it('should move other blocks and inline content after the banner', () => {
        const markup = [
            ':::banner',
            ':::banner-content',
            'Text',
            '',
            '- a',
            '',
            '> ## Quote',
            '',
            '![Team](/team.png)',
            '',
            'See ![Photo](/photo.png)**details**',
            ':::',
            ':::',
        ].join('\n');
        expect(md.render(markup)).toBe(
            [
                `${html('auto', 'm').slice(0, -7)}`,
                '<div class="g-md-banner-content-plugin">',
                '<p>Text</p>',
                '<p></p>',
                '<p>See <strong>details</strong></p>',
                '</div>',
                '</div>',
                '<ul>',
                '<li>a</li>',
                '</ul>',
                '<blockquote>',
                '<h2>Quote</h2>',
                '</blockquote>',
                '<p><img src="/team.png" alt="Team"><img src="/photo.png" alt="Photo"></p>\n',
            ].join('\n'),
        );
    });

    it('should preserve empty content tokens without rendering a container', () => {
        const markup = ':::banner-content\n\n:::';
        const tokens = parsePart(markup);
        expect(tokens.map((token) => token.type)).toEqual([
            `${bannerContentTokenName}_open`,
            `${bannerContentTokenName}_close`,
        ]);
        expect(tokens.every((token) => token.hidden)).toBe(true);
        expect(renderPart(markup)).toBe('');
    });

    it.each([':::banner-content[Title]', ':::banner-content(link)', ':::banner-content Title'])(
        'should leave unsupported opening syntax as Markdown in %j',
        (opening) => {
            const markup = inBanner(`${opening}\nText\n:::`);
            expect(
                md
                    .parse(markup, {})
                    .some((token) => token.type === `${bannerContentTokenName}_open`),
            ).toBe(false);
        },
    );
});

describe('Banner image Markdown', () => {
    it('should keep one image and leave the next one as Markdown inside the banner', () => {
        const source = ':::banner\n::banner-image[](/a)\n::banner-image[](/b)\n:::';
        const tokens = md.parse(source, {});
        expect(tokens.filter((token) => token.type === bannerImageTokenName)).toHaveLength(1);
        expect(tokens[1].attrGet('src')).toBe('/a');
        expect(tokens.find(({type}) => type === 'inline')?.content).toBe('::banner-image[](/b)');
        expect(tokens.at(-1)?.type).toBe(bannerClose);
    });

    it('should skip only the image inside the centered banner', () => {
        const inner = ':::banner\n::banner-image[](/b)\n:::';
        const next = ':::banner\n::banner-image[](/c)\n:::';
        const source = `:::banner{halign="center"}\n::banner-image[](/a)\n${inner}\n:::\n${next}`;
        const tokens = md.parse(source, {}).map((token) => token.attrGet('src') ?? token.type);
        expect(tokens).toEqual([
            bannerOpen,
            bannerClose,
            bannerOpen,
            '/b',
            bannerClose,
            bannerOpen,
            '/c',
            bannerClose,
        ]);
    });

    it.each([
        [scriptUrl, null],
        ['data:text/html;base64,PHNjcmlwdD4=', null],
        ['https://cdn.example.com/a b.png?w=2&h=3', 'https://cdn.example.com/a%20b.png?w=2&h=3'],
        ['/images/banner.png', '/images/banner.png'],
        ['', null],
    ])('should validate image address %j and hide rejected images', (address, expected) => {
        const [token] = parsePart(`::banner-image{src="${address}"}`);
        expect(token.type).toBe(bannerImageTokenName);
        expect(token.attrGet('src')).toBe(expected);
        expect(token.hidden).toBe(expected === null);
    });

    it.each([
        [
            '::banner-image[Team](./.files/team.jpg "Project team")',
            './.files/team.jpg',
            'Team',
            'Project team',
        ],
        ['::banner-image[](/team.jpg)', '/team.jpg', '', null],
        [
            String.raw`::banner-image[Team \[A\]](/team\(1\).jpg "A \"quote\"")`,
            '/team(1).jpg',
            'Team [A]',
            'A "quote"',
        ],
        [`::banner-image[Team](${scriptUrl})`, null, 'Team', null],
    ] as const)('should parse the image label and destination in %s', (markup, src, alt, title) => {
        const [token] = parsePart(markup);
        expect(token.type).toBe(bannerImageTokenName);
        expect(token.attrGet('src')).toBe(src);
        expect(token.attrGet('alt')).toBe(alt);
        expect(token.attrGet('title')).toBe(title);
        expect(token.hidden).toBe(src === null);
    });

    it('should escape image descriptions and exclude the image from galleries', () => {
        const markup = '::banner-image{src="/team.png" alt="<Team>" title="Our &quot;team&quot;"}';
        const [token] = parsePart(markup);
        expect(token.attrGet('data-files-gallery-exclude')).toBe('true');
        expect(token.attrGet('alt')).toBe('<Team>');
        expect(token.attrGet('title')).toBe('Our "team"');
        expect(renderPart(markup)).toContain('alt="&lt;Team&gt;" title="Our &quot;team&quot;"');
    });

    it('should preserve trailing caption text as ordinary Markdown', () => {
        const markup = '::banner-image{src="/a.png"} A caption';
        expect(renderPart(markup)).toBe(new MarkdownIt().render(markup));
    });

    it('should render the image in the frame of the block', () => {
        expect(renderPart('::banner-image[Team](/team.png)')).toBe(
            '<div class="g-md-banner-plugin__image"><img class="g-md-banner-image-plugin" data-files-gallery-exclude="true" src="/team.png" alt="Team">\n</div>\n',
        );
    });

    it.each(['::banner-image', `::banner-image[Team](${scriptUrl})`])(
        'should render an empty frame for %s without an image',
        (markup) => {
            expect(renderPart(markup)).toBe('<div class="g-md-banner-plugin__image"></div>\n');
        },
    );

    it('should render decorative images with an empty alternative text', () => {
        const [token] = parsePart('::banner-image{src="/team.png"}');
        expect(token.attrGet('alt')).toBe('');
        expect(token.attrGet('title')).toBeNull();
    });
});

describe('Banner Markdown', () => {
    it.each(['::banner-title[Text]', ':::banner-content\nText\n:::', '::banner-image[Text](/img)'])(
        'should leave %j outside a banner to Markdown',
        (source) => {
            expect(md.render(source)).toBe(new MarkdownIt().render(source));
        },
    );

    for (const height of bannerHeights) {
        for (const width of bannerWidths) {
            it(`should render height ${height} and width ${width}`, () => {
                const markup = `:::banner{height="${height}" width="${width}"}\n:::`;
                expect(md.render(markup)).toBe(html(height, width));
            });
        }
    }

    it.each([
        ['halign', 'center'],
        ['halign', 'end'],
        ['valign', 'center'],
        ['valign', 'bottom'],
    ])('should add a modifier and a data attribute for %s %s', (name, value) => {
        const [token] = md.parse(`:::banner{${name}="${value}"}\n:::`, {});
        expect(token.attrGet('class')).toBe(
            `g-md-banner-plugin g-md-banner-plugin_height_auto g-md-banner-plugin_width_m g-md-banner-plugin_${name}_${value}`,
        );
        expect(token.attrGet(`data-${name}`)).toBe(value);
    });

    it.each([
        [':::banner\n:::', 'auto', 'm'],
        [':::banner{width=full}\n:::', 'auto', 'full'],
        [":::banner{height='l'}\n:::", 'l', 'm'],
        [':::banner{halign="start" valign="top"}\n:::', 'auto', 'm'],
    ])('should apply independent defaults for %j', (markup, height, width) => {
        expect(md.render(markup)).toBe(html(height, width));
    });

    it.each([
        ':::banner{color="red"}\n:::',
        ':::banner{.custom #id}\n:::',
        ':::banner{onclick="alert(1)"}\n:::',
    ])('should skip an unsupported attribute in %j', (markup) => {
        expect(md.render(markup)).toBe(html('auto', 'm'));
    });

    it.each([
        [':::banner{height="xl" color="red"}\n:::', 'auto', 'm'],
        [':::banner{height="m" width="100%"}\n:::', 'm', 'm'],
        [':::banner{width="full" width="s"}\n:::', 'auto', 'm'],
        [':::banner{height="<script>alert(1)</script>"}\n:::', 'auto', 'm'],
        [':::banner{halign="justify" valign="middle"}\n:::', 'auto', 'm'],
    ])('should use the default for an unsupported value in %j', (markup, height, width) => {
        expect(md.render(markup)).toBe(html(height, width));
    });

    it('should parse child blocks in the container token stream', () => {
        const markup = ':::banner\nText **with formatting**\n:::';
        const tokens = md.parse(markup, {});
        expect(tokens.map((token) => token.type)).toEqual([
            bannerOpen,
            'paragraph_open',
            'inline',
            'paragraph_close',
            bannerClose,
        ]);
        expect(tokens[0].attrGet('data-height')).toBe('auto');
        expect(tokens[0].attrGet('data-width')).toBe('m');
        expect(md.render(markup)).toContain('<p>Text <strong>with formatting</strong></p>');
    });

    it.each([':::banner[Title]{width="s"}\n:::', ':::banner(link)\n:::', ':::banner Title\n:::'])(
        'should leave unsupported opening syntax as Markdown in %j',
        (markup) => {
            expect(md.parse(markup, {}).some((token) => token.type === bannerOpen)).toBe(false);
        },
    );

    it('should move a nested banner after its parent and keep the following paragraph inside', () => {
        const tokens = md.parse(':::banner\n:::banner\nInner\n:::\nOuter\n:::', {});
        expect(
            tokens
                .filter((token) => [bannerOpen, bannerClose].includes(token.type))
                .map((token) => [token.type, token.level]),
        ).toEqual([
            [bannerOpen, 0],
            [bannerClose, 0],
            [bannerOpen, 0],
            [bannerClose, 0],
        ]);
        expect(
            tokens.filter((token) => token.type === 'inline').map((token) => token.content),
        ).toEqual(['Outer', 'Inner']);
    });

    it('should keep each description when several levels of banners become siblings', () => {
        const inner = ':::banner\n:::banner-content\nInner\n:::\n:::';
        const middle = ':::banner\n::banner-title[Middle]\n' + inner + '\n:::';
        const outer = ':::banner\n:::banner-content\nBefore\n\n' + middle + '\n\nAfter\n:::\n:::';
        const separate =
            ':::banner\n:::banner-content\nBefore\n\nAfter\n:::\n:::\n\n' +
            ':::banner\n::banner-title[Middle]\n:::\n\n' +
            inner;
        expect(md.render(outer)).toBe(md.render(separate));
    });

    it('should keep banner order and token levels inside a quote', () => {
        const banner = (text: string, ...children: string[]) =>
            [':::banner', ...children, text, ':::'].join('\n');
        const quotedTokens = (markup: string) =>
            md
                .parse(markup.replace(/^/gm, '> '), {})
                .map(({type, content, level}) => [type, content, level]);
        const first = banner('First', banner('Inner'));
        const nested = banner('Outer', banner('Parent', first, banner('Second')));
        const separate = ['Outer', 'Parent', 'First', 'Inner', 'Second']
            .map((text) => banner(text))
            .join('\n');
        expect(quotedTokens(nested)).toEqual(quotedTokens(separate));
    });

    const expectContainer = (markup: string, contents: string[]) => {
        const tokens = md.parse(markup, {});
        expect(tokens[0].type).toBe(bannerOpen);
        expect(tokens[tokens.length - 1].type).toBe(bannerClose);
        expect(
            tokens.filter((token) => token.type === 'inline').map((token) => token.content),
        ).toEqual(contents);
    };

    it.each([
        [':::banner\n- a\n- b\n:::', ['a', 'b']],
        [':::banner\n1. a\n2. b\n:::', ['a', 'b']],
        [':::banner\n- a\n  - b\n:::', ['a', 'b']],
        [':::banner\n> a\n:::', ['a']],
        [':::banner\n:::banner\n- a\n:::\n- b\n:::', ['b', 'a']],
        [':::banner\n| a |\n| - |\n| b |\n:::', ['a', 'b']],
    ])('should close the container right after a child block in %j', expectContainer);

    it.each([':::banner\nUnclosed', '    :::banner\n    :::'])(
        'should leave incomplete or indented directives as Markdown in %j',
        (markup) => {
            expect(md.parse(markup, {}).some((token) => token.type === bannerOpen)).toBe(false);
        },
    );

    it('should preserve an incomplete directive inside a paragraph', () => {
        const markup = 'Before\n:::banner\nUnclosed';
        expect(md.render(markup)).toBe(new MarkdownIt().render(markup));
    });

    it('should resolve references from child blocks in the document environment', () => {
        const markup = ':::banner\n[inside][ref]\n:::\n\n[ref]: https://example.com';
        expect(md.render(markup)).toContain('<a href="https://example.com">inside</a>');
    });

    it('should assign independent default dimensions to an empty block', () => {
        const [token] = md.parse(':::banner{height="s"}\n:::', {});
        expect(token.attrGet('data-height')).toBe('s');
        expect(token.attrGet('data-width')).toBe('m');
    });

    it.each([
        [scriptUrl, null],
        ['data:text/html;base64,PHNjcmlwdD4=', null],
        ['https://cdn.example.com/a b.png', 'https://cdn.example.com/a%20b.png'],
        ['/images/banner.png', '/images/banner.png'],
    ])('should check the background image %j like a Markdown image', (address, expected) => {
        const [token] = md.parse(`:::banner{bg-image="${address}"}\n:::`, {});
        expect(token.attrGet('data-bg-image')).toBe(expected);
    });
});

describe('Banner actions Markdown', () => {
    const withButtons = new MarkdownIt().use(bannerPlugin).use(buttonPlugin);
    const inActions = (markup: string) => inBanner(`:::banner-actions\n${markup}\n:::`);

    it('should leave actions outside a banner to Markdown', () => {
        const rendered = withButtons.render(':::banner-actions\n:button[Open](/page)\n:::');
        expect(rendered).not.toContain('g-md-banner-plugin__actions');
        expect(rendered).toContain(':button<a href="/page">Open</a>');
    });

    it('should render the buttons of the actions in one row', () => {
        expect(withButtons.render(inActions(':button[One]\n:button[Two]'))).toMatch(
            /<div class="g-md-banner-plugin__actions">\n<a [^>]+>One<\/a><a [^>]+>Two<\/a><\/div>/,
        );
    });

    it('should keep only the first group of buttons in each banner', () => {
        const first = ':::banner-actions\n:button[One] :button[Two] :button[Three]\n:::';
        const second = ':::banner-actions\n:button[Four] :button[Five] :button[Six]\n:::';
        const source = inBanner(`${first}\n${second}`) + '\n\n' + inBanner(second);
        expect(withButtons.render(source)).toBe(
            withButtons.render(inBanner(first) + '\n\n' + inBanner(second)),
        );
    });

    it('should keep the first three buttons and drop the rest of the actions', () => {
        const tokens = withButtons.parse(
            inActions(
                'Press :button[One] **now** :button[Two]\n\n# Heading\n\n:button[Three] :button[Four]',
            ),
            {},
        );
        expect(
            tokens.map(({type, content}) => (type === buttonTokenName ? content : type)),
        ).toEqual([
            bannerOpen,
            `${bannerActionsTokenName}_open`,
            'One',
            'Two',
            'Three',
            `${bannerActionsTokenName}_close`,
            bannerClose,
        ]);
    });

    it.each(['', 'Text'])('should render nothing for the actions %j', (content) => {
        expect(withButtons.render(inActions(content))).not.toContain('g-md-banner-plugin__actions');
    });
});
