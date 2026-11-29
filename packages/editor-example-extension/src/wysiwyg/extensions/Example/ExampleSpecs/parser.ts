import type {ParserToken} from '@gravity-ui/markdown-editor/core';

import {exampleNodeName} from './const';

export const exampleParser: ParserToken = {name: exampleNodeName, type: 'block'};
