import {useRef, useState} from 'react';

import {Popup, TextInput, type TextInputProps} from '@gravity-ui/uikit';
import type {Mark, Node} from 'prosemirror-model';
import type {EditorView} from 'prosemirror-view';

import Form from 'src/common/forms/base';
import {cn} from 'src/common/utils/classname';
import {normalizeImageDimension} from 'src/common/utils/format-image-dimensions';
import {enterKeyHandler} from 'src/common/utils/handlers';
import {i18n} from 'src/i18n/forms';

import {LinkAttr, linkType} from '../../../../../markdown';
import {ImgSizeAttr} from '../../../../../specs';

import './ImageForm.scss';

const b = cn('image-tooltip-form');

export const ImageForm: React.FC<{
    node: Node;
    anchorElement: HTMLElement | null;
    updateAttributes: (o: object, marks?: Mark[]) => void;
    view: EditorView;
    unsetEdit: () => void;
}> = ({node, updateAttributes, view, unsetEdit, anchorElement}) => {
    const {t} = i18n.useTranslation();
    const {attrs, marks} = node;
    const link = marks.find((m) => m.type.name === linkType(view.state.schema).name);

    const [name, setName] = useState(attrs[ImgSizeAttr.Title] || '');
    const [alt, setAlt] = useState(attrs[ImgSizeAttr.Alt] || '');
    const [width, setWidth] = useState(String(attrs[ImgSizeAttr.Width] ?? ''));
    const [height, setHeight] = useState(String(attrs[ImgSizeAttr.Height] ?? ''));
    const [linkHref, setLinkHref] = useState(link?.attrs.href || '');
    const handleSubmit = () => {
        updateAttributes(
            {
                title: name.trim(),
                alt: alt.trim(),
                width: normalizeImageDimension(width),
                height: normalizeImageDimension(height),
            },
            link
                ? [
                      linkType(view.state.schema).create({
                          ...link.attrs,
                          [LinkAttr.Href]: linkHref,
                      }),
                  ]
                : [],
        );
        unsetEdit();
        view.focus();
    };
    const linkRef = useRef<HTMLInputElement>(null);
    const imageNameRef = useRef<HTMLInputElement>(null);

    const inputEnterKeyHandler: TextInputProps['onKeyDown'] = enterKeyHandler(handleSubmit);

    return (
        <Popup
            open={Boolean(anchorElement)}
            modal
            initialFocus={link ? linkRef : imageNameRef}
            // An outside click sets the cursor. Returning focus can scroll to the selected image.
            returnFocus={false}
            anchorElement={anchorElement}
            placement={['bottom-start', 'top-start', 'bottom-end', 'top-end']}
            onOpenChange={(_open, _event, reason) => {
                if (reason !== 'escape-key') unsetEdit();
            }}
        >
            <Form.Form className={b()}>
                <Form.Layout>
                    {link && (
                        <Form.Row
                            label={t('image_link_href')}
                            help={t('image_link_href_help')}
                            control={
                                <TextInput
                                    controlRef={linkRef}
                                    size="s"
                                    view="normal"
                                    value={linkHref}
                                    onUpdate={setLinkHref}
                                    className={b('input', {type: 'link'})}
                                    onKeyDown={inputEnterKeyHandler}
                                />
                            }
                        />
                    )}
                    <Form.Row
                        label={t('image_name')}
                        control={
                            <TextInput
                                controlRef={imageNameRef}
                                size="s"
                                view="normal"
                                value={name}
                                onUpdate={setName}
                                className={b('input', {type: 'name'})}
                                onKeyDown={inputEnterKeyHandler}
                            />
                        }
                    />
                    <Form.Row
                        label={t('image_alt')}
                        help={t('image_alt_help')}
                        control={
                            <TextInput
                                size="s"
                                view="normal"
                                value={alt}
                                onUpdate={setAlt}
                                className={b('input', {type: 'alt'})}
                                onKeyDown={inputEnterKeyHandler}
                            />
                        }
                    />
                    <Form.Row
                        label={t('common_sizes')}
                        control={
                            <div className={b('size-controls')}>
                                <TextInput
                                    size="s"
                                    view="normal"
                                    value={width}
                                    onUpdate={setWidth}
                                    placeholder={t('image_size_width')}
                                    className={b('input', {type: 'width'})}
                                    onKeyDown={inputEnterKeyHandler}
                                />
                                x
                                <TextInput
                                    size="s"
                                    view="normal"
                                    value={height}
                                    onUpdate={setHeight}
                                    placeholder={t('image_size_height')}
                                    className={b('input', {type: 'height'})}
                                    onKeyDown={inputEnterKeyHandler}
                                />
                            </div>
                        }
                    />
                </Form.Layout>
                <Form.Footer onSubmit={handleSubmit} />
            </Form.Form>
        </Popup>
    );
};
