import type {EditorState} from 'prosemirror-state';

import type {ActionSpec} from '../../../core';
import {canStartInlineInsert} from '../../../utils/schema';

import {VideoAttr} from './VideoSpecs/const';
import type {VideoService} from './VideoSpecs/md-video';
import {parseVideoUrl} from './VideoSpecs/md-video';
import {videoType} from './VideoSpecs/utils';

export type VideoActionAttrs = {
    service: VideoService;
    url: string;
};

const canAddVideo = (state: EditorState) =>
    canStartInlineInsert(
        state.selection,
        videoType(state.schema).create({[VideoAttr.Service]: '', [VideoAttr.VideoID]: ''}),
    );

export const addVideo: ActionSpec = {
    isEnable: canAddVideo,
    run(state, dispatch, _view, attrs: VideoActionAttrs) {
        if (!canAddVideo(state)) return;

        if (!attrs || !attrs.service || !attrs.url) {
            return;
        }

        const {service} = attrs;
        const videoID = parseVideoUrl(service, attrs.url);

        dispatch(
            state.tr.insert(
                state.selection.from,
                videoType(state.schema).create({
                    [VideoAttr.Service]: service,
                    [VideoAttr.VideoID]: videoID,
                }),
            ),
        );
    },
};
