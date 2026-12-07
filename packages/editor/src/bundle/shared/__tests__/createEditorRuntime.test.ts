import {expect, it, vi} from 'vitest';

import {Logger2} from 'src/logger';

import {createEditorRuntime} from '../createEditorRuntime';

it('should log listener errors and notify the next subscriber', () => {
    const logger = new Logger2();
    const onError = vi.fn();
    logger.on('error', onError);
    const {events} = createEditorRuntime({logger});
    const error = new Error('subscriber failed');
    const onChange = vi.fn();
    events.on('change', () => {
        throw error;
    });
    events.on('change', onChange);

    events.emit('change', null);

    expect(onError).toHaveBeenCalledExactlyOnceWith({error});
    expect(onChange).toHaveBeenCalledExactlyOnceWith(null);
});
