import assert from 'node:assert/strict';
import {resolve, sep} from 'node:path';
import {test} from 'node:test';

import ts from 'typescript';

const packageDir = resolve(import.meta.dirname, '../..');
const configPath = resolve(packageDir, 'tests/types/tsconfig.package.json');
const config = ts.getParsedCommandLineOfConfigFile(
    configPath,
    {},
    {
        ...ts.sys,
        onUnRecoverableConfigFileDiagnostic: (error) =>
            assert.fail(ts.flattenDiagnosticMessageText(error.messageText, '\n')),
    },
);
assert.deepEqual(config.errors, []);

for (const [format, extension] of [
    ['esm', 'mts'],
    ['cjs', 'cts'],
]) {
    test(`should type-check the published ${format} entries with NodeNext`, () => {
        // Run every consumer contract in both Node module formats.
        const entries = new Map(
            config.fileNames.map((file) => [file.replace(/\.ts$/, '.' + extension), file]),
        );
        const host = ts.createCompilerHost(config.options);
        const readFile = host.readFile;
        host.readFile = (file) => readFile(entries.get(file) ?? file);
        const program = ts.createProgram([...entries.keys()], config.options, host);
        const buildDir = resolve(packageDir, 'build', format);
        for (const entry of [
            'index.d.ts',
            'markup/index.d.ts',
            'wysiwyg/index.d.ts',
            'wysiwyg/specs.d.ts',
            'wysiwyg/utils.d.ts',
            'toolbar/items.d.ts',
        ]) {
            assert.ok(program.getSourceFile(resolve(buildDir, entry)), entry);
        }

        const otherBuildDir = resolve(packageDir, 'build', format === 'esm' ? 'cjs' : 'esm');
        const diagnostics = [...program.getOptionsDiagnostics()];
        for (const file of program.getSourceFiles()) {
            assert.ok(!file.fileName.startsWith(otherBuildDir + sep), file.fileName);
            const published = file.fileName.startsWith(buildDir + sep);
            if (!published && !entries.has(file.fileName)) continue;

            if (published) {
                // A workspace may hoist this package even when the consumer has no direct dependency.
                for (const ref of ts.preProcessFile(file.text).importedFiles) {
                    assert.notEqual(ref.fileName, '@codemirror/state', file.fileName);
                }
            }
            diagnostics.push(
                ...program.getSyntacticDiagnostics(file),
                ...program.getSemanticDiagnostics(file),
            );
        }
        assert.equal(diagnostics.length, 0, ts.formatDiagnostics(diagnostics, host));
    });
}
