import type {Node, NodeType} from 'prosemirror-model';

import type {Logger} from 'src/common/logger';
import {getProportionalSize} from 'src/common/utils/get-proportional-size';
import type {UploadSuccessItem} from 'src/common/utils/upload';

import {imageNodeName} from '../../markdown';
import {ImgSizeAttr} from '../../specs';

import {IMG_MAX_HEIGHT} from './const';

export function isImageNode(node: Node): boolean {
    return node.type.name === imageNodeName;
}

export type CreateImageNodeOptions = {
    needDimensions: boolean;
    enableNewImageSizeCalculation?: boolean;
};

export const createImageNode =
    (imgType: NodeType, opts: CreateImageNodeOptions, logger: Logger.ILogger) =>
    async ({result, file}: UploadSuccessItem) => {
        const attrs: Record<string, string> = {
            [ImgSizeAttr.Src]: result.url,
            [ImgSizeAttr.Alt]: result.name ?? file.name,
        };

        if (opts.needDimensions) {
            try {
                const sizes = await loadImage(file).then(
                    opts.enableNewImageSizeCalculation ? getImageSizeNew : getImageSize,
                );
                Object.assign(attrs, sizes);
            } catch (err) {
                logger.error(err);
            }
        }
        return imgType.create(attrs);
    };

export async function loadImage(imgFile: File) {
    const url = URL.createObjectURL(imgFile);
    try {
        return await loadImageFromUrl(url);
    } finally {
        URL.revokeObjectURL(url);
    }
}

export function loadImageFromUrl(url: string): Promise<HTMLImageElement> {
    return new Promise<HTMLImageElement>((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = (event, _s, _l, _c, error) => reject(error ?? event);
        img.src = url;
    });
}

export function getImageSize(img: HTMLImageElement): {[ImgSizeAttr.Height]?: string} {
    return {height: String(Math.min(IMG_MAX_HEIGHT, img.height))};
}

export function getImageSizeNew({width, height}: HTMLImageElement): {
    [ImgSizeAttr.Width]?: string;
    [ImgSizeAttr.Height]?: string;
} {
    const size = getProportionalSize({
        width,
        height,
        imgMaxHeight: IMG_MAX_HEIGHT,
    });
    return {width: String(size.width), height: String(size.height)};
}

export function checkSvg(imageUrl?: string) {
    return imageUrl && (/\.svg($|\?|#)/i.test(imageUrl) || imageUrl.startsWith('data:image/svg'));
}

export function findImageNode(doc: Node, id: string): {node: Node; pos: number} | null {
    let result: {node: Node; pos: number} | null = null;

    doc.descendants((node, pos) => {
        if (isImageNode(node) && node.attrs.id === id) {
            result = {node, pos};
            return false;
        }
        return true;
    });

    return result;
}
