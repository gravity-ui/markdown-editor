import type {StateCommand} from '@gravity-ui/markdown-editor/cm/state';
import type {ExtensionAuto} from '@gravity-ui/markdown-editor/core';

import {insertExample} from '../../src/markup/markup';
import {ExampleSpecs} from '../../src/wysiwyg/specs';
import {Example, type ExampleOptions} from '../../src/wysiwyg/wysiwyg';

export function checkContracts() {
    const command: StateCommand = insertExample;
    const extension: ExtensionAuto<ExampleOptions> = Example;
    const specs: ExtensionAuto = ExampleSpecs;
    // @ts-expect-error Команда принимает состояние и функцию отправки транзакции.
    insertExample('body');
    return {command, extension, specs};
}
