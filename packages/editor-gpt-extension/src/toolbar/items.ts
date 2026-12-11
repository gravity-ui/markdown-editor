import {toolbarGptItem as markupItem} from './markup/items';
import {toolbarGptItem as wysiwygItem} from './wysiwyg/items';

export const toolbarGptItem = {...wysiwygItem, ...markupItem};
