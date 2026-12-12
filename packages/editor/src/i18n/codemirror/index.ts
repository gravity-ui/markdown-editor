import {addComponentKeysets} from '@gravity-ui/uikit/i18n';

import {NAMESPACE} from 'src/common/utils/classname';

import en from './en.json';
import ru from './ru.json';

const KEYSET = `${NAMESPACE}codemirror`;

export const i18n: ReturnType<typeof addComponentKeysets<typeof en, typeof KEYSET>> =
    addComponentKeysets({en, ru}, KEYSET);

export function getPhrases(t: (key: keyof typeof en) => string = i18n) {
    return Object.fromEntries((Object.keys(en) as (keyof typeof en)[]).map((key) => [key, t(key)]));
}
