import {readFileSync} from 'node:fs';
import {join} from 'node:path';

import ts from 'typescript';

import {sourceDir} from './packages.mjs';

const TEST_FILE = /\.(test|spec)\.tsx?$/;

/** Reads the `tsconfig.json` of the package that declares one, with its `extends` chain. */
function readConfig(packages) {
    const descriptor = packages.find(({tsconfig}) => tsconfig);
    return ts.getParsedCommandLineOfConfigFile(
        join(descriptor.dir, descriptor.tsconfig),
        {},
        {
            ...ts.sys,
            onUnRecoverableConfigFileDiagnostic(diagnostic) {
                throw new Error(ts.flattenDiagnosticMessageText(diagnostic.messageText, '\n'));
            },
        },
    );
}

/** Points package names to their sources: package builds are absent before the docs build. */
function packagePaths(packages) {
    const paths = {};
    for (const descriptor of packages) {
        const manifest = JSON.parse(readFileSync(join(descriptor.dir, 'package.json'), 'utf8'));
        for (const [subpath, conditions] of Object.entries(manifest.exports)) {
            const target = conditions.import?.default;
            if (!target?.startsWith('./build/esm/')) continue;
            const specifier = descriptor.name + subpath.slice(1);
            paths[specifier] = [join(sourceDir(descriptor), target.slice('./build/esm/'.length))];
        }
    }
    return paths;
}

/** Creates one program for the sources of all packages. */
export function createExtensionProgram(packages) {
    const config = readConfig(packages);
    const otherFiles = packages
        .filter(({tsconfig}) => !tsconfig)
        .flatMap((descriptor) => ts.sys.readDirectory(sourceDir(descriptor), ['.ts', '.tsx']));

    return ts.createProgram({
        rootNames: [...config.fileNames, ...otherFiles].filter((file) => !TEST_FILE.test(file)),
        options: {
            ...config.options,
            noEmit: true,
            paths: {...config.options.paths, ...packagePaths(packages)},
        },
    });
}

/** Selects the package sources of the program: no declaration files and no tests. */
export function projectSourceFiles(program, packages) {
    const dirs = packages.map((descriptor) => sourceDir(descriptor) + '/');

    return program
        .getSourceFiles()
        .filter(
            (file) =>
                !file.isDeclarationFile &&
                dirs.some((dir) => file.fileName.startsWith(dir)) &&
                !TEST_FILE.test(file.fileName),
        );
}
