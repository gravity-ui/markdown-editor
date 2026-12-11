import {useCallback, useEffect, useRef} from 'react';

import {setRef} from '@gravity-ui/uikit';

import {useElementState} from 'src/common/react-utils/hooks';
import {cn} from 'src/common/utils/classname';
import {normalizeImageDimension} from 'src/common/utils/format-image-dimensions';
import {useNodeEditing} from 'src/wysiwyg/react-utils/hooks/useNodeEditing';
import {useNodeHovered} from 'src/wysiwyg/react-utils/hooks/useNodeHovered';
import {type ResizeDirection, useNodeResizing} from 'src/wysiwyg/react-utils/hooks/useNodeResizing';
import type {ReactNodeViewProps} from 'src/wysiwyg/react-utils/react-node-view';
import {removeNode} from 'src/wysiwyg/utils/remove-node';

import {Resizable} from '../../../../behavior/Resizable/Resizable';
import {ImgSizeAttr} from '../../ImgSizeSpecs';
import {imageRendererKey} from '../../const';

import {ImgSettingsButton} from './ImgSettingsButton';

import './ImgNodeView.scss';

export const cnImgSizeNodeView = cn('img-size-node-view');

export type ImgSizeNodeViewOpts = {
    resolveImageSrc?: (src: string) => string;
};

export const ImageNodeView: React.FC<ReactNodeViewProps<ImgSizeNodeViewOpts>> = ({
    node,
    view,
    getPos,
    updateAttributes,
    extensionOptions,
}) => {
    const imageContainerRef = useRef<HTMLDivElement>(null);
    const imageRef = useRef<HTMLImageElement>(null);
    const [imageElement, setImageElement] = useElementState();

    const alt = node.attrs[ImgSizeAttr.Alt] || '';
    const initialHeight = node.attrs[ImgSizeAttr.Height];
    const initialWidth = node.attrs[ImgSizeAttr.Width];
    const rawSrc = node.attrs[ImgSizeAttr.Src] || '';
    const src = extensionOptions?.resolveImageSrc?.(rawSrc) ?? rawSrc;

    const isNodeHovered = useNodeHovered(imageContainerRef);
    const [edit, setEditing, unsetEdit, toggleEdit] = useNodeEditing({
        nodeRef: imageContainerRef,
        view,
    });

    const handleResize = useCallback(
        ({width, height}: {width?: number; height?: number}) => {
            updateAttributes({
                width: width === undefined ? undefined : String(Math.round(width)),
                height: height === undefined ? undefined : String(Math.round(height)),
            });
        },
        [updateAttributes],
    );

    const {state, startResizing} = useNodeResizing({
        width: initialWidth,
        height: initialHeight,
        ref: imageRef,
        onResize: handleResize,
    });

    const width = cssDimension(state.width);
    const height = cssDimension(state.height);
    const style: React.HTMLAttributes<HTMLImageElement>['style'] = {
        width,
        height,
        transition: 'width 0.15s ease-out, height 0.15s ease-out',
    };

    if (typeof width === 'number' && typeof height === 'number' && width > 0 && height > 0) {
        style.aspectRatio = width / height;
        style.height = 'auto';
    }

    const handleDelete = useCallback(() => {
        const pos = getPos();
        if (pos === undefined) return;
        removeNode({
            node,
            pos,
            tr: view.state.tr,
            dispatch: view.dispatch,
        });
        view.focus();
    }, [getPos, node, view]);

    const handleImgError = useCallback(() => {
        const pos = getPos();

        if (pos === undefined) {
            return;
        }

        const text = view.state.schema.text(`![${alt}](${rawSrc})`);

        view.dispatch(
            view.state.tr
                .replaceWith(pos, pos + node.nodeSize, text)
                .setMeta('image-load-failed', rawSrc),
        );
    }, [alt, rawSrc, getPos, node, view]);

    const createHandleResize =
        (direction: ResizeDirection) => (event: React.MouseEvent<HTMLElement>) => {
            startResizing(event, direction);
        };

    useEffect(() => {
        if (imageRendererKey.getState(view.state)?.linkAdded) {
            setEditing();
        }
    }, [view, setEditing]);

    const refFn = useCallback(
        (elem: HTMLImageElement | null) => {
            setRef(imageRef, elem);
            setImageElement(elem);
        },
        [setImageElement],
    );

    return (
        <div ref={imageContainerRef} data-qa="g-md-image">
            <Resizable
                hover={isNodeHovered}
                resizing={state.resizing}
                onResizeLeft={createHandleResize('left')}
                onResizeRight={createHandleResize('right')}
            >
                <ImgSettingsButton
                    node={node}
                    view={view}
                    getPos={getPos}
                    updateAttributes={updateAttributes}
                    visible={isNodeHovered && !edit && !state.resizing}
                    edit={edit}
                    toggleEdit={toggleEdit}
                    nodeElement={imageElement}
                    onDelete={handleDelete}
                    unsetEdit={unsetEdit}
                />
                <img ref={refFn} src={src} alt={alt} style={style} onError={handleImgError} />
            </Resizable>
        </div>
    );
};

function cssDimension(value: string | number | undefined) {
    const dimension = normalizeImageDimension(value);
    if (!dimension) return undefined;
    return Number.isFinite(Number(dimension)) ? Number(dimension) : dimension;
}
