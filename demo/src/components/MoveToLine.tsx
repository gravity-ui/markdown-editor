import {useState} from 'react';

import {NumberInput} from '@gravity-ui/markdown-editor/common/forms';
import {Button, type DOMProps, Flex} from '@gravity-ui/uikit';

export type MoveToLineProps = DOMProps & {
    onClick: (value: number | undefined) => void;
};

export const MoveToLine: React.FC<MoveToLineProps> = function MoveToLine({
    style,
    className,
    onClick,
}) {
    const [line, setLine] = useState<number | undefined>(0);

    return (
        <Flex gap="spacing-1" style={style} className={className}>
            <NumberInput size="s" value={line} onUpdate={setLine} min={0} style={{width: '56px'}} />
            <Button size="s" onClick={() => onClick(line)}>
                Move to line
            </Button>
        </Flex>
    );
};
