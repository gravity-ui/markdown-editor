import {Gear, TrashBin} from '@gravity-ui/icons';
import {
    type FileUploadHandler,
    Toolbar,
    type ToolbarData,
    ToolbarDataType,
    cn,
} from '@gravity-ui/markdown-editor';
import type {Node} from '@gravity-ui/markdown-editor/pm/model.js';
import type {Command} from '@gravity-ui/markdown-editor/pm/state.js';
import type {EditorView} from '@gravity-ui/markdown-editor/pm/view.js';
import {
    type LinkParser,
    bannerBackground,
    bannerDimensions,
    bannerLayout,
} from '@gravity-ui/markdown-plugin-banner';
import {ClipboardButton} from '@gravity-ui/uikit';

import {i18n} from '../../../../../i18n';
import {imageUploader} from '../../../../components/settings';
import {uploadNodeFile} from '../../../../plugins/NodeUploadPlugin';
import {buttonNodeType} from '../../../Button/ButtonSpecs';
import {
    bannerBackgroundSources,
    removeBanner,
    setBannerBackground,
    setBannerDimension,
    setBannerLayout,
    toggleBannerButton,
    toggleBannerPart,
} from '../../commands';
import type {BannerOptions} from '../../index';
import {bannerParts} from '../../parts';

import type {BackgroundControls} from './Settings/BackgroundField';
import {BannerSettings} from './Settings/BannerSettings';
import type {LayoutControls, PartsControls} from './Settings/SettingsFields';
import {bannerSessionOf} from './utils';

import './BannerToolbar.scss';

const b = cn('banner-toolbar');

/** The open toolbar of each editor, for the keymap to move focus into it. */
export const bannerToolbars = new WeakMap<EditorView, HTMLElement>();

const isActive = () => false;
const isEnable = () => true;

export type BannerToolbarOptions = BannerOptions & {fileUploadHandler?: FileUploadHandler};

type BannerToolbarProps = BannerToolbarOptions & {
    view: EditorView;
    node: Node;
    pos: number;
    block: HTMLElement | null;
    markup: () => string;
    parser: LinkParser;
};

export function BannerToolbar({
    view,
    node,
    pos,
    block,
    markup,
    parser,
    fileUploadHandler,
    imageTypes,
    maxImageSize,
}: BannerToolbarProps) {
    const run = (command: Command) => command(view.state, view.dispatch, view);
    const uploadImage = fileUploadHandler && imageUploader(fileUploadHandler, parser);
    const session = bannerSessionOf(block);
    const handlePartChange: PartsControls['onPartChange'] = (part, enabled) =>
        run(toggleBannerPart(pos, part, enabled, session));
    const handleButtonChange: PartsControls['onButtonChange'] = (index, enabled) =>
        run(toggleBannerButton(pos, index, enabled, session));
    const parts: PartsControls = {
        value: bannerParts(node, session.buttons),
        onPartChange: handlePartChange,
        onButtonChange: buttonNodeType(view.state.schema) ? handleButtonChange : undefined,
    };
    const layout: LayoutControls = {
        value: bannerLayout(node.attrs),
        onChange: (name, value) => run(setBannerLayout(pos, name, value)),
    };
    const background: BackgroundControls = {
        value: bannerBackground(node.attrs),
        parser,
        imageTypes,
        maxImageSize,
        onChange: (value) => setBannerBackground(pos, value)(view.state, view.dispatch),
        upload:
            uploadImage &&
            ((file, signal) =>
                uploadNodeFile(
                    view,
                    pos,
                    file,
                    uploadImage,
                    (current, image) => setBannerBackground(current, {'bg-image': image}),
                    {attrs: bannerBackgroundSources, signal},
                )),
    };
    const data: ToolbarData<EditorView> = [
        [
            {
                id: 'banner-settings',
                type: ToolbarDataType.ButtonPopup,
                icon: {data: Gear},
                title: i18n('settings'),
                isActive,
                isEnable,
                exec: () => {},
                renderPopup: ({anchorElement, hide}) => (
                    <BannerSettings
                        block={block}
                        button={anchorElement}
                        dimensions={bannerDimensions(node.attrs)}
                        onChange={(name, value) =>
                            setBannerDimension(pos, name, value)(view.state, view.dispatch)
                        }
                        parts={parts}
                        layout={layout}
                        background={background}
                        onClose={hide}
                    />
                ),
            },
            {
                id: 'banner-copy',
                type: ToolbarDataType.ReactComponent,
                width: 28,
                component: () => <ClipboardButton text={markup} />,
                noRerenderOnUpdate: true,
            },
        ],
        [
            {
                id: 'banner-remove',
                type: ToolbarDataType.SingleButton,
                theme: 'danger',
                icon: {data: TrashBin},
                title: i18n('remove'),
                isActive,
                isEnable,
                exec: (editor) => removeBanner(pos)(editor.state, editor.dispatch),
            },
        ],
    ];

    return (
        <div
            className={b()}
            ref={(element) => {
                if (element) bannerToolbars.set(view, element);
                else bannerToolbars.delete(view);
            }}
        >
            <Toolbar
                editor={view}
                focus={() => view.focus()}
                qa="g-md-toolbar-banner"
                data={data}
            />
        </div>
    );
}
