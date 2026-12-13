import baseConfig from '@gravity-ui/eslint-config';
import a11yConfig from '@gravity-ui/eslint-config/a11y';
import clientConfig from '@gravity-ui/eslint-config/client';
import importOrderConfig from '@gravity-ui/eslint-config/import-order';
import prettierConfig from '@gravity-ui/eslint-config/prettier';
import {defineConfig} from 'eslint/config';
import reactPlugin from 'eslint-plugin-react';

export default defineConfig(
    baseConfig,
    a11yConfig,
    prettierConfig,
    importOrderConfig,
    {
        linterOptions: {
            reportUnusedDisableDirectives: 'error',
        },
    },
    {
        rules: {
            'jsx-a11y/no-autofocus': 'warn',
            'object-shorthand': 'error',
            'no-useless-rename': 'error',
        },
    },
    {
        files: ['**/*.{ts,tsx,mts,cts}'],
        rules: {
            'no-restricted-syntax': [
                'error',
                'WithStatement',
                {
                    selector: 'TSEnumDeclaration',
                    message: 'Use a union type or an object with "as const".',
                },
            ],
            '@typescript-eslint/no-redeclare': 'off',
        },
    },
    {
        files: ['**/*.ts', '**/*.tsx'],
        rules: {
            '@typescript-eslint/no-import-type-side-effects': 'error',

            '@typescript-eslint/array-type': 'error',

            '@typescript-eslint/consistent-type-imports': [
                2,
                {
                    fixStyle: 'inline-type-imports',
                },
            ],

            '@typescript-eslint/no-unused-vars': [
                2,
                {
                    argsIgnorePattern: '^_',
                    varsIgnorePattern: '^_',
                    caughtErrors: 'none',
                },
            ],
        },
    },
    {
        files: ['**/src/**/*'],
        extends: [clientConfig, reactPlugin.configs.flat['jsx-runtime']],
    },
);
