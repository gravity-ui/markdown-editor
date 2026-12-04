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
    onButtonChange?: (index: number, enabled: boolean) => void;
};

type SettingsFieldsProps = {parts: PartsControls; background: BackgroundControls};

// The alignment does not work yet, so it is disabled.
export function SettingsFields({parts, background}: SettingsFieldsProps) {
    const {value, onPartChange, onButtonChange} = parts;
    const handleTitleUpdate = (enabled: boolean) => onPartChange('title', enabled);
    const handleContentUpdate = (enabled: boolean) => onPartChange('content', enabled);
    const handleImageUpdate = (enabled: boolean) => onPartChange('image', enabled);
    const handleButtonUpdate = (index: number) => (enabled: boolean) =>
        onButtonChange?.(index, enabled);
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
                {/* A switch matches a button by its position: only the next one is added,
                    and the buttons after a removed one move up. */}
                {buttonLabels.map((label, index) => (
                    <SettingsSwitch
                        key={label}
                        label={i18n(label)}
                        checked={index < value.buttons}
                        disabled={!onButtonChange || index > value.buttons}
                        onUpdate={handleButtonUpdate(index)}
                    />
                ))}
            </SettingsSection>
            <Divider />
            <SettingsSection title={i18n('image-and-background')}>
                <SettingsSwitch
                    label={i18n('image')}
                    checked={value.image}
                    onUpdate={handleImageUpdate}
                />
                <BackgroundField background={background} />
            </SettingsSection>
        </>
    );
}
