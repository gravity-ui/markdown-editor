import {transform as foldingHeadings} from '@diplodoc/folding-headings-extension';
import MarkdownIt from 'markdown-it';
import type Token from 'markdown-it/lib/token';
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
    bannerContentClassName,
    bannerContentTokenName,
    bannerImageTokenName,
    bannerTitleTokenName,
} from './const';
import {bannerTitle} from './utils';

const md = new MarkdownIt().use(bannerPlugin);
const bannerOpen = `${bannerTokenName}_open`;
const bannerClose = `${bannerTokenName}_close`;
const scriptUrl = ['javascript', 'alert(1)'].join(':');

const html = (height: string, width: string) =>
    `<div class="g-md-banner-plugin g-md-banner-plugin_height_${height} g-md-banner-plugin_width_${width}" data-height="${height}" data-width="${width}"></div>\n`;

const inBanner = (markup: string) => `:::banner\n${markup}\n:::`;
const bodyTokens = (markup: string) => md.parse(inBanner(markup), {}).slice(1, -1);
const types = (tokens: {type: string}[]) => tokens.map((token) => token.type);
const texts = (tokens: {type: string; content: string}[]) =>
    tokens.filter((token) => token.type === 'inline').map((token) => token.content);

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
            '::banner-title[Text &amp; **bold** [link](/a) `code` <img src=x> \\[A\\]]{size="1" color="blue"}';
        const tokens = bodyTokens(markup);
        expect(types(tokens)).toEqual([
            `${bannerTitleTokenName}_open`,
            'text',
            `${bannerTitleTokenName}_close`,
        ]);
        expect(tokens[0].tag).toBe('h1');
        expect(tokens[0].attrGet('data-color')).toBe('blue');
        expect(tokens[0].attrGet('role')).toBeNull();
        expect(tokens[0].attrGet('aria-level')).toBeNull();
        expect(md.render(inBanner(markup))).toContain(
            '<h1 class="g-md-banner-title-plugin g-md-banner-title-plugin_size_1 g-md-banner-title-plugin_color_blue" data-size="1" data-color="blue">\n' +
                'Text &amp;amp; **bold** [link](/a) `code` &lt;img src=x&gt; [A]</h1>\n',
        );
    });

    it.each([
        ['', 'h2'],
        ['{size="3"}', 'h3'],
        ['{size="7"}', 'h2'],
    ])('should pick the heading tag for the attributes %s', (attrs, tag) => {
        expect(bodyTokens(`::banner-title[Title]${attrs}`)[0].tag).toBe(tag);
    });

    it('should preserve empty title tokens without rendering a heading', () => {
        const tokens = bodyTokens('::banner-title[   ]');
        expect(types(tokens)).toEqual([
            `${bannerTitleTokenName}_open`,
            `${bannerTitleTokenName}_close`,
        ]);
        expect(tokens.every((token) => token.hidden)).toBe(true);
        expect(md.render(inBanner('::banner-title[   ]'))).not.toContain('<h');
    });
});

