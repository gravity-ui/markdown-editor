import type {WToolbarBaseProps} from 'src/wysiwyg/toolbars/types';

import {wHeadingListConfig} from '../w-heading-config';

import {ToolbarSelect, type ToolbarSelectProps} from './ToolbarSelect';

export type WToolbarTextSelectProps = WToolbarBaseProps & Pick<ToolbarSelectProps, 'disablePortal'>;

export const WToolbarTextSelect: React.FC<WToolbarTextSelectProps> = ({
    editor,
    className,
    disablePortal,
}) => {
    return (
        <ToolbarSelect
            qa="g-md-toolbar-text-select"
            items={wHeadingListConfig.data}
            editor={editor}
            className={className}
            disablePortal={disablePortal}
        />
    );
};
