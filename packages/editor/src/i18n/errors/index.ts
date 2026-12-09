import {parseErrorPrefix} from 'src/core/markdown/const';

import {registerKeyset} from '../i18n';

import ru from './ru.json';

const KEYSET = 'errors';

const en = {
    'parse-markup': parseErrorPrefix,
};

export const i18n = registerKeyset(KEYSET, {en, ru});
