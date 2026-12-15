# Changelog

## 0.1.0 (2026-12-14)


### ⚠ BREAKING CHANGES

* **i18n:** Toolbar labels and slash menu search now use the application language set by UIKit configure(). Separate languages for individual editors are no longer supported. Let the UIKit provider inherit lang and fallbackLang or pass the same values to both.
* **wysiwyg:** remove ReactRenderer compatibility re-exports ([#1692](https://github.com/gravity-ui/markdown-editor/issues/1692))
* **i18n:** share the UIKit language and translation keysets ([#1665](https://github.com/gravity-ui/markdown-editor/issues/1665))
* split editor exports by mode ([#1679](https://github.com/gravity-ui/markdown-editor/issues/1679))
* group editor sources by mode ([#1678](https://github.com/gravity-ui/markdown-editor/issues/1678))
* move GPT extension to its own package ([#1385](https://github.com/gravity-ui/markdown-editor/issues/1385))

### Features

* **i18n:** share the UIKit language and translation keysets ([#1665](https://github.com/gravity-ui/markdown-editor/issues/1665)) ([f4a6feb](https://github.com/gravity-ui/markdown-editor/commit/f4a6feb10c67b750547a213e76bcf6e47c11a052))
* **i18n:** use the app language for toolbars and slash menu search ([#1684](https://github.com/gravity-ui/markdown-editor/issues/1684)) ([f89c435](https://github.com/gravity-ui/markdown-editor/commit/f89c435c2d0482f7fb20714db67c430bdded3663))
* move GPT extension to its own package ([#1385](https://github.com/gravity-ui/markdown-editor/issues/1385)) ([116d7fc](https://github.com/gravity-ui/markdown-editor/commit/116d7fc892b5d77fa9ab9bb8064b1be0bb3f2fe9))
* split editor exports by mode ([#1679](https://github.com/gravity-ui/markdown-editor/issues/1679)) ([7f290a0](https://github.com/gravity-ui/markdown-editor/commit/7f290a0ec39102de5c33a9858858517d4b7a0879))
* **wysiwyg:** remove ReactRenderer compatibility re-exports ([#1692](https://github.com/gravity-ui/markdown-editor/issues/1692)) ([3511524](https://github.com/gravity-ui/markdown-editor/commit/35115242bba0382eb58d57b4e2f3de2a3f099517))


### Bug Fixes

* **deps:** raise the minimum UIKit version to 8.4.0 ([#1686](https://github.com/gravity-ui/markdown-editor/issues/1686)) ([21248f9](https://github.com/gravity-ui/markdown-editor/commit/21248f91bce8a505f52189449d915368d010ed45))


### Refactoring

* group editor sources by mode ([#1678](https://github.com/gravity-ui/markdown-editor/issues/1678)) ([8aa471b](https://github.com/gravity-ui/markdown-editor/commit/8aa471b896448e3786f00a0241aa38a40a314189))
