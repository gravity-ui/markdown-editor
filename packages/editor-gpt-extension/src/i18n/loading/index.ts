import {registerKeyset} from '@gravity-ui/markdown-editor/i18n';

import en from './en.json';
import ru from './ru.json';

export const i18n = registerKeyset('gpt-dialog-loading-screen', {en, ru});

export type I18nKey = Parameters<typeof i18n>[0];
