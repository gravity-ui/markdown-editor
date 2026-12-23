import {addComponentKeysets} from '@gravity-ui/uikit/i18n';

import {NAMESPACE} from 'src/common/utils/classname';

import en from './en.json';
import ru from './ru.json';

const KEYSET = `${NAMESPACE}placeholder`;

export const i18n: ReturnType<typeof addComponentKeysets<typeof en, typeof KEYSET>> =
    addComponentKeysets({en, ru}, KEYSET);
