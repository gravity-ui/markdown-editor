import type {ToolbarItemData} from './types';

export function getDisabledHint(
    disabled: boolean,
    hint: ToolbarItemData<unknown>['hintWhenDisabled'],
    defaultHint: string,
): string | undefined {
    if (!disabled || hint === false) return undefined;
    if (typeof hint === 'function') return hint();
    return typeof hint === 'string' ? hint : defaultHint;
}
