# Changelog

## [0.2.0](https://github.com/gravity-ui/markdown-editor/compare/markdown-plugin-banner-v0.1.3...markdown-plugin-banner-v0.2.0) (2026-12-15)


### ⚠ BREAKING CHANGES

* migrate to Transform 5 and markdown-it 15 ([#1606](https://github.com/gravity-ui/markdown-editor/issues/1606))

### Features

* **banner:** add automatic height and improve banner editing ([#1733](https://github.com/gravity-ui/markdown-editor/issues/1733)) ([0aecd10](https://github.com/gravity-ui/markdown-editor/commit/0aecd10140766d300273127d691772f37baf1a20))
* **banner:** allow plain text or a heading for the title ([#1481](https://github.com/gravity-ui/markdown-editor/issues/1481)) ([3caf4e4](https://github.com/gravity-ui/markdown-editor/commit/3caf4e4c57c4931302fb0ab6c88930c0ddbaa7b9))
* migrate to Transform 5 and markdown-it 15 ([#1606](https://github.com/gravity-ui/markdown-editor/issues/1606)) ([15e355a](https://github.com/gravity-ui/markdown-editor/commit/15e355a0dea2b7765c38d9283ed218d57fa66f73))


### Bug Fixes

* **banner:** keep one image and move extra images below the banner ([#1487](https://github.com/gravity-ui/markdown-editor/issues/1487)) ([c25225d](https://github.com/gravity-ui/markdown-editor/commit/c25225d6a8893c29ea59d15d71333f5a221dd118))


### Performance Improvements

* **banner:** skip unrelated text edits and process Markdown tokens once ([#1690](https://github.com/gravity-ui/markdown-editor/issues/1690)) ([6e3545f](https://github.com/gravity-ui/markdown-editor/commit/6e3545f00bb3728bde6ed50cc57a0b2b17df3c78))

## [0.1.3](https://github.com/gravity-ui/markdown-editor/compare/markdown-plugin-banner-v0.1.2...markdown-plugin-banner-v0.1.3) (2026-12-10)


### Features

* **banner:** limit the banner description to paragraphs, headings and text formats ([#1529](https://github.com/gravity-ui/markdown-editor/issues/1529)) ([86611a4](https://github.com/gravity-ui/markdown-editor/commit/86611a46cc828a2e09d2a13cc4add364639fb628))

## [0.1.2](https://github.com/gravity-ui/markdown-editor/compare/markdown-plugin-banner-v0.1.1...markdown-plugin-banner-v0.1.2) (2026-12-08)


### Features

* **banner:** add the :::banner-actions block for the banner buttons ([#1618](https://github.com/gravity-ui/markdown-editor/issues/1618)) ([bfb3119](https://github.com/gravity-ui/markdown-editor/commit/bfb31197a97438f0941ae9b86dc0bbddee4aae85))
* **banner:** keep buttons only in the banner actions ([#1276](https://github.com/gravity-ui/markdown-editor/issues/1276)) ([ad5e76f](https://github.com/gravity-ui/markdown-editor/commit/ad5e76ffcfc8c76efa44fb534430c18ef87b06f8))

## [0.1.1](https://github.com/gravity-ui/markdown-editor/compare/markdown-plugin-banner-v0.1.0...markdown-plugin-banner-v0.1.1) (2026-12-06)


### Features

* **banner:** add the mobile layout and match the spacing to the mockup ([#1600](https://github.com/gravity-ui/markdown-editor/issues/1600)) ([4f29d94](https://github.com/gravity-ui/markdown-editor/commit/4f29d945011b94e65aefe6c11e70d74391e28465))
* **banner:** align the banner content horizontally and vertically ([#1369](https://github.com/gravity-ui/markdown-editor/issues/1369)) ([407ea12](https://github.com/gravity-ui/markdown-editor/commit/407ea12405d17042ebf762c4aed183121f69ff51))
* **banner:** turn the title, the description, the buttons and the image on and off ([#1303](https://github.com/gravity-ui/markdown-editor/issues/1303)) ([177c838](https://github.com/gravity-ui/markdown-editor/commit/177c838a6a24ecd5012fddbab7288ac1cebb3014))

## 0.1.0 (2026-11-30)


### Features

* **banner:** add the banner background ([#1541](https://github.com/gravity-ui/markdown-editor/issues/1541)) ([8127eaf](https://github.com/gravity-ui/markdown-editor/commit/8127eafaf74a7bca7d365703a8bce6c096c30f77))
* **banner:** add the banner content directive ([#1483](https://github.com/gravity-ui/markdown-editor/issues/1483)) ([8075384](https://github.com/gravity-ui/markdown-editor/commit/8075384ff9cdccb9c613ca7610aec895ea19dff4))
* **banner:** add the banner image directive ([#1486](https://github.com/gravity-ui/markdown-editor/issues/1486)) ([5d911e3](https://github.com/gravity-ui/markdown-editor/commit/5d911e37b962bfb46a13a115bf2b526b2ad64d64))
* **banner:** add the banner title directive ([#1480](https://github.com/gravity-ui/markdown-editor/issues/1480)) ([3b43731](https://github.com/gravity-ui/markdown-editor/commit/3b437314a5a2df764100a5e034d3c6437382c4da))
* **banner:** add the inner padding and place the image on the right ([#1476](https://github.com/gravity-ui/markdown-editor/issues/1476)) ([4f55b0c](https://github.com/gravity-ui/markdown-editor/commit/4f55b0cf15540bdbf053be9a200611533ed7ee93))


### Bug Fixes

* **banner:** match the banner sizes and windows to the mockup ([#1555](https://github.com/gravity-ui/markdown-editor/issues/1555)) ([19536fb](https://github.com/gravity-ui/markdown-editor/commit/19536fbc3b05db5344b6485556722ae0e308eaf5))
* **Button:** keep the label color under project link styles ([#1515](https://github.com/gravity-ui/markdown-editor/issues/1515)) ([d9183f4](https://github.com/gravity-ui/markdown-editor/commit/d9183f4c0c42ad5952a941ecbe7d661903e40f36))


### Refactoring

* **banner:** share the attribute helpers of the banner and the button ([#1229](https://github.com/gravity-ui/markdown-editor/issues/1229)) ([d07213f](https://github.com/gravity-ui/markdown-editor/commit/d07213f6f968b90ca1519c0fb7f75d349050ea3c))
* rename the header blocks to banner ([#1516](https://github.com/gravity-ui/markdown-editor/issues/1516)) ([9061c2e](https://github.com/gravity-ui/markdown-editor/commit/9061c2ebd96c654c6573d192320d35c345c439cd))
