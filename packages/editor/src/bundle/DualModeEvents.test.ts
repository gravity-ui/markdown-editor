import {describe, expect, it, vi} from 'vitest';

import {Logger2} from 'src/logger';

import {DualModeEvents} from './DualModeEvents';

describe('DualModeEvents', () => {
    it('should keep the toolbar source when an owner listener changes the payload', () => {
        const events = new DualModeEvents(new Logger2());
        const markup = vi.fn();
        const wysiwyg = vi.fn();
        events.markup.events.on('toolbar-action', markup);
        events.wysiwyg.events.on('toolbar-action', wysiwyg);
        events.on('toolbar-action', (action) => {
            Object.assign(action, {editorMode: 'wysiwyg'});
        });

        events.emit('toolbar-action', {editorMode: 'markup', id: 'copy'});

        expect(markup).toHaveBeenCalledExactlyOnceWith({editorMode: 'markup', id: 'copy'});
        expect(wysiwyg).not.toHaveBeenCalled();
    });

    it('should report the original toolbar visibility to both modes', () => {
        const events = new DualModeEvents(new Logger2());
        const markup = vi.fn();
        events.wysiwyg.events.on('change-toolbar-visibility', (state) => {
            Object.assign(state, {visible: true});
        });
        events.markup.events.on('change-toolbar-visibility', markup);

        events.emit('change-toolbar-visibility', {visible: false});

        expect(markup).toHaveBeenCalledExactlyOnceWith({visible: false});
    });
});
