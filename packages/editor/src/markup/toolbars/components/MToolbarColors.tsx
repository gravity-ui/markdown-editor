import {useToolbarContext} from 'src/common/toolbar';
import {ToolbarColors} from 'src/common/toolbars/components/ToolbarColors';
import type {ClassNameProps} from 'src/common/utils/classname';
import type {CodeEditor} from 'src/markup/editor';

import {colorify} from '../../commands';

export type MToolbarColorsProps = ClassNameProps;

export const MToolbarColors: React.FC<MToolbarColorsProps> = ({className}) => {
    const {editor} = useToolbarContext<CodeEditor>();
    return (
        <ToolbarColors
            enable
            exec={(color) => {
                colorify(color)(editor.cm);
            }}
            className={className}
        />
    );
};