describe('Banner content Markdown', () => {
    it('should preserve formatting and resolve document references in content', () => {
        const markup = `${inBanner(':::banner-content\nFirst **paragraph**\n\n[Second][ref]\n:::')}\n\n[ref]: /page`;
        const rendered = md.render(markup);
        expect(rendered).toContain('<p>First <strong>paragraph</strong></p>');
        expect(rendered).toContain('<p><a href="/page">Second</a></p>');
    });

    it('should ignore content attributes and keep the following button inside the banner', () => {
        const markup =
            ':::banner\n:::banner-content{size="1"}\nDescription\n:::\n\n:button[Open](/page)\n:::';
        const tokens = new MarkdownIt().use(bannerPlugin).use(buttonPlugin).parse(markup, {});
        expect(tokens.map((token) => token.type)).toEqual([
            bannerOpen,
            `${bannerContentTokenName}_open`,
            'paragraph_open',
            'inline',
            'paragraph_close',
            `${bannerContentTokenName}_close`,
            'paragraph_open',
            'inline',
            'paragraph_close',
            bannerClose,
        ]);
        expect(tokens[1].attrs).toEqual([['class', 'g-md-banner-content-plugin']]);
        expect(tokens[7].children?.map((token) => token.type)).toContain(buttonTokenName);
    });

    it('should preserve empty content tokens without rendering a container', () => {
        const markup = ':::banner-content\n\n:::';
        const tokens = bodyTokens(markup);
        expect(types(tokens)).toEqual([
            `${bannerContentTokenName}_open`,
            `${bannerContentTokenName}_close`,
        ]);
        expect(tokens.every((token) => token.hidden)).toBe(true);
        expect(md.render(inBanner(markup))).not.toContain(bannerContentClassName);
    });

    const contentOf = (tokens: Token[]) =>
        tokens.slice(
            tokens.findIndex((token) => token.type === `${bannerContentTokenName}_open`) + 1,
            tokens.findIndex((token) => token.type === `${bannerContentTokenName}_close`),
        );
    const afterBanner = (tokens: Token[]) =>
        tokens.slice(tokens.findIndex((token) => token.type === bannerClose) + 1);

    it('should keep the paragraphs and headings of the description and move other blocks after the banner', () => {
        const tokens = md.parse(
            inBanner(
                ':::banner-content\n# Heading\n\n- item\n\n> quote\n\n```\ncode\n```\n\nText\n:::',
            ),
            {},
        );
        expect(types(contentOf(tokens))).toEqual([
            'heading_open',
            'inline',
            'heading_close',
            'paragraph_open',
            'inline',
            'paragraph_close',
        ]);
        expect(texts(contentOf(tokens))).toEqual(['Heading', 'Text']);
        expect(
            types(afterBanner(tokens)).filter(
                (type) => !/^(paragraph|inline|list_item)/.test(type),
            ),
        ).toEqual([
            'bullet_list_open',
            'bullet_list_close',
            'blockquote_open',
            'blockquote_close',
            'fence',
        ]);
    });

    it.each([
        ['before', new MarkdownIt().use(foldingHeadings({bundle: false})).use(bannerPlugin)],
        ['after', new MarkdownIt().use(bannerPlugin).use(foldingHeadings({bundle: false}))],
    ])(
        'should move a folding heading out of the banner with the folding plugin %s',
        (_, markdown) => {
            const tokens = markdown.parse(
                inBanner(':::banner-content\nText\n\n#+ Folding\n\nInside\n:::'),
                {},
            );
            expect(texts(contentOf(tokens))).toEqual(['Text']);
            expect(texts(afterBanner(tokens))).toEqual(['Folding', 'Inside']);
            expect(markdown.render(inBanner(':::banner-content\n#+ Folding\n:::'))).toMatch(
                /<\/div>\n<section/,
            );
        },
    );

    it.each([
        ['::banner-image[Team](/team.png)', ['Text']],
        ['> ::banner-image[Team](/team.png)', ['Text', 'Team']],
        ['- ::banner-image[Team](/team.png)', ['Text', 'Team']],
        [':::banner-content\nNested\n:::', ['Text', 'Nested']],
    ])('should move %j nested in the description out of it', (markup, expected) => {
        const tokens = md.parse(inBanner(`:::banner-content\n${markup}\n\nText\n:::`), {});
        expect(types(contentOf(tokens))).toEqual(['paragraph_open', 'inline', 'paragraph_close']);
        expect(
            tokens.flatMap((token) =>
                token.type === 'inline'
                    ? (token.children ?? []).map((child) => child.content || token.content)
                    : [],
            ),
        ).toEqual(expected);
    });

    it('should keep the allowed formats of the description and move its images after the banner', () => {
        const rendered = md.render(
            inBanner(':::banner-content\n**b** *i* ~~s~~ [l](/l) `c` ![img](/i.png) end\n:::'),
        );
        expect(rendered).toContain(
            '<p><strong>b</strong> <em>i</em> <s>s</s> <a href="/l">l</a> <code>c</code>  end</p>',
        );
        expect(rendered).toMatch(/<\/div>\n<p><img src="\/i.png" alt="img"><\/p>\n$/);
    });

    it('should move an image out of the description with its link', () => {
        const rendered = md.render(inBanner(':::banner-content\n[![img](/i.png)](/l)\n:::'));
        expect(rendered).toMatch(
            /<\/div>\n<p><a href="\/l"><img src="\/i.png" alt="img"><\/a><\/p>\n$/,
        );
    });

    it('should keep the image of a block moved out of the description', () => {
        const rendered = md.render(inBanner(':::banner-content\n- Item ![img](/i.png)\n:::'));
        expect(rendered).toMatch(
            /<\/div>\n<ul>\n<li>Item <img src="\/i.png" alt="img"><\/li>\n<\/ul>\n$/,
        );
    });

    it.each([':::banner-content[Title]', ':::banner-content(link)', ':::banner-content Title'])(
        'should leave unsupported opening syntax as Markdown in %j',
        (opening) => {
            const markup = `${opening}\nText\n:::`;
            expect(types(bodyTokens(markup))).not.toContain(`${bannerContentTokenName}_open`);
        },
    );
});

