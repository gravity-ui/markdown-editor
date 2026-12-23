import type {StateCommand} from '@gravity-ui/markdown-editor/cm/state';
import type {ExtensionAuto} from '@gravity-ui/markdown-editor/wysiwyg/core';

import {insertExample} from '../../src/markup/index';
import {Example, type ExampleOptions} from '../../src/wysiwyg/index';
import {ExampleSpecs} from '../../src/wysiwyg/specs';

export function checkContracts() {
    const command: StateCommand = insertExample;
    const extension: ExtensionAuto<ExampleOptions> = Example;
    const specs: ExtensionAuto = ExampleSpecs;
    // @ts-expect-error The command takes a state and a dispatch function.
    insertExample('body');
    return {command, extension, specs};
}
