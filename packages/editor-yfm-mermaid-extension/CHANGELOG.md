# Changelog

## 1.0.0 (2026-12-14)


### ⚠ BREAKING CHANGES

* **i18n:** Toolbar labels and slash menu search now use the application language set by UIKit configure(). Separate languages for individual editors are no longer supported. Let the UIKit provider inherit lang and fallbackLang or pass the same values to both.
* remove the deprecated newCreated node attribute ([#1695](https://github.com/gravity-ui/markdown-editor/issues/1695))
* **wysiwyg:** remove ReactRenderer compatibility re-exports ([#1692](https://github.com/gravity-ui/markdown-editor/issues/1692))
* replace TypeScript enums with constants and literal types ([#1682](https://github.com/gravity-ui/markdown-editor/issues/1682))
* **i18n:** share the UIKit language and translation keysets ([#1665](https://github.com/gravity-ui/markdown-editor/issues/1665))
* split editor exports by mode ([#1679](https://github.com/gravity-ui/markdown-editor/issues/1679))
* group editor sources by mode ([#1678](https://github.com/gravity-ui/markdown-editor/issues/1678))
* move Mermaid extension to its own package ([#1330](https://github.com/gravity-ui/markdown-editor/issues/1330))

### Features

* **i18n:** share the UIKit language and translation keysets ([#1665](https://github.com/gravity-ui/markdown-editor/issues/1665)) ([f4a6feb](https://github.com/gravity-ui/markdown-editor/commit/f4a6feb10c67b750547a213e76bcf6e47c11a052))
* **i18n:** use the app language for toolbars and slash menu search ([#1684](https://github.com/gravity-ui/markdown-editor/issues/1684)) ([f89c435](https://github.com/gravity-ui/markdown-editor/commit/f89c435c2d0482f7fb20714db67c430bdded3663))
* move Mermaid extension to its own package ([#1330](https://github.com/gravity-ui/markdown-editor/issues/1330)) ([786931c](https://github.com/gravity-ui/markdown-editor/commit/786931c49d5bb839e867698fcc3cf7839e6d8ed8))
* remove the deprecated newCreated node attribute ([#1695](https://github.com/gravity-ui/markdown-editor/issues/1695)) ([37b5e42](https://github.com/gravity-ui/markdown-editor/commit/37b5e42011391f4f381d09d96daeb2d1a2bfa583))
* replace TypeScript enums with constants and literal types ([#1682](https://github.com/gravity-ui/markdown-editor/issues/1682)) ([83dcc7f](https://github.com/gravity-ui/markdown-editor/commit/83dcc7f043b79aa3d061a0c4ec4bc32d9945837b))
* split editor exports by mode ([#1679](https://github.com/gravity-ui/markdown-editor/issues/1679)) ([7f290a0](https://github.com/gravity-ui/markdown-editor/commit/7f290a0ec39102de5c33a9858858517d4b7a0879))
* **wysiwyg:** remove ReactRenderer compatibility re-exports ([#1692](https://github.com/gravity-ui/markdown-editor/issues/1692)) ([3511524](https://github.com/gravity-ui/markdown-editor/commit/35115242bba0382eb58d57b4e2f3de2a3f099517))


### Bug Fixes

* **deps:** raise the minimum UIKit version to 8.4.0 ([#1686](https://github.com/gravity-ui/markdown-editor/issues/1686)) ([21248f9](https://github.com/gravity-ui/markdown-editor/commit/21248f91bce8a505f52189449d915368d010ed45))


### Refactoring

* group editor sources by mode ([#1678](https://github.com/gravity-ui/markdown-editor/issues/1678)) ([8aa471b](https://github.com/gravity-ui/markdown-editor/commit/8aa471b896448e3786f00a0241aa38a40a314189))
