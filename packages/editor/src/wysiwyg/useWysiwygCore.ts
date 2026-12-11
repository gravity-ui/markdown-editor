import {useMemo} from 'react';

import type {MarkupString} from 'src/common';
import type {ModeEvents} from 'src/common/editor/events';
import type {Extension} from 'src/wysiwyg/core';

import {WysiwygCore} from './WysiwygCore';
import {BundlePreset} from './presets/bundle';
import type {WysiwygCoreOptions} from './types';

/** @internal */
export function useWysiwygCore(
    options: WysiwygCoreOptions,
    events: ModeEvents,
    getInitialMarkup: () => MarkupString,
): WysiwygCore {
    return useMemo(() => {
        const {
            preset,
            renderStorage,
            directiveSyntax,
            tabFocusMode,
            md = {},
            handlers = {},
            experimental = {},
            config = {},
            wysiwygConfig = {},
            mobile,
        } = options;

        const extensions: Extension = (builder) => {
            const extensionOptions = wysiwygConfig.extensionOptions;

            builder.use(BundlePreset, {
                ...extensionOptions,
                emoji: {...config.emoji, ...extensionOptions?.emoji},
                directiveSyntax,
                tabFocusMode,
                preset,
                reactRenderer: renderStorage,
                onCancel: () => {
                    events.emit('cancel', null);
                    return true;
                },
                onSubmit: () => {
                    events.emit('submit', null);
                    return true;
                },
                preserveEmptyRows: experimental.preserveEmptyRows,
                placeholderOptions: wysiwygConfig.placeholderOptions,
                mdBreaks: md.breaks,
                fileUploadHandler: handlers.uploadFile,
                needToSetDimensionsForUploadedImages:
                    experimental.needToSetDimensionsForUploadedImages,
                enableNewImageSizeCalculation: experimental.enableNewImageSizeCalculation,
                mobile,
                searchPanel: wysiwygConfig.searchPanel ?? true,
                tableCellSelection: wysiwygConfig.tableCellSelection,
            });

            if (wysiwygConfig.extensions) {
                builder.use(wysiwygConfig.extensions, extensionOptions);
            }
        };

        return new WysiwygCore(
            {...options, wysiwygConfig: {...wysiwygConfig, extensions}},
            events,
            getInitialMarkup,
        );
    }, [options, events, getInitialMarkup]);
}
