import {type ReactNode, forwardRef} from 'react';

import {ActionTooltip, Button, Icon, Popover, setRef} from '@gravity-ui/uikit';

import {i18n} from 'src/i18n/common';

import {cn} from '../utils/classname';

import {ToolbarTooltipDelay} from './const';
import {useToolbarContext} from './context';
import {useActionState} from './hooks';
import type {ToolbarOptions} from './options';
import type {ToolbarBaseProps, ToolbarItemData} from './types';
import {getDisabledHint} from './utils';

import './ToolbarButton.scss';

const b = cn('toolbar-button');

export type ToolbarButtonOptions = Pick<ToolbarOptions, 'disableTooltip'>;

export type ToolbarButtonProps<E> = ToolbarBaseProps<E> & ToolbarItemData<E> & ToolbarButtonOptions;

export type ToolbarButtonViewProps = Pick<
    ToolbarItemData<unknown>,
    'title' | 'hint' | 'hotkey' | 'hintWhenDisabled' | 'qa' | 'theme'
> & {
    active: boolean;
    enabled: boolean;
    onClick: () => void;
    id?: string;
    className?: string;
} & (Pick<ToolbarItemData<unknown>, 'icon'> | {children: ReactNode}) &
    ToolbarButtonOptions;

const DEFAULT_ICON_SIZE = 16;

export const ToolbarButtonView = forwardRef<HTMLButtonElement, ToolbarButtonViewProps>(
    function ToolbarButtonView(
        {
            title,
            hint,
            hotkey,
            theme = 'normal',
            hintWhenDisabled,
            active,
            enabled,
            onClick,
            className,
            qa,
            id,
            disableTooltip,
            ...props
        },
        ref,
    ) {
        const {t} = i18n.useTranslation();
        const titleText = typeof title === 'function' ? title() : title;
        const disabled = !active && !enabled;
        const disabledHint = getDisabledHint(
            disabled,
            hintWhenDisabled,
            t('toolbar_action_disabled'),
        );

        return (
            <Popover
                content={<div className={b('action-disabled-tooltip')}>{disabledHint}</div>}
                disabled={disabledHint === undefined}
                placement={['bottom']}
            >
                {(_, refForPopover) => (
                    <ActionTooltip
                        openDelay={ToolbarTooltipDelay.Open}
                        closeDelay={ToolbarTooltipDelay.Close}
                        description={typeof hint === 'function' ? hint() : hint}
                        title={titleText}
                        hotkey={hotkey}
                        disabled={disableTooltip || disabledHint !== undefined}
                    >
                        {(__, refForTooltip) => (
                            <Button
                                qa={qa}
                                size="m"
                                ref={(elem: HTMLButtonElement) => {
                                    setRef(ref, elem);
                                    setRef(refForPopover, elem);
                                    setRef(refForTooltip, elem);
                                }}
                                selected={active}
                                disabled={disabled}
                                view={
                                    theme === 'danger' ? 'flat-danger' : active ? 'normal' : 'flat'
                                }
                                onClick={onClick}
                                className={b(null, [className])}
                                aria-label={titleText}
                                data-toolbar-item={id}
                            >
                                {'icon' in props ? (
                                    <Icon
                                        data={props.icon.data}
                                        size={props.icon.size ?? DEFAULT_ICON_SIZE}
                                    />
                                ) : (
                                    props.children
                                )}
                            </Button>
                        )}
                    </ActionTooltip>
                )}
            </Popover>
        );
    },
);

export function ToolbarButton<E>(props: ToolbarButtonProps<E>) {
    const {id, editor, exec} = props;
    const {focus, onAction} = useToolbarContext();
    const {active, enabled} = useActionState(editor, props);

    const handleClick = () => {
        focus();
        exec(editor);
        onAction(id);
    };

    return <ToolbarButtonView {...props} active={active} enabled={enabled} onClick={handleClick} />;
}
