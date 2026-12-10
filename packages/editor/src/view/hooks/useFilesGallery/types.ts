import type {GalleryItemProps} from '@gravity-ui/components';

/**
 * @deprecated Will be removed in the next major version.
 * Pass ready-made items via `additionalItems` on `FilesGallery` from
 * `@gravity-ui/markdown-viewer/extensions`.
 */
export type GalleryItemPropsWithUrl = GalleryItemProps & {
    // pass the url to be able to exclude the items from content if they are found in the custom files
    url?: string;
};

/**
 * @deprecated Will be removed in the next major version.
 * Use `FilesGalleryItemType` from `@gravity-ui/markdown-viewer/extensions`.
 */
export type FilesGalleryItemType = 'image' | 'video' | 'file';

/**
 * @deprecated Will be removed in the next major version.
 * Use `FilesGalleryProps` from `@gravity-ui/markdown-viewer/extensions`.
 * Update the callbacks to take their source data from `FilesGallerySource`.
 * See the {@link https://github.com/gravity-ui/markdown-editor/blob/main/packages/viewer/README.md | viewer README}.
 */
export type UseFilesGalleryOptions = {
    download?: (url: string, type: FilesGalleryItemType, element: Element) => string | undefined;
    copyUrl?: (url: string, type: FilesGalleryItemType, element: Element) => string | undefined;
    overrideItemProps?: (
        url: string,
        type: FilesGalleryItemType,
        element: Element,
        currentProps: GalleryItemProps,
    ) => GalleryItemProps;
    resolveCustomItem?: (
        url: string,
        type: 'file',
        element: Element,
        linkObj: {name?: string | null; mimetype?: string | null},
    ) => GalleryItemProps | undefined;
};
