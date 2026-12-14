import {type CSSProperties, useRef} from 'react';

import {
    type BannerDimensions,
    bannerHeights,
    bannerWidths,
} from '@gravity-ui/markdown-plugin-banner';

import {i18n} from '../../../../../../i18n';
import {SettingsDialog, cnBannerSettings} from '../../../../../components/settings';

import type {BackgroundControls} from './BackgroundField';
import {DimensionSelect} from './DimensionSelect';
import {type LayoutControls, type PartsControls, SettingsFields} from './SettingsFields';

import './BannerSettings.scss';

const PANEL_STYLES: CSSProperties = {
    top: 'calc(var(--g-md-banner-settings-top-offset, 0px) + 8px)',
    right: 8,
    left: 'auto',
    maxWidth: 'calc(100% - 16px)',
    transform: 'none',
};

type BannerSettingsProps = {
    /** Receives focus when the panel closes. */
    button: HTMLElement | null;
    dimensions: BannerDimensions;
    onChange: <K extends keyof BannerDimensions>(name: K, value: BannerDimensions[K]) => void;
    layout: LayoutControls;
    parts: PartsControls;
    background: BackgroundControls;
    onClose: () => void;
};

export function BannerSettings({
    button,
    dimensions,
    onChange,
    layout,
    parts,
    background,
    onClose,
}: BannerSettingsProps) {
    const heightRef = useRef<HTMLButtonElement>(null);
    return (
        <SettingsDialog
            title={i18n('title')}
            className={cnBannerSettings()}
            qa="banner-settings"
            closeSize="l"
            closeAnchor={button}
            onClose={onClose}
            anchorElement={button}
            strategy="fixed"
            floatingMiddlewares={[]}
            floatingStyles={PANEL_STYLES}
            initialFocus={heightRef}
            returnFocus={{current: button}}
        >
            <DimensionSelect
                controlRef={heightRef}
                label={i18n('height')}
                value={dimensions.height}
                values={bannerHeights}
                format={(value) => value.toUpperCase()}
                onUpdate={(value) => onChange('height', value)}
            />
            <DimensionSelect
                label={i18n('width')}
                value={dimensions.width}
                values={bannerWidths}
                format={(value) => (value === 'full' ? i18n('full-width') : value.toUpperCase())}
                onUpdate={(value) => onChange('width', value)}
            />
            <SettingsFields parts={parts} layout={layout} background={background} />
        </SettingsDialog>
    );
}
