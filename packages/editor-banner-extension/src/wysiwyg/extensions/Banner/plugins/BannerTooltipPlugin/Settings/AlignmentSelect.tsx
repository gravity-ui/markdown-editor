import type {IconData} from '@gravity-ui/uikit';

import {SegmentedSelect} from './SegmentedSelect';

type AlignmentOption = {value: string; label: string; icon: IconData};

type AlignmentSelectProps = {
    label: string;
    defaultValue: string;
    options: AlignmentOption[];
};

/** The alignment is not supported yet: the select shows the default value and is disabled. */
export function AlignmentSelect({label, defaultValue, options}: AlignmentSelectProps) {
    const handleUpdate = () => {};
    return (
        <SegmentedSelect
            label={label}
            value={defaultValue}
            options={options}
            disabled
            onUpdate={handleUpdate}
        />
    );
}
