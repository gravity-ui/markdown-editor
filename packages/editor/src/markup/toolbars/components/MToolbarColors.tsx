import {ToolbarColors} from 'src/common/toolbars/components/ToolbarColors';
import type {MToolbarBaseProps} from 'src/markup/toolbars/types';

import {colorify} from '../../commands';

export type MToolbarColorsProps = MToolbarBaseProps;

export const MToolbarColors: React.FC<MToolbarColorsProps> = ({
    className,
    editor,
    focus,
    onClick,
}) => {
    return (
        <ToolbarColors
            enable
            exec={(color) => {
                colorify(color)(editor.cm);
            }}
            className={className}
            focus={focus}
            onClick={onClick}
        />
    );
};
