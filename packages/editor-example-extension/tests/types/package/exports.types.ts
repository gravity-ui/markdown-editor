import {expectTypeOf} from 'vitest';

import type * as RootSource from '../../../src/example';
import type * as MarkupSource from '../../../src/markup/markup';
import type * as SpecsSource from '../../../src/wysiwyg/specs';
import type * as WysiwygSource from '../../../src/wysiwyg/wysiwyg';

import type * as ESModules from './import.types';
import type * as CommonJS from './require.types';

expectTypeOf<typeof ESModules.Root>().toEqualTypeOf<typeof RootSource>();
expectTypeOf<typeof CommonJS.Root>().toEqualTypeOf<typeof RootSource>();

expectTypeOf<typeof ESModules.Markup>().toEqualTypeOf<typeof MarkupSource>();
expectTypeOf<typeof CommonJS.Markup>().toEqualTypeOf<typeof MarkupSource>();

expectTypeOf<typeof ESModules.Wysiwyg>().toEqualTypeOf<typeof WysiwygSource>();
expectTypeOf<typeof CommonJS.Wysiwyg>().toEqualTypeOf<typeof WysiwygSource>();

expectTypeOf<typeof ESModules.Specs>().toEqualTypeOf<typeof SpecsSource>();
expectTypeOf<typeof CommonJS.Specs>().toEqualTypeOf<typeof SpecsSource>();

expectTypeOf<ESModules.Root.ExampleOptions>().toEqualTypeOf<RootSource.ExampleOptions>();

expectTypeOf<ESModules.Wysiwyg.ExampleOptions>().toEqualTypeOf<WysiwygSource.ExampleOptions>();

expectTypeOf<CommonJS.Root.ExampleOptions>().toEqualTypeOf<RootSource.ExampleOptions>();

expectTypeOf<CommonJS.Wysiwyg.ExampleOptions>().toEqualTypeOf<WysiwygSource.ExampleOptions>();
