import {bannerButtonLimit, buttonViewColors} from '@gravity-ui/markdown-plugin-banner';
import type {Meta, StoryObj} from '@storybook/react';

import {ButtonExample} from './Button';

export default {
    title: 'Extensions / Landing / Button',
    component: ButtonExample,
} satisfies Meta<typeof ButtonExample>;

const capitalize = (value: string) => value[0].toUpperCase() + value.slice(1);

const banners = (buttons: string[]) => {
    const rows: string[] = [];
    for (let start = 0; start < buttons.length; start += bannerButtonLimit) {
        const row = buttons.slice(start, start + bannerButtonLimit).join(' ');
        rows.push(`:::banner\n:::banner-actions\n${row}\n:::\n:::`);
    }
    return rows.join('\n\n');
};

const viewsAndColors = Object.entries(buttonViewColors)
    .map(([view, colors]) =>
        [
            `### ${capitalize(view)}`,
            banners(
                colors.map(
                    (color) =>
                        `:button[${capitalize(color)}](https://example.com){view="${view}" color="${color}"}`,
                ),
            ),
        ].join('\n\n'),
    )
    .join('\n\n');

const links = banners([
    ':button[With a link](https://example.com){view="action" color="blue"}',
    ':button[In a new tab](https://example.com){view="normal" color="blue" target="_blank"}',
    ':button[Without a link]{view="outline" color="blue"}',
]);

export const Button: StoryObj<typeof ButtonExample> = {
    args: {
        initial: `## Views and colors\n\n${viewsAndColors}\n\n## With and without a link\n\n${links}`,
    },
};
