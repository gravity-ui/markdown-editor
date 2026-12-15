# Changelog

## 1.0.0 (2026-12-14)


### ⚠ BREAKING CHANGES

* Import toolbar items from the package root and specs from /wysiwyg/specs.
* **i18n:** Toolbar labels and slash menu search now use the application language set by UIKit configure(). Separate languages for individual editors are no longer supported. Let the UIKit provider inherit lang and fallbackLang or pass the same values to both.
* **toolbar:** ToolbarDataType values now match their keys. Update saved toolbar presets and CSS selectors as shown in docs/how-to-customize-toolbars.md.
* **wysiwyg:** remove ReactRenderer compatibility re-exports ([#1692](https://github.com/gravity-ui/markdown-editor/issues/1692))
* replace TypeScript enums with constants and literal types ([#1682](https://github.com/gravity-ui/markdown-editor/issues/1682))
* **i18n:** share the UIKit language and translation keysets ([#1665](https://github.com/gravity-ui/markdown-editor/issues/1665))
* split editor exports by mode ([#1679](https://github.com/gravity-ui/markdown-editor/issues/1679))
* group editor sources by mode ([#1678](https://github.com/gravity-ui/markdown-editor/issues/1678))
* move Math extension to its own package and rename `@gravity-ui/markdown-editor-latex-extension` to `@gravity-ui/markdown-editor-yfm-latex-extension` ([#1637](https://github.com/gravity-ui/markdown-editor/issues/1637))
* migrate to Transform 5 and markdown-it 15 ([#1606](https://github.com/gravity-ui/markdown-editor/issues/1606))
* migrate to UIKit 8 ([#1408](https://github.com/gravity-ui/markdown-editor/issues/1408))
* require React 18 or 19 ([#1648](https://github.com/gravity-ui/markdown-editor/issues/1648))

### Features

* **i18n:** share the UIKit language and translation keysets ([#1665](https://github.com/gravity-ui/markdown-editor/issues/1665)) ([f4a6feb](https://github.com/gravity-ui/markdown-editor/commit/f4a6feb10c67b750547a213e76bcf6e47c11a052))
* **i18n:** use the app language for toolbars and slash menu search ([#1684](https://github.com/gravity-ui/markdown-editor/issues/1684)) ([f89c435](https://github.com/gravity-ui/markdown-editor/commit/f89c435c2d0482f7fb20714db67c430bdded3663))
* migrate to Transform 5 and markdown-it 15 ([#1606](https://github.com/gravity-ui/markdown-editor/issues/1606)) ([15e355a](https://github.com/gravity-ui/markdown-editor/commit/15e355a0dea2b7765c38d9283ed218d57fa66f73))
* migrate to UIKit 8 ([#1408](https://github.com/gravity-ui/markdown-editor/issues/1408)) ([b9b7ee8](https://github.com/gravity-ui/markdown-editor/commit/b9b7ee8c9aaf2c78858f12b8bd9bac83cb88535c))
* move Math extension to its own package ([#1637](https://github.com/gravity-ui/markdown-editor/issues/1637)) ([ace416d](https://github.com/gravity-ui/markdown-editor/commit/ace416db052859744e418c2880ffbb69a90f0c41))
* remove legacy /configs and /specs exports ([#1703](https://github.com/gravity-ui/markdown-editor/issues/1703)) ([f4d5c2e](https://github.com/gravity-ui/markdown-editor/commit/f4d5c2ea30972f167b215ffe4674f15947591998))
* replace TypeScript enums with constants and literal types ([#1682](https://github.com/gravity-ui/markdown-editor/issues/1682)) ([83dcc7f](https://github.com/gravity-ui/markdown-editor/commit/83dcc7f043b79aa3d061a0c4ec4bc32d9945837b))
* require React 18 or 19 ([#1648](https://github.com/gravity-ui/markdown-editor/issues/1648)) ([a3306c7](https://github.com/gravity-ui/markdown-editor/commit/a3306c74149072381367c2a4ca0699ecc82c803b))
* split editor exports by mode ([#1679](https://github.com/gravity-ui/markdown-editor/issues/1679)) ([7f290a0](https://github.com/gravity-ui/markdown-editor/commit/7f290a0ec39102de5c33a9858858517d4b7a0879))
* **toolbar:** rename item types and CSS classes ([#1687](https://github.com/gravity-ui/markdown-editor/issues/1687)) ([3cd01aa](https://github.com/gravity-ui/markdown-editor/commit/3cd01aa92b5d3b10598e3752460b1a53894c0482))
* **wysiwyg:** remove ReactRenderer compatibility re-exports ([#1692](https://github.com/gravity-ui/markdown-editor/issues/1692)) ([3511524](https://github.com/gravity-ui/markdown-editor/commit/35115242bba0382eb58d57b4e2f3de2a3f099517))


### Bug Fixes

* **deps:** raise the minimum UIKit version to 8.4.0 ([#1686](https://github.com/gravity-ui/markdown-editor/issues/1686)) ([21248f9](https://github.com/gravity-ui/markdown-editor/commit/21248f91bce8a505f52189449d915368d010ed45))


### Refactoring

* group editor sources by mode ([#1678](https://github.com/gravity-ui/markdown-editor/issues/1678)) ([8aa471b](https://github.com/gravity-ui/markdown-editor/commit/8aa471b896448e3786f00a0241aa38a40a314189))

## [0.1.1](https://github.com/gravity-ui/markdown-editor/compare/markdown-editor-latex-extension-v0.1.0...markdown-editor-latex-extension-v0.1.1) (2026-08-11)


### Features

* allow to use latex-extension v2 ([#1209](https://github.com/gravity-ui/markdown-editor/issues/1209)) ([4db7052](https://github.com/gravity-ui/markdown-editor/commit/4db7052f3f5c77dff7c961031e5e6192aabdaec9))

## 0.1.0 (2026-04-21)


### Features

* add latex-extension package (initial commit) ([eb1983c](https://github.com/gravity-ui/markdown-editor/commit/eb1983c722850b091e62d78fcfde4828f7dcf9e9))
