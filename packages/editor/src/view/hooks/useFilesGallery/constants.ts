import {isMac} from 'src/utils/platform';

/** @deprecated Will be removed in the next major version. */
export const supportedImageExtensions = ['jpg', 'jpeg', 'png', 'gif', 'webp', 'svg', 'avif', 'bmp'];

const commonVideoExtensions = ['mp4', 'webm', 'ogg'];
const platformVideoExtensions = isMac() ? ['mov'] : [];

/** @deprecated Will be removed in the next major version. */
export const supportedVideoExtensions = [...commonVideoExtensions, ...platformVideoExtensions];

/** @deprecated Will be removed in the next major version. */
export const supportedExtensions = [...supportedImageExtensions, ...supportedVideoExtensions];

/** @deprecated Will be removed in the next major version. */
export const extensionRegex = /\w+?$/;

/** @deprecated Will be removed in the next major version. */
export const YfmFileClassname = 'yfm-file';
/** @deprecated Will be removed in the next major version. */
export const YfmFileAttrs = {
    Download: 'download',
    Type: 'type',
} as const;
