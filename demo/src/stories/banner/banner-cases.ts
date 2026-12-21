const title = '::banner-title[Team portal]';
const description = ':::banner-content\n\nRead the **guide** and [ask the team](/team).\n\n:::';
const image = '::banner-image[Team](/assets/banner-image.webp)';
const open = ':button[Open](/portal){view="action" color="standard"}';
const guide = ':button[Guide](/guide){view="normal" color="blue" target="_blank"}';
const chat = ':button[Chat](/chat){view="flat" color="green"}';

const actions = (...buttons: string[]) => `:::banner-actions\n${buttons.join(' ')}\n:::`;
const banner = (attrs: string, ...parts: string[]) =>
    [`:::banner${attrs}`, ...parts, ':::'].join('\n\n');

const defaults = '{height="auto" width="m"}';

export const bannerCases = [
    {
        name: 'empty fields and no buttons',
        source: banner(
            '',
            '::banner-title[]',
            ':::banner-content\n\n:::',
            actions(),
            '::banner-image[]()',
        ),
        saved: banner(
            defaults,
            '::banner-title[Banner title]',
            ':::banner-content\n\nShort text: for example, what this page is about and who it is for\n\n:::',
            '::banner-image[]()',
        ),
    },
    {
        name: 'a hidden image and one button',
        source: banner('{halign="center"}', title, actions(open), image),
        saved: banner('{height="auto" width="m" halign="center"}', title, actions(open)),
    },
    {
        name: 'two buttons, formatted text and an image',
        source: banner(
            '{width="full" height="l"}',
            title,
            description,
            actions(open, guide),
            image,
        ),
        saved: banner('{height="l" width="full"}', title, description, actions(open, guide), image),
    },
    {
        name: 'extra blocks and more than three buttons',
        source: banner(
            '',
            title,
            banner('', '::banner-title[Outside]'),
            actions(open, 'Ignore', guide, chat, ':button[Extra]'),
        ),
        saved:
            banner(defaults, title, actions(open, guide, chat)) +
            '\n\n' +
            banner(defaults, '::banner-title[Outside]'),
    },
    {
        name: 'invalid values and unknown attributes',
        source: banner(
            '{height="xl" width="bad" halign="side" bg-color="invalid" extra="1"}',
            '::banner-title[Team portal]{size="9" color="unknown"}',
            actions(':button[Open](/portal){view="bad" color="bad" target="bad"}'),
        ),
        saved: banner(defaults, title, actions(open)),
    },
];
