# Changelog

## 1.0.0 (2026-12-14)


### ⚠ BREAKING CHANGES

* Import toolbar items from the package root and specs from /wysiwyg/specs.
* **i18n:** Toolbar labels and slash menu search now use the application language set by UIKit configure(). Separate languages for individual editors are no longer supported. Let the UIKit provider inherit lang and fallbackLang or pass the same values to both.
* **i18n:** share the UIKit language and translation keysets ([#1665](https://github.com/gravity-ui/markdown-editor/issues/1665))
* split editor exports by mode ([#1679](https://github.com/gravity-ui/markdown-editor/issues/1679))
* group editor sources by mode ([#1678](https://github.com/gravity-ui/markdown-editor/issues/1678))
* remove the legacy editor viewer ([#1670](https://github.com/gravity-ui/markdown-editor/issues/1670))
* rename the Page Constructor editor package ([#1667](https://github.com/gravity-ui/markdown-editor/issues/1667))

### Features

* **i18n:** share the UIKit language and translation keysets ([#1665](https://github.com/gravity-ui/markdown-editor/issues/1665)) ([f4a6feb](https://github.com/gravity-ui/markdown-editor/commit/f4a6feb10c67b750547a213e76bcf6e47c11a052))
* **i18n:** use the app language for toolbars and slash menu search ([#1684](https://github.com/gravity-ui/markdown-editor/issues/1684)) ([f89c435](https://github.com/gravity-ui/markdown-editor/commit/f89c435c2d0482f7fb20714db67c430bdded3663))
* remove legacy /configs and /specs exports ([#1703](https://github.com/gravity-ui/markdown-editor/issues/1703)) ([f4d5c2e](https://github.com/gravity-ui/markdown-editor/commit/f4d5c2ea30972f167b215ffe4674f15947591998))
* remove the legacy editor viewer ([#1670](https://github.com/gravity-ui/markdown-editor/issues/1670)) ([6828143](https://github.com/gravity-ui/markdown-editor/commit/6828143bdb544840ab27aa7b31901d553c40a45d))
* rename the Page Constructor editor package ([#1667](https://github.com/gravity-ui/markdown-editor/issues/1667)) ([6b5e906](https://github.com/gravity-ui/markdown-editor/commit/6b5e9064fa05e699e8caac00075598ddb2b33db4))
* split editor exports by mode ([#1679](https://github.com/gravity-ui/markdown-editor/issues/1679)) ([7f290a0](https://github.com/gravity-ui/markdown-editor/commit/7f290a0ec39102de5c33a9858858517d4b7a0879))


### Bug Fixes

* **deps:** raise the minimum UIKit version to 8.4.0 ([#1686](https://github.com/gravity-ui/markdown-editor/issues/1686)) ([21248f9](https://github.com/gravity-ui/markdown-editor/commit/21248f91bce8a505f52189449d915368d010ed45))


### Refactoring

* group editor sources by mode ([#1678](https://github.com/gravity-ui/markdown-editor/issues/1678)) ([8aa471b](https://github.com/gravity-ui/markdown-editor/commit/8aa471b896448e3786f00a0241aa38a40a314189))

## [0.1.1](https://github.com/gravity-ui/markdown-editor/compare/markdown-editor-page-constructor-extension-v0.1.0...markdown-editor-page-constructor-extension-v0.1.1) (2026-10-02)


### Features

* export toolbar item configs for presets ([#1308](https://github.com/gravity-ui/markdown-editor/issues/1308)) ([e7acac8](https://github.com/gravity-ui/markdown-editor/commit/e7acac80d8c3e104518e5fd737f4fb92cb52cc42))


### Bug Fixes

* **toolbars:** make the gpt preset button match the old one ([#1310](https://github.com/gravity-ui/markdown-editor/issues/1310)) ([3c37542](https://github.com/gravity-ui/markdown-editor/commit/3c37542c01157526e14d708afb75f0fd3dba3109))


### Refactoring

* **demo:** build the demo toolbars from a preset ([#1309](https://github.com/gravity-ui/markdown-editor/issues/1309)) ([3db53da](https://github.com/gravity-ui/markdown-editor/commit/3db53da82ecbb027286ce3f018e07160eb6958e4))

## 0.1.0 (2026-04-27)


### Features

* added page-constructor extension (initial commit) ([#1096](https://github.com/gravity-ui/markdown-editor/issues/1096)) ([8020bc8](https://github.com/gravity-ui/markdown-editor/commit/8020bc8bd670416214928a545741d28d4dc45d18))
