import type {KeysData} from '@gravity-ui/i18n';
import {addComponentKeysets} from '@gravity-ui/uikit/i18n';

export {Lang, configure} from './configure';

export interface EditorKeyset<Key extends string> {
    (key: Key, params?: Record<string, unknown>): string;
    useTranslation(): {t: (key: Key, params?: Record<string, unknown>) => string};
}

export function registerKeyset<D extends KeysData>(
    keyset: string,
    data: Record<'en' | 'ru', D>,
): EditorKeyset<Extract<keyof D, string>> {
    return addComponentKeysets(data, `g-md-${keyset}`);
}
