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
import type {BannerPart, BannerParts} from '../../../parts';

import {AlignmentSelect} from './AlignmentSelect';
import {type BackgroundControls, BackgroundField} from './BackgroundField';
import {SettingsSection} from './SettingsSection';

const buttonLabels = ['button-1', 'button-2', 'button-3'] as const;

export type PartsControls = {
    value: BannerParts;
    onPartChange: (part: BannerPart, enabled: boolean) => void;
    onButtonChange?: (enabled: boolean) => void;
};

type SettingsFieldsProps = {parts: PartsControls; background: BackgroundControls};

// The image switch and the alignment do not work yet, so they are disabled.
export function SettingsFields({parts, background}: SettingsFieldsProps) {
    const {value, onPartChange, onButtonChange} = parts;
    const handleTitleUpdate = (enabled: boolean) => onPartChange('title', enabled);
    const handleContentUpdate = (enabled: boolean) => onPartChange('content', enabled);
    return (
        <>
            <Divider />
            <SettingsSection title={i18n('text')}>
                <SettingsSwitch
                    label={i18n('heading')}
                    checked={value.title}
                    onUpdate={handleTitleUpdate}
                />
                <SettingsSwitch
                    label={i18n('description')}
                    checked={value.content}
                    onUpdate={handleContentUpdate}
                />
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
                {/* Buttons go in order: only the next one is added, only the last one removed. */}
                {buttonLabels.map((label, index) => (
                    <SettingsSwitch
                        key={label}
                        label={i18n(label)}
                        checked={index < value.buttons}
                        disabled={
                            !onButtonChange || index > value.buttons || index < value.buttons - 1
                        }
                        onUpdate={onButtonChange}
                    />
                ))}
            </SettingsSection>
            <Divider />
            <SettingsSection title={i18n('image-and-background')}>
                <SettingsSwitch label={i18n('image')} defaultChecked disabled />
                <BackgroundField background={background} />
            </SettingsSection>
        </>
    );
}
