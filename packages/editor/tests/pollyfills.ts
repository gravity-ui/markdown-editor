import {Blob} from 'node:buffer';
import {ReadableStream} from 'node:stream/web';
import {TextDecoder, TextEncoder} from 'node:util';

import {vi} from 'vitest';

Object.assign(global, {Blob, ReadableStream, TextDecoder, TextEncoder});

// fix from https://github.com/jsdom/jsdom/issues/3002
Range.prototype.getBoundingClientRect = () => new DOMRect();
Range.prototype.getClientRects = () => ({
    length: 0,
    item: () => null,
    [Symbol.iterator]: vi.fn(),
});
