import type {ValueOf} from 'src/common/utils/helpers';
import {markTypeFactory} from 'src/wysiwyg/utils/schema';

export const linkMarkName = 'link';
export const linkType = markTypeFactory(linkMarkName);

// Unlike \s, this excludes U+FEFF, which can join the URL.
export const leadingWhitespace = /^[\t\n\r\v\f\p{Z}]/u;
export const trailingWhitespace = /[\t\n\r\v\f\p{Z}]+$/u;

export const LinkAttr = {
    Href: 'href',
    Title: 'title',
    // tech attributes
    IsPlaceholder: 'is-placeholder',
    RawLink: 'raw-link',
} as const;

export type LinkAttr = ValueOf<typeof LinkAttr>;
