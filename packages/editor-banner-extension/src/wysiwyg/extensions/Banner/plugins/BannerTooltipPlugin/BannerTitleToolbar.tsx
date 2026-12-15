import {useState} from 'react';

import {Heading1, Heading2, Heading3, Heading4, Heading5, Heading6, Text} from '@gravity-ui/icons';
import {ToolbarColors} from '@gravity-ui/markdown-editor/_/common/toolbars/components/ToolbarColors.js';
import {ToolbarSelect} from '@gravity-ui/markdown-editor/_/wysiwyg/toolbars/components/ToolbarSelect.js';
import {
    Toolbar,
    ToolbarDataType,
    type ToolbarEvents,
} from '@gravity-ui/markdown-editor/common/toolbar';
import {EventEmitter, cn} from '@gravity-ui/markdown-editor/common/utils';
import {closeHistory} from '@gravity-ui/markdown-editor/pm/history';
import type {EditorView} from '@gravity-ui/markdown-editor/pm/view';
import type {ActionStorage} from '@gravity-ui/markdown-editor/wysiwyg/core';
import type {BaseTooltipPlugin} from '@gravity-ui/markdown-editor/wysiwyg/react-utils';
import type {
    WToolbarBaseProps,
    WToolbarData,
    WToolbarItemData,
} from '@gravity-ui/markdown-editor/wysiwyg/toolbars';
import {
    type BannerTitle,
    bannerTitleDefaults,
    bannerTitleFromAttrs,
    bannerTitleSizes,
    bannerTitleTokenName,
} from '@gravity-ui/markdown-plugin-banner';

import {i18n} from '../../../../../i18n';

import './BannerToolbar.scss';

const b = cn('banner-toolbar');
const headingIcons = [Heading1, Heading2, Heading3, Heading4, Heading5, Heading6];

export const bannerTitleToolbars = new WeakMap<EditorView, HTMLDivElement>();

type BannerTitleToolbarProps = Pick<BaseTooltipPlugin.BaseTooltipNode, 'node' | 'pos'> & {
    view: EditorView;
    actions: ActionStorage;
};

type BannerTitleSizeProps = {sizes: WToolbarItemData[]};

type BannerTitleColorProps = {
    color: BannerTitle['color'];
    setColor: (value: string) => void;
};

export function BannerTitleToolbar({view, actions, node, pos}: BannerTitleToolbarProps) {
    const [toolbarEvents] = useState(() => new EventEmitter<ToolbarEvents>());
    const {t} = i18n.useTranslation();
    const {color, size} = node.attrs as BannerTitle;

    const setToolbar = (element: HTMLDivElement | null) => {
        if (element) bannerTitleToolbars.set(view, element);
        else bannerTitleToolbars.delete(view);
    };
    const focusEditor = () => view.focus();
    const setTitleAttr = <Key extends keyof BannerTitle>(name: Key, value: BannerTitle[Key]) => {
        const current = view.state.doc.nodeAt(pos);
        if (current?.type.name === bannerTitleTokenName && current.attrs[name] !== value) {
            view.dispatch(closeHistory(view.state.tr.setNodeAttribute(pos, name, value)));
        }
    };
    const setColor = (value: string) => {
        const next = bannerTitleFromAttrs((name) => (name === 'data-color' ? value : null)).color;
        setTitleAttr('color', next);
    };
    const sizes = bannerTitleSizes.map<WToolbarItemData>((headingSize) => ({
        id: `banner-title-size-${headingSize}`,
        icon: {data: headingSize === 'text' ? Text : headingIcons[headingSize - 1]},
        title: headingSize === 'text' ? t('text') : t('heading-size', {size: headingSize}),
        isActive: () => headingSize === size,
        isEnable: () => true,
        exec: () => setTitleAttr('size', headingSize),
    }));

    // The same toolbar as the selection menu: a select with the full name of the level, then the color.
    const data: WToolbarData = [
        [
            {
                id: 'banner-title-size',
                type: ToolbarDataType.ReactComponent,
                width: 0,
                component: BannerTitleSize,
                props: {sizes} satisfies BannerTitleSizeProps,
            },
        ],
        [
            {
                id: 'banner-title-color',
                type: ToolbarDataType.ReactComponent,
                width: 42,
                component: BannerTitleColor,
                props: {color, setColor} satisfies BannerTitleColorProps,
            },
        ],
    ];

    return (
        <div
            ref={setToolbar}
            className={b()}
            role="toolbar"
            aria-label={t('heading')}
            data-qa="g-md-toolbar-banner-title"
        >
            <Toolbar editor={actions} data={data} events={toolbarEvents} focus={focusEditor} />
        </div>
    );
}

function BannerTitleSize(props: WToolbarBaseProps) {
    const {sizes} = props as WToolbarBaseProps & BannerTitleSizeProps;
    return (
        <ToolbarSelect
            qa="g-md-banner-title-size"
            items={sizes}
            editor={props.editor}
            disablePortal
        />
    );
}

function BannerTitleColor(props: WToolbarBaseProps) {
    const {color, setColor} = props as WToolbarBaseProps & BannerTitleColorProps;
    return (
        <ToolbarColors
            currentColor={color === bannerTitleDefaults.color ? undefined : color}
            enable
            withDefault
            exec={setColor}
        />
    );
}
