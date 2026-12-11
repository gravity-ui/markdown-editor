import assert from 'node:assert/strict';
import {dirname, resolve, sep} from 'node:path';
import {test} from 'node:test';
import {fileURLToPath} from 'node:url';

import ts from 'typescript';

const packageDir = fileURLToPath(new URL('../..', import.meta.url));
const configPath = resolve(packageDir, 'tests/types/tsconfig.package.json');

for (const [format, compilerOptions] of [
    ['esm', {module: ts.ModuleKind.ESNext, moduleResolution: ts.ModuleResolutionKind.Bundler}],
    ['cjs', {module: ts.ModuleKind.Node16, moduleResolution: ts.ModuleResolutionKind.Node16}],
]) {
    test(`should expose the published ${format} types to consumers`, () => {
        const {config} = ts.readConfigFile(configPath, ts.sys.readFile);
        const {fileNames, options, errors} = ts.parseJsonConfigFileContent(
            config,
            ts.sys,
            dirname(configPath),
            compilerOptions,
            configPath,
        );
        const host = ts.createCompilerHost(options);
        const program = ts.createProgram(fileNames, options, host);
        const buildDir = resolve(packageDir, 'build', format);
        assert.ok(program.getSourceFile(resolve(buildDir, 'index.d.ts')));

        const diagnostics = [...errors, ...program.getOptionsDiagnostics()];
        for (const file of program.getSourceFiles()) {
            const published = resolve(file.fileName).startsWith(buildDir + sep);
            if (!published && !fileNames.includes(file.fileName)) continue;

            if (published) {
                // A workspace may hoist this package even when the consumer has no direct dependency.
                for (const ref of ts.preProcessFile(file.text).importedFiles) {
                    assert.notEqual(ref.fileName, 'prosemirror-model', file.fileName);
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
