import {NAMESPACE} from '@gravity-ui/markdown-editor/common';
import {addComponentKeysets} from '@gravity-ui/uikit/i18n';

import en from './en';
import ru from './ru';

const KEYSET = `${NAMESPACE}html-block-extension`;

export const i18n: ReturnType<typeof addComponentKeysets<typeof en, typeof KEYSET>> =
    addComponentKeysets({en, ru}, KEYSET);
