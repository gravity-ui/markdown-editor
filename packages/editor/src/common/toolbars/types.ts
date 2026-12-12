import type {HotkeyProps} from '@gravity-ui/uikit';
import type {EditorState} from 'prosemirror-state';

import type {ToolbarBaseProps, ToolbarDataType, ToolbarIconData} from 'src/common/toolbar';
import type {CodeEditor} from 'src/markup/editor';
import type {ActionStorage} from 'src/wysiwyg/core';

// Items
export type ToolbarItemId = string & {};
export type ToolbarListId = string & {};

export interface ToolbarList {
    id: ToolbarListId;
    items: ToolbarItemId[];
}

type ThemedButton = typeof ToolbarDataType.SingleButton | typeof ToolbarDataType.ButtonPopup;
type ToolbarItemTheme<T extends ToolbarDataType> =
    | {type?: ToolbarDataType; theme?: never}
    | (T extends ThemedButton ? {type?: ThemedButton; theme?: 'normal' | 'danger'} : never);

/**
 * The default value for the `type` property is `ToolbarDataType.SingleButton`.
 */
export type ToolbarItemView<T extends ToolbarDataType = typeof ToolbarDataType.SingleButton> = {
    className?: string;
    qa?: string;
    hint?: string | (() => string);
    hotkey?: HotkeyProps['value'];
    doNotActivateList?: boolean;
    /** Alternative search terms for the slash toolbar. */
    aliases?: string[];
} & (T extends typeof ToolbarDataType.SingleButton
    ? {
          icon: ToolbarIconData;
          title: string | (() => string);
          preview?: React.ReactNode;
      }
    : T extends typeof ToolbarDataType.ListButton
      ? {
            withArrow?: boolean;
            icon: ToolbarIconData;
            title: string | (() => string);
            /** When state changes to active, replace default icon with icon of first active item */
            replaceActiveIcon?: boolean;
            alwaysActive?: boolean;
        }
      : {}) &
    ToolbarItemTheme<T>;

export interface EditorActions<E> {
    exec(editor: E): void;
    isActive(editor: E): boolean;
    isEnable(editor: E): boolean;
}

type ToolbarItemEditor<T, E> = Partial<EditorActions<E>> & {
    hintWhenDisabled?: boolean | string | (() => string);
    condition?: ((state: EditorState) => void) | 'enabled';
} & (T extends typeof ToolbarDataType.ButtonPopup
        ? {
              renderPopup: (
                  props: ToolbarBaseProps<E> & {
                      hide: () => void;
                      anchorElement: HTMLElement | null;
                  },
              ) => React.ReactNode;
          }
        : T extends typeof ToolbarDataType.ReactComponent
          ? {
                width: number;
                noRerenderOnUpdate?: boolean;
                component: React.ComponentType<ToolbarBaseProps<E>>;
                props?: object;
            }
          : {});

export type ToolbarItemWysiwyg<T extends ToolbarDataType = typeof ToolbarDataType.SingleButton> =
    ToolbarItemEditor<T, ActionStorage>;
export type ToolbarItemMarkup<T extends ToolbarDataType = typeof ToolbarDataType.SingleButton> =
    ToolbarItemEditor<T, CodeEditor>;

export type ToolbarItem<T extends ToolbarDataType = typeof ToolbarDataType.SingleButton> = {
    view: ToolbarItemView<T>;
    wysiwyg?: ToolbarItemWysiwyg<T>;
    markup?: ToolbarItemMarkup<T>;
};
export type ToolbarsItems = Record<ToolbarItemId, ToolbarItem<ToolbarDataType>>;

// Orders
export type ToolbarId = string;
export type ToolbarOrders = (ToolbarList | ToolbarItemId)[][];
export type ToolbarsOrders = Record<ToolbarId, ToolbarOrders>;

export interface ToolbarsPreset {
    items: ToolbarsItems;
    orders: ToolbarsOrders;
}
