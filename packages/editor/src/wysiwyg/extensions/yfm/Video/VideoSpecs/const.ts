import type {ValueOf} from 'src/common/utils/helpers';

export const videoNodeName = 'video';

export const VideoAttr = {
    Service: 'service',
    VideoID: 'videoid',
} as const;

export type VideoAttr = ValueOf<typeof VideoAttr>;
