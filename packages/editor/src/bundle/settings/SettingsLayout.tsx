import {useRef} from 'react';

import {useSticky} from 'src/react-utils';

import {cnEditorComponent} from '../editor-classname';
import {stickyCn} from '../sticky';

import {EditorSettings, type EditorSettingsProps} from './EditorSettings';

const b = cnEditorComponent;

/** @internal */
export function SettingsLayout(props: EditorSettingsProps & {stickyToolbar: boolean}) {
    const wrapperRef = useRef<HTMLDivElement>(null);
    const isSticky = useSticky(wrapperRef) && props.toolbarVisibility && props.stickyToolbar;

    if (!props.renderPreviewButton && !props.settingsVisible) return null;

    return (
        <div className={b('settings-wrapper')}>
            <div
                ref={wrapperRef}
                className={stickyCn.settings({
                    withToolbar: props.toolbarVisibility,
                    stickyActive: isSticky,
                })}
            >
                <EditorSettings {...props} />
                <div className={`g-md-search-${props.mode}-anchor`} />
            </div>
        </div>
    );
}
