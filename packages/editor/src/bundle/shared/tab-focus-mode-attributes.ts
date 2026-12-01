import {i18n} from 'src/i18n/bundle';
import {Action, formatter} from 'src/shortcuts';

export function getTabFocusModeAttributes(): Record<string, string> {
    const shortcut = formatter.toAriaKey(Action.ToggleTabFocusMode);
    return shortcut
        ? {
              'aria-description': i18n('tab-focus-mode_hint', {shortcut}),
              'aria-keyshortcuts': shortcut,
          }
        : {};
}
