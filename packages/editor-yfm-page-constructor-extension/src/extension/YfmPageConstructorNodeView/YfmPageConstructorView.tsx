import {Suspense, lazy, useCallback, useEffect, useMemo, useState} from 'react';

import {Ellipsis as DotsIcon} from '@gravity-ui/icons';
import {TextAreaFixed as TextArea} from '@gravity-ui/markdown-editor/_/common/forms/TextInput.js';
import {
    useAutoSave,
    useBooleanState,
    useElementState,
} from '@gravity-ui/markdown-editor/common/react-utils';
import {cn} from '@gravity-ui/markdown-editor/common/utils';
import type {Node} from '@gravity-ui/markdown-editor/pm/model';
import type {EditorView} from '@gravity-ui/markdown-editor/pm/view';
import {SharedStateKey} from '@gravity-ui/markdown-editor/wysiwyg/extensions';
import {useSharedEditingState} from '@gravity-ui/markdown-editor/wysiwyg/react-utils';
import {Button, Flex, Icon, Loader, Popup, type PopupPlacement} from '@gravity-ui/uikit';
// TODO: migrate to Menu from '@gravity-ui/uikit'
import {Menu} from '@gravity-ui/uikit/legacy';

import {i18n} from '../../i18n';
import {YfmPageConstructorConsts} from '../YfmPageConstructorSpecs/const';
import type {YfmPageConstructorExtensionOptions} from '../index';
import type {YfmPageConstructorEntitySharedState} from '../types';

import type {TransformerOptions} from './YfmPageConstructorPreview';

import './YfmPageConstructor.scss';

export {type TransformerOptions};
export const STOP_EVENT_CLASSNAME = 'prosemirror-stop-event';

const b = cn('yfm-page-constructor');

const popupPlacement: PopupPlacement = ['bottom-end'];

const YfmPageConstructorPreviewLazy: React.LazyExoticComponent<
    React.FC<{text: string; transformerOptions: TransformerOptions}>
> = lazy(() =>
    // @ts-ignore error TS2835: Relative import paths need explicit file extensions in ECMAScript (cjs build)
    import('./YfmPageConstructorPreview').then((m) => ({default: m.YfmPageConstructorPreview})),
);

const YfmPageConstructorPreview: React.FC<{
    text: string;
    transformerOptions: TransformerOptions;
    className?: string;
}> = (props) => (
    <Suspense fallback={<Loader size="m" />}>
        <YfmPageConstructorPreviewLazy {...props} />
    </Suspense>
);

const PageConstructorEditMode: React.FC<{
    initialText: string;
    onSave: (v: string) => void;
    onCancel: () => void;
    autoSave: YfmPageConstructorExtensionOptions['autoSave'];
    transformerOptions: TransformerOptions;
}> = ({initialText, onSave, onCancel, autoSave, transformerOptions}) => {
    const {value, handleChange, handleManualSave, isSaveDisabled, isAutoSaveEnabled} = useAutoSave({
        initialValue: initialText || '',
        onSave,
        onClose: onCancel,
        autoSave,
    });

    return (
        <div className={`${b({edit: true})} ${STOP_EVENT_CLASSNAME}`}>
            <YfmPageConstructorPreview
                text={value}
                transformerOptions={transformerOptions}
                className={b('constructor')}
            />
            <div className={b('editor')} style={{whiteSpace: 'nowrap', caretColor: 'auto'}}>
                <TextArea
                    controlProps={{className: STOP_EVENT_CLASSNAME}}
                    value={value}
                    onUpdate={handleChange}
                    autoFocus
                />
                <Flex
                    justifyContent="flex-end"
                    marginBlockStart="spacing-2"
                    className={b('controls')}
                >
                    <Button onClick={onCancel} view="flat">
                        <span className={STOP_EVENT_CLASSNAME}>
                            {isAutoSaveEnabled ? i18n('close') : i18n('cancel')}
                        </span>
                    </Button>
                    {!isAutoSaveEnabled && (
                        <Button onClick={handleManualSave} view="action" disabled={isSaveDisabled}>
                            <span className={STOP_EVENT_CLASSNAME}>{i18n('save')}</span>
                        </Button>
                    )}
                </Flex>
            </div>
        </div>
    );
};

export const YfmPageConstructorView: React.FC<{
    view: EditorView;
    node: Node;
    onChange: (content: string) => void;
    onRemove: () => void;
    canEdit: boolean;
    autoSave: YfmPageConstructorExtensionOptions['autoSave'];
    transformerOptions: TransformerOptions;
}> = ({view, node, onChange, onRemove, canEdit, autoSave, transformerOptions}) => {
    const entityId: string = node.attrs[YfmPageConstructorConsts.NodeAttrs.EntityId];

    const entityKey = useMemo(
        () => SharedStateKey.define<YfmPageConstructorEntitySharedState>({name: entityId}),
        [entityId],
    );

    const [editing, setEditing, unsetEditing] = useSharedEditingState(view, entityKey);
    const [anchorElement, setAnchorElement] = useElementState();
    const [menuOpen, , closeMenu, toggleMenuOpen] = useBooleanState(false);

    const [content, setContent] = useState(
        () => node.attrs[YfmPageConstructorConsts.NodeAttrs.content] || '',
    );

    // Sync local state from node.attrs on external updates (undo, collab) when not editing
    useEffect(() => {
        if (!editing) {
            setContent(node.attrs[YfmPageConstructorConsts.NodeAttrs.content] || '');
        }
    }, [node, editing]);

    const handleChange = useCallback(
        (newContent: string) => {
            setContent(newContent);
            onChange(newContent);
        },
        [onChange],
    );

    if (editing) {
        return (
            <PageConstructorEditMode
                initialText={content}
                onCancel={unsetEditing}
                onSave={handleChange}
                autoSave={autoSave}
                transformerOptions={transformerOptions}
            />
        );
    }

    return (
        <div
            className={`${b()} ${STOP_EVENT_CLASSNAME}`}
            onDoubleClick={canEdit ? setEditing : undefined}
        >
            <YfmPageConstructorPreview
                text={content}
                transformerOptions={transformerOptions}
                className={b('constructor')}
            />
            {canEdit && (
                <div className={b('menu')}>
                    <Button
                        size="s"
                        onClick={toggleMenuOpen}
                        ref={setAnchorElement}
                        className={`${STOP_EVENT_CLASSNAME}`}
                        onDoubleClick={(e) => e.stopPropagation()}
                    >
                        <Icon data={DotsIcon} className={STOP_EVENT_CLASSNAME} />
                    </Button>
                    <Popup
                        open={menuOpen}
                        onOpenChange={(open) => {
                            if (!open) closeMenu();
                        }}
                        placement={popupPlacement}
                        anchorElement={anchorElement}
                    >
                        <Menu>
                            <Menu.Item
                                onClick={() => {
                                    closeMenu();
                                    setEditing();
                                }}
                            >
                                {i18n('edit')}
                            </Menu.Item>
                            <Menu.Item
                                onClick={() => {
                                    closeMenu();
                                    onRemove();
                                }}
                            >
                                {i18n('remove')}
                            </Menu.Item>
                        </Menu>
                    </Popup>
                </div>
            )}
        </div>
    );
};
