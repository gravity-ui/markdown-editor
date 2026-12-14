import video from '@diplodoc/transform/plugins/video';
export const videoPlugin = video;
export {VideoService, defaults} from '@diplodoc/transform/plugins/video/const';
export type {VideoPluginOptions, VideoToken} from '@diplodoc/transform/plugins/video/types';
export {parseVideoUrl} from '@diplodoc/transform/plugins/video/parsers';
