import {i18n} from 'src/i18n/menubar';
import type {WToolbarBaseProps} from 'src/wysiwyg/toolbars/types';

import {wHeadingListConfig} from '../w-heading-config';

import {ToolbarSelect, type ToolbarSelectProps} from './ToolbarSelect';

export type WToolbarTextSelectProps = WToolbarBaseProps & Pick<ToolbarSelectProps, 'disablePortal'>;

export const WToolbarTextSelect: React.FC<WToolbarTextSelectProps> = ({
    focus,
    onClick,
    editor,
    className,
    disablePortal,
}) => {
    const {t} = i18n.useTranslation();
    const items = wHeadingListConfig.data.map((item) => ({
        ...item,
        title: item.title.translate(t),
    }));
    return (
        <ToolbarSelect
            qa="g-md-toolbar-text-select"
            items={items}
            focus={focus}
            editor={editor}
            onClick={onClick}
            className={className}
            disablePortal={disablePortal}
        />
    );
};
