import {useState} from 'react';

import {ArrowUturnCwLeft as WrappingIcon} from '@gravity-ui/icons';
import {ActionTooltip, Button, type DOMProps, Icon, type QAProps} from '@gravity-ui/uikit';

import {i18n} from 'src/i18n/viewer';

/**
 * @deprecated Will be removed in the next major version.
 * Set `lineWrappingButton` on `YfmCodeBlockActions` from
 * `@gravity-ui/markdown-viewer/extensions` to configure wrapping in the viewer.
 */
export type CodeTextWrappingToggleButtonProps = DOMProps &
    QAProps & {
        codeElement: HTMLElement;
    };

/**
 * @deprecated Will be removed in the next major version.
 * For code wrapping in the viewer, use `YfmCodeBlockActions` from
 * `@gravity-ui/markdown-viewer/extensions` with `lineWrappingButton`.
 */
export function CodeTextWrappingToggleButton({
    qa,
    style,
    className,
    codeElement,
}: CodeTextWrappingToggleButtonProps) {
    const [hasWrapping, setHasWrapping] = useState<boolean>(() =>
        Boolean(codeElement.querySelector<HTMLElement>('pre code')?.classList?.contains('wrap')),
    );

    return (
        <ActionTooltip title={i18n('code_wrapping')}>
            <Button
                size="m"
                view="flat"
                aria-label={i18n('code_wrapping')}
                selected={hasWrapping}
                style={style}
                data-qa={qa}
                className={className}
                onClick={() => {
                    const preCode = codeElement.querySelector<HTMLElement>('pre code');
                    setHasWrapping(Boolean(preCode?.classList?.toggle('wrap')));
                }}
            >
                <Button.Icon>
                    <Icon data={WrappingIcon} />
                </Button.Icon>
            </Button>
        </ActionTooltip>
    );
}
