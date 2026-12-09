import {parseErrorPrefix} from 'src/core/markdown/const';
import {i18n} from 'src/i18n/errors';

export function localizeErrorMessage(message: string): string {
    if (typeof message === 'string' && message.startsWith(parseErrorPrefix)) {
        const details = message.slice(parseErrorPrefix.length);

        return `${i18n('parse-markup')}${details}`;
    }

    return message;
}
