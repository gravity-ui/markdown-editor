import type {Schema} from 'prosemirror-model';

import {normalizeImageDimension} from 'src/common/utils/format-image-dimensions';

import type {ActionSpec} from '../../../core';
import {type AddImageAttrs as AddImageAttrsBase, imageType} from '../../markdown/Image';
import {canInsertImage, insertImage} from '../../markdown/Image/commands';

import {ImgSizeAttr} from './const';

export type AddImageAttrs = AddImageAttrsBase & {
    width?: string | number;
    height?: string | number;
};

export const addImage = (schema: Schema): ActionSpec => {
    return {
        isEnable: canInsertImage,
        run(state, dispatch, _view, attrs) {
            const params = attrs as AddImageAttrs | undefined;

            if (params?.src) {
                const {src, title, alt, width, height} = params;
                const imgAttrs = {
                    [ImgSizeAttr.Src]: src,
                    [ImgSizeAttr.Title]: title ?? '',
                    [ImgSizeAttr.Alt]: alt ?? '',
                    [ImgSizeAttr.Width]: normalizeImageDimension(width) || null,
                    [ImgSizeAttr.Height]: normalizeImageDimension(height) || null,
                };

                insertImage(imageType(schema).create(imgAttrs))(state, dispatch);
            }
        },
    };
};
