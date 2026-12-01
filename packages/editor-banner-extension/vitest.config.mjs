import {fileURLToPath} from 'node:url';

import common from '@markdown-editor/vitest-config';
import {defineConfig, mergeConfig} from 'vitest/config';

export default mergeConfig(
    common,
    defineConfig({
        resolve: {
            alias: {
                src: fileURLToPath(new URL('./src', import.meta.url)),
            },
        },
    }),
);
