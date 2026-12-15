import common from '@markdown-editor/linters/eslint';
import {defineConfig, globalIgnores} from 'eslint/config';

export default defineConfig(
    globalIgnores([
        '**/dist',
        '**/build',
        '**/coverage',
        '**/node_modules',
        '**/storybook-static',
        '**/.cache*',
    ]),
    common,
    {
        files: ['./packages/editor-gpt-extension/**/*'],
        languageOptions: {
            parserOptions: {
                project: true,
                tsconfigRootDir: import.meta.dirname,
            },
        },
        settings: {
            'import/internal-regex': '^@gravity-ui/markdown-editor-gpt-extension(?:/|$)',
            'import/resolver': {
                typescript: {
                    alwaysTryTypes: true,
                    project: './packages/editor-gpt-extension/tsconfig.json',
                },
            },
        },
    },

    {
        files: ['**/src/**/*.{ts,tsx}'],
        rules: {
            'react-hooks/exhaustive-deps': ['warn', {additionalHooks: '^useViewerEffect$'}],
        },
    },
    {
        files: ['./packages/**/src/**/*', './examples/**/src/**/*'],
        rules: {
            'new-cap': [
                2,
                {
                    capIsNew: false,
                },
            ],
            '@typescript-eslint/no-namespace': [
                2,
                {
                    allowDeclarations: true,
                },
            ],
        },
    },
    {
        // Types describe parameters and results; TSDoc in docs-gen holds only the summary.
        files: ['./infra/docs-gen/**/*'],
        rules: {
            'jsdoc/require-param': 'off',
            'jsdoc/require-param-type': 'off',
            'jsdoc/require-returns': 'off',
        },
    },
    {
        files: ['./packages/viewer/tests/**/*'],
        settings: {
            // Keep viewer imports in the same group before and after a build.
            'import/internal-regex': '^@gravity-ui/markdown-viewer(?:/|$)',
        },
    },
    {
        files: ['./packages/viewer-yfm-{mermaid,page-constructor}-extension/tests/**/*'],
        settings: {
            'import/internal-regex':
                '^@gravity-ui/markdown-viewer-yfm-(?:mermaid|page-constructor)-extension(?:/|$)',
        },
    },
    {
        files: ['./demo/**/*'],
        languageOptions: {
            parserOptions: {
                project: './demo/tsconfig.json',
            },
        },
        settings: {
            'import/resolver': {
                typescript: {
                    alwaysTryTypes: true,
                    project: './demo/tsconfig.json',
                },
            },
        },
    },
    {
        files: ['./packages/editor/**/*'],
        languageOptions: {
            parserOptions: {
                project: [
                    './packages/editor/tsconfig.json',
                    './packages/editor/tests/types/tsconfig.package.json',
                ],
                tsconfigRootDir: import.meta.dirname,
            },
        },
        settings: {
            'import/resolver': {
                typescript: {
                    alwaysTryTypes: true,
                    project: './packages/editor/tsconfig.json',
                },
            },
        },
    },
    {
        files: ['./packages/editor-yfm-page-constructor-extension/**/*'],
        languageOptions: {
            parserOptions: {
                project: './packages/editor-yfm-page-constructor-extension/tsconfig.json',
                tsconfigRootDir: import.meta.dirname,
            },
        },
        settings: {
            'import/internal-regex':
                '^@gravity-ui/markdown-editor-yfm-page-constructor-extension(?:/|$)',
            'import/resolver': {
                typescript: {
                    alwaysTryTypes: true,
                    project: './packages/editor-yfm-page-constructor-extension/tsconfig.json',
                },
            },
        },
    },
    {
        files: ['./packages/editor-yfm-page-constructor-extension/tests/types/**/*.ts'],
        languageOptions: {
            parserOptions: {project: true},
        },
        settings: {
            'import/resolver': {
                typescript: {
                    project:
                        './packages/editor-yfm-page-constructor-extension/tests/types/tsconfig.json',
                },
            },
        },
    },
    {
        files: ['./packages/editor-banner-extension/**/*'],
        languageOptions: {
            parserOptions: {
                project: './packages/editor-banner-extension/tsconfig.json',
                tsconfigRootDir: import.meta.dirname,
            },
        },
        settings: {
            'import/resolver': {
                typescript: {
                    alwaysTryTypes: true,
                    project: './packages/editor-banner-extension/tsconfig.json',
                },
            },
        },
    },
    {
        files: ['./packages/editor-yfm-mermaid-extension/**/*'],
        languageOptions: {
            parserOptions: {
                project: true,
                tsconfigRootDir: import.meta.dirname,
            },
        },
        settings: {
            'import/internal-regex': '^@gravity-ui/markdown-editor-yfm-mermaid-extension(?:/|$)',
            'import/resolver': {
                typescript: {
                    alwaysTryTypes: true,
                    project: './packages/editor-yfm-mermaid-extension/tsconfig.json',
                },
            },
        },
    },
    {
        files: ['./packages/editor-yfm-quote-link-extension/**/*'],
        languageOptions: {
            parserOptions: {
                project: [
                    './packages/editor-yfm-quote-link-extension/tsconfig.json',
                    './packages/editor-yfm-quote-link-extension/tests/types/tsconfig.package.json',
                ],
                tsconfigRootDir: import.meta.dirname,
            },
        },
        settings: {
            'import/internal-regex': '^@gravity-ui/markdown-editor-yfm-quote-link-extension(?:/|$)',
            'import/resolver': {
                typescript: {
                    alwaysTryTypes: true,
                    project: './packages/editor-yfm-quote-link-extension/tsconfig.json',
                },
            },
        },
    },
    {
        files: ['./packages/editor-yfm-folding-heading-extension/**/*'],
        languageOptions: {
            parserOptions: {
                project: true,
                tsconfigRootDir: import.meta.dirname,
            },
        },
        settings: {
            'import/internal-regex':
                '^@gravity-ui/markdown-editor-yfm-folding-heading-extension(?:/|$)',
            'import/resolver': {
                typescript: {
                    alwaysTryTypes: true,
                    project: './packages/editor-yfm-folding-heading-extension/tsconfig.json',
                },
            },
        },
    },
    {
        files: ['./packages/editor-yfm-latex-extension/**/*'],
        languageOptions: {
            parserOptions: {
                project: true,
                tsconfigRootDir: import.meta.dirname,
            },
        },
        settings: {
            'import/internal-regex': '^@gravity-ui/markdown-editor-yfm-latex-extension(?:/|$)',
            'import/resolver': {
                typescript: {
                    alwaysTryTypes: true,
                    project: './packages/editor-yfm-latex-extension/tsconfig.json',
                },
            },
        },
    },
    {
        files: ['./packages/editor-yfm-html-block-extension/**/*'],
        languageOptions: {
            parserOptions: {
                project: [
                    './packages/editor-yfm-html-block-extension/tsconfig.json',
                    './packages/editor-yfm-html-block-extension/tests/types/tsconfig.package.json',
                ],
                tsconfigRootDir: import.meta.dirname,
            },
        },
        settings: {
            'import/internal-regex': '^@gravity-ui/markdown-editor-yfm-html-block-extension(?:/|$)',
            'import/resolver': {
                typescript: {
                    alwaysTryTypes: true,
                    project: './packages/editor-yfm-html-block-extension/tsconfig.json',
                },
            },
        },
    },
    {
        files: ['./packages/plugin-banner/**/*'],
        languageOptions: {
            parserOptions: {
                project: './packages/plugin-banner/tsconfig.json',
                tsconfigRootDir: import.meta.dirname,
            },
        },
        settings: {
            'import/resolver': {
                typescript: {
                    alwaysTryTypes: true,
                    project: './packages/plugin-banner/tsconfig.json',
                },
            },
        },
    },
);
