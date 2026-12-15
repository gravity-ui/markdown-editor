import {useEffect} from 'react';

import {Popup, type PopupPlacement, type PopupProps, sp} from '@gravity-ui/uikit';

import type {ActionStorage} from '#core';
import {typedMemo} from 'src/common/react-utils/memo';
import {Toolbar, type ToolbarEvents, type ToolbarProps} from 'src/common/toolbar';
import type {Emitter} from 'src/common/utils/event-emitter';

const ToolbarMemoized = typedMemo(Toolbar);

type SelectionToolbarProps = Pick<
    ToolbarProps<ActionStorage>,
    'data' | 'editor' | 'focus' | 'onAction'
> & {
    events: ToolbarProps<ActionStorage>['events'] & Emitter<ToolbarEvents>;
    toolbarRevision: number;
};

export type TextSelectionTooltipProps = SelectionToolbarProps & {
    popupPlacement: PopupPlacement;
    popupAnchor: PopupProps['anchorElement'];
    popupOnOpenChange: PopupProps['onOpenChange'];
};

export const TextSelectionTooltip: React.FC<TextSelectionTooltipProps> =
    function TextSelectionTooltip({
        popupAnchor,
        popupPlacement,
        popupOnOpenChange,
        ...toolbarProps
    }) {
        return (
            <Popup
                open
                className={sp({p: '0.5'})}
                placement={popupPlacement}
                anchorElement={popupAnchor}
                onOpenChange={popupOnOpenChange}
            >
                <SelectionToolbar {...toolbarProps} />
            </Popup>
        );
    };

function SelectionToolbar({events, toolbarRevision, ...props}: SelectionToolbarProps) {
    useEffect(() => {
        events.emit('update', null);
    }, [events, toolbarRevision]);

    return <ToolbarMemoized {...props} events={events} qa="g-md-toolbar-selection" />;
}
