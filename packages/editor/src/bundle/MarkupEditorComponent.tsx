import {useEffect, useLayoutEffect, useRef} from 'react';

import type {QAProps} from '@gravity-ui/uikit';

import {getPhrases, i18n} from 'src/i18n/codemirror';

import {setContenteditableAttributes} from '../markup/codemirror/input-attributes';
import {setCodeMirrorPhrases} from '../markup/codemirror/phrases';

import type {EditorInt} from './Editor';
import type {MarkupContenteditableAttributes} from './types';

export type MarkupEditorComponentProps = QAProps & {
    editor: EditorInt;
    autofocus?: boolean;
    contenteditableAttributes?: MarkupContenteditableAttributes;
    className?: string;
    children?: React.ReactNode;
};

export const MarkupEditorComponent: React.FC<MarkupEditorComponentProps> =
    function MarkupEditorComponent({
        editor,
        autofocus,
        className,
        contenteditableAttributes,
        children,
        qa,
    }) {
        const ref = useRef<HTMLDivElement>(null);
        const view = editor.markupEditor.cm;
        const {t} = i18n.useTranslation();

        useLayoutEffect(() => {
            setCodeMirrorPhrases(view, getPhrases(t));
        }, [view, t]);

        useLayoutEffect(() => {
            setContenteditableAttributes(view, contenteditableAttributes);
        }, [view, contenteditableAttributes]);

        // insert editor to dom
        useLayoutEffect(() => {
            const domElem = editor.markupEditor.cm.dom;
            if (ref.current) {
                ref.current.appendChild(domElem);
            }
            return () => {
                domElem.remove();
            };
        }, [editor.markupEditor]);

        // update editor after connecting to dom
        useEffect(() => {
            editor.markupEditor.cm.requestMeasure();
            if (autofocus) {
                editor.markupEditor.focus();
            }
        }, [editor.markupEditor]);

        return (
            // eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions
            <div
                data-qa={qa}
                ref={ref}
                className={className}
                onClick={(event) => {
                    const target = event.target;

                    if (target instanceof Element && target.classList.contains('cm-editor')) {
                        editor.markupEditor.focus();
                    }
                }}
            >
                {children}
            </div>
        );
    };
