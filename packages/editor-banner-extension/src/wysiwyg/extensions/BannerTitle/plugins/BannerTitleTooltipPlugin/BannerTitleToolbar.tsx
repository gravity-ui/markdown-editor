import {Heading1, Heading2, Heading3, Heading4, Heading5, Heading6} from '@gravity-ui/icons';
import type {ToolbarData} from '@gravity-ui/markdown-editor';
import type {EditorView} from '@gravity-ui/markdown-editor/pm/view';
import {
    type BannerTitle,
    bannerTitleDefaults,
    bannerTitleFromAttrs,
    bannerTitleSizes,
} from '@gravity-ui/markdown-plugin-banner';

import {i18n} from '../../../../../i18n';
import {
    BlockToolbar,
    type ToolbarOption,
    colorsButton,
    optionsButton,
} from '../../../../components/BlockToolbar';
import {runCommand} from '../../../../utils/commands';
import {setBannerTitleAttrs} from '../../commands';

const headingIcons = [Heading1, Heading2, Heading3, Heading4, Heading5, Heading6];

const sizeOptions: ToolbarOption<BannerTitle['size']>[] = bannerTitleSizes.map((size) => ({
    value: size,
    icon: {data: headingIcons[size - 1]},
    title: () => i18n('heading-size', {size}),
}));

type BannerTitleToolbarProps = BannerTitle & {
    view: EditorView;
    pos: number;
};

export function BannerTitleToolbar({view, pos, size, color}: BannerTitleToolbarProps) {
    const setAttrs = (attrs: Partial<BannerTitle>) =>
        runCommand(view, setBannerTitleAttrs(pos, attrs));
    const setColor = (value: string) =>
        setAttrs({
            color: bannerTitleFromAttrs((name) => (name === 'data-color' ? value : null)).color,
        });
    const data: ToolbarData<EditorView> = [
        [
            optionsButton({
                id: 'banner-title-size',
                title: (value) => i18n('title-size', {value}),
                options: sizeOptions,
                current: size,
                onSelect: (value) => setAttrs({size: value}),
            }),
            colorsButton({
                id: 'banner-title-color',
                current: color === bannerTitleDefaults.color ? undefined : color,
                onSelect: setColor,
            }),
        ],
    ];

    return <BlockToolbar view={view} editor={view} qa="g-md-toolbar-banner-title" data={data} />;
}
