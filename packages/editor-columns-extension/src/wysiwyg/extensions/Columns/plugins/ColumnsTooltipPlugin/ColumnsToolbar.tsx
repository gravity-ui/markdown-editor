import {ArrowsExpandHorizontal, BucketPaint, LayoutColumns3, TrashBin} from '@gravity-ui/icons';
import {Toolbar, type ToolbarData, ToolbarDataType, cn} from '@gravity-ui/markdown-editor';
import type {Node} from '@gravity-ui/markdown-editor/pm/model';
import type {EditorView} from '@gravity-ui/markdown-editor/pm/view';
import {
    type ColumnsBgColor,
    columnsEvenWidths,
    isEvenWidths,
} from '@gravity-ui/markdown-plugin-columns';
import {ClipboardButton} from '@gravity-ui/uikit';

import {ColumnsCountPicker} from '../../../../../components/count';
import {ToolbarPopup} from '../../../../../components/popup';
import {i18n} from '../../../../../i18n';
import {ColumnsPalette} from '../../../../components/palette';
import {
    removeColumns,
    setColumnsBackground,
    setColumnsCount,
    setColumnsWidths,
} from '../../commands';

import './ColumnsToolbar.scss';

const b = cn('columns-toolbar');

const isActive = () => false;
const isEnable = () => true;
const noop = () => {};

const thenHide =
    <T,>(select: (value: T) => void, hide: () => void) =>
    (value: T) => {
        select(value);
        hide();
    };

type ColumnsToolbarProps = {
    view: EditorView;
    node: Node;
    pos: number;
    markup: () => string;
};

export function ColumnsToolbar({view, node, pos, markup}: ColumnsToolbarProps) {
    const widths: number[] = node.children.map((column) => column.attrs.width ?? 1);

    const handleFocus = () => view.focus();
    const handleCount = (count: number) => setColumnsCount(pos, count)(view.state, view.dispatch);
    const handleBgColor = (color: ColumnsBgColor | null) =>
        setColumnsBackground(pos, color)(view.state, view.dispatch);
    const handleDistribute = () =>
        setColumnsWidths(pos, columnsEvenWidths(node.childCount))(view.state, view.dispatch);
    const handleRemove = () => removeColumns(pos)(view.state, view.dispatch);

    const data: ToolbarData<EditorView> = [
        [
            {
                id: 'columns-count',
                type: ToolbarDataType.ButtonPopup,
                icon: {data: LayoutColumns3},
                title: i18n('count'),
                isActive,
                isEnable,
                exec: noop,
                renderPopup: ({anchorElement, hide}) => (
                    <ToolbarPopup anchor={anchorElement} onClose={hide}>
                        <ColumnsCountPicker
                            value={node.childCount}
                            onSelect={thenHide(handleCount, hide)}
                        />
                    </ToolbarPopup>
                ),
            },
            {
                id: 'columns-distribute',
                type: ToolbarDataType.SingleButton,
                icon: {data: ArrowsExpandHorizontal},
                title: i18n('distribute'),
                isActive,
                isEnable: () => !isEvenWidths(widths),
                exec: handleDistribute,
            },
            {
                id: 'columns-bg-color',
                type: ToolbarDataType.ButtonPopup,
                icon: {data: BucketPaint},
                title: i18n('section-bg-color'),
                isActive,
                isEnable,
                exec: noop,
                renderPopup: ({anchorElement, hide}) => (
                    <ToolbarPopup anchor={anchorElement} onClose={hide}>
                        <ColumnsPalette
                            value={node.attrs['bg-color']}
                            onSelect={thenHide(handleBgColor, hide)}
                        />
                    </ToolbarPopup>
                ),
            },
            {
                id: 'columns-copy',
                type: ToolbarDataType.ReactComponent,
                width: 28,
                component: () => <ClipboardButton text={markup} />,
                noRerenderOnUpdate: true,
            },
        ],
        [
            {
                id: 'columns-remove',
                type: ToolbarDataType.SingleButton,
                theme: 'danger',
                icon: {data: TrashBin},
                title: i18n('remove'),
                isActive,
                isEnable,
                exec: handleRemove,
            },
        ],
    ];

    return (
        <div className={b()}>
            <Toolbar editor={view} focus={handleFocus} qa="g-md-toolbar-columns" data={data} />
        </div>
    );
}
