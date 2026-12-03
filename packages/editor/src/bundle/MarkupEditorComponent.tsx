import {useEffect, useLayoutEffect, useRef} from 'react';

import type {QAProps} from '@gravity-ui/uikit';

import {setContenteditableAttributes} from 'src/markup/codemirror/input-attributes';
import type {CodeEditor} from 'src/markup/editor';

import type {MarkupContenteditableAttributes} from './types';

export type MarkupEditorComponentProps = QAProps & {
    editor: CodeEditor;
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
        const {cm} = editor;

        useLayoutEffect(() => {
            setContenteditableAttributes(cm, contenteditableAttributes);
        }, [cm, contenteditableAttributes]);

        // insert editor to dom
        useLayoutEffect(() => {
            if (ref.current) {
                ref.current.appendChild(cm.dom);
            }
            return () => {
                cm.dom.remove();
            };
        }, [cm]);

        // update editor after connecting to dom
        useEffect(() => {
            cm.requestMeasure();
            if (autofocus) {
                cm.focus();
            }
        }, [cm]);

        return (
            // eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions
            <div
                data-qa={qa}
                ref={ref}
                className={className}
                onClick={(event) => {
                    const target = event.target;

                    if (target instanceof Element && target.classList.contains('cm-editor')) {
                        cm.focus();
                    }
                }}
            >
                {children}
            </div>
        );
    };
