import assert from 'node:assert/strict';
import {resolve, sep} from 'node:path';
import {test} from 'node:test';

import ts from 'typescript';

const packageDir = resolve(import.meta.dirname, '../..');
const configPath = resolve(packageDir, 'tests/types/tsconfig.package.json');
const {config, error} = ts.readConfigFile(configPath, ts.sys.readFile);
assert.ifError(error);
const {
    fileNames: contracts,
    options,
    errors,
} = ts.parseJsonConfigFileContent(
    config,
    ts.sys,
    resolve(packageDir, 'tests/types'),
    undefined,
    configPath,
);
assert.deepEqual(errors, []);

for (const [format, extension] of [
    ['esm', 'mts'],
    ['cjs', 'cts'],
]) {
    test(`should type-check the published ${format} entries with NodeNext`, () => {
        // Run every consumer contract in both Node module formats.
        const entries = new Map(
            contracts.map((file) => [file.replace(/\.ts$/, '.' + extension), file]),
        );
        const host = ts.createCompilerHost(options);
        const readFile = host.readFile;
        host.readFile = (file) => readFile(entries.get(file) ?? file);
        const program = ts.createProgram([...entries.keys()], options, host);
        const buildDir = resolve(packageDir, 'build', format);
        assert.ok(program.getSourceFile(resolve(buildDir, 'wysiwyg/specs.d.ts')));

        const diagnostics = [...program.getOptionsDiagnostics()];
        for (const file of program.getSourceFiles()) {
            if (entries.has(file.fileName) || file.fileName.startsWith(buildDir + sep)) {
                diagnostics.push(
                    ...program.getSyntacticDiagnostics(file),
                    ...program.getSemanticDiagnostics(file),
                );
            }
        }
        assert.equal(diagnostics.length, 0, ts.formatDiagnostics(diagnostics, host));
    });
}
