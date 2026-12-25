import {describe, expect, it} from 'vitest';

import {Logger} from 'src/common/logger';
import {ExtensionsManager} from 'src/wysiwyg/core';
import {SchemaDynamicModifier} from 'src/wysiwyg/core/SchemaDynamicModifier';
import {MarkdownParserDynamicModifier} from 'src/wysiwyg/core/markdown/MarkdownParser';
import {MarkdownSerializerDynamicModifier} from 'src/wysiwyg/core/markdown/MarkdownSerializer';
import {convertDynamicModifiersConfigs} from 'src/wysiwyg/core/utils/dynamicModifiers';
import {FullSpecsPreset} from 'src/wysiwyg/presets/full-specs';

import {MarkupManager} from '../MarkupManager';

import {createDynamicModifiers} from './dynamicModifiers';

const markupManager = new MarkupManager(
    new Logger().nested({env: 'test', module: 'markup-manager'}),
);

const dynamicModifiersConfig = convertDynamicModifiersConfigs(
    createDynamicModifiers(markupManager),
);

const dynamicModifiers = {
    schema: new SchemaDynamicModifier(dynamicModifiersConfig.schema),
    parser: new MarkdownParserDynamicModifier(dynamicModifiersConfig.parser),
    serializer: new MarkdownSerializerDynamicModifier(dynamicModifiersConfig.serializer),
};

const {markupParser: parser, serializer} = ExtensionsManager.process(
    (builder) =>
        builder.use(FullSpecsPreset, {
            color: {},
        }),
    {
        dynamicModifiers,
    },
);

describe('dynamicModifiers', () => {
    it('should correctly process YFM tables in different contexts', () => {
        const initialMarkup = `
## YFM Table
### Simple table
#|
|| **Header1** | **Header2** ||
|| Text        | Text        ||
|#
### Multiline content
#|
|| Text
on two lines |
- Potatoes
- Carrot
- Onion
- Cucumber
||
|#

### Nested tables
#|
|| 1  | Text before other table

#|
|| 5  | 6 ||
|| 7  | 8 ||
|#

Text after other table
||
|| 3 | 4 ||

|#

### Table inside quote
> #|
> || **Header1** | **Header2** ||
> || Text        | Text        ||
> |#

### Table inside tabs

{% list tabs %}

- tab1

  #|
    || **Header1** | **Header2** ||
    || Text        | Text        ||
    |#

- tab2

  #|
    || Text
    on two lines |
    - Potatoes
    - Carrot
    - Onion
    - Cucumber
    ||
    |#


{% endlist %}
`;

        const expectedMarkup = `## YFM Table

### Simple table

#|
|| **Header1** | **Header2** ||
|| Text        | Text        ||
|#

### Multiline content

#|
|| Text
on two lines |
- Potatoes
- Carrot
- Onion
- Cucumber
||
|#

### Nested tables

#|
|| 1  | Text before other table

#|
|| 5  | 6 ||
|| 7  | 8 ||
|#

Text after other table
||
|| 3 | 4 ||

|#

### Table inside quote

>${` `}
> #|
> ||
>${` `}
> **Header1**
>
> |
>${` `}
> **Header2**
>
> ||
> ||
>${` `}
> Text
>
> |
>${` `}
> Text
>
> ||
> |#
>${` `}

### Table inside tabs

{% list tabs %}

- tab1

${`  `}
  #|
  || **Header1** | **Header2** ||
  || Text        | Text        ||
  |#
${`  `}

- tab2

${`  `}
  #|
  || Text
  on two lines |
  - Potatoes
  - Carrot
  - Onion
  - Cucumber
  ||
  |#
${`  `}

{% endlist %}`;

        const doc = parser.parse(initialMarkup);
        const serialized = serializer.serialize(doc);

        expect(serialized).toBe(expectedMarkup);
    });
});
