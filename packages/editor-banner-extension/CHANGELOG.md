# Changelog

## [0.2.0](https://github.com/gravity-ui/markdown-editor/compare/markdown-editor-banner-extension-v0.1.4...markdown-editor-banner-extension-v0.2.0) (2026-12-15)


### ⚠ BREAKING CHANGES

* **toolbar:** Toolbar and FlexToolbar no longer accept display, disableTooltip, disablePreview or disableHotkey. The ToolbarDisplay type was removed. Set mobile on the UIKit provider. ToolbarButtonView still accepts disableTooltip.
* **i18n:** Toolbar labels and slash menu search now use the application language set by UIKit configure(). Separate languages for individual editors are no longer supported. Let the UIKit provider inherit lang and fallbackLang or pass the same values to both.
* **toolbar:** Toolbar and FlexToolbar require events and focus. Rename onClick to onAction. Replace ReactNode and ReactNodeFn with ReactComponent and remove noRerenderOnUpdate.
* **wysiwyg:** remove ReactRenderer compatibility re-exports ([#1692](https://github.com/gravity-ui/markdown-editor/issues/1692))
* replace TypeScript enums with constants and literal types ([#1682](https://github.com/gravity-ui/markdown-editor/issues/1682))
* **i18n:** share the UIKit language and translation keysets ([#1665](https://github.com/gravity-ui/markdown-editor/issues/1665))
* split editor exports by mode ([#1679](https://github.com/gravity-ui/markdown-editor/issues/1679))
* group editor sources by mode ([#1678](https://github.com/gravity-ui/markdown-editor/issues/1678))
* move FoldingHeading extension to its own package ([#1465](https://github.com/gravity-ui/markdown-editor/issues/1465))
* migrate to UIKit 8 ([#1408](https://github.com/gravity-ui/markdown-editor/issues/1408))

### Features

* **banner:** add automatic height and improve banner editing ([#1733](https://github.com/gravity-ui/markdown-editor/issues/1733)) ([0aecd10](https://github.com/gravity-ui/markdown-editor/commit/0aecd10140766d300273127d691772f37baf1a20))
* **banner:** allow plain text or a heading for the title ([#1481](https://github.com/gravity-ui/markdown-editor/issues/1481)) ([3caf4e4](https://github.com/gravity-ui/markdown-editor/commit/3caf4e4c57c4931302fb0ab6c88930c0ddbaa7b9))
* **banner:** allow spaces between action buttons ([#1376](https://github.com/gravity-ui/markdown-editor/issues/1376)) ([f26408c](https://github.com/gravity-ui/markdown-editor/commit/f26408cb57b4237588d2b4ff14bfdab4740aac06))
* **i18n:** share the UIKit language and translation keysets ([#1665](https://github.com/gravity-ui/markdown-editor/issues/1665)) ([f4a6feb](https://github.com/gravity-ui/markdown-editor/commit/f4a6feb10c67b750547a213e76bcf6e47c11a052))
* **i18n:** use the app language for toolbars and slash menu search ([#1684](https://github.com/gravity-ui/markdown-editor/issues/1684)) ([f89c435](https://github.com/gravity-ui/markdown-editor/commit/f89c435c2d0482f7fb20714db67c430bdded3663))
* migrate to UIKit 8 ([#1408](https://github.com/gravity-ui/markdown-editor/issues/1408)) ([b9b7ee8](https://github.com/gravity-ui/markdown-editor/commit/b9b7ee8c9aaf2c78858f12b8bd9bac83cb88535c))
* move FoldingHeading extension to its own package ([#1465](https://github.com/gravity-ui/markdown-editor/issues/1465)) ([80fa07f](https://github.com/gravity-ui/markdown-editor/commit/80fa07feae4c8e6279387d4d4348dbd1c035d4e2))
* replace TypeScript enums with constants and literal types ([#1682](https://github.com/gravity-ui/markdown-editor/issues/1682)) ([83dcc7f](https://github.com/gravity-ui/markdown-editor/commit/83dcc7f043b79aa3d061a0c4ec4bc32d9945837b))
* split editor exports by mode ([#1679](https://github.com/gravity-ui/markdown-editor/issues/1679)) ([7f290a0](https://github.com/gravity-ui/markdown-editor/commit/7f290a0ec39102de5c33a9858858517d4b7a0879))
* **toolbar:** follow UIKit mobile mode ([#1699](https://github.com/gravity-ui/markdown-editor/issues/1699)) ([01d58e1](https://github.com/gravity-ui/markdown-editor/commit/01d58e1b4f690cfb495f48f73c8f9776dcb9e4b6))
* **toolbar:** require an explicit source for toolbar updates ([#1683](https://github.com/gravity-ui/markdown-editor/issues/1683)) ([afbafc7](https://github.com/gravity-ui/markdown-editor/commit/afbafc73b07903aabe14874a48a9877c72d09994))
* **wysiwyg:** remove ReactRenderer compatibility re-exports ([#1692](https://github.com/gravity-ui/markdown-editor/issues/1692)) ([3511524](https://github.com/gravity-ui/markdown-editor/commit/35115242bba0382eb58d57b4e2f3de2a3f099517))


### Bug Fixes

* **banner:** keep hidden parts and button switches in editor state ([#1688](https://github.com/gravity-ui/markdown-editor/issues/1688)) ([1efad58](https://github.com/gravity-ui/markdown-editor/commit/1efad5878e3764a985d3c7f895dd795fe4e1b772))
* **banner:** keep one image and move extra images below the banner ([#1487](https://github.com/gravity-ui/markdown-editor/issues/1487)) ([c25225d](https://github.com/gravity-ui/markdown-editor/commit/c25225d6a8893c29ea59d15d71333f5a221dd118))
* **banner:** keep only toolbar formats in pasted descriptions ([#1482](https://github.com/gravity-ui/markdown-editor/issues/1482)) ([ae7b6a2](https://github.com/gravity-ui/markdown-editor/commit/ae7b6a221284457c087b855f04c18963b232b3a0))
* **banner:** move across buttons without deleting them ([#1451](https://github.com/gravity-ui/markdown-editor/issues/1451)) ([17c917f](https://github.com/gravity-ui/markdown-editor/commit/17c917f200d207390ac45b55f454be37cd2dcf79))
* **deps:** raise the minimum UIKit version to 8.4.0 ([#1686](https://github.com/gravity-ui/markdown-editor/issues/1686)) ([21248f9](https://github.com/gravity-ui/markdown-editor/commit/21248f91bce8a505f52189449d915368d010ed45))
* **deps:** update ProseMirror, CodeMirror and Lezer ([#1669](https://github.com/gravity-ui/markdown-editor/issues/1669)) ([73be2a4](https://github.com/gravity-ui/markdown-editor/commit/73be2a4efb45d30216df2b21be146111a8b521c9))


### Refactoring

* **banner:** group editor commands by purpose ([#1689](https://github.com/gravity-ui/markdown-editor/issues/1689)) ([c918010](https://github.com/gravity-ui/markdown-editor/commit/c91801051fd4032a813e76f3de0e1364fd43ea6c))
* group editor sources by mode ([#1678](https://github.com/gravity-ui/markdown-editor/issues/1678)) ([8aa471b](https://github.com/gravity-ui/markdown-editor/commit/8aa471b896448e3786f00a0241aa38a40a314189))


### Performance Improvements

* **banner:** skip unrelated text edits and process Markdown tokens once ([#1690](https://github.com/gravity-ui/markdown-editor/issues/1690)) ([6e3545f](https://github.com/gravity-ui/markdown-editor/commit/6e3545f00bb3728bde6ed50cc57a0b2b17df3c78))

## [0.1.4](https://github.com/gravity-ui/markdown-editor/compare/markdown-editor-banner-extension-v0.1.3...markdown-editor-banner-extension-v0.1.4) (2026-12-10)


### Features

* **banner:** limit the banner description to paragraphs, headings and text formats ([#1529](https://github.com/gravity-ui/markdown-editor/issues/1529)) ([86611a4](https://github.com/gravity-ui/markdown-editor/commit/86611a46cc828a2e09d2a13cc4add364639fb628))

## [0.1.3](https://github.com/gravity-ui/markdown-editor/compare/markdown-editor-banner-extension-v0.1.2...markdown-editor-banner-extension-v0.1.3) (2026-12-08)


### Features

* **banner:** add the :::banner-actions block for the banner buttons ([#1618](https://github.com/gravity-ui/markdown-editor/issues/1618)) ([bfb3119](https://github.com/gravity-ui/markdown-editor/commit/bfb31197a97438f0941ae9b86dc0bbddee4aae85))
* **banner:** keep buttons only in the banner actions ([#1276](https://github.com/gravity-ui/markdown-editor/issues/1276)) ([ad5e76f](https://github.com/gravity-ui/markdown-editor/commit/ad5e76ffcfc8c76efa44fb534430c18ef87b06f8))
* disable banner insertion where the schema forbids it ([#1402](https://github.com/gravity-ui/markdown-editor/issues/1402)) ([2632711](https://github.com/gravity-ui/markdown-editor/commit/263271141a74ab1fbad817088a3c5e5134f386d6))

## [0.1.2](https://github.com/gravity-ui/markdown-editor/compare/markdown-editor-banner-extension-v0.1.1...markdown-editor-banner-extension-v0.1.2) (2026-12-07)


### Features

* **banner:** add the mobile layout and match the spacing to the mockup ([#1600](https://github.com/gravity-ui/markdown-editor/issues/1600)) ([4f29d94](https://github.com/gravity-ui/markdown-editor/commit/4f29d945011b94e65aefe6c11e70d74391e28465))
* **banner:** align the banner content horizontally and vertically ([#1369](https://github.com/gravity-ui/markdown-editor/issues/1369)) ([407ea12](https://github.com/gravity-ui/markdown-editor/commit/407ea12405d17042ebf762c4aed183121f69ff51))
* **banner:** raise the minimum editor version to 15.51.0 ([#1593](https://github.com/gravity-ui/markdown-editor/issues/1593)) ([ad26384](https://github.com/gravity-ui/markdown-editor/commit/ad26384222474e70489ba8da57d45eb7170d7fa1))
* **banner:** turn the title, the description, the buttons and the image on and off ([#1303](https://github.com/gravity-ui/markdown-editor/issues/1303)) ([177c838](https://github.com/gravity-ui/markdown-editor/commit/177c838a6a24ecd5012fddbab7288ac1cebb3014))

## [0.1.1](https://github.com/gravity-ui/markdown-editor/compare/markdown-editor-banner-extension-v0.1.0...markdown-editor-banner-extension-v0.1.1) (2026-12-01)


### Bug Fixes

* use explicit file extensions in banner editor imports ([#1574](https://github.com/gravity-ui/markdown-editor/issues/1574)) ([a664e50](https://github.com/gravity-ui/markdown-editor/commit/a664e50ee8864f1128d3a68a17fc436e90546558))

## 0.1.0 (2026-11-30)


### Features

* **banner:** add the banner background ([#1541](https://github.com/gravity-ui/markdown-editor/issues/1541)) ([8127eaf](https://github.com/gravity-ui/markdown-editor/commit/8127eafaf74a7bca7d365703a8bce6c096c30f77))
* **banner:** add the inner padding and place the image on the right ([#1476](https://github.com/gravity-ui/markdown-editor/issues/1476)) ([4f55b0c](https://github.com/gravity-ui/markdown-editor/commit/4f55b0cf15540bdbf053be9a200611533ed7ee93))
* **banner:** disable the banner settings that do not work yet ([#1534](https://github.com/gravity-ui/markdown-editor/issues/1534)) ([7bc858a](https://github.com/gravity-ui/markdown-editor/commit/7bc858abd3c69345a963b500e386f2ff1ec8976b))
* **banner:** edit the title size and color in the visual editor ([#1375](https://github.com/gravity-ui/markdown-editor/issues/1375)) ([ee814a1](https://github.com/gravity-ui/markdown-editor/commit/ee814a1d392d68454967f973ead33f15ad8bf0cd))
* **banner:** set the banner image by address or upload ([#1488](https://github.com/gravity-ui/markdown-editor/issues/1488)) ([5c556d5](https://github.com/gravity-ui/markdown-editor/commit/5c556d55f11a0fc507b7ebfd79d3cbfb2aba07bf))
* **banner:** share settings dialogs ([#1475](https://github.com/gravity-ui/markdown-editor/issues/1475)) ([705fdcf](https://github.com/gravity-ui/markdown-editor/commit/705fdcf7dfa29e9a50a0257b03fa2a44ac3bd439))


### Bug Fixes

* **Banner:** copy the block to the clipboard with the Gravity UI button ([#1521](https://github.com/gravity-ui/markdown-editor/issues/1521)) ([67e0557](https://github.com/gravity-ui/markdown-editor/commit/67e055780ee5e46a627c436b69223a74c3ab2198))
* **banner:** match the banner sizes and windows to the mockup ([#1555](https://github.com/gravity-ui/markdown-editor/issues/1555)) ([19536fb](https://github.com/gravity-ui/markdown-editor/commit/19536fbc3b05db5344b6485556722ae0e308eaf5))
* **banner:** preserve banner directives in the visual editor ([#1559](https://github.com/gravity-ui/markdown-editor/issues/1559)) ([23cab6d](https://github.com/gravity-ui/markdown-editor/commit/23cab6d39960f7ba79b710baec3894b8d8d2c90a))


### Refactoring

* **banner:** share the attribute helpers of the banner and the button ([#1229](https://github.com/gravity-ui/markdown-editor/issues/1229)) ([d07213f](https://github.com/gravity-ui/markdown-editor/commit/d07213f6f968b90ca1519c0fb7f75d349050ea3c))
* rename the header blocks to banner ([#1516](https://github.com/gravity-ui/markdown-editor/issues/1516)) ([9061c2e](https://github.com/gravity-ui/markdown-editor/commit/9061c2ebd96c654c6573d192320d35c345c439cd))
