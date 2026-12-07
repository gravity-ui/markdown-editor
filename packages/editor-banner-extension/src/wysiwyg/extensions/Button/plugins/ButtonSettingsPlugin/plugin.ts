import {nodeWindow} from '../../../../plugins/NodeWindowPlugin';
import {isButton} from '../../ButtonSpecs';

/** The button view shows its settings window by the decoration that `buttonSettingsWindow` reads. */
export const {
    plugin: buttonSettingsPlugin,
    setOpen: setButtonSettingsOpen,
    find: buttonSettingsWindow,
} = nodeWindow('button-settings', isButton);
