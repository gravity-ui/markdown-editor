import {dirname, join, relative} from 'node:path';

import {exportedDeclaration} from '../extension-graph.mjs';
import {codeBlock, section} from '../markdown.mjs';
import {sourceDir} from '../packages.mjs';

/** Renders the import of an extension. */
export function importSection(context) {
    const {extension, declaration} = context;
    const module = declaration && extensionModule(context);
    const body = module ? codeBlock([`import {${extension.exportName}} from '${module}';`]) : [];

    return section('### Import', body);
}

/** Finds an entry exporting this declaration, or its deep path when the package supports one. */
function extensionModule({index, extension, declaration}) {
    const {package: descriptor, file, exportName} = extension;
    const src = sourceDir(descriptor);
    const exports = (source) =>
        source && exportedDeclaration(index, source, exportName) === declaration;
    const entry = descriptor.entries.find(({file: entryFile}) =>
        exports(index.files.get(join(src, entryFile))),
    );
    if (entry) return descriptor.name + entry.subpath;
    if (!descriptor.deepSubpath) return null;

    const directoryIndex = index.files.get(join(dirname(file.fileName), 'index.ts'));
    const source = exports(directoryIndex) ? directoryIndex : file;
    const modulePath = relative(src, source.fileName).replace(/\.tsx?$/, '.js');

    return descriptor.name + descriptor.deepSubpath + modulePath;
}
