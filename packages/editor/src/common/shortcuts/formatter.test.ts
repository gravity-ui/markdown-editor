import {describe, expect, it} from 'vitest';

import {ModKey} from './const';
import {formatter} from './formatter';

describe('shortcut ARIA formatting', () => {
    it('should format the Command modifier as Meta', () => {
        const shortcut = 'aria-command';
        formatter.set(shortcut, [ModKey.Cmd, 'm']);

        expect(formatter.toAriaKey(shortcut)).toBe('Meta+M');
    });
});