describe('Banner image Markdown', () => {
    it.each([
        [scriptUrl, null],
        ['data:text/html;base64,PHNjcmlwdD4=', null],
        ['https://cdn.example.com/a b.png?w=2&h=3', 'https://cdn.example.com/a%20b.png?w=2&h=3'],
        ['/images/banner.png', '/images/banner.png'],
        ['', null],
    ])('should validate image address %j and hide rejected images', (address, expected) => {
        const [token] = bodyTokens(`::banner-image{src="${address}"}`);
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
        const [token] = bodyTokens(markup);
        expect(token.type).toBe(bannerImageTokenName);
        expect(token.attrGet('src')).toBe(src);
        expect(token.attrGet('alt')).toBe(alt);
        expect(token.attrGet('title')).toBe(title);
        expect(token.hidden).toBe(src === null);
    });

    it('should escape image descriptions and exclude the image from galleries', () => {
        const markup = '::banner-image{src="/team.png" alt="<Team>" title="Our &quot;team&quot;"}';
        const [token] = bodyTokens(markup);
        expect(token.attrGet('data-files-gallery-exclude')).toBe('true');
        expect(token.attrGet('alt')).toBe('<Team>');
        expect(token.attrGet('title')).toBe('Our "team"');
        expect(md.render(inBanner(markup))).toContain(
            'alt="&lt;Team&gt;" title="Our &quot;team&quot;"',
        );
    });

    it('should preserve trailing caption text as ordinary Markdown', () => {
        const markup = '::banner-image{src="/a.png"} A caption';
        expect(md.render(markup)).toBe(new MarkdownIt().render(markup));
    });

    it('should render the image in the frame of the block', () => {
        expect(md.render(inBanner('::banner-image[Team](/team.png)'))).toContain(
            '<div class="g-md-banner-plugin__image"><img class="g-md-banner-image-plugin" data-files-gallery-exclude="true" src="/team.png" alt="Team">\n</div>\n',
        );
    });

    it.each(['::banner-image', `::banner-image[Team](${scriptUrl})`])(
        'should render an empty frame for %s without an image',
        (markup) => {
            expect(md.render(inBanner(markup))).toContain(
                '<div class="g-md-banner-plugin__image"></div>\n',
            );
        },
    );

    it('should render decorative images with an empty alternative text', () => {
        const [token] = bodyTokens('::banner-image{src="/team.png"}');
        expect(token.attrGet('alt')).toBe('');
        expect(token.attrGet('title')).toBeNull();
    });
});

