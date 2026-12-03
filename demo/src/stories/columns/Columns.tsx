import {useCallback} from 'react';

import {
    type MarkdownEditorMode,
    MarkdownEditorView,
    type RenderPreview,
    useMarkdownEditor,
} from '@gravity-ui/markdown-editor';
import {ToolbarName, commonmark} from '@gravity-ui/markdown-editor/toolbars';
import {Columns, toolbarColumnsItem} from '@gravity-ui/markdown-editor-columns-extension';

import {PlaygroundLayout} from '../../components/PlaygroundLayout';
import {SplitModePreviewLazy} from '../../components/SplitModePreviewLazy';
import {block} from '../../utils/cn';

import './Columns.scss';

export const toolbars = {
    items: {
        ...commonmark.items,
        columns: toolbarColumnsItem,
    },
    orders: {
        ...commonmark.orders,
        [ToolbarName.wysiwygMain]: [...commonmark.orders[ToolbarName.wysiwygMain], ['columns']],
        [ToolbarName.markupMain]: [...commonmark.orders[ToolbarName.markupMain], ['columns']],
        [ToolbarName.wysiwygHidden]: [],
        [ToolbarName.markupHidden]: [],
    },
};

const communication =
    'Способы и каналы обмена информацией внутри команды. Обеспечивает прозрачность, снижает риск ошибок, ускоряет решение проблем.';
const values =
    'Основные принципы и убеждения, которые разделяют члены команды. Обеспечивает прозрачность, снижает риск ошибок, ускоряет решение проблем.';
const norms =
    'Формируют основу для принятия решений и поведения, создают чувство единства. Обеспечивает прозрачность, снижает риск ошибок, ускоряет решение проблем.';
const conflicts =
    'Подходы к разрешению разногласий и споров. Позволяет использовать конфликты как источник роста, предотвращает эскалацию';

const column = (text: string, color?: string) =>
    [`:::columns-item${color ? `{bg-color="${color}"}` : ''}`, text, ':::'].join('\n');

const section = (columns: string[], color?: string) =>
    [`:::columns${color ? `{bg-color="${color}"}` : ''}`, ...columns, ':::'].join('\n');

const initialMarkup = [
    '### 1. Колонки без фона',
    'Крайние отступы выходят за край лэйаута, таким образом текст получается в края лэйаута страницы',
    section([
        column(communication),
        column(`${values}\n\n${values}`),
        column(norms),
        column(conflicts),
    ]),
    '### 2. Фон у колонок',
    'Отступы для контролов — у всех колонок внутри лэйаута страницы',
    section([
        column(communication, 'green-medium'),
        column(values, 'green-medium'),
        column(norms, 'green-medium'),
        column(conflicts, 'green-medium'),
    ]),
    '### 3. Фон под всей сеткой и колонки с фоном или без',
    'Добавляем отступ от края всей секции колонок в 8 px, так как появляется общий фон под секцией и у каждой из колонок тоже может быть свой фон',
    section(
        [column(communication, 'green-medium'), column(values), column(norms), column(conflicts)],
        'green-light',
    ),
    section(
        [
            column(communication, 'green-medium'),
            column(values, 'green-medium'),
            column(norms, 'green-medium'),
            column(conflicts, 'green-medium'),
        ],
        'green-light',
    ),
    '### 4. Сетка 12 колонок',
    'Общий фон под секцией колонок: гэп — 8 px, отступ — 8 px, сетка 12 для 2, 3 и 4 колонок',
    section([column(communication, 'green-medium'), column(values)], 'green-light'),
    section([column(communication, 'green-medium'), column(values), column(norms)], 'green-light'),
    section(
        [column(communication, 'green-medium'), column(values), column(norms), column(conflicts)],
        'green-light',
    ),
    '### 5. Сетка 15 колонок',
    'Сетка 15 для 5 колонок',
    section(
        [
            column(communication, 'green-medium'),
            column(values),
            column(norms),
            column(norms),
            column(conflicts),
        ],
        'green-light',
    ),
].join('\n\n');

const b = block('columns-story');

export function ColumnsExample({
    initial = initialMarkup,
    mode = 'wysiwyg',
    width,
    grid = false,
}: {
    initial?: string;
    mode?: MarkdownEditorMode;
    width?: number;
    /** The grid tracks behind each section. */
    grid?: boolean;
}) {
    const renderPreview = useCallback<RenderPreview>(
        ({getValue}) => <SplitModePreviewLazy getValue={getValue} needToSanitizeHtml />,
        [],
    );
    const editor = useMarkdownEditor({
        initial: {markup: initial, mode, toolbarVisible: true},
        wysiwygConfig: {extensions: (builder) => builder.use(Columns)},
        markupConfig: {renderPreview},
    });
    return (
        <PlaygroundLayout
            editor={editor}
            viewWidth={width}
            view={({className}) => (
                <MarkdownEditorView
                    qa="demo-md-editor"
                    className={b({grid}, className)}
                    editor={editor}
                    toolbarsPreset={toolbars}
                    stickyToolbar={false}
                />
            )}
        />
    );
}
