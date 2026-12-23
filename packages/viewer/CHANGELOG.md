# Changelog

## [1.0.0](https://github.com/gravity-ui/markdown-editor/compare/markdown-viewer-v0.1.0...markdown-viewer-v1.0.0) (2026-12-14)


### ⚠ BREAKING CHANGES

* migrate to Transform 5 and markdown-it 15 ([#1606](https://github.com/gravity-ui/markdown-editor/issues/1606))
* migrate to UIKit 8 ([#1408](https://github.com/gravity-ui/markdown-editor/issues/1408))

### Features

* migrate to Transform 5 and markdown-it 15 ([#1606](https://github.com/gravity-ui/markdown-editor/issues/1606)) ([15e355a](https://github.com/gravity-ui/markdown-editor/commit/15e355a0dea2b7765c38d9283ed218d57fa66f73))
* migrate to UIKit 8 ([#1408](https://github.com/gravity-ui/markdown-editor/issues/1408)) ([b9b7ee8](https://github.com/gravity-ui/markdown-editor/commit/b9b7ee8c9aaf2c78858f12b8bd9bac83cb88535c))


### Bug Fixes

* **deps:** raise the minimum UIKit version to 8.4.0 ([#1686](https://github.com/gravity-ui/markdown-editor/issues/1686)) ([21248f9](https://github.com/gravity-ui/markdown-editor/commit/21248f91bce8a505f52189449d915368d010ed45))

## 0.1.0 (2026-12-10)


### Features

* add copy and wrap actions to YFM code blocks ([#1366](https://github.com/gravity-ui/markdown-editor/issues/1366)) ([dd10614](https://github.com/gravity-ui/markdown-editor/commit/dd10614a9e476beb237f617d730755115034f63a))
* add FilesGallery for images, videos, and files ([#1367](https://github.com/gravity-ui/markdown-editor/issues/1367)) ([14cd8e0](https://github.com/gravity-ui/markdown-editor/commit/14cd8e00ed7c656bbeae6b8b23138f5a1ea0c44f))
* add heading edit extension ([#1381](https://github.com/gravity-ui/markdown-editor/issues/1381)) ([4930f77](https://github.com/gravity-ui/markdown-editor/commit/4930f77670d8a7012149ea2e58af5df0c54cd36b))
* add heading link copy extension ([#1380](https://github.com/gravity-ui/markdown-editor/issues/1380)) ([8e5cc0f](https://github.com/gravity-ui/markdown-editor/commit/8e5cc0f1659d9df47ea49da150a035e3c4f2fcce))
* add keyboard controls to viewer galleries ([#1514](https://github.com/gravity-ui/markdown-editor/issues/1514)) ([ff11b34](https://github.com/gravity-ui/markdown-editor/commit/ff11b343f80de9cea2cb1b902cb1c1bc740fb749))
* add MarkdownViewer – HTML viewer with extension support ([#1359](https://github.com/gravity-ui/markdown-editor/issues/1359)) ([a5a3c4b](https://github.com/gravity-ui/markdown-editor/commit/a5a3c4b45b0713d5c6151df858dede34f150d4fe))
* add selector-based React slots with ViewerTargets ([#1360](https://github.com/gravity-ui/markdown-editor/issues/1360)) ([0d63ee2](https://github.com/gravity-ui/markdown-editor/commit/0d63ee269177371dd0acf98ddeea3952d843a57f))
* add YFM element reveal utility and extension ([#1447](https://github.com/gravity-ui/markdown-editor/issues/1447)) ([d252c66](https://github.com/gravity-ui/markdown-editor/commit/d252c66e346f180737f5e9f17e8149495ebcf0d1))
* **effects:** queue DOM changes by element and key ([#1551](https://github.com/gravity-ui/markdown-editor/issues/1551)) ([6cea5d8](https://github.com/gravity-ui/markdown-editor/commit/6cea5d89cf4ad981b2c49edd2a6cf0da9883dfdb))
* export cn and NAMESPACE for viewer extensions ([#1472](https://github.com/gravity-ui/markdown-editor/issues/1472)) ([d0c256d](https://github.com/gravity-ui/markdown-editor/commit/d0c256dd81be6599bda1aeb1feccb5c2de59815d))
* **slots:** let extensions share a slot on the same element ([#1550](https://github.com/gravity-ui/markdown-editor/issues/1550)) ([f518bba](https://github.com/gravity-ui/markdown-editor/commit/f518bba10538239c6e956d0e080dbf021d34589a))
* support typed custom cnYFM modifiers ([#1509](https://github.com/gravity-ui/markdown-editor/issues/1509)) ([d544d48](https://github.com/gravity-ui/markdown-editor/commit/d544d483c5aaa16bc3c0412521abc52fa67e031d))
* **viewer-targets:** pass DOM props to slots ([#1584](https://github.com/gravity-ui/markdown-editor/issues/1584)) ([2ece427](https://github.com/gravity-ui/markdown-editor/commit/2ece4279a9eb3ad31b33eaf547b2bf12c888f3be))
* **ViewerTargets:** add a mode to replace target content ([#1556](https://github.com/gravity-ui/markdown-editor/issues/1556)) ([8a3572d](https://github.com/gravity-ui/markdown-editor/commit/8a3572d91bde0bd95e5d45bb744f37409b74bd82))


### Bug Fixes

* **FilesGallery:** restore the chain icon for copying links ([#1589](https://github.com/gravity-ui/markdown-editor/issues/1589)) ([9f8f41a](https://github.com/gravity-ui/markdown-editor/commit/9f8f41a4cf077247466ce00d7be8ac9cc173dff7))
* **HeadingAnchors:** preserve scrolling to legacy anchors ([#1526](https://github.com/gravity-ui/markdown-editor/issues/1526)) ([d475f5a](https://github.com/gravity-ui/markdown-editor/commit/d475f5ad018ba7f7f8822cf01046dc08cd597e32))
* **headings:** preserve accessible names in Chromium and Firefox ([#1580](https://github.com/gravity-ui/markdown-editor/issues/1580)) ([dd08ce3](https://github.com/gravity-ui/markdown-editor/commit/dd08ce3f7e35b9a0f2671ed692a74fcfbe5bd4b7))
* **reveal:** respect nested viewer boundaries ([#1548](https://github.com/gravity-ui/markdown-editor/issues/1548)) ([98f46d0](https://github.com/gravity-ui/markdown-editor/commit/98f46d0850af3190dab96c47236804461329d10c))


### Refactoring

* **viewer:** use a separate CSS namespace ([#1439](https://github.com/gravity-ui/markdown-editor/issues/1439)) ([bb71049](https://github.com/gravity-ui/markdown-editor/commit/bb7104934a1317ff5028cc197fde20d78a49f932))
