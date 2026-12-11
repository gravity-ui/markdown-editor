import {type KeyboardEvent, useState} from 'react';

import {Picture, TrashBin} from '@gravity-ui/icons';
import {cn} from '@gravity-ui/markdown-editor/common/utils';
import type {LinkParser} from '@gravity-ui/markdown-plugin-banner';
import {Button, Icon, Popup} from '@gravity-ui/uikit';

import {i18n} from 'src/i18n';
import {type BannerUploadLimits, ImageSource} from 'src/wysiwyg/components/settings';
import type {NodeWindow} from 'src/wysiwyg/plugins/NodeWindowPlugin';
import {closeOnTabOut, closeUnlessAnchor} from 'src/wysiwyg/utils/popup';

const b = cn('banner-image-nodeview');

const PLACEHOLDER_ICON_SIZE = 118;
const REMOVE_ICON_SIZE = 16;

type BannerImageControlsProps = {
    image: string | null;
    popup: NodeWindow | undefined;
    limits: BannerUploadLimits;
    parser: LinkParser;
    upload?: (file: File, signal: AbortSignal) => Promise<boolean>;
    onOpen: () => void;
    onClose: (reason?: string) => void;
    onLink: (address: string) => void;
    onRemove: () => void;
};

export function BannerImageControls({
    image,
    popup,
    limits,
    parser,
    upload,
    onOpen,
    onClose,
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

    const handleKeyDown = (event: KeyboardEvent<HTMLElement>) => closeOnTabOut(event, onClose);

    return (
        <>
            <button
                ref={setPlaceholder}
                type="button"
                className={b('placeholder')}
                aria-label={i18n('image-add')}
                aria-haspopup="dialog"
                aria-expanded={Boolean(popup)}
                onClick={onOpen}
            >
                <Icon
                    className={b('placeholder-icon')}
                    data={Picture}
                    size={PLACEHOLDER_ICON_SIZE}
                />
            </button>
            {popup && placeholder && (
                <Popup
                    open
                    returnFocus={false}
                    anchorElement={placeholder}
                    placement={['bottom', 'top']}
                    // Floating UI moves the focus when the value changes from -1.
                    initialFocus={popup.focus ? 0 : -1}
                    onOpenChange={closeUnlessAnchor(placeholder, onClose)}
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
                            onClose={onClose}
                        >
                            {(file) => file}
                        </ImageSource>
                    </dialog>
                </Popup>
            )}
        </>
    );
}