describe('Banner Markdown', () => {
    it('should parse a large document without banners', () => {
        const tokens = md.parse('text\n\n'.repeat(50_000), {});
        expect(tokens).toHaveLength(150_000);
    });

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
            `g-md-banner-plugin g-md-banner-plugin_height_s g-md-banner-plugin_width_m g-md-banner-plugin_${name}_${value}`,
        );
        expect(token.attrGet(`data-${name}`)).toBe(value);
    });

    it.each([
        [':::banner\n:::', 's', 'm'],
        [':::banner{width=full}\n:::', 's', 'full'],
        [":::banner{height='l'}\n:::", 'l', 'm'],
        [':::banner{halign="start" valign="top"}\n:::', 's', 'm'],
    ])('should apply independent defaults for %j', (markup, height, width) => {
        expect(md.render(markup)).toBe(html(height, width));
    });

    it.each([
        ':::banner{color="red"}\n:::',
        ':::banner{.custom #id}\n:::',
        ':::banner{onclick="alert(1)"}\n:::',
    ])('should skip an unsupported attribute in %j', (markup) => {
        expect(md.render(markup)).toBe(html('s', 'm'));
    });

    it.each([
        [':::banner{height="xl" color="red"}\n:::', 's', 'm'],
        [':::banner{height="m" width="100%"}\n:::', 'm', 'm'],
        [':::banner{width="full" width="s"}\n:::', 's', 'm'],
        [':::banner{height="<script>alert(1)</script>"}\n:::', 's', 'm'],
        [':::banner{halign="justify" valign="middle"}\n:::', 's', 'm'],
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
        expect(tokens[0].attrGet('data-height')).toBe('s');
        expect(tokens[0].attrGet('data-width')).toBe('m');
        expect(md.render(markup)).toContain('<p>Text <strong>with formatting</strong></p>');
    });

    it.each([':::banner[Title]{width="s"}\n:::', ':::banner(link)\n:::', ':::banner Title\n:::'])(
        'should leave unsupported opening syntax as Markdown in %j',
        (markup) => {
            expect(md.parse(markup, {}).some((token) => token.type === bannerOpen)).toBe(false);
        },
    );

    it('should move a nested banner right after its banner', () => {
        const tokens = md.parse(':::banner\n:::banner\nInner\n:::\nOuter\n:::', {});
        expect(types(tokens)).toEqual([
            bannerOpen,
            'paragraph_open',
            'inline',
            'paragraph_close',
            bannerClose,
            bannerOpen,
            'paragraph_open',
            'inline',
            'paragraph_close',
            bannerClose,
        ]);
        expect(texts(tokens)).toEqual(['Outer', 'Inner']);
    });

    it('should filter the blocks that a plugin registered after the banner adds to it', () => {
        const late = new MarkdownIt().use(bannerPlugin).use((instance) => {
            instance.core.ruler.push('late_rule', (state) => {
                const open = state.tokens.findIndex((token) => token.type === bannerOpen);
                const rule = new state.Token('hr', 'hr', 0);
                rule.block = true;
                state.tokens.splice(open + 1, 0, rule);
            });
        });
        expect(types(late.parse(':::banner\nText\n:::', {}))).toEqual([
            bannerOpen,
            'paragraph_open',
            'inline',
            'paragraph_close',
            bannerClose,
            'hr',
        ]);
    });

    it.each([
        ':::banner\n- a\n- b\n:::',
        ':::banner\n1. a\n2. b\n:::',
        ':::banner\n- a\n  - b\n:::',
        ':::banner\n> a\n>\n> b\n:::',
        ':::banner\n:::banner\n- a\n:::\n- b\n:::',
        ':::banner\n| a |\n| - |\n| b |\n:::',
    ])('should move a child block that the banner does not accept after it in %j', (markup) => {
        const tokens = md.parse(`${markup}\n\nAfter`, {});
        expect(types(tokens).slice(0, 2)).toEqual([bannerOpen, bannerClose]);
        expect(texts(tokens)).toEqual(['a', 'b', 'After']);
    });

    it('should put the banner parts in the order title, description, buttons, image', () => {
        const tokens = bodyTokens(
            [
                '::banner-image[Team](/team.png)',
                'Buttons',
                ':::banner-content\nDescription\n:::',
                '::banner-title[Title]',
            ].join('\n\n'),
        );
        expect(types(tokens)).toEqual([
            `${bannerTitleTokenName}_open`,
            'text',
            `${bannerTitleTokenName}_close`,
            `${bannerContentTokenName}_open`,
            'paragraph_open',
            'inline',
            'paragraph_close',
            `${bannerContentTokenName}_close`,
            'paragraph_open',
            'inline',
            'paragraph_close',
            bannerImageTokenName,
        ]);
        expect(texts(tokens)).toEqual(['Description', 'Buttons']);
    });

    it('should keep the first image, title and description and move the others after the banner', () => {
        const tokens = md.parse(
            inBanner(
                [
                    '::banner-image[First](/1.png)',
                    '::banner-image[Second](/2.png)',
                    '::banner-title[First]',
                    '::banner-title[Second]',
                    ':::banner-content\nFirst\n:::',
                    ':::banner-content\nSecond\n:::',
                ].join('\n\n'),
            ),
            {},
        );
        const close = tokens.findIndex((token) => token.type === bannerClose);
        const images = tokens.filter((token) => token.type === bannerImageTokenName);
        expect(images).toHaveLength(1);
        expect(images[0].attrGet('alt')).toBe('First');
        expect(tokens.filter((token) => token.type === 'text').map((t) => t.content)).toEqual([
            'First',
        ]);
        expect(texts(tokens.slice(0, close))).toEqual(['First']);
        expect(md.renderer.render(tokens.slice(close + 1), md.options, {})).toBe(
            '<p><img src="/2.png" alt="Second"></p>\n<p>Second</p>\n<p>Second</p>\n',
        );
    });

    it('should drop the image of a centered banner and move a repeated image after it', () => {
        const tokens = md.parse(
            ':::banner{halign="center"}\n::banner-image[First](/1.png)\n\n::banner-image[Second](/2.png)\n:::',
            {},
        );
        expect(types(tokens).slice(0, 2)).toEqual([bannerOpen, bannerClose]);
        expect(md.renderer.render(tokens.slice(2), md.options, {})).toBe(
            '<p><img src="/2.png" alt="Second"></p>\n',
        );
    });

    it('should keep the paragraphs of a banner in source order', () => {
        const tokens = md.parse(inBanner('One\n\n# Heading\n\nTwo'), {});
        const close = tokens.findIndex((token) => token.type === bannerClose);
        expect(texts(tokens.slice(0, close))).toEqual(['One', 'Two']);
        expect(texts(tokens.slice(close))).toEqual(['Heading']);
    });

    it.each([
        [
            '::banner-image[Team](/team.png)',
            '<p><img src="/team.png" alt="Team"></p>\n<p>Text</p>\n',
        ],
        ['::banner-image[Team]()', '<p>Text</p>\n'],
        ['::banner-title[Title]', '<p>Title</p>\n<p>Text</p>\n'],
        [':::banner-content\nDescription\n:::', '<p>Description</p>\n<p>Text</p>\n'],
        ['> ::banner-title[Title]', '<blockquote>\n<p>Title</p>\n</blockquote>\n<p>Text</p>\n'],
    ])('should unwrap the banner part %j outside a banner', (markup, expected) => {
        expect(md.render(`${markup}\n\nText`)).toBe(expected);
    });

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
