import {useEffect, useLayoutEffect, useRef} from 'react';

import type {QAProps} from '@gravity-ui/uikit';

import type {WysiwygContenteditableAttributes} from './types';
import type {WysiwygEditorHost} from './wysiwyg/editor-host';

export type WysiwygEditorComponentProps = QAProps & {
    className?: string;
    autofocus?: boolean;
    contenteditableAttributes?: WysiwygContenteditableAttributes;
    editor: WysiwygEditorHost;
    children?: React.ReactNode;
};

export const WysiwygEditorComponent: React.FC<WysiwygEditorComponentProps> =
    function WysiwygEditorComponent({
        className,
        autofocus,
        editor,
        contenteditableAttributes,
        children,
        qa,
    }) {
        const ref = useRef<HTMLDivElement>(null);
        const wysiwygEditor = editor.wysiwygEditor;

        useLayoutEffect(() => {
            wysiwygEditor.setInputAttributes(contenteditableAttributes);
        }, [wysiwygEditor, contenteditableAttributes]);

        useEffect(() => {
            const {current} = ref;
            const {dom} = editor.wysiwygEditor;
            if (current) {
                current.appendChild(dom);
                if (autofocus) {
                    editor.focus();
                }
            }
            return () => {
                if (current && dom.parentNode === current) {
                    dom.remove();
                }
            };
        }, [editor]);

        return (
            <div data-qa={qa} ref={ref} className={className}>
                {children}
            </div>
        );
    };
