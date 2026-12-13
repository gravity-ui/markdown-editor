import en from './en';

export const i18n = (key: keyof typeof en) => en[key];
