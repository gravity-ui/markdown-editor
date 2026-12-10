import {forwardRef} from 'react';

import {cn} from '@bem-react/classname';
import type {QAProps} from '@gravity-ui/uikit';

import type {ClassNameProps} from '../../../classname';

/**
 * @deprecated Will be removed in the next major version.
 * Use `cnYFM` from `@gravity-ui/markdown-viewer` to build YFM class names.
 */
export const b = cn('yfm');

/**
 * @deprecated Will be removed in the next major version.
 * Use `YFMMods` from `@gravity-ui/markdown-viewer`.
 */
export type YfmMods = {
    'links-visited'?: boolean;
    'no-list-reset'?: boolean;
    'no-stripe-table'?: boolean;
    [key: string]: string | number | boolean | undefined;
};

/**
 * @deprecated Will be removed in the next major version.
 * Use `MarkdownViewerProps` from `@gravity-ui/markdown-viewer`.
 * Build `className` from `mods`, `linksVisited`, and `noListReset` with `cnYFM`.
 * See the {@link https://github.com/gravity-ui/markdown-editor/blob/main/packages/viewer/README.md | viewer README}.
 */
export type YfmStaticViewProps = ClassNameProps &
    QAProps & {
        html: string;
        mods?: YfmMods;
        /** @deprecated Use prop `mods.['links-visited']` instead */
        linksVisited?: boolean;
        /** @deprecated Use prop `mods['no-list-reset']` instead */
        noListReset?: boolean;
    };

/**
 * @deprecated Will be removed in the next major version.
 * Use `MarkdownViewer` from `@gravity-ui/markdown-viewer` with `cnYFM` for YFM content.
 */
export const YfmStaticView = forwardRef<HTMLDivElement, YfmStaticViewProps>(
    function YFMStaticView(props, ref) {
        const {html, className, qa} = props;
        const mods = {...props.mods};

        if (props.linksVisited) mods['links-visited'] = true;
        if (props.noListReset) mods['no-list-reset'] = true;

        return (
            <div
                ref={ref}
                dangerouslySetInnerHTML={{__html: html}}
                className={b(mods, className)}
                data-qa={qa}
            />
        );
    },
);
