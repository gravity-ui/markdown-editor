import {cn} from '@gravity-ui/markdown-editor/_/common/utils/classname.js';
import {HelpMark, type HelpMarkProps, Link, Portal} from '@gravity-ui/uikit';

import {i18n} from '../../../../../i18n';

export const b: ReturnType<typeof cn> = cn('latex-hint');

const LatexHintContent: React.FC = function LatexHintContent() {
    return (
        <>
            {i18n('latex_hint')}{' '}
            <Link href={'https://katex.org/'} target={'blank'}>
                {i18n('latex_hint_katex')}
            </Link>
        </>
    );
};

type LatexHintProps = Pick<NonNullable<HelpMarkProps['popoverProps']>, 'offset' | 'hasArrow'>;

const LatexHint: React.FC<LatexHintProps> = function LatexHint(props) {
    return (
        <HelpMark
            popoverProps={{
                placement: ['bottom-end', 'top-end'],
                modal: false,
                ...props,
            }}
        >
            <LatexHintContent />
        </HelpMark>
    );
};

export function renderLatexHint(props: LatexHintProps, container: HTMLElement): React.ReactNode {
    return (
        <Portal container={container}>
            <LatexHint {...props} />
        </Portal>
    );
}
