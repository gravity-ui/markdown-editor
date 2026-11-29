import {TrashBin} from '@gravity-ui/icons';
import {Button, Icon} from '@gravity-ui/uikit';

import {i18n} from '../../../../../i18n';

import {cnBannerImageNodeView} from './BannerImagePlaceholder';

const ICON_SIZE = 16;

type BannerImageRemoveProps = {
    onRemove: () => void;
};

export function BannerImageRemove({onRemove}: BannerImageRemoveProps) {
    return (
        <Button
            className={cnBannerImageNodeView('remove')}
            view="raised"
            size="m"
            aria-label={i18n('image-remove')}
            onClick={onRemove}
        >
            <Icon data={TrashBin} size={ICON_SIZE} />
        </Button>
    );
}
