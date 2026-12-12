export const videoNodeName = 'video';

export const VideoAttr = {
    Service: 'service',
    VideoID: 'videoid',
} as const;

export type VideoAttr = (typeof VideoAttr)[keyof typeof VideoAttr];
