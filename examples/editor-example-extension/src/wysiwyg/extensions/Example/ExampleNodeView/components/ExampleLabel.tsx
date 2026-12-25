import {i18n} from '../../../../../i18n/example/i18n';

export function ExampleLabel({active}: {active: boolean}) {
    return <span>{i18n(active ? 'editing' : 'label')}</span>;
}
