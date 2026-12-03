import {i18n} from 'src/i18n/errors';

import en from 'src/i18n/errors/en.json';

const parseErrorPrefix = en['parse-markup'];

export function localizeErrorMessage(message: string): string {
    if (typeof message === 'string' && message.startsWith(parseErrorPrefix)) {
        const details = message.slice(parseErrorPrefix.length);

        return `${i18n('parse-markup')}${details}`;
    }

    return message;
}
