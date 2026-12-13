import {type ReactNode, forwardRef} from 'react';

import {ActionTooltip, Button, Icon, Popover, setRef} from '@gravity-ui/uikit';

import {i18n} from 'src/i18n/common';

import {cn} from '../utils/classname';

import {ToolbarTooltipDelay} from './const';
import {useToolbarContext} from './context';
import {useActionState} from './hooks';
import {ToolbarLabels} from './labels';
import type {ToolbarOptions} from './options';
import type {ToolbarBaseProps, ToolbarItemData} from './types';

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

type ToolbarButtonContentProps = ToolbarButtonViewProps & {
    title: string;
    hint?: string;
    hintWhenDisabled?: boolean | string;
    defaultDisabledHint: string;
};

const ToolbarButtonContent = forwardRef<HTMLButtonElement, ToolbarButtonContentProps>(
    function ToolbarButtonContent(
        {
            title,
            hint,
            hotkey,
            theme = 'normal',
            hintWhenDisabled,
            defaultDisabledHint,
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
        const disabled = !active && !enabled;
        const hideHintWhenDisabled = hintWhenDisabled === false || !disabled;
        const hintWhenDisabledText =
            typeof hintWhenDisabled === 'string' ? hintWhenDisabled : defaultDisabledHint;

        return (
            <Popover
                content={<div className={b('action-disabled-tooltip')}>{hintWhenDisabledText}</div>}
                disabled={hideHintWhenDisabled}
                placement={['bottom']}
            >
                {(_, refForPopover) => (
                    <ActionTooltip
                        openDelay={ToolbarTooltipDelay.Open}
                        closeDelay={ToolbarTooltipDelay.Close}
                        description={hint}
                        title={title}
                        hotkey={hotkey}
                        disabled={disableTooltip || !hideHintWhenDisabled}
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
                                aria-label={title}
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

export const ToolbarButtonView = forwardRef<HTMLButtonElement, ToolbarButtonViewProps>(
    function ToolbarButtonView(props, ref) {
        const {t} = i18n.useTranslation();
        return (
            <ToolbarLabels item={props}>
                {(text) => (
                    <ToolbarButtonContent
                        {...props}
                        {...text}
                        defaultDisabledHint={t('toolbar_action_disabled')}
                        ref={ref}
                    />
                )}
            </ToolbarLabels>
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
