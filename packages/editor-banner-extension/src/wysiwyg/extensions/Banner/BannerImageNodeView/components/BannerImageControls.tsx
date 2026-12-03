import {type KeyboardEvent, useState} from 'react';

import {Picture, TrashBin} from '@gravity-ui/icons';
import {cn} from '@gravity-ui/markdown-editor';
import type {LinkParser} from '@gravity-ui/markdown-plugin-banner';
import {Button, Icon, Popup} from '@gravity-ui/uikit';

import {i18n} from 'src/i18n';
import {type BannerUploadLimits, ImageSource} from 'src/wysiwyg/components/settings';
import {closeOnTabOut, closeUnlessAnchor} from 'src/wysiwyg/utils/popup';

const b = cn('banner-image-nodeview');

const PLACEHOLDER_ICON_SIZE = 118;
const REMOVE_ICON_SIZE = 16;

type BannerImageControlsProps = {
    image: string | null;
    popupOpen: boolean;
    limits: BannerUploadLimits;
    parser: LinkParser;
    upload?: (file: File, signal: AbortSignal) => Promise<boolean>;
    onPopupOpenChange: (open: boolean) => void;
    onLink: (address: string) => void;
    onRemove: () => void;
};

export function BannerImageControls({
    image,
    popupOpen,
    limits,
    parser,
    upload,
    onPopupOpenChange,
    onLink,
    onRemove,
}: BannerImageControlsProps) {
    const [placeholder, setPlaceholder] = useState<HTMLButtonElement | null>(null);

    if (image) {
        return (
            <Button
                className={b('remove')}
                view="raised"
                size="m"
                aria-label={i18n('image-remove')}
                onClick={onRemove}
            >
                <Icon data={TrashBin} size={REMOVE_ICON_SIZE} />
            </Button>
        );
    }

    const open = () => onPopupOpenChange(true);
    const close = (reason?: string) => {
        onPopupOpenChange(false);
        if (reason !== 'outside-press') placeholder?.focus();
    };
    const handleKeyDown = (event: KeyboardEvent<HTMLElement>) => closeOnTabOut(event, close);

    return (
        <>
            <button
                ref={setPlaceholder}
                type="button"
                className={b('placeholder')}
                aria-label={i18n('image-add')}
                aria-haspopup="dialog"
                aria-expanded={popupOpen}
                onClick={open}
            >
                <Icon data={Picture} size={PLACEHOLDER_ICON_SIZE} />
            </button>
            {popupOpen && placeholder && (
                <Popup
                    open
                    anchorElement={placeholder}
                    placement={['bottom', 'top']}
                    onOpenChange={closeUnlessAnchor(placeholder, close)}
                >
                    <dialog
                        open
                        className={b('popup')}
                        aria-label={i18n('image')}
                        data-qa="banner-image"
                        onKeyDown={handleKeyDown}
                    >
                        <ImageSource
                            image={null}
                            limits={limits}
                            parser={parser}
                            upload={upload}
                            onLink={onLink}
                            onClose={close}
                        >
                            {(file) => file}
                        </ImageSource>
                    </dialog>
                </Popup>
            )}
        </>
    );
}
