import {
    ObjectsAlignBottom,
    ObjectsAlignCenterHorizontal,
    ObjectsAlignCenterVertical,
    ObjectsAlignLeft,
    ObjectsAlignRight,
    ObjectsAlignTop,
} from '@gravity-ui/icons';
import type {BannerLayout} from '@gravity-ui/markdown-plugin-banner';
import {Divider, Text} from '@gravity-ui/uikit';

import {i18n} from '../../../../../../i18n';
import {SettingsSwitch} from '../../../../../components/settings';
import type {BannerPart, BannerParts} from '../../../parts';

import {type BackgroundControls, BackgroundField} from './BackgroundField';
import {SegmentedSelect} from './SegmentedSelect';
import {SettingsSection} from './SettingsSection';

const buttonLabels = ['button-1', 'button-2', 'button-3'] as const;

export type PartsControls = {
    value: BannerParts;
    onPartChange: (part: BannerPart, enabled: boolean) => void;
    onButtonChange?: (index: number, enabled: boolean) => void;
};

export type LayoutControls = {
    value: BannerLayout;
    onChange: <K extends keyof BannerLayout>(name: K, value: BannerLayout[K]) => void;
};

type SettingsFieldsProps = {
    layout: LayoutControls;
    parts: PartsControls;
    background: BackgroundControls;
};

export function SettingsFields({layout, parts, background}: SettingsFieldsProps) {
    const {value, onPartChange, onButtonChange} = parts;
    const handleTitleUpdate = (enabled: boolean) => onPartChange('title', enabled);
    const handleContentUpdate = (enabled: boolean) => onPartChange('content', enabled);
    const handleImageUpdate = (enabled: boolean) => onPartChange('image', enabled);
    const handleButtonUpdate = (index: number) => (enabled: boolean) =>
        onButtonChange?.(index, enabled);
    const handleValignUpdate = (valign: BannerLayout['valign']) =>
        layout.onChange('valign', valign);
    const handleHalignUpdate = (halign: BannerLayout['halign']) =>
        layout.onChange('halign', halign);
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
                <SegmentedSelect
                    label={i18n('vertical-alignment')}
                    value={layout.value.valign}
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
                    onUpdate={handleValignUpdate}
                />
                <SegmentedSelect
                    label={i18n('horizontal-alignment')}
                    value={layout.value.halign}
                    options={[
                        {
                            value: 'start',
                            label: i18n('left'),
                            icon: ObjectsAlignLeft,
                        },
                        {
                            value: 'center',
                            label: i18n('center'),
                            icon: ObjectsAlignCenterHorizontal,
                        },
                        {
                            value: 'end',
                            label: i18n('right'),
                            icon: ObjectsAlignRight,
                        },
                    ]}
                    onUpdate={handleHalignUpdate}
                />
            </SettingsSection>
            <Divider />
            <SettingsSection title={i18n('buttons')}>
                {buttonLabels.map((label, index) => (
                    <SettingsSwitch
                        key={label}
                        label={i18n(label)}
                        checked={value.buttons.includes(index)}
                        disabled={!onButtonChange}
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
