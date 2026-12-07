import {useLayoutEffect, useRef, useState} from 'react';

import {
    ArrowToggle,
    Button,
    Popup,
    Select,
    type SelectOptionGroupProps,
    type SelectOptionProps,
} from '@gravity-ui/uikit';

import {useBooleanState} from '../../react-utils';

/** @deprecated */
type TooltipButtonProps = {
    onOutsideClick?: () => void;
    domRef: HTMLElement | null;
    buttonTitle?: string;
    items?: SelectOptionProps[] | SelectOptionGroupProps[];
    onUpdate: (s: string) => void;
    withSearch?: boolean;
};

/** @deprecated */
export const TooltipButton: React.FC<TooltipButtonProps> = ({
    domRef,
    buttonTitle = 'Settings',
    items,
    onUpdate,
    withSearch,
    onOutsideClick,
}) => {
    const [width, setWidth] = useState(0);
    const [open, , , toggleOpen] = useBooleanState(false);
    const ref = useRef<HTMLButtonElement>(null);

    useLayoutEffect(() => {
        if (ref.current?.clientWidth) {
            setWidth(ref.current?.clientWidth);
        }
    }, [ref.current?.clientWidth, buttonTitle]);

    return (
        <Popup
            open
            keepMounted={false}
            hasArrow={false}
            anchorElement={domRef}
            placement={'right-start'}
            offset={{crossAxis: 10, mainAxis: -(width + 10)}}
            onOpenChange={(nextOpen, _event, reason) => {
                if (!nextOpen && reason === 'outside-press') onOutsideClick?.();
            }}
        >
            <Select
                onOpenChange={toggleOpen}
                renderControl={() => (
                    <Button ref={ref} view={'flat'}>
                        {buttonTitle}
                        <ArrowToggle direction={open ? 'top' : 'bottom'} />
                    </Button>
                )}
                options={items}
                onUpdate={(v) => onUpdate(v[0])}
                filterable={withSearch}
            />
        </Popup>
    );
};
