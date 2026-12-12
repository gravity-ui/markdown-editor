# Migrating editor translations to v16

The editor and its extensions share UIKit dictionaries and language settings. Replace imports from `@gravity-ui/markdown-editor/i18n` with the APIs below.

## Set the application language

In v15 the editor root exported `configure` and `Lang`. Import them from UIKit in v16. One call sets the language for UIKit and the editor when both use the same UIKit instance. Use the same module format (ESM or CommonJS) throughout the application so they share that instance.

```ts
import {configure, Lang} from '@gravity-ui/uikit';

configure({lang: Lang.Ru});
type Russian = typeof Lang.Ru;
```

Use `Lang` for either built-in language. For a type that previously used the enum member `Lang.Ru`, use `typeof Lang.Ru`.

## Register an extension dictionary

Replace `registerKeyset(name, {en, ru})` and calls to the named `i18n` instance with a translator returned by UIKit. Keep the extension's dictionary name and add the editor namespace. TypeScript infers the name and keys from the arguments, so remove the old generic arguments.

```ts
import {NAMESPACE} from '@gravity-ui/markdown-editor/common';
import {addComponentKeysets} from '@gravity-ui/uikit/i18n';

const en = {insert: 'Insert'};
const ru = {insert: 'Вставить'};
const t = addComponentKeysets({en, ru}, `${NAMESPACE}diagram`);

t('insert');

function translateAction(key: string) {
  if (key === 'insert') return t(key);
  return key;
}
```

Use `keyof typeof en` when the caller already knows the dictionary keys. Narrow a string from user input before passing it to the translator. In React components, use `const {t: translate} = t.useTranslation()` and call `translate('insert')` for a translation for the nearest UIKit language provider.

## Editor integrations

The markup editor uses the `g-md-codemirror` UIKit dictionary for CodeMirror labels such as `Completions`. Register translations for another language with `addLanguageKeysets` from `@gravity-ui/uikit/i18n`. Phrases supplied through `markupConfig.extensions` with `EditorState.phrases.of(...)` take precedence.

The editor preview and viewer pass the UIKit language to the Page Constructor provider. The editor also passes it to the content transformer when enabled. Both integrations support English and Russian. For other languages they use UIKit's fallback language if supported, then English. Set `transformerOptions.lang` to override the provider and transformer language in the editor preview. Some Page Constructor labels, such as the DataLens frame title, use the application language even when a local provider or transformer uses another language.
