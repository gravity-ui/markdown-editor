import {
    ObjectsAlignBottom,
    ObjectsAlignCenterHorizontal,
    ObjectsAlignCenterVertical,
    ObjectsAlignLeft,
    ObjectsAlignRight,
    ObjectsAlignTop,
} from '@gravity-ui/icons';
import {Divider, Text} from '@gravity-ui/uikit';

import {i18n} from '../../../../../../i18n';
import {SettingsSwitch} from '../../../../../components/settings';

import {AlignmentSelect} from './AlignmentSelect';
import {type BackgroundControls, BackgroundField} from './BackgroundField';
import {SettingsSection} from './SettingsSection';

type SettingsFieldsProps = {background: BackgroundControls};

// The switches of the parts and the alignment do not work yet, so they are disabled.
export function SettingsFields({background}: SettingsFieldsProps) {
    return (
        <>
            <Divider />
            <SettingsSection title={i18n('text')}>
                <SettingsSwitch label={i18n('heading')} defaultChecked disabled />
                <SettingsSwitch label={i18n('description')} defaultChecked disabled />
                <Text variant="subheader-1">{i18n('alignment')}</Text>
                <AlignmentSelect
                    label={i18n('vertical-alignment')}
                    defaultValue="top"
                    options={[
                        {
                            value: 'top',
                            label: i18n('top'),
                            icon: ObjectsAlignTop,
                        },
                        {
                            value: 'center',
                            label: i18n('center'),
                            icon: ObjectsAlignCenterVertical,
                        },
                        {
                            value: 'bottom',
                            label: i18n('bottom'),
                            icon: ObjectsAlignBottom,
                        },
                    ]}
                />
                <AlignmentSelect
                    label={i18n('horizontal-alignment')}
                    defaultValue="left"
                    options={[
                        {
                            value: 'left',
                            label: i18n('left'),
                            icon: ObjectsAlignLeft,
                        },
                        {
                            value: 'center',
                            label: i18n('center'),
                            icon: ObjectsAlignCenterHorizontal,
                        },
                        {
                            value: 'right',
                            label: i18n('right'),
                            icon: ObjectsAlignRight,
                        },
                    ]}
                />
            </SettingsSection>
            <Divider />
            <SettingsSection title={i18n('buttons')}>
                <SettingsSwitch label={i18n('button-1')} defaultChecked disabled />
                <SettingsSwitch label={i18n('button-2')} defaultChecked disabled />
                <SettingsSwitch label={i18n('button-3')} defaultChecked disabled />
            </SettingsSection>
            <Divider />
            <SettingsSection title={i18n('image-and-background')}>
                <SettingsSwitch label={i18n('image')} defaultChecked disabled />
                <BackgroundField background={background} />
            </SettingsSection>
        </>
    );
}
