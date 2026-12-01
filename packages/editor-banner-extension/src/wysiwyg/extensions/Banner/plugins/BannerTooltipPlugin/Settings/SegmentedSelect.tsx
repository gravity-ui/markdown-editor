import {Icon, type IconData, SegmentedRadioGroup} from '@gravity-ui/uikit';

import {SettingsRow} from '../../../../../components/settings';

type SegmentedSelectProps<T extends string> = {
    label: string;
    value: T;
    options: readonly {value: T; label: string; icon: IconData}[];
    onUpdate: (value: T) => void;
    disabled?: boolean;
    className?: string;
};

export function SegmentedSelect<T extends string>({
    label,
    value,
    options,
    onUpdate,
    disabled,
    className,
}: SegmentedSelectProps<T>) {
    const select = (next: string) => onUpdate(next as T);
    return (
        <SettingsRow label={label}>
            {(labelId) => (
                <SegmentedRadioGroup
                    className={className}
                    size="m"
                    aria-labelledby={labelId}
                    value={value}
                    disabled={disabled}
                    onUpdate={select}
                >
                    {options.map((option) => (
                        <SegmentedRadioGroup.Option
                            key={option.value}
                            value={option.value}
                            title={option.label}
                            controlProps={{'aria-label': option.label}}
                        >
                            <Icon data={option.icon} size={16} />
                        </SegmentedRadioGroup.Option>
                    ))}
                </SegmentedRadioGroup>
            )}
        </SettingsRow>
    );
}
