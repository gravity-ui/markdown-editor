import {BucketPaint as ColorPalette} from '@gravity-ui/icons';
import {Icon, sp} from '@gravity-ui/uikit';

import {i18n} from 'src/i18n/yfm-table';

import {CellBgPalette} from '../CellBgPalette';
import {SubmenuItem} from '../TableMenuItems';

export type CellBgMenuItemProps = {
    currentCellBg?: string | null;
    onCellBgChange: (color: string | null) => void;
};

export const CellBgMenuItem: React.FC<CellBgMenuItemProps> = function YfmTableCellBgMenuItem({
    currentCellBg,
    onCellBgChange,
}) {
    return (
        <SubmenuItem
            qa="g-md-yfm-table-action-cell-bg"
            iconStart={<Icon data={ColorPalette} />}
            text={i18n('cells.bg')}
            popupRole="dialog"
        >
            <div className={sp({p: 2})}>
                <CellBgPalette value={currentCellBg} onSelect={onCellBgChange} />
            </div>
        </SubmenuItem>
    );
};
