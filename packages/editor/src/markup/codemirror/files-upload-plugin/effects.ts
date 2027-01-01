import {StateEffect} from '@codemirror/state';
import type {WidgetType} from '@codemirror/view';

export const AddUploadWidgetEffect = StateEffect.define<{files: ArrayLike<File>; pos: number}>();
export const RemoveUploadWidgetEffect = StateEffect.define<WidgetType>();
