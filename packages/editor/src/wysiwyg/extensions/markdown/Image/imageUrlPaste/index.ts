import {Plugin} from 'prosemirror-state';

import {DataTransferType} from 'src/common/utils/clipboard';
import {InputState} from 'src/common/utils/input-state';
import type {ParseInsertedUrlAsImage} from 'src/common/utils/upload';

import type {ExtensionAuto} from '../../../../core';
import {imageType} from '../ImageSpecs';

export type ImageUrlPasteOptions = {
    /**
     * The function, used to determine if the pasted text is the image url and should be inserted as an image
     */
    parseInsertedUrlAsImage?: ParseInsertedUrlAsImage;
};

export const imageUrlPaste: ExtensionAuto<ImageUrlPasteOptions> = (builder, opts) => {
    const inputState = new InputState();

    builder.addPlugin(
        () =>
            new Plugin({
                props: {
                    handleDOMEvents: {
                        keydown(_view, e) {
                            inputState.keydown(e);
                        },
                        keyup(_view, e) {
                            inputState.keyup(e);
                        },
                        paste(view, e) {
                            if (
                                !inputState.shiftKey ||
                                !opts.parseInsertedUrlAsImage ||
                                !e.clipboardData ||
                                view.state.selection.$from.parent.type.spec.code
                            )
                                return false;

                            const {imageUrl, title} =
                                opts.parseInsertedUrlAsImage(
                                    e.clipboardData.getData(DataTransferType.Text) ?? '',
                                ) || {};

                            if (!imageUrl) {
                                return false;
                            }

                            e.preventDefault();

                            const imageNode = imageType(view.state.schema).create({
                                src: imageUrl,
                                alt: title,
                            });

                            const tr = view.state.tr.replaceSelectionWith(imageNode);
                            view.dispatch(tr.scrollIntoView());

                            return true;
                        },
                    },
                },
            }),
        builder.Priority.High,
    );
};
