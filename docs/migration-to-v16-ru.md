##### Getting started / Migration to v16 (RU)

# Миграция на v16

[English](./migration-to-v16.md) | [Русский](./migration-to-v16-ru.md)

## Обзор

Здесь собраны несовместимые изменения `@gravity-ui/markdown-editor` при переходе с v15 на v16. Если вы используете `useMarkdownEditor` и `MarkdownEditorView` со встроенными пресетами, оставьте оба импорта из корня пакета. Начните с зависимостей и настроек UIKit, затем проверьте, как выглядят документы после сохранения.

Статический просмотр и шесть расширений редактора переехали в отдельные пакеты. Установите только те, которые используете. Если у вас есть собственные расширения, проверьте также новые точки входа и изменения в `ExtensionBuilder`.

## Быстрый чеклист

1. Обновите React и React DOM до 18 или 19, см. [Минимальная версия React 18](#react-18-minimum).
2. [Установите зависимости](#dependencies) редактора и обновите приложение, которое отображает сохранённый Markdown.
3. Найдите импорты, пропсы и стили, которые переехали или удалены. Вместо `src` укажите каталог исходников приложения.

   ```bash
   # Импорты из корня пакета и старых точек входа
   grep -rnE "['\"]@gravity-ui/markdown-editor['\"]" src
   grep -rnE '@gravity-ui/markdown-editor(/(core|extensions|specs|view|i18n|markdown-it|_)|-(latex|page-constructor)-extension)' src
   grep -rnE '@gravity-ui/markdown-editor/(pm|cm)/[^ ]+\.js|MarkupCommands|MarkupHelpers' src
   # Язык, мобильный режим и логирование
   grep -rnE 'configure|Lang\.|registerKeyset|mobile[[:space:]]*:|Logger2|globalLogger|MdEditorLogger|setLogger|MarkdownEditorError' src
   # Просмотр и расширения
   grep -rnE 'YfmStaticView|withCodeBlockActions|useFilesGallery|useYfmShowElemWithId|withYfmHtmlBlock|withYfmPageConstructor|withLatex|withMermaid' src
   grep -rnE 'gptExtension|mGptExtension|Mermaid|QuoteLink|FoldingHeading|YfmHtmlBlock|MathSpecs|wrapToMath|[mw]Latex' src
   # Настройки, тулбары и события
   grep -rnE 'settingsVisible|ToolbarConfig|HiddenActionsConfig|selectionContext|commandMenu|[wm][A-Z][a-zA-Z]+(ItemData|Config|Button)' src
   grep -rnE '[WM]Toolbar|Toolbar(Item|Provider|Button|ListButton|Display|DataType|TooltipDelay|BaseProps|ReactNode)|s-button|list-b|b-popup|r-component|r-node|noRerenderOnUpdate|renderPopup|eventBus' src
   grep -rnE 'ActionName|ListName\.math|toolbar-action|code_inline|code_block|horizontalrule|yfm_(cut|note)|math_(inline|block)' src
   # Markdown, стили и собственные расширения
   grep -rnE 'disableMarkdownAttrs|disableAttrs|newCellAlignSyntax|cellBackground|multiline|[Ll]ineNumbers|lineWrapping|idPrefix' src
   grep -rnE 'data-cell-align|cell-align-|g-md-(checkbox|toolbar-group__)|g-menu__group-label|g-list__empty-placeholder' src
   grep -rnE 'insertImages|imageToMarkdown|ImageToMarkdownParams|renderExtra|\.(addNode|addMark)\(|builder\.build\(|override(MarkdownTokenParser|NodeSerializer)Spec|Extension(Node|Mark)?Spec|newCreated|serializeForClipboard' src
   ```

4. Проверьте типы, свои стили и тесты. Сверьте изменения с разделом [Остальное](#everything-else). Откройте в WYSIWYG документ с [изображениями и YFM-таблицами](#markdown-and-yfm), переключитесь в Markup и проверьте результат в том же рендерере, что и в продакшене.

<a id="react-18-minimum"></a>

## Минимальная версия React 18

Перед установкой v16 обновите React и React DOM до одной и той же версии — 18 или 19. Если используете `@types/react` и `@types/react-dom`, обновите их тоже. React 16 и 17 больше не поддерживаются.

<a id="dependencies"></a>

## Зависимости

Для Transform 5.0.1 нужен Node.js 24 или новее. Если используете npm, нужна версия 11.5.1 или новее. При переходе с UIKit 7 пройдите также [миграцию на UIKit 8](https://github.com/gravity-ui/uikit/blob/main/docs/migration-to-v8-ru.md).

Установите обязательные peer-зависимости рядом с редактором. В примере React и React DOM уже установлены.

```bash
npm install @gravity-ui/markdown-editor@^16 \
  @gravity-ui/uikit@^8.4.0 @gravity-ui/components@^5.1.0 \
  @hello-pangea/dnd@^18.0.1 @tanstack/react-virtual@^3.13.12 \
  react-virtualized-auto-sizer@^1.0.26 react-window@^1.8.11 \
  markdown-it@^15.0.3 @diplodoc/transform@^5.0.1 \
  @diplodoc/color-extension@^2.0.0 @diplodoc/notes-extension@^1.0.0 \
  @diplodoc/cut-extension@^2.0.1 @diplodoc/file-extension@^1.0.1 \
  @diplodoc/tabs-extension@^4.0.0
```

Теперь `@diplodoc/color-extension` и `@diplodoc/notes-extension` обязательны. Оставьте `highlight.js` и `lowlight`, если используете подсветку синтаксиса. `katex` нужен только для LaTeX. Если в приложении зафиксированы версии ProseMirror или CodeMirror, сверьте их с [package.json редактора](https://github.com/gravity-ui/markdown-editor/blob/main/packages/editor/package.json).

## Язык редактора и `configure`

Команды редактора, подписи тулбаров и поиск в меню по `/` используют язык приложения из UIKit. Уберите импорты `Lang` и `configure` из редактора и обращения к `@gravity-ui/markdown-editor/i18n`. Настройте UIKit до отрисовки приложения.

```diff
- import {configure, Lang} from '@gravity-ui/markdown-editor';
- configure({lang: Lang.Ru});
+ import {configure} from '@gravity-ui/uikit';
+ configure({lang: 'ru', fallbackLang: 'en'});
```

Оставьте `Provider` без настроек языка или передайте в него те же `lang` и `fallbackLang`, что и в `configure`. Вложенный провайдер может изменить переводы React-компонентов, но команды по-прежнему используют язык приложения.

Для своих словарей замените `registerKeyset` на `addComponentKeysets`. Поменяйте аргументы местами и добавьте к имени набора ключей префикс `NAMESPACE`.

```diff
- import {registerKeyset} from '@gravity-ui/markdown-editor/i18n';
+ import {addComponentKeysets} from '@gravity-ui/uikit/i18n';
+ import {NAMESPACE} from '@gravity-ui/markdown-editor/common';

  const en = {insert: 'Insert'};
  const ru = {insert: 'Вставить'};
- const i18n = registerKeyset('my-extension', {en, ru});
+ const i18n = addComponentKeysets({en, ru}, NAMESPACE + 'my-extension');
```

## Мобильный режим

Уберите `mobile` из `useMarkdownEditor` и `wysiwygConfig.extensionOptions`. Поместите провайдер UIKit выше компонента, который вызывает хук. Тогда хук и представление получат одно значение.

```tsx
import {Provider} from '@gravity-ui/uikit';
import {MarkdownEditorView, useMarkdownEditor} from '@gravity-ui/markdown-editor';

export function App({isMobile}: {isMobile: boolean}) {
  return (
    <Provider mobile={isMobile}>
      <Editor />
    </Provider>
  );
}

function Editor() {
  const editor = useMarkdownEditor({});
  return <MarkdownEditorView editor={editor} stickyToolbar />;
}
```

На мобильных устройствах тулбар прокручивается по горизонтали, превью и подсказки скрыты. Подсказки недоступных команд остаются. Тулбар сразу реагирует на изменение `mobile`. Набор расширений определяется при создании редактора. Например, у редактора, созданного в мобильном режиме, нет тулбара выделения и меню по `/`. В своих расширениях читайте `mobile` из второго аргумента `wysiwygConfig.extensions`.

## Новые точки входа

Хук, представление, провайдер и их публичные типы по-прежнему доступны из корня пакета. Если нужен один режим, импортируйте из его точки входа, чтобы не загружать движок и стили второго режима.

```diff
- import {useMarkdownEditor, MarkupCommands, MarkupHelpers, isMac} from '@gravity-ui/markdown-editor';
- import {type Extension} from '@gravity-ui/markdown-editor/core';
+ import {useMarkdownEditor} from '@gravity-ui/markdown-editor';
+ import * as MarkupCommands from '@gravity-ui/markdown-editor/markup/commands';
+ import * as MarkupHelpers from '@gravity-ui/markdown-editor/markup/utils';
+ import {isMac} from '@gravity-ui/markdown-editor/common/utils';
+ import type {Extension} from '@gravity-ui/markdown-editor/wysiwyg/core';
```

Пути в таблице указаны относительно `@gravity-ui/markdown-editor`. Шаблон `/extensions/*` удалён. Замените прямые импорты из файлов на публичные экспорты. Тип `ToolbarsPreset` по-прежнему доступен из корня пакета.

| v15                                                                                | v16                                                       |
| ---------------------------------------------------------------------------------- | --------------------------------------------------------- |
| `WysiwygEditor`, `WysiwygEditorOptions`                                            | `/wysiwyg`                                                |
| `/core`, `Extension`, `ActionStorage`                                              | `/wysiwyg/core`                                           |
| `/extensions`, `ReactRendererExtension`, `getReactRendererFromState`               | `/wysiwyg/extensions`                                     |
| `/specs`, `BaseSchemaSpecs`                                                        | `/wysiwyg/extensions/specs`                               |
| `nodeTypeFactory`, `findMark`, `isTextSelection`, `createTableAdapter`             | `/wysiwyg/utils`                                          |
| `ReactNodeView`, `useNodeEditing`, `TooltipSelectPlugin`                           | `/wysiwyg/react-utils`                                    |
| `Editor` и `CodeEditor` из `/_/markup/editor.js`                                   | `MarkupEditor` и `type CodeEditor` из `/markup`           |
| `MarkupCommands`                                                                   | `/markup/commands`                                        |
| `MarkupHelpers`, `DirectiveSyntaxFacet`, `ReactRendererFacet`                      | `/markup/utils`                                           |
| `CommonEditor`, `ContentHandler`, `MarkdownEditorError`, `MarkdownEditorErrorCode` | `/common`                                                 |
| `cn`, `isMac`, `getImageDimensions`, `EventEmitter`                                | `/common/utils`                                           |
| `ReactRenderer`, `ReactRenderStorage`, `ReactRendererComponent`, `useDebounce`     | `/common/react-utils`                                     |
| `Toolbar`, `FlexToolbar`, `ToolbarDataType`                                        | `/common/toolbar`                                         |
| `ToolbarItem`, `ToolbarItemView`, `ToolbarItemWysiwyg`, `ToolbarItemMarkup`        | `/toolbars`                                               |
| `WToolbar*` (например, `WToolbarData`)                                             | `/wysiwyg/toolbars`                                       |
| `MToolbar*` (например, `MToolbarData`)                                             | `/markup/toolbars`                                        |
| `Form`, `FormRow`, `NumberInput`, `ButtonAttach`                                   | `/common/forms`                                           |
| `/markdown-it/emoji`, `/markdown-it/ins`, `/markdown-it/mark`, `/markdown-it/sub`  | `/md-it/emoji`, `/md-it/ins`, `/md-it/mark`, `/md-it/sub` |

```diff
- import {Editor, type CodeEditor} from '@gravity-ui/markdown-editor/_/markup/editor.js';
+ import {MarkupEditor as Editor, type CodeEditor} from '@gravity-ui/markdown-editor/markup';
```

Уберите расширение файла в `/pm/*`, `/cm/*` и `/md-it/*`. Сохраните его в `/styles/*` и `/_/*`. Внутренние файлы `/_/*` переехали в каталоги режимов и могут меняться в минорных релизах.

```diff
- import {Plugin} from '@gravity-ui/markdown-editor/pm/state.js';
- import color from '@gravity-ui/markdown-editor/markdown-it/color';
+ import {Plugin} from '@gravity-ui/markdown-editor/pm/state';
+ import {colorPlugin as color} from '@diplodoc/color-extension';
```

## Статический просмотр

`YfmStaticView`, `/view` и `/view/*` удалены. Для просмотра HTML установите `@gravity-ui/markdown-viewer@^1`. Для редактирования оставьте `MarkdownEditorView`.

Если используете Viewer 0.1, обновите Viewer и его YFM-расширения до 1.x. Обновите также peer-зависимости из раздела [Блоки Diplodoc](#diplodoc-blocks).

```diff
- import {YfmStaticView} from '@gravity-ui/markdown-editor/view';
+ import {MarkdownViewer, cnYFM} from '@gravity-ui/markdown-viewer';
+ import '@diplodoc/transform/styles';

- <YfmStaticView html={html} noListReset className={className} />
+ <MarkdownViewer html={html} className={cnYFM({'no-list-reset': true}, className)} />
```

Передайте `mods` первым аргументом `cnYFM`. Перенесите `linksVisited` в `'links-visited'`. Замените типы `YfmStaticViewProps` и `YfmMods` на `MarkdownViewerProps` и `YFMMods`. Viewer принимает готовый HTML. **Очистите HTML из недоверенных источников перед передачей в `html`.** Преобразование в браузере показано в [примере превью для Markup](./how-to-add-preview.md).

Передавайте расширения как дочерние компоненты `MarkdownViewer`. Компоненты из таблицы импортируйте из `@gravity-ui/markdown-viewer/extensions`. Для этой точки входа установите `@hello-pangea/dnd` и `@tanstack/react-virtual` рядом с UIKit.

| v15                    | Viewer 1.x                                                                                                                                                      |
| ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `withCodeBlockActions` | `<YfmCodeBlockActions lineWrappingButton={false} />` сохраняет прежнее поведение. Без этого пропа видны обе кнопки.                                             |
| `useFilesGallery`      | Поместите `<FilesGallery />` внутрь `MarkdownViewer`, а `GalleryProvider` из `@gravity-ui/components` — над ним. Ниже показано, как перенести обработчики.      |
| `useYfmShowElemWithId` | `<RevealYfmElement id={id} />` раскрывает родительские блоки. Для якоря с `name` без ID передайте `selector` вместо `id`. Для прокрутки используйте `onReveal`. |

### Галерея файлов

Уберите вызов `openFilesGallery` из обработчика клика. `FilesGallery` сам обрабатывает клики. Вместо трёх аргументов обработчики копирования и скачивания получают один объект `FilesGallerySource`.

```diff
- const {openFilesGallery} = useFilesGallery(customFiles, {copyUrl, download});
+ <FilesGallery
+   additionalItems={customFiles}
+   getCopyUrl={({url, type, element}) => copyUrl(url, type, element)}
+   getDownloadUrl={({url, type, element}) => download(url, type, element)}
+ />
```

Замените `UseFilesGalleryOptions` на `FilesGalleryProps` из `@gravity-ui/markdown-viewer/extensions`. Для `additionalItems` используйте `GalleryItemProps[]` из `@gravity-ui/components`. Элемент из `additionalItems` и изображение из HTML с тем же URL теперь показываются отдельно.

- Вместо `overrideItemProps(url, type, element, currentProps)` передайте `transformItem(item, source)`. Верните элемент целиком или `null`, чтобы исключить его.
- В `resolveCustomItem(source)` берите имя и MIME-тип из `source.name` и `source.mimeType` вместо `linkObj.name` и `linkObj.mimetype`.
- Чтобы показать уведомление после копирования ссылки, передайте `onLinkCopied`.

<a id="diplodoc-blocks"></a>

### Блоки Diplodoc

Замените обёртки и хуки загрузки рантаймов на компоненты из таблицы. Передайте `html` в `MarkdownViewer`, а `meta` из того же результата Transform — в расширение.

| v15                                          | Viewer 1.x           | Пакет                                                                                                                                                                  | Дополнительные peer-зависимости                                                      |
| -------------------------------------------- | -------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| `withYfmHtmlBlock`, `useYfmHtmlBlockRuntime` | `YfmHtmlBlock`       | [`@gravity-ui/markdown-viewer-yfm-html-extension`](https://github.com/gravity-ui/markdown-editor/tree/main/packages/viewer-yfm-html-extension)                         | `@diplodoc/html-extension@^3.0.1`                                                    |
| `withLatex`, `useLatexRuntime`               | `YfmLatex`           | [`@gravity-ui/markdown-viewer-yfm-latex-extension`](https://github.com/gravity-ui/markdown-editor/tree/main/packages/viewer-yfm-latex-extension)                       | `@diplodoc/latex-extension@^3.0.0`                                                   |
| `withMermaid`, `useMermaidRuntime`           | `YfmMermaid`         | [`@gravity-ui/markdown-viewer-yfm-mermaid-extension`](https://github.com/gravity-ui/markdown-editor/tree/main/packages/viewer-yfm-mermaid-extension)                   | `@diplodoc/mermaid-extension@^3.0.0`                                                 |
| `withYfmPageConstructor`                     | `YfmPageConstructor` | [`@gravity-ui/markdown-viewer-yfm-page-constructor-extension`](https://github.com/gravity-ui/markdown-editor/tree/main/packages/viewer-yfm-page-constructor-extension) | `@diplodoc/page-constructor-extension@^1.1.0`, `@gravity-ui/page-constructor@^9.0.0` |

Если используете стандартные имена файлов, опустите `runtime`. Если меняли их, перенесите `runtime` из обёртки в проп компонента. Имя скрипта должно совпадать с записью в `meta.script`, иначе скрипт не загрузится.

- В `YfmHtmlBlock` замените `yfmHtmlBlockConfig` на `config`, а `htmlRuntimeConfig` на `runtimeConfig`.
- В `YfmLatex` передайте `{script, style}` в `runtime`, если задали скрипту и файлу стилей разные имена. Имя файла стилей должно совпадать с записью в `meta.style`.
- В `YfmMermaid` передайте `mermaidConfig.theme` в `theme`. Уберите `startOnLoad` и передайте остальные настройки в `options`. Viewer всегда устанавливает `startOnLoad` в `false`.
- В `YfmPageConstructor` замените `pcConfig.theme` на проп `theme`. Используйте `Theme.Light` или `Theme.Dark` из `@gravity-ui/page-constructor`. Чтобы использовать тему UIKit, опустите `theme`.

О собственных эффектах и React-слотах читайте в [руководстве Viewer](https://github.com/gravity-ui/markdown-editor/blob/main/packages/viewer/README.md).

## Расширения редактора

Установите нужные расширения и их peer-зависимости. Зарегистрируйте расширение WYSIWYG в `wysiwygConfig.extensions`. Отдельно добавьте его кнопки в `toolbarsPreset`, даже если используете `full`. По ссылкам собраны замены импортов, опции и порядок регистрации.

| v15                                                                                      | Пакет редактора                                             | Что изменить                                                                                                                                             |
| ---------------------------------------------------------------------------------------- | ----------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [GPT](./how-to-connect-gpt-extensions.md)                                                | `@gravity-ui/markdown-editor-gpt-extension`                 | Подключите `gptExtension` в WYSIWYG и `mGptExtension(options)` в `markupConfig.extensions`. Добавьте `toolbarGptItem`.                                   |
| [Mermaid](./how-to-connect-mermaid-extension.md#migration-from-editor-15)                | `@gravity-ui/markdown-editor-yfm-mermaid-extension`         | `Mermaid`, `toolbarMermaidItem`                                                                                                                          |
| [QuoteLink](./how-to-connect-quote-link-extension.md#migration-from-editor-15)           | `@gravity-ui/markdown-editor-yfm-quote-link-extension`      | `QuoteLink`, `toolbarQuoteLinkItem`                                                                                                                      |
| [FoldingHeading](./how-to-connect-folding-heading-extension.md#migration-from-editor-15) | `@gravity-ui/markdown-editor-yfm-folding-heading-extension` | Зарегистрируйте `YfmHeadingSpecs` перед `FoldingHeadingSpecs`. Верните `toolbarFoldingHeadingItem` в тулбар выделения.                                   |
| [Math](./how-to-connect-latex-extension.md#migration-from-editor-15)                     | `@gravity-ui/markdown-editor-yfm-latex-extension`           | `Math` → `LatexExtension`, `MathSpecs` → `LatexSpecsExtension`, `addMathInline` → `addLatexInline`, `toMathBlock` → `toLatexBlock`                       |
| [YfmHtmlBlock](./how-to-connect-html-extension.md#migration-from-editor-15)              | `@gravity-ui/markdown-editor-yfm-html-block-extension`      | Передайте в `sanitize` функцию `htmlBlockDefaultSanitizer` из `@diplodoc/html-extension` или собственный санитайзер. Добавьте `toolbarYfmHtmlBlockItem`. |

Если используете Banner, обновите `@gravity-ui/markdown-editor-banner-extension` до версии с поддержкой редактора 16, а `@gravity-ui/markdown-plugin-banner` — до версии с поддержкой `markdown-it` 15. Имена пакетов остались прежними.

Например, для Mermaid замените оба импорта из редактора.

```diff
- import {Mermaid} from '@gravity-ui/markdown-editor/extensions/additional/Mermaid/index.js';
- import {MarkupCommands} from '@gravity-ui/markdown-editor';
- const insert = MarkupCommands.insertMermaidDiagram;
+ import {Mermaid} from '@gravity-ui/markdown-editor-yfm-mermaid-extension/wysiwyg';
+ import {insertMermaidDiagram as insert} from '@gravity-ui/markdown-editor-yfm-mermaid-extension/markup';
```

## Пакеты LaTeX и Page Constructor

Если у вас уже установлен отдельный пакет LaTeX или [Page Constructor](https://github.com/gravity-ui/markdown-editor/tree/main/packages/editor-yfm-page-constructor-extension), переименуйте его в зависимостях и импортах. В обоих пакетах удалены `/configs` и `/specs`. Импортируйте спецификации из `/wysiwyg/specs`. Для Page Constructor нужны `@gravity-ui/page-constructor@^9` и `@diplodoc/page-constructor-extension@^1.1.0`.

```diff
- @gravity-ui/markdown-editor-latex-extension
+ @gravity-ui/markdown-editor-yfm-latex-extension
- @gravity-ui/markdown-editor-page-constructor-extension
+ @gravity-ui/markdown-editor-yfm-page-constructor-extension
```

В расширении Page Constructor для редактора больше нет точки входа `/view`. Для просмотра установите `@gravity-ui/markdown-viewer-yfm-page-constructor-extension`. Поместите `YfmPageConstructor` внутрь `MarkdownViewer`. См. [Блоки Diplodoc](#diplodoc-blocks).

```diff
- import {withYfmPageConstructor} from '@gravity-ui/markdown-editor-page-constructor-extension/view';
+ import {YfmPageConstructor} from '@gravity-ui/markdown-viewer-yfm-page-constructor-extension';
```

Импортируйте новые типы из того же пакета Viewer. Замените `WithYfmPageConstructorProps` на `YfmPageConstructorProps`, а `PluginRuntime` на `YfmPageConstructorRuntime`.

В Page Constructor импортируйте элементы тулбара из корня пакета. В LaTeX туда переехали `latex*ItemView`, `latex*ItemWysiwyg` и `latex*ItemMarkup`. Старые конфиги `wLatex*` и `mLatex*` удалены. Соберите из отдельных элементов [пресет для LaTeX](./how-to-connect-latex-extension.md).

## Проп `settingsVisible` у MarkdownEditorView

В `MarkdownEditorView` переименуйте `settingsVisible` в `settings`. Оставьте прежнее логическое значение или массив настроек. По умолчанию настройки по-прежнему видны.

```diff
- <MarkdownEditorView editor={editor} stickyToolbar settingsVisible={false} />
+ <MarkdownEditorView editor={editor} stickyToolbar settings={false} />
```

## Пресеты тулбаров

Удалите импорты `wysiwygToolbarConfigs` и `markupToolbarConfigs` из корня редактора. Используйте один `ToolbarsPreset` для обоих режимов.

Если встроенные тулбары подходят без изменений, не передавайте `toolbarsPreset`. Для настройки возьмите соответствующий пресет из `@gravity-ui/markdown-editor/toolbars` (`zero`, `commonmark`, `defaultPreset`, `yfm` или `full`). Сам `preset` редактора по-прежнему выбирает расширения. `toolbarsPreset` определяет только кнопки и их порядок.

Из корня редактора удалены и отдельные экспорты старых кнопок, групп и конфигов обоих режимов, например `wBoldItemData`, `mBoldItemData` и `wHistoryGroupConfig`. В пресете одна кнопка объединяет оба режима. Для группы укажите массив идентификаторов в `orders`.

```diff
- import {wBoldItemData, mBoldItemData, wHistoryGroupConfig} from '@gravity-ui/markdown-editor';
+ import {ActionName, full} from '@gravity-ui/markdown-editor/toolbars';
+ const bold = full.items[ActionName.bold];
+ const historyGroup = [ActionName.undo, ActionName.redo];
```

Перенесите описание каждой кнопки в `items[id]`. Общие параметры отображения поместите в `view`, обработчики — в `wysiwyg` и `markup`. Вместо массивов объектов кнопок укажите группы идентификаторов в `orders`. Две последние опции в таблице раньше задавались в `wysiwygConfig.extensionOptions`.

| v15                          | `toolbarsPreset.orders` |
| ---------------------------- | ----------------------- |
| `wysiwygToolbarConfig`       | `wysiwygMain`           |
| `markupToolbarConfig`        | `markupMain`            |
| `wysiwygHiddenActionsConfig` | `wysiwygHidden`         |
| `markupHiddenActionsConfig`  | `markupHidden`          |
| `selectionContext.config`    | `wysiwygSelection`      |
| `commandMenu.actions`        | `wysiwygSlash`          |

В этом примере основные тулбары сохраняются, при выделении остаются только полужирный и курсив, а меню по `/` отключено. Если порядок для контекстного тулбара не задан, используется пресет редактора. Настройки позиционирования оставьте в `extensionOptions`.

```tsx
import {
  MarkdownEditorView,
  useMarkdownEditor,
  type ToolbarsPreset,
} from '@gravity-ui/markdown-editor';
import {ActionName, ToolbarName, full} from '@gravity-ui/markdown-editor/toolbars';

const toolbarsPreset: ToolbarsPreset = {
  items: full.items,
  orders: {
    ...full.orders,
    [ToolbarName.wysiwygSelection]: [[ActionName.bold, ActionName.italic]],
    [ToolbarName.wysiwygSlash]: [],
  },
};

export function Editor() {
  const editor = useMarkdownEditor({preset: 'full'});
  return <MarkdownEditorView editor={editor} stickyToolbar toolbarsPreset={toolbarsPreset} />;
}
```

Для одного режима используйте `wysiwygToolbarsPresets` из `/wysiwyg/toolbars` или `markupToolbarsPresets` из `/markup/toolbars`. Примеры своих кнопок есть в [гайде по настройке тулбаров](./how-to-customize-toolbars.md).

## Имена действий и события

Обновите обращения к `ActionName`, ключи в `items`, идентификаторы в `orders` и фильтры событий `toolbar-action`. Это идентификаторы тулбара. Имена узлов ProseMirror, например `code_block`, оставьте без изменений.

| v15                                                    | v16                                                                            |
| ------------------------------------------------------ | ------------------------------------------------------------------------------ |
| `code_block`, `code_inline`                            | `codeBlock`, `codeInline`                                                      |
| `horizontalrule`                                       | `horizontalRule`                                                               |
| `cut`, `yfm_cut`                                       | `yfmCut`                                                                       |
| `note`, `yfm_note`                                     | `yfmNote`                                                                      |
| `anchor`, `block`, `yfm_block`, `layout`, `yfm_layout` | Встроенных замен нет. Для собственных кнопок задайте строковые идентификаторы. |

Для вынесенных расширений используйте ключи, которые вы задали в `items`. Из `ActionName` удалены `mermaid`, `quoteLink`, `foldingHeading`, `htmlBlock`, `yfm_html_block`, `mathInline`, `mathBlock`, `math_inline` и `math_block`. Из `ListName` удалён `math`.

```diff
- const id = ActionName.mermaid;
+ const id = 'mermaid';
```

Если собираете аналитику через `logger.on('action', handler)`, обновите также фильтры для `source: 'keymap'`. В обоих режимах горячие клавиши теперь отправляют `codeInline`, `codeBlock`, `yfmCut` и `yfmNote` вместо `code_inline`, `code_block`, `yfm_cut` и `yfm_note`.

В событии `toolbar-action` и колбэке `onAction` поле `attrs` теперь имеет тип `Record<string, unknown> | undefined`. Проверяйте тип значений перед использованием.

## Типы элементов тулбара и CSS

Если в коде уже есть `ToolbarDataType.SingleButton` и аналогичные константы, оставьте их. Замените строковые значения и CSS-селекторы. Суффикс `_id_<id>` сохраняется.

| v15           | v16              | CSS                                    |
| ------------- | ---------------- | -------------------------------------- |
| `s-button`    | `SingleButton`   | `.g-md-toolbar-group__single-button`   |
| `list-b`      | `ListButton`     | `.g-md-toolbar-group__list-button`     |
| `b-popup`     | `ButtonPopup`    | `.g-md-toolbar-group__button-popup`    |
| `r-component` | `ReactComponent` | `.g-md-toolbar-group__react-component` |

Проверьте стили меню и подсказок UIKit внутри редактора. Замените `.g-menu__group-label` на `.g-menu-legacy__group-label`, а `.g-list__empty-placeholder` на `.g-list-legacy__empty-placeholder`.

## Свои компоненты тулбара

Эти изменения затрагивают и `toolbarsPreset` у `MarkdownEditorView`. Замените `ReactNode` (`r-node`) и `ReactNodeFn` (`r-node-fn`) на `ReactComponent`. Вместо `content` укажите `component` и `width`. Вместо типов `ToolbarReactNodeData` и `ToolbarReactNodeFnData` используйте `ToolbarReactComponentData`.

В `ToolbarBaseProps` остались `editor`, `className` и `qa`. Вместо пропсов `focus` и `onClick` используйте `focus` и `onAction` из `useToolbarContext()`. В `renderPopup` верните React-компонент и вызовите хук внутри него. В контексте `eventBus` переименован в `events`.

Уберите `noRerenderOnUpdate`. Теперь `ReactComponent` не перерисовывается автоматически по событию `update`. Передавайте обновлённые пропсы или подпишитесь на событие. Для кнопки `bold` из примера нужен пресет WYSIWYG с расширением `Bold`, например `full`.

```tsx
import {useEffect, useState} from 'react';
import {
  type ToolbarBaseProps,
  ToolbarButtonView,
  useToolbarContext,
} from '@gravity-ui/markdown-editor/common/toolbar';
import type {ActionStorage} from '@gravity-ui/markdown-editor/wysiwyg/core';
import {boldItemView, boldItemWysiwyg} from '@gravity-ui/markdown-editor/wysiwyg/toolbars';

export function BoldButton({editor, ...buttonProps}: ToolbarBaseProps<ActionStorage>) {
  const {events, focus, onAction} = useToolbarContext();
  const [active, setActive] = useState(false);
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    function update() {
      setActive(boldItemWysiwyg.isActive?.(editor) ?? false);
      setEnabled(boldItemWysiwyg.isEnable?.(editor) ?? false);
    }

    update();
    events.on('update', update);
    return () => events.off('update', update);
  }, [editor, events]);

  function handleClick() {
    focus();
    boldItemWysiwyg.exec?.(editor);
    onAction('bold');
  }

  return (
    <ToolbarButtonView
      {...buttonProps}
      title={boldItemView.title}
      active={active}
      enabled={enabled}
      onClick={handleClick}
    >
      <strong>B</strong>
    </ToolbarButtonView>
  );
}
```

## Отдельные Toolbar и FlexToolbar

При прямом использовании `Toolbar` или `FlexToolbar` передайте `focus` и стабильный объект `events`. Отправляйте `update` при изменении состояния редактора, в том числе выделения. В примере родитель увеличивает `revision` при каждом таком изменении. В `MarkdownEditorView` это уже делает редактор.

```tsx
import {useEffect, useState} from 'react';
import {Toolbar, type ToolbarEvents} from '@gravity-ui/markdown-editor/common/toolbar';
import {EventEmitter} from '@gravity-ui/markdown-editor/common/utils';
import type {ActionStorage} from '@gravity-ui/markdown-editor/wysiwyg/core';
import type {WToolbarData} from '@gravity-ui/markdown-editor/wysiwyg/toolbars';

type ActionsProps = {
  editor: ActionStorage;
  data: WToolbarData;
  focus(): void;
  revision: number;
};

export function Actions({editor, data, focus, revision}: ActionsProps) {
  const [events] = useState(() => new EventEmitter<ToolbarEvents>());
  useEffect(() => {
    events.emit('update', null);
  }, [events, revision]);

  return <Toolbar editor={editor} data={data} focus={focus} events={events} />;
}
```

Замените `onClick` на `onAction(id, attrs?)`. Уберите внешний `ToolbarProvider`, тип `ToolbarDisplay` и пропсы тулбара `display`, `disableTooltip`, `disablePreview` и `disableHotkey`. Мобильным режимом управляет UIKit. У `ToolbarButtonView` проп `disableTooltip` сохранился.

`ToolbarButton`, `ToolbarButtonGroup` и `ToolbarListButton` больше не экспортируются, как и их типы `ToolbarButtonProps`, `ToolbarGroupProps` и `ToolbarListButtonProps`. Опишите элементы в `data`. Для отдельной кнопки используйте `ToolbarButtonView` из `/common/toolbar`. Передайте `title`, `active`, `enabled`, `onClick` и либо `icon`, либо `children`.

<a id="markdown-and-yfm"></a>

## Markdown и YFM

Если сравниваете сохранённый Markdown как строку, проверьте документы, которые проходят через WYSIWYG. Ниже показано, что редактор читает и что записывает при сохранении.

### Произвольные атрибуты

В `wysiwygConfig.extensionOptions.yfmConfigs` удалите `attrs` и `disableAttrs`. Редактор больше не подключает `markdown-it-attrs`. Уберите также `wysiwygConfig.disableMarkdownAttrs`. Если регистрируете `YfmConfigsSpecs` напрямую, передайте `{}`. Произвольные атрибуты становятся обычным текстом.

```diff
- text{#anchor .custom}
+ text\{#anchor .custom\}
```

До обновления замените `# Title {id="chapter"}` и `# Title {#chapter .custom}` на `# Title {#chapter}`. В первых двух случаях WYSIWYG сохранит атрибуты как текст, и ссылки на `#chapter` перестанут работать.

### Размеры изображений

В WYSIWYG размеры изображений обрабатывает расширение `ImgSizeSpecs` из пресетов `yfm` и `full`. Оно по-прежнему читает `=WxH`. Команды вставки и сериализатор WYSIWYG теперь записывают `width` и `height`. Обновите рендерер или обработчик изображений, если он ожидает старый синтаксис.

Проверьте размеры перед вызовом `insertImages`. Используйте неотрицательное число, при необходимости добавьте единицу измерения или `%`. Передайте размер строкой, например `'200'`, `'100px'` или `'50%'`. Команда и сериализатор пропускают `auto`, `calc(...)` и отрицательные значения без предупреждения.

```diff
- ![alt](img.png "title" =200x100)
+ ![alt](img.png "title"){width="200" height="100"}
- ![](img.png =50%x)
+ ![](img.png){width="50%"}
```

### Свой сериализатор изображений

Из `/specs` удалён тип `ImageToMarkdownParams`. Функция `imageToMarkdown()` из `/wysiwyg/extensions/specs` больше не принимает `renderExtra`. В JavaScript старый колбэк не вызовется и его результат пропадёт из Markdown. Для размеров используйте `ImgSizeSpecs`.

Если ваш синтаксис допускает атрибуты после закрывающей скобки, зарегистрируйте расширение после спецификаций изображения. Вызовите предыдущий сериализатор, чтобы сохранить в том числе размеры, и допишите атрибуты через `state.write`.

```ts
import type {Extension, SerializerState} from '@gravity-ui/markdown-editor/wysiwyg/core';
import type {Node} from '@gravity-ui/markdown-editor/pm/model';
import {imageNodeName} from '@gravity-ui/markdown-editor/wysiwyg/extensions/specs';

export function withImageSuffix(
  renderSuffix: (state: SerializerState, node: Node) => string,
): Extension {
  return (builder) => {
    builder.overrideNodeSerializerSpec(
      imageNodeName,
      (serialize) => (state, node, parent, index) => {
        serialize(state, node, parent, index);
        state.write(renderSuffix(state, node));
      },
    );
  };
}
```

Для чтения своего синтаксиса добавьте соответствующий парсер. Если нужно сохранить прежнее положение текста внутри `(...)`, переопределите сериализатор изображения целиком.

### YFM-таблицы

В `wysiwygConfig.extensionOptions.yfmTable` удалите `newCellAlignSyntax` и `cellBackground`. Выбор фона доступен, когда включены элементы управления таблицей. `headerRows` по-прежнему включается отдельно. Редактор читает старые классы выравнивания и `align`, а при сохранении записывает две оси отдельно.

```diff
- ||::{align="bottom-center"}
+ ||::{halign="center" valign="bottom"}
```

В атрибутах ProseMirror и в CSS замените `data-cell-align` на `data-halign` (`start`, `center`, `end`) и `data-valign` (`top`, `center`, `bottom`). Редактор больше не добавляет классы `.cell-align-*` к ячейкам. Замените селекторы в своих стилях.

```diff
- .cell-align-top-right
+ [data-halign="end"][data-valign="top"]
```

Пока разметка не обновлена, Transform 5.0.1 игнорирует старые значения `bottom-center`, `middle-left`, `middle-center` и `middle-right`. Подробнее в [гайде по выделению и копированию ячеек](./how-to-use-table-cell-selection.md).

## Чекбоксы

Удалите `multiline` из `wysiwygConfig.extensionOptions.checkbox`. Если других опций нет, уберите `checkbox` целиком. Подписи теперь всегда поддерживают несколько строк. Shift+Enter вставляет перенос строки внутри подписи.

Чекбокс использует стили Transform и сохраняет форматирование текста при вставке. В стилях редактора замените `.g-md-checkbox`, `.g-md-checkbox__input` и `.g-md-checkbox__label` на `.checkbox`, `.checkbox > input[type="checkbox"]` и `.checkbox > span`. Уберите импорт `idPrefix`. У каждого документа теперь свой префикс ID чекбоксов.

## Нумерация и перенос строк в блоках кода

В `wysiwygConfig.extensionOptions.codeBlock` замените `lineNumbers.showByDefault` на `lineNumbersByDefault`. Уберите `lineNumbers.enabled` и `lineWrapping.enabled`. Во встроенном блоке кода оба переключателя теперь видны всегда. По умолчанию нумерация и перенос строк выключены.

```diff
- codeBlock: {
-   lineNumbers: {enabled: true, showByDefault: true},
-   lineWrapping: {enabled: true},
- },
+ codeBlock: {lineNumbersByDefault: true},
```

Опция действует на новые блоки. В существующих блоках сохраняется настройка `showLineNumbers` из Markdown. Тип `LineNumbersOptions` удалён. Если подключаете `CodeBlockSpecs` напрямую, используйте `CodeBlockSpecsOptions` из `/wysiwyg/extensions/specs` с полем `lineNumbersByDefault?: boolean`.

## Логирование

Класс и пространство имён `Logger2` переименованы в `Logger`. Например, тип ошибки теперь называется `Logger.ErrorData`. Глобальные `logger`, `globalLogger` и `MdEditorLogger` удалены. Вместо вызова `setLogger` передайте логгер при создании редактора.

Чтобы получить ошибки разбора начального Markdown, подпишитесь на `error` до первого рендера. Подписка в `useEffect` пропустит эти ошибки. При размонтировании снимите подписку.

```tsx
import {createRoot} from 'react-dom/client';
import {Logger, MarkdownEditorView, useMarkdownEditor} from '@gravity-ui/markdown-editor';

export function mountEditor(
  container: HTMLElement,
  markup: string,
  report: (data: Logger.ErrorData) => void,
) {
  const logger = new Logger();
  logger.on('error', report);

  const root = createRoot(container);
  root.render(<Editor logger={logger} markup={markup} />);

  return () => {
    root.unmount();
    logger.off('error', report);
  };
}

function Editor({logger, markup}: {logger: Logger; markup: string}) {
  const editor = useMarkdownEditor({logger, initial: {markup}});
  return <MarkdownEditorView editor={editor} stickyToolbar />;
}
```

Если нужен только доступ к событиям после создания редактора, используйте `editor.logger.on` и `editor.logger.off`. Для записи сообщений сохраните экземпляр, который передали редактору.

## ExtensionBuilder

Импортируйте `ExtensionBuilder` как тип из `@gravity-ui/markdown-editor/wysiwyg/core`. Используйте экземпляр, переданный в расширение. Приоритеты берите из `builder.Priority.High` вместо `ExtensionBuilder.Priority.High`.

Метод `builder.build()` больше не входит в публичный API. Чтобы получить схему ProseMirror, передайте полный набор расширений в `ExtensionsManager`.

```ts
import {ExtensionsManager, type Extension} from '@gravity-ui/markdown-editor/wysiwyg/core';

export function getSchema(extensions: Extension) {
  return new ExtensionsManager({extensions}).buildDeps().schema;
}
```

Замените `builder.build().nodes()` на `schema.spec.nodes`, а `builder.build().marks()` на `schema.spec.marks`. Теперь каждое значение — это `NodeSpec` или `MarkSpec`. Уберите `.spec` после `.get(name)`.

Вместо `addNode` и `addMark` зарегистрируйте по отдельности схему, парсер, сериализатор и при необходимости представление. Ключ парсера — имя Markdown-токена, а `tokenSpec.name` — имя в схеме. Если раньше опускали `tokenName`, используйте имя из схемы и как ключ.

```diff
- builder.addNode(name, () => ({
-   spec,
-   fromMd: {tokenName, tokenSpec},
-   toMd,
-   view,
- }));
+ builder
+   .addNodeSpec(name, () => spec)
+   .addMarkdownTokenParserSpec(tokenName, () => tokenSpec)
+   .addNodeSerializerSpec(name, () => toMd)
+   .addNodeView(name, view);
```

Для марок используйте `addMarkSpec(name, () => spec, priority)`, тот же метод регистрации парсера, `addMarkSerializerSpec` и `addMarkView`. Уберите объединённые типы `ExtensionSpec`, `ExtensionNodeSpec` и `ExtensionMarkSpec`. Для фабрик представлений используйте `NodeViewFactory` или `MarkViewFactory`.

Перед вызовом `override*` зарегистрируйте соответствующую спецификацию. `BaseSchemaSpecs` больше не регистрирует парсеры `doc` и `text` и сериализатор `doc`. Уберите их переопределения, иначе редактор выдаст ошибку при запуске.

При создании редактора проверяется каждая спецификация парсера. Если `tokenSpec.name` не соответствует зарегистрированному узлу или марке нужного типа, редактор выбросит ошибку. Для токена с `ignore: true` достаточно зарегистрировать парсер.

### Представления узлов

Вынесите фабрики представлений из опций `CodeBlockSpecs`, `CheckboxSpecs`, `YfmCutSpecs`, `YfmTabsSpecs`, `MermaidSpecs` и `YfmHtmlBlockSpecs`. Вызовите `addNodeView` один раз после регистрации спецификаций. Пропустите этот шаг, если полное расширение уже регистрирует представление. Сам `CodeBlock` по-прежнему принимает `nodeview`. См. [гайд по созданию расширения](./how-to-create-extension.md).

## Перечисления TypeScript

Вместо перечислений вроде `ToolbarName` используются объекты-константы и литеральные типы. Обращения к значениям оставьте как есть. В типе для одного значения добавьте `typeof` или используйте сам литерал.

```diff
  import {ToolbarName} from '@gravity-ui/markdown-editor/toolbars';

- type Main = ToolbarName.wysiwygMain;
+ type Main = typeof ToolbarName.wysiwygMain;
  const main: Main = ToolbarName.wysiwygMain;
```

У `ToolbarTooltipDelay` остался только объект значений. Обратного отображения по числу (`ToolbarTooltipDelay[250]`) больше нет. Для типа всех допустимых задержек используйте `ValueOf`.

```diff
- import {ToolbarTooltipDelay} from '@gravity-ui/markdown-editor';
- type Delay = ToolbarTooltipDelay;
+ import {ToolbarTooltipDelay} from '@gravity-ui/markdown-editor/common/toolbar';
+ import type {ValueOf} from '@gravity-ui/markdown-editor/common/utils';
+ type Delay = ValueOf<typeof ToolbarTooltipDelay>;
```

## Transform и markdown-it

Используйте типы из `markdown-it` 15. Удалите `@types/markdown-it`, если они больше никому не нужны. Импортируйте плагины из `@diplodoc/transform/plugins/*` вместо `@diplodoc/transform/lib/plugins/*`. Функции для работы с ID заголовков теперь предоставляет Transform.

```ts
import type {MarkdownIt, StateCore, Token} from 'markdown-it';
import {getCustomIds, removeCustomIds} from '@diplodoc/transform/plugins/anchors/custom-id';
```

При включённом `md.linkify` значения по умолчанию `fuzzyLink: true` и `urlAuth: true` разрешают распознавать домены без протокола и URL с данными пользователя. Чтобы отключить одно из этих правил, задайте соответствующую опцию в `md` равной `false`. Используйте те же настройки в превью.

<a id="everything-else"></a>

## Остальное

| Изменение                                                                                    | Как перейти                                                                                                                                                                 |
| -------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| ProseMirror ([#1669](https://github.com/gravity-ui/markdown-editor/pull/1669))               | Используйте `HTMLElement` для `NodeView.dom` и `MarkView.dom`. `DOMSerializer` игнорирует `nodes.text`. Вынесите обработку текста из этого колбэка.                         |
| Буфер обмена ([#1640](https://github.com/gravity-ui/markdown-editor/pull/1640))              | Замените `serializeForClipboard(view, slice)` на `view.serializeForClipboard(slice)`. В результате по-прежнему есть `dom`, `text` и `slice`.                                |
| `Mermaid`, `YfmHtmlBlock` ([#1695](https://github.com/gravity-ui/markdown-editor/pull/1695)) | Уберите установку и проверки атрибута узла `newCreated`.                                                                                                                    |
| `Select` ([#1408](https://github.com/gravity-ui/markdown-editor/pull/1408))                  | Используйте `SelectOptionProps` из UIKit и задавайте подписи опций через `content`. Для поиска по нестандартным подписям передайте `getOptionText`.                         |
| Lodash ([#1639](https://github.com/gravity-ui/markdown-editor/pull/1639))                    | Вместо импорта из `_/lodash.js` подключите нужные функции напрямую из собственной зависимости. `useDebounce` теперь возвращает функцию из `es-toolkit`.                     |
| `YfmNote` ([#1615](https://github.com/gravity-ui/markdown-editor/pull/1615))                 | Пустые заголовки и содержимое остаются пустыми. При сохранении в WYSIWYG `{% note warning %}` превращается в `{% note warning "" %}`. Обновите ожидаемый Markdown в тестах. |
| `YfmCut` ([#1649](https://github.com/gravity-ui/markdown-editor/pull/1649))                  | При сохранении блока `{% cut "" %}` редактор больше не подставляет подсказки вместо пустого заголовка или содержимого. Проверьте снимки Markdown.                           |
