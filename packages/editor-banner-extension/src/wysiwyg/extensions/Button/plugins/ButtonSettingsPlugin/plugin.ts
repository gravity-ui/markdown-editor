import {type NodeWindow, nodeWindow} from '../../../../plugins/NodeWindowPlugin';
import {isButton} from '../../ButtonSpecs';

export type ButtonSettingsWindow = NodeWindow;

const settings = nodeWindow('button-settings', isButton);

export const buttonSettingsPlugin = settings.plugin;

export const setButtonSettingsOpen = settings.setOpen;

/** The button view shows its settings window by this decoration. */
export const buttonSettingsWindow = settings.find;
