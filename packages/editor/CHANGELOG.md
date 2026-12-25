# Changelog

## [16.1.0](https://github.com/gravity-ui/markdown-editor/compare/markdown-editor-v16.0.0...markdown-editor-v16.1.0) (2026-12-25)


### Features

* **YfmTable:** add cell alignment menus ([#1739](https://github.com/gravity-ui/markdown-editor/issues/1739)) ([54332ba](https://github.com/gravity-ui/markdown-editor/commit/54332bac33248a5be3e08d111ed664fef78e6642))
* **YfmTable:** inherit cell alignment when inserting rows and columns ([#1740](https://github.com/gravity-ui/markdown-editor/issues/1740)) ([3e8499a](https://github.com/gravity-ui/markdown-editor/commit/3e8499a17fc1fb866e91b130ab703c40833080a3))


### Bug Fixes

* mirror table cell selection borders in RTL ([#1746](https://github.com/gravity-ui/markdown-editor/issues/1746)) ([ff9389e](https://github.com/gravity-ui/markdown-editor/commit/ff9389ecba8fd7d51fd7c28d7bf5dde44c5ccdfe))
* support RTL keyboard navigation in tables ([#1747](https://github.com/gravity-ui/markdown-editor/issues/1747)) ([5beed9c](https://github.com/gravity-ui/markdown-editor/commit/5beed9c70299d280718ca0175a699576dd9ec733))
* **YfmTable:** align row drag previews and clean up on editor destroy ([#1753](https://github.com/gravity-ui/markdown-editor/issues/1753)) ([74a6962](https://github.com/gravity-ui/markdown-editor/commit/74a6962f5f7f129d43e4a739101a87d527083f9d))
* **YfmTable:** keep row and column formatting menus up to date ([#1748](https://github.com/gravity-ui/markdown-editor/issues/1748)) ([f450f70](https://github.com/gravity-ui/markdown-editor/commit/f450f704b0f85374273df9667fe5804bf0a871a1))
* **YfmTable:** keep submenus open during diagonal mouse movement ([#1749](https://github.com/gravity-ui/markdown-editor/issues/1749)) ([f7edb2e](https://github.com/gravity-ui/markdown-editor/commit/f7edb2e23519ad662c4408282e92cd049a98c903))
* **YfmTable:** mirror cell submenus in RTL ([#1742](https://github.com/gravity-ui/markdown-editor/issues/1742)) ([8125307](https://github.com/gravity-ui/markdown-editor/commit/812530793f4ec3e2f02c228e1a2c25dd8df8f489))
* **YfmTable:** mirror table controls in RTL ([#1743](https://github.com/gravity-ui/markdown-editor/issues/1743)) ([9ba8f1f](https://github.com/gravity-ui/markdown-editor/commit/9ba8f1fdbf8184758fa11ce2bafb99e6cf0c529c))
* **YfmTable:** support column drag and drop in RTL ([#1744](https://github.com/gravity-ui/markdown-editor/issues/1744)) ([f37a1be](https://github.com/gravity-ui/markdown-editor/commit/f37a1be4eaab0dcfdc9ecb6c73db6b01ca1804ad))

## [16.0.0](https://github.com/gravity-ui/markdown-editor/compare/markdown-editor-v15.53.0...markdown-editor-v16.0.0) (2026-12-14)


### ⚠ BREAKING CHANGES

* **Checkbox:** Remove checkbox.multiline from your configuration. Checkbox labels now always support line breaks.
* **Checkbox:** Checkbox no longer uses g-md-checkbox, g-md-checkbox__input or g-md-checkbox__label. Update custom CSS to target .checkbox and its children.
* **toolbar:** Configure the selection toolbar and slash menu with toolbarsPreset.orders.wysiwygSelection and toolbarsPreset.orders.wysiwygSlash on MarkdownEditorView. The editor ignores selectionContext.config and commandMenu.actions in wysiwygConfig.extensionOptions.
* **toolbar:** Toolbar and FlexToolbar no longer accept display, disableTooltip, disablePreview or disableHotkey. The ToolbarDisplay type was removed. Set mobile on the UIKit provider. ToolbarButtonView still accepts disableTooltip.
* **i18n:** Toolbar labels and slash menu search now use the application language set by UIKit configure(). Separate languages for individual editors are no longer supported. Let the UIKit provider inherit lang and fallbackLang or pass the same values to both.
* **toolbar:** Toolbar and FlexToolbar require events and focus. Rename onClick to onAction. Replace ReactNode and ReactNodeFn with ReactComponent and remove noRerenderOnUpdate.
* **CodeBlock:** Replace lineNumbers.showByDefault with lineNumbersByDefault. Remove lineNumbers.enabled, lineWrapping.enabled and the LineNumbersOptions type. The toolbar always shows both toggles. Line numbers and line wrapping are off by default.
* **toolbar:** ToolbarDataType values now match their keys. Update saved toolbar presets and CSS selectors as shown in docs/how-to-customize-toolbars.md.
* **settings:** rename settingsVisible to settings in MarkdownEditorView ([#1696](https://github.com/gravity-ui/markdown-editor/issues/1696))
* **toolbars:** remove legacy action names ([#1693](https://github.com/gravity-ui/markdown-editor/issues/1693))
* **wysiwyg:** remove ReactRenderer compatibility re-exports ([#1692](https://github.com/gravity-ui/markdown-editor/issues/1692))
* replace TypeScript enums with constants and literal types ([#1682](https://github.com/gravity-ui/markdown-editor/issues/1682))
* **i18n:** share the UIKit language and translation keysets ([#1665](https://github.com/gravity-ui/markdown-editor/issues/1665))
* read mobile mode from the UIKit provider ([#1664](https://github.com/gravity-ui/markdown-editor/issues/1664))
* split editor exports by mode ([#1679](https://github.com/gravity-ui/markdown-editor/issues/1679))
* group editor sources by mode ([#1678](https://github.com/gravity-ui/markdown-editor/issues/1678))
* remove the legacy editor viewer ([#1670](https://github.com/gravity-ui/markdown-editor/issues/1670))
* **logging:** remove the global logger and rename Logger2 to Logger ([#1666](https://github.com/gravity-ui/markdown-editor/issues/1666))
* move YfmHtmlBlock extension to its own package ([#1638](https://github.com/gravity-ui/markdown-editor/issues/1638))
* move Math extension to its own package ([#1637](https://github.com/gravity-ui/markdown-editor/issues/1637))
* move FoldingHeading extension to its own package ([#1465](https://github.com/gravity-ui/markdown-editor/issues/1465))
* move QuoteLink extension to its own package ([#1464](https://github.com/gravity-ui/markdown-editor/issues/1464))
* move Mermaid extension to its own package ([#1330](https://github.com/gravity-ui/markdown-editor/issues/1330))
* move GPT extension to its own package ([#1385](https://github.com/gravity-ui/markdown-editor/issues/1385))
* **toolbar:** remove the deprecated config props ([#1641](https://github.com/gravity-ui/markdown-editor/issues/1641))
* remove the serializeForClipboard helper ([#1640](https://github.com/gravity-ui/markdown-editor/issues/1640))
* replace lodash with es-toolkit ([#1639](https://github.com/gravity-ui/markdown-editor/issues/1639))
* **core:** remove combined specs from the extension API ([#1258](https://github.com/gravity-ui/markdown-editor/issues/1258))
* remove deprecated node view options ([#1264](https://github.com/gravity-ui/markdown-editor/issues/1264))
* **YfmTable:** preserve horizontal and vertical cell alignment ([#1631](https://github.com/gravity-ui/markdown-editor/issues/1631))
* **images:** write dimensions as Markdown attributes ([#1630](https://github.com/gravity-ui/markdown-editor/issues/1630))
* **YfmTable:** enable cell attributes and background controls by default ([#1632](https://github.com/gravity-ui/markdown-editor/issues/1632))
* migrate to Transform 5 and markdown-it 15 ([#1606](https://github.com/gravity-ui/markdown-editor/issues/1606))
* migrate to UIKit 8 ([#1408](https://github.com/gravity-ui/markdown-editor/issues/1408))
* require React 18 or 19 ([#1648](https://github.com/gravity-ui/markdown-editor/issues/1648))
* remove generic Markdown attributes from the editor ([#1612](https://github.com/gravity-ui/markdown-editor/issues/1612))

### Features

* **Checkbox:** enable multiline labels by default ([#1700](https://github.com/gravity-ui/markdown-editor/issues/1700)) ([cdd29e4](https://github.com/gravity-ui/markdown-editor/commit/cdd29e4ca543efc2869a91489387790d3fb7da62))
* **Checkbox:** use Transform styles and preserve formatting on paste ([#1701](https://github.com/gravity-ui/markdown-editor/issues/1701)) ([a6b6a38](https://github.com/gravity-ui/markdown-editor/commit/a6b6a382e475ca4a5703a762697ae831581a3143))
* **CodeBlock:** simplify line number and wrapping options ([#1698](https://github.com/gravity-ui/markdown-editor/issues/1698)) ([121400a](https://github.com/gravity-ui/markdown-editor/commit/121400ad286871ad9eb04c8e3c3e2e77a41aeb2c))
* **core:** remove combined specs from the extension API ([#1258](https://github.com/gravity-ui/markdown-editor/issues/1258)) ([dcb60ef](https://github.com/gravity-ui/markdown-editor/commit/dcb60ef6628b5902b0a76bff7ffe2cc377e44ce2))
* **i18n:** share the UIKit language and translation keysets ([#1665](https://github.com/gravity-ui/markdown-editor/issues/1665)) ([f4a6feb](https://github.com/gravity-ui/markdown-editor/commit/f4a6feb10c67b750547a213e76bcf6e47c11a052))
* **i18n:** use the app language for toolbars and slash menu search ([#1684](https://github.com/gravity-ui/markdown-editor/issues/1684)) ([f89c435](https://github.com/gravity-ui/markdown-editor/commit/f89c435c2d0482f7fb20714db67c430bdded3663))
* **images:** write dimensions as Markdown attributes ([#1630](https://github.com/gravity-ui/markdown-editor/issues/1630)) ([7065b26](https://github.com/gravity-ui/markdown-editor/commit/7065b264b2884171018d83499c082f4441f07a32))
* **logging:** remove the global logger and rename Logger2 to Logger ([#1666](https://github.com/gravity-ui/markdown-editor/issues/1666)) ([6fc81fb](https://github.com/gravity-ui/markdown-editor/commit/6fc81fbd2b6e696e100965d16bac23b0cafe7721))
* migrate to Transform 5 and markdown-it 15 ([#1606](https://github.com/gravity-ui/markdown-editor/issues/1606)) ([15e355a](https://github.com/gravity-ui/markdown-editor/commit/15e355a0dea2b7765c38d9283ed218d57fa66f73))
* migrate to UIKit 8 ([#1408](https://github.com/gravity-ui/markdown-editor/issues/1408)) ([b9b7ee8](https://github.com/gravity-ui/markdown-editor/commit/b9b7ee8c9aaf2c78858f12b8bd9bac83cb88535c))
* move FoldingHeading extension to its own package ([#1465](https://github.com/gravity-ui/markdown-editor/issues/1465)) ([80fa07f](https://github.com/gravity-ui/markdown-editor/commit/80fa07feae4c8e6279387d4d4348dbd1c035d4e2))
* move GPT extension to its own package ([#1385](https://github.com/gravity-ui/markdown-editor/issues/1385)) ([116d7fc](https://github.com/gravity-ui/markdown-editor/commit/116d7fc892b5d77fa9ab9bb8064b1be0bb3f2fe9))
* move Math extension to its own package ([#1637](https://github.com/gravity-ui/markdown-editor/issues/1637)) ([ace416d](https://github.com/gravity-ui/markdown-editor/commit/ace416db052859744e418c2880ffbb69a90f0c41))
* move Mermaid extension to its own package ([#1330](https://github.com/gravity-ui/markdown-editor/issues/1330)) ([786931c](https://github.com/gravity-ui/markdown-editor/commit/786931c49d5bb839e867698fcc3cf7839e6d8ed8))
* move QuoteLink extension to its own package ([#1464](https://github.com/gravity-ui/markdown-editor/issues/1464)) ([cb6d386](https://github.com/gravity-ui/markdown-editor/commit/cb6d3861d77b88716c856d9c11f27ae3967e2141))
* move YfmHtmlBlock extension to its own package ([#1638](https://github.com/gravity-ui/markdown-editor/issues/1638)) ([3aa5a8e](https://github.com/gravity-ui/markdown-editor/commit/3aa5a8ef869b49b1ddae3668793a5c1ced38a013))
* read mobile mode from the UIKit provider ([#1664](https://github.com/gravity-ui/markdown-editor/issues/1664)) ([4375cf1](https://github.com/gravity-ui/markdown-editor/commit/4375cf1485c4e9a785cb587e4d2ee1fbb42ee341))
* remove deprecated node view options ([#1264](https://github.com/gravity-ui/markdown-editor/issues/1264)) ([2fb0550](https://github.com/gravity-ui/markdown-editor/commit/2fb0550c004f255a87e3e3def6fd053dfa027a9c))
* remove generic Markdown attributes from the editor ([#1612](https://github.com/gravity-ui/markdown-editor/issues/1612)) ([1cf234e](https://github.com/gravity-ui/markdown-editor/commit/1cf234ea44be34f5f2704b45f0ff63d6ffc8bd0c))
* remove the legacy editor viewer ([#1670](https://github.com/gravity-ui/markdown-editor/issues/1670)) ([6828143](https://github.com/gravity-ui/markdown-editor/commit/6828143bdb544840ab27aa7b31901d553c40a45d))
* remove the serializeForClipboard helper ([#1640](https://github.com/gravity-ui/markdown-editor/issues/1640)) ([f49412c](https://github.com/gravity-ui/markdown-editor/commit/f49412c711471cc90b81eb2ce8c944e1c5f05dae))
* replace TypeScript enums with constants and literal types ([#1682](https://github.com/gravity-ui/markdown-editor/issues/1682)) ([83dcc7f](https://github.com/gravity-ui/markdown-editor/commit/83dcc7f043b79aa3d061a0c4ec4bc32d9945837b))
* require React 18 or 19 ([#1648](https://github.com/gravity-ui/markdown-editor/issues/1648)) ([a3306c7](https://github.com/gravity-ui/markdown-editor/commit/a3306c74149072381367c2a4ca0699ecc82c803b))
* **settings:** rename settingsVisible to settings in MarkdownEditorView ([#1696](https://github.com/gravity-ui/markdown-editor/issues/1696)) ([3b38f2a](https://github.com/gravity-ui/markdown-editor/commit/3b38f2a1688efd46d37f417de090382371f9d7df))
* split editor exports by mode ([#1679](https://github.com/gravity-ui/markdown-editor/issues/1679)) ([7f290a0](https://github.com/gravity-ui/markdown-editor/commit/7f290a0ec39102de5c33a9858858517d4b7a0879))
* **toolbar:** follow UIKit mobile mode ([#1699](https://github.com/gravity-ui/markdown-editor/issues/1699)) ([01d58e1](https://github.com/gravity-ui/markdown-editor/commit/01d58e1b4f690cfb495f48f73c8f9776dcb9e4b6))
* **toolbar:** remove legacy contextual toolbar options from wysiwygConfig ([#1702](https://github.com/gravity-ui/markdown-editor/issues/1702)) ([53ab930](https://github.com/gravity-ui/markdown-editor/commit/53ab930d74cb4eae17e8228e6496c47be8e8dc60))
* **toolbar:** remove the deprecated config props ([#1641](https://github.com/gravity-ui/markdown-editor/issues/1641)) ([fc8a548](https://github.com/gravity-ui/markdown-editor/commit/fc8a548934533db6cf8d60308015dbfd812693b5))
* **toolbar:** rename item types and CSS classes ([#1687](https://github.com/gravity-ui/markdown-editor/issues/1687)) ([3cd01aa](https://github.com/gravity-ui/markdown-editor/commit/3cd01aa92b5d3b10598e3752460b1a53894c0482))
* **toolbar:** require an explicit source for toolbar updates ([#1683](https://github.com/gravity-ui/markdown-editor/issues/1683)) ([afbafc7](https://github.com/gravity-ui/markdown-editor/commit/afbafc73b07903aabe14874a48a9877c72d09994))
* **toolbars:** remove legacy action names ([#1693](https://github.com/gravity-ui/markdown-editor/issues/1693)) ([03ad5c0](https://github.com/gravity-ui/markdown-editor/commit/03ad5c00ca95fb682fa3b6b95c5d1278e28e6a99))
* **wysiwyg:** remove ReactRenderer compatibility re-exports ([#1692](https://github.com/gravity-ui/markdown-editor/issues/1692)) ([3511524](https://github.com/gravity-ui/markdown-editor/commit/35115242bba0382eb58d57b4e2f3de2a3f099517))
* **YfmTable:** enable cell attributes and background controls by default ([#1632](https://github.com/gravity-ui/markdown-editor/issues/1632)) ([85de0e8](https://github.com/gravity-ui/markdown-editor/commit/85de0e83e997e92a1f44e82539d32afed3630fd0))
* **YfmTable:** preserve horizontal and vertical cell alignment ([#1631](https://github.com/gravity-ui/markdown-editor/issues/1631)) ([2ab815a](https://github.com/gravity-ui/markdown-editor/commit/2ab815ab0c3a56e921c36bcad8903073fee30456))


### Bug Fixes

* **deps:** raise the minimum UIKit version to 8.4.0 ([#1686](https://github.com/gravity-ui/markdown-editor/issues/1686)) ([21248f9](https://github.com/gravity-ui/markdown-editor/commit/21248f91bce8a505f52189449d915368d010ed45))
* **deps:** update ProseMirror, CodeMirror and Lezer ([#1669](https://github.com/gravity-ui/markdown-editor/issues/1669)) ([73be2a4](https://github.com/gravity-ui/markdown-editor/commit/73be2a4efb45d30216df2b21be146111a8b521c9))
* **YfmCut:** keep empty titles and bodies empty in Markdown ([#1649](https://github.com/gravity-ui/markdown-editor/issues/1649)) ([d9bc760](https://github.com/gravity-ui/markdown-editor/commit/d9bc76085d48e10f5d6b1a3ce29246d6f016b4da))
* **YfmNote:** preserve empty note titles and bodies in Markdown ([#1615](https://github.com/gravity-ui/markdown-editor/issues/1615)) ([a2b0c7b](https://github.com/gravity-ui/markdown-editor/commit/a2b0c7b068b71260426329afa94e4c21af053099))


### Refactoring

* group editor sources by mode ([#1678](https://github.com/gravity-ui/markdown-editor/issues/1678)) ([8aa471b](https://github.com/gravity-ui/markdown-editor/commit/8aa471b896448e3786f00a0241aa38a40a314189))
* replace lodash with es-toolkit ([#1639](https://github.com/gravity-ui/markdown-editor/issues/1639)) ([3930c1f](https://github.com/gravity-ui/markdown-editor/commit/3930c1f485bc75d62b18b5fd385b60669d9fd776))

## [15.53.0](https://github.com/gravity-ui/markdown-editor/compare/markdown-editor-v15.52.0...markdown-editor-v15.53.0) (2026-12-10)


### Features

* **toolbar:** make the sticky top gap configurable ([#1588](https://github.com/gravity-ui/markdown-editor/issues/1588)) ([491361a](https://github.com/gravity-ui/markdown-editor/commit/491361af146e71b862662d68b6ad13f53931d568))
* **view:** deprecate the editor view API ([#1646](https://github.com/gravity-ui/markdown-editor/issues/1646)) ([d8eb187](https://github.com/gravity-ui/markdown-editor/commit/d8eb18760986a743e02632eba28ac65bcbe90c75))


### Bug Fixes

* **i18n:** localize editor error messages ([#1591](https://github.com/gravity-ui/markdown-editor/issues/1591)) ([c071ab6](https://github.com/gravity-ui/markdown-editor/commit/c071ab630ffd0567e880404f7de9c4882a690056))

## [15.52.0](https://github.com/gravity-ui/markdown-editor/compare/markdown-editor-v15.51.0...markdown-editor-v15.52.0) (2026-12-08)


### Features

* disable insert and format actions where the schema does not accept their node or mark ([#1527](https://github.com/gravity-ui/markdown-editor/issues/1527)) ([9fc1399](https://github.com/gravity-ui/markdown-editor/commit/9fc139949accccd1c0e295d8c5966c0bff6525b2))
* **tables:** copy, cut, paste and delete selected cells ([#1505](https://github.com/gravity-ui/markdown-editor/issues/1505)) ([c392708](https://github.com/gravity-ui/markdown-editor/commit/c3927086891f311122ace10b2ab4bc1443c53c12))
* **wysiwyg:** add cell selection for Markdown and YFM tables ([#1256](https://github.com/gravity-ui/markdown-editor/issues/1256)) ([da95d99](https://github.com/gravity-ui/markdown-editor/commit/da95d999d1b53507ca9f4848ca9aa84f0e69bd57))
* **YfmTable:** add controls for selected cells ([#1540](https://github.com/gravity-ui/markdown-editor/issues/1540)) ([73055ab](https://github.com/gravity-ui/markdown-editor/commit/73055ab44034cf8fae2d365b47bc1701b4098131))
* **YfmTable:** add duplication and update removal icons ([#1590](https://github.com/gravity-ui/markdown-editor/issues/1590)) ([f5ef745](https://github.com/gravity-ui/markdown-editor/commit/f5ef7455750a56e732dd3c57275cf7068792dd52))
* **YfmTable:** merge and split selected cells ([#1554](https://github.com/gravity-ui/markdown-editor/issues/1554)) ([d1b5568](https://github.com/gravity-ui/markdown-editor/commit/d1b5568afdc8008a3ada89a8af85f0eda42141a6))


### Bug Fixes

* **tables:** preserve cell selections during drag and table content on paste ([#1623](https://github.com/gravity-ui/markdown-editor/issues/1623)) ([621238d](https://github.com/gravity-ui/markdown-editor/commit/621238d9f8ea0e0afa9b8e07c7469e2d2b29d723))

## [15.51.0](https://github.com/gravity-ui/markdown-editor/compare/markdown-editor-v15.50.0...markdown-editor-v15.51.0) (2026-12-01)


### Features

* add experimental Tab navigation mode ([#1455](https://github.com/gravity-ui/markdown-editor/issues/1455)) ([62c41fe](https://github.com/gravity-ui/markdown-editor/commit/62c41feb3502374783fc4cacbcdac25b570460e8))
* **Clipboard:** add a versioned format for clipboard metadata ([b72dc07](https://github.com/gravity-ui/markdown-editor/commit/b72dc07a8ae63b1cfe80ddf5e8bc8a4c3d670776))
* **Image:** add the fields, multiple and accept options to the image form ([#1546](https://github.com/gravity-ui/markdown-editor/issues/1546)) ([0f08aa7](https://github.com/gravity-ui/markdown-editor/commit/0f08aa76b4dbb254113fa74d45bd3a2faeab790b))
* support reactive contenteditable attributes ([#1398](https://github.com/gravity-ui/markdown-editor/issues/1398)) ([3eb83f8](https://github.com/gravity-ui/markdown-editor/commit/3eb83f866d8ab013d81825a71c996355f08a6c3e))


### Bug Fixes

* **Checkbox:** preserve checked state and label formatting on HTML paste ([#1513](https://github.com/gravity-ui/markdown-editor/issues/1513)) ([df414b2](https://github.com/gravity-ui/markdown-editor/commit/df414b2a586af109ae305125aae06178a0e94240))
* **Clipboard:** keep the list when copying a list item with nested items ([#1511](https://github.com/gravity-ui/markdown-editor/issues/1511)) ([08f1503](https://github.com/gravity-ui/markdown-editor/commit/08f150317b25e170543a7e480ec573925b04f912))
* **Clipboard:** preserve the document and clipboard on read-only cut ([#1501](https://github.com/gravity-ui/markdown-editor/issues/1501)) ([e1ef489](https://github.com/gravity-ui/markdown-editor/commit/e1ef489e99de88b685d3aa19ed758da3bf67d389))
* **Color:** report mixed colors in text selections ([#1503](https://github.com/gravity-ui/markdown-editor/issues/1503)) ([6e6e6a9](https://github.com/gravity-ui/markdown-editor/commit/6e6e6a93c8ec4127b71e2c0c7905708a9c75ef14))
* correct editor wrapper semantics and restore preview submit ([#1435](https://github.com/gravity-ui/markdown-editor/issues/1435)) ([226247b](https://github.com/gravity-ui/markdown-editor/commit/226247bcca43b93df9c5a53f4c9f9f7713d69134))
* keep all rows and cell styles when importing HTML into YFM tables ([#1499](https://github.com/gravity-ui/markdown-editor/issues/1499)) ([70fae6b](https://github.com/gravity-ui/markdown-editor/commit/70fae6b6f31884a46a85ae1ae2b8e36fdb6e663f))
* **marks:** inspect every range in the selection ([#1504](https://github.com/gravity-ui/markdown-editor/issues/1504)) ([eecfdba](https://github.com/gravity-ui/markdown-editor/commit/eecfdba1e1d3f26334ae7ca2549805c0a9851d59))
* run enabled toolbar list items from the keyboard ([#1518](https://github.com/gravity-ui/markdown-editor/issues/1518)) ([35a065f](https://github.com/gravity-ui/markdown-editor/commit/35a065ff0c601a992e9a12e5aa994fa3875d1461))
* skip cursor-only insertion actions when content is selected ([#1502](https://github.com/gravity-ui/markdown-editor/issues/1502)) ([5bff922](https://github.com/gravity-ui/markdown-editor/commit/5bff922e3d019b0e66f9f7d5ceb203437acb9c4f))
* **tables:** reject invalid cell spans and overlapping cells ([#1500](https://github.com/gravity-ui/markdown-editor/issues/1500)) ([b9b7bb3](https://github.com/gravity-ui/markdown-editor/commit/b9b7bb302273c3ea40989ccccee880946b1de11e))
* **view:** label the code block text wrapping button ([#1537](https://github.com/gravity-ui/markdown-editor/issues/1537)) ([dba6d33](https://github.com/gravity-ui/markdown-editor/commit/dba6d33738aa0cb12ded917377382bc6bc23318a))
* **YfmTable:** keep pasted YFM header and body rows in one table ([#1428](https://github.com/gravity-ui/markdown-editor/issues/1428)) ([d6965bf](https://github.com/gravity-ui/markdown-editor/commit/d6965bf0ea1e1db30a23ee079f9a5a9f449d931c))
* **YfmTable:** navigate merged cells by logical column ([#1458](https://github.com/gravity-ui/markdown-editor/issues/1458)) ([a30417d](https://github.com/gravity-ui/markdown-editor/commit/a30417d2a7f0f18c7be327ae4ae48620f1d249e8))
* **YfmTable:** preserve rows fully covered by rowspan ([#1456](https://github.com/gravity-ui/markdown-editor/issues/1456)) ([25f2b5f](https://github.com/gravity-ui/markdown-editor/commit/25f2b5f04f8e6b9fda6f5d7cf0706a847512b742))


### Refactoring

* **SelectionContext:** resolve toolbar visibility before opening ([#1425](https://github.com/gravity-ui/markdown-editor/issues/1425)) ([2e9578f](https://github.com/gravity-ui/markdown-editor/commit/2e9578fe4b0c0ff1a8dec0ff688634153633a651))

## [15.50.0](https://github.com/gravity-ui/markdown-editor/compare/markdown-editor-v15.49.0...markdown-editor-v15.50.0) (2026-11-10)


### Features

* add emoji suggestions in markup mode and shared editor config ([#1383](https://github.com/gravity-ui/markdown-editor/issues/1383)) ([098146e](https://github.com/gravity-ui/markdown-editor/commit/098146e296549bd3c23b201d5e61fb74897120a9))
* **toolbars:** add separate WYSIWYG and markup toolbar presets ([#1407](https://github.com/gravity-ui/markdown-editor/issues/1407)) ([c1d6375](https://github.com/gravity-ui/markdown-editor/commit/c1d63759aff2b70ec3a1db1487819060b6d3b572))


### Bug Fixes

* **bundle:** recover from failed mode changes ([#1405](https://github.com/gravity-ui/markdown-editor/issues/1405)) ([21d2dd7](https://github.com/gravity-ui/markdown-editor/commit/21d2dd765eebcb37647df2e697be0ece57af9633))
* **core:** preserve multiline text and formatting in serializer ([#1391](https://github.com/gravity-ui/markdown-editor/issues/1391)) ([2efd3b0](https://github.com/gravity-ui/markdown-editor/commit/2efd3b01a4e2be6a874c3a1efe6386172c823a0a))
* **core:** preserve serializer formatting across whitespace and inline code ([#1388](https://github.com/gravity-ui/markdown-editor/issues/1388)) ([3a50b6e](https://github.com/gravity-ui/markdown-editor/commit/3a50b6eb77cfad25675b3382613b3e03223101a0))
* **core:** preserve Unicode indentation and line-start text in serializer ([#1418](https://github.com/gravity-ui/markdown-editor/issues/1418)) ([5e1c772](https://github.com/gravity-ui/markdown-editor/commit/5e1c772dc7abeb4b6b428bd816e73801ca6650df))
* **core:** prevent indented paragraphs from becoming code blocks in serializer ([#1414](https://github.com/gravity-ui/markdown-editor/issues/1414)) ([01ea65a](https://github.com/gravity-ui/markdown-editor/commit/01ea65ab362ca414f7f12e1cbb3688328734c427))
* **Link:** enable link creation for a single character ([#1321](https://github.com/gravity-ui/markdown-editor/issues/1321)) ([420acbc](https://github.com/gravity-ui/markdown-editor/commit/420acbcee51d9f938ffca44e91b1d1957e5be368))
* prevent form submission during input composition ([#1423](https://github.com/gravity-ui/markdown-editor/issues/1423)) ([981c392](https://github.com/gravity-ui/markdown-editor/commit/981c392c868828ade9bc0ba5125aab624329dea7))
* repair local declaration imports ([#1419](https://github.com/gravity-ui/markdown-editor/issues/1419)) ([d30e8c7](https://github.com/gravity-ui/markdown-editor/commit/d30e8c77df7ddbabdaa1335ba2b8b4a811bafb89))
* skip upload updates after editor destruction ([#1417](https://github.com/gravity-ui/markdown-editor/issues/1417)) ([3fdfd96](https://github.com/gravity-ui/markdown-editor/commit/3fdfd96a2a72cf2d40e8cef4e84cd5bcf3b50003))


### Refactoring

* **bundle:** share lazy markup and wysiwyg cores ([#1420](https://github.com/gravity-ui/markdown-editor/issues/1420)) ([cdb3b59](https://github.com/gravity-ui/markdown-editor/commit/cdb3b59dbc4e1555f6004d911b106a451da26dd8))
* move React rendering to a shared module ([#1406](https://github.com/gravity-ui/markdown-editor/issues/1406)) ([a19df7b](https://github.com/gravity-ui/markdown-editor/commit/a19df7bfd3c6ffd65afbee2b929ba2397a156e07))

## [15.49.0](https://github.com/gravity-ui/markdown-editor/compare/markdown-editor-v15.48.2...markdown-editor-v15.49.0) (2026-10-26)


### Features

* **core:** add support for named exporters ([#1338](https://github.com/gravity-ui/markdown-editor/issues/1338)) ([8a43656](https://github.com/gravity-ui/markdown-editor/commit/8a43656287a3a8b495644dff674d9c210a285fc2))
* **core:** apply compatible updates to parser and serializer from prosemirror-markdown upstream ([#1317](https://github.com/gravity-ui/markdown-editor/issues/1317)) ([2f0729e](https://github.com/gravity-ui/markdown-editor/commit/2f0729e6e28192179e95737142a7ad78a78eec8a))
* **toolbars:** add a public entry point for presets and items ([#1299](https://github.com/gravity-ui/markdown-editor/issues/1299)) ([f3c4c95](https://github.com/gravity-ui/markdown-editor/commit/f3c4c958982016826f89fb7b01ed61b3b451263c))
* **YfmTable:** add a flag to serialize cell alignment in the new syntax ([#1323](https://github.com/gravity-ui/markdown-editor/issues/1323)) ([dfb9379](https://github.com/gravity-ui/markdown-editor/commit/dfb9379752135d619208ea6c08c856f6c7395908))


### Bug Fixes

* preserve popup focus and disabled hotkey styles after UIKit update ([4c63f0e](https://github.com/gravity-ui/markdown-editor/commit/4c63f0e86e371b8f5ef08ebdbd8537ca1fe3bda5))
* **renderer:** render items created before subscription ([#1307](https://github.com/gravity-ui/markdown-editor/issues/1307)) ([b3490a6](https://github.com/gravity-ui/markdown-editor/commit/b3490a69240d4ab385d23e870b4bd0846ae40701))
* **withMermaid:** scope diagram rendering to its container ([#1362](https://github.com/gravity-ui/markdown-editor/issues/1362)) ([0870969](https://github.com/gravity-ui/markdown-editor/commit/0870969ae1a85c6435b4cad702063161fce4477a))
* **YfmTabs:** preserve groups when serializing to Markdown ([#1322](https://github.com/gravity-ui/markdown-editor/issues/1322)) ([9e0caef](https://github.com/gravity-ui/markdown-editor/commit/9e0caef497b592c255b9d9fd9c5f37d198ed751b))

## [15.48.2](https://github.com/gravity-ui/markdown-editor/compare/markdown-editor-v15.48.1...markdown-editor-v15.48.2) (2026-10-02)


### Bug Fixes

* do not pull the editor core into view-only bundles ([#1318](https://github.com/gravity-ui/markdown-editor/issues/1318)) ([8611c48](https://github.com/gravity-ui/markdown-editor/commit/8611c48ed20d80ef61f83f9c45bb2cb76c3004f6))

## [15.48.1](https://github.com/gravity-ui/markdown-editor/compare/markdown-editor-v15.48.0...markdown-editor-v15.48.1) (2026-10-01)


### Bug Fixes

* **bundle:** apply the contextual preset after the renderer subscribes ([#1295](https://github.com/gravity-ui/markdown-editor/issues/1295)) ([880a420](https://github.com/gravity-ui/markdown-editor/commit/880a420e578c672c13e08f8a0728be0aa5059d18))
* **toolbars:** make the gpt preset button match the old one ([#1310](https://github.com/gravity-ui/markdown-editor/issues/1310)) ([3c37542](https://github.com/gravity-ui/markdown-editor/commit/3c37542c01157526e14d708afb75f0fd3dba3109))

## [15.48.0](https://github.com/gravity-ui/markdown-editor/compare/markdown-editor-v15.47.1...markdown-editor-v15.48.0) (2026-09-30)


### Features

* **toolbars:** support presets for selection and slash menus ([#1228](https://github.com/gravity-ui/markdown-editor/issues/1228)) ([ff4b314](https://github.com/gravity-ui/markdown-editor/commit/ff4b31474e033d3cb21b8b7cb6347db5869edaa5))


### Bug Fixes

* **markup:** keep Opt+Shift+0 typable on macOS ([#1294](https://github.com/gravity-ui/markdown-editor/issues/1294)) ([7a84941](https://github.com/gravity-ui/markdown-editor/commit/7a849413b7ec319b947ab6c0c71425d0a7cfdbc9))
* **toolbar:** prevent overlapping disabled action tooltips ([#1274](https://github.com/gravity-ui/markdown-editor/issues/1274)) ([4a372b1](https://github.com/gravity-ui/markdown-editor/commit/4a372b1af9bd1d9b573df924ec3913ce4fafa721))

## [15.47.1](https://github.com/gravity-ui/markdown-editor/compare/markdown-editor-v15.47.0...markdown-editor-v15.47.1) (2026-09-25)


### Bug Fixes

* **core:** keep parser aliases in their entity pipeline ([#1248](https://github.com/gravity-ui/markdown-editor/issues/1248)) ([6ff695e](https://github.com/gravity-ui/markdown-editor/commit/6ff695ef7ef79de00dc2c58e6482db9ca0ccf7c1))
* **Link:** prevent raw URLs from merging with inline elements ([#1261](https://github.com/gravity-ui/markdown-editor/issues/1261)) ([94ab3a4](https://github.com/gravity-ui/markdown-editor/commit/94ab3a49c883495687bb9cb2a0f956f9ec47b86e))
* **markup:** format each selected paragraph separately ([#1262](https://github.com/gravity-ui/markdown-editor/issues/1262)) ([fd52b77](https://github.com/gravity-ui/markdown-editor/commit/fd52b77ab4bc56994b2d6da80e042b284eab0e1a))


### Refactoring

* **CodeBlock:** use new builder methods to register nodes ([#1255](https://github.com/gravity-ui/markdown-editor/issues/1255)) ([ad17908](https://github.com/gravity-ui/markdown-editor/commit/ad1790818d74b73d74ed653a3933b739f2a2d340))

## [15.47.0](https://github.com/gravity-ui/markdown-editor/compare/markdown-editor-v15.46.1...markdown-editor-v15.47.0) (2026-09-17)


### Features

* **core:** add builder methods to register node and mark views ([#1238](https://github.com/gravity-ui/markdown-editor/issues/1238)) ([fef6dea](https://github.com/gravity-ui/markdown-editor/commit/fef6deaa311a6cc506133dd6e783b477e8ffed37))


### Bug Fixes

* preserve block tooltip anchors during selection ([#1221](https://github.com/gravity-ui/markdown-editor/issues/1221)) ([89d4c4f](https://github.com/gravity-ui/markdown-editor/commit/89d4c4f0ea16314a8e3e5046b4f634159f4b77a6))


### Refactoring

* **Checkbox:** use new builder methods to register nodes ([#1244](https://github.com/gravity-ui/markdown-editor/issues/1244)) ([2d1890e](https://github.com/gravity-ui/markdown-editor/commit/2d1890e6c5d27f24bd9dcff4e763f767aee3ac02))
* **Color:** use new builder methods to register marks ([#1230](https://github.com/gravity-ui/markdown-editor/issues/1230)) ([e47e909](https://github.com/gravity-ui/markdown-editor/commit/e47e9090244f20d53ae45a9eb53d061818463b46))
* **Emoji:** use new builder methods to register nodes ([#1231](https://github.com/gravity-ui/markdown-editor/issues/1231)) ([c6bde5a](https://github.com/gravity-ui/markdown-editor/commit/c6bde5a4743e0a68883d7bd39c6927fcfc6e6770))
* **Mermaid:** use new builder methods to register nodes ([#1246](https://github.com/gravity-ui/markdown-editor/issues/1246)) ([81a47d3](https://github.com/gravity-ui/markdown-editor/commit/81a47d329ae2099634ea2a5c33b72559b22e3313))
* **QuoteLink:** use new builder methods to register nodes ([#1233](https://github.com/gravity-ui/markdown-editor/issues/1233)) ([20c5ba0](https://github.com/gravity-ui/markdown-editor/commit/20c5ba01fb12c1ccf46c34566ab74edddba52bdc))
* **Video:** use new builder methods to register nodes ([#1232](https://github.com/gravity-ui/markdown-editor/issues/1232)) ([2ad1334](https://github.com/gravity-ui/markdown-editor/commit/2ad1334066f6c4121eb6a4b644f0cf32ff7c9627))
* **YfmConfigs:** use new builder methods to register nodes ([#1237](https://github.com/gravity-ui/markdown-editor/issues/1237)) ([0241035](https://github.com/gravity-ui/markdown-editor/commit/0241035053299d537d429acbf7ea9e53b500708d))
* **YfmCut:** use new builder methods to register nodes ([#1243](https://github.com/gravity-ui/markdown-editor/issues/1243)) ([9ecde31](https://github.com/gravity-ui/markdown-editor/commit/9ecde31a269e419b48680137acd68b772e40b8cc))
* **YfmFile:** use new builder methods to register nodes ([#1234](https://github.com/gravity-ui/markdown-editor/issues/1234)) ([56354b4](https://github.com/gravity-ui/markdown-editor/commit/56354b4e9482641af27e60e94aa3c224f5b77bbf))
* **YfmHtmlBlock:** use new builder methods to register nodes ([#1245](https://github.com/gravity-ui/markdown-editor/issues/1245)) ([047c0e7](https://github.com/gravity-ui/markdown-editor/commit/047c0e77d48aa4996c1342f0553f306bdb8fc638))
* **YfmNote:** use new builder methods to register nodes ([#1236](https://github.com/gravity-ui/markdown-editor/issues/1236)) ([58376bb](https://github.com/gravity-ui/markdown-editor/commit/58376bb7c582fe6f2c9ff4cb2b8eded8b7c588eb))
* **YfmTable:** use new builder methods to register nodes ([#1235](https://github.com/gravity-ui/markdown-editor/issues/1235)) ([0a2a680](https://github.com/gravity-ui/markdown-editor/commit/0a2a680af38b6441a21e7caba546dad774e2ae72))
* **YfmTabs:** use new builder methods to register nodes ([#1247](https://github.com/gravity-ui/markdown-editor/issues/1247)) ([26cc40d](https://github.com/gravity-ui/markdown-editor/commit/26cc40d30c13022e7d111955d4b03aefb949e4a9))

## [15.46.1](https://github.com/gravity-ui/markdown-editor/compare/markdown-editor-v15.46.0...markdown-editor-v15.46.1) (2026-09-15)


### Bug Fixes

* **bundle:** even out spacing around the settings separator ([#1225](https://github.com/gravity-ui/markdown-editor/issues/1225)) ([f5e5d80](https://github.com/gravity-ui/markdown-editor/commit/f5e5d8045200591cbdc997b2e9fdc7bb24febf14))
* **markup:** correct Firefox caret height near placeholder ([#1223](https://github.com/gravity-ui/markdown-editor/issues/1223)) ([e61ab37](https://github.com/gravity-ui/markdown-editor/commit/e61ab372cbc00f401c0886b4b729e8c49417c05c))


### Refactoring

* **Link:** use new builder methods to register marks ([#1219](https://github.com/gravity-ui/markdown-editor/issues/1219)) ([e833c5c](https://github.com/gravity-ui/markdown-editor/commit/e833c5ca253efee90b839b62b3ca2ccb8ee3d221))
* **Lists:** use new builder methods to register nodes ([#1213](https://github.com/gravity-ui/markdown-editor/issues/1213)) ([7cb4013](https://github.com/gravity-ui/markdown-editor/commit/7cb4013809816af586e490827ecb18fd38396fbf))
* **Mark:** use new builder methods to register marks ([#1211](https://github.com/gravity-ui/markdown-editor/issues/1211)) ([580dfc1](https://github.com/gravity-ui/markdown-editor/commit/580dfc107eb5559c951a6a5ad02dd3785a030cbe))
* **Monospace:** use new builder methods to register marks ([#1218](https://github.com/gravity-ui/markdown-editor/issues/1218)) ([20cb732](https://github.com/gravity-ui/markdown-editor/commit/20cb732b9d50fc9411ee3d9fcf80735aa65f9c7d))
* **Strike:** use new builder methods to register marks ([#1214](https://github.com/gravity-ui/markdown-editor/issues/1214)) ([928ee27](https://github.com/gravity-ui/markdown-editor/commit/928ee27ad075d579b5ec03894905afe15075bdee))
* **Subscript:** use new builder methods to register marks ([#1215](https://github.com/gravity-ui/markdown-editor/issues/1215)) ([d788533](https://github.com/gravity-ui/markdown-editor/commit/d78853368966e43445b31eb87f63ccc8a919010b))
* **Superscript:** use new builder methods to register marks ([#1216](https://github.com/gravity-ui/markdown-editor/issues/1216)) ([3727230](https://github.com/gravity-ui/markdown-editor/commit/37272302bc10bf42294034386fb57e9578dfa389))
* **Underline:** use new builder methods to register marks ([#1217](https://github.com/gravity-ui/markdown-editor/issues/1217)) ([e584bc5](https://github.com/gravity-ui/markdown-editor/commit/e584bc5996b9ab2ab9d4008852592ce264b6fdeb))

## [15.46.0](https://github.com/gravity-ui/markdown-editor/compare/markdown-editor-v15.45.0...markdown-editor-v15.46.0) (2026-08-10)


### Features

* allow to use latex-extension v2 ([#1209](https://github.com/gravity-ui/markdown-editor/issues/1209)) ([4db7052](https://github.com/gravity-ui/markdown-editor/commit/4db7052f3f5c77dff7c961031e5e6192aabdaec9))


### Bug Fixes

* **docs:** fix build for package docs ([#1187](https://github.com/gravity-ui/markdown-editor/issues/1187)) ([f70a596](https://github.com/gravity-ui/markdown-editor/commit/f70a596f1c2e147ad11ec73645f1a3d2c5f35863))
* **markup:** keep Opt+Shift+A typable on macOS ([#1208](https://github.com/gravity-ui/markdown-editor/issues/1208)) ([fcab4b7](https://github.com/gravity-ui/markdown-editor/commit/fcab4b757b9493ee951e9c52e8fcec2d023b2e31))
* **Table:** insert markdown tables from plain text ([#1188](https://github.com/gravity-ui/markdown-editor/issues/1188)) ([3f9aa5e](https://github.com/gravity-ui/markdown-editor/commit/3f9aa5e7872f9814bce0a3101f30a0c920f3219f))


### Refactoring

* **Blockquote:** use new builder methods to register nodes ([#1199](https://github.com/gravity-ui/markdown-editor/issues/1199)) ([14c1355](https://github.com/gravity-ui/markdown-editor/commit/14c1355eca197ab1029a83e5b587860ba693bad7))
* **Bold:** use new builder methods to register marks ([#1200](https://github.com/gravity-ui/markdown-editor/issues/1200)) ([d8e4164](https://github.com/gravity-ui/markdown-editor/commit/d8e416428a3a9ab87a74e2a80e29379f58d2262b))
* **Breaks:** use new builder methods to register nodes ([#1198](https://github.com/gravity-ui/markdown-editor/issues/1198)) ([c12922c](https://github.com/gravity-ui/markdown-editor/commit/c12922c3eb070ce5ef52b96f543d794c2bc53cef))
* **Code:** use new builder methods to register marks ([#1201](https://github.com/gravity-ui/markdown-editor/issues/1201)) ([188534e](https://github.com/gravity-ui/markdown-editor/commit/188534ec88e1b0558995251b55585fc411356db2))
* **Deflist:** use new builder methods to register nodes ([#1196](https://github.com/gravity-ui/markdown-editor/issues/1196)) ([526282e](https://github.com/gravity-ui/markdown-editor/commit/526282e98918bb7dc17500363ef56f1cd974f66b))
* **Heading:** use new builder methods to register nodes ([#1202](https://github.com/gravity-ui/markdown-editor/issues/1202)) ([ec4224a](https://github.com/gravity-ui/markdown-editor/commit/ec4224a99bd3b2f60e1142f80f09c4bbd313517b))
* **HorizontalRule:** use new builder methods to register nodes ([#1203](https://github.com/gravity-ui/markdown-editor/issues/1203)) ([39bd1e6](https://github.com/gravity-ui/markdown-editor/commit/39bd1e60307dce39e444ad7ed003b1b9231e7848))
* **Html:** use new builder methods to register nodes ([#1197](https://github.com/gravity-ui/markdown-editor/issues/1197)) ([30c4d10](https://github.com/gravity-ui/markdown-editor/commit/30c4d100102d47af5ad6357642e132a307f59966))
* **Image:** use new builder methods to register nodes ([#1205](https://github.com/gravity-ui/markdown-editor/issues/1205)) ([52eb432](https://github.com/gravity-ui/markdown-editor/commit/52eb4321db4114ca79d28b02c03c3b89103345e2))
* **Italic:** use new builder methods to register marks ([#1206](https://github.com/gravity-ui/markdown-editor/issues/1206)) ([fcb1c73](https://github.com/gravity-ui/markdown-editor/commit/fcb1c73561e9d0ee04a8f2a73308c4fadd1cff14))
* **Table:** use new builder methods to register nodes ([#1204](https://github.com/gravity-ui/markdown-editor/issues/1204)) ([be939bd](https://github.com/gravity-ui/markdown-editor/commit/be939bd7c150facee25ad2dd4c4876f8392d1c6d))

## [15.45.0](https://github.com/gravity-ui/markdown-editor/compare/markdown-editor-v15.44.0...markdown-editor-v15.45.0) (2026-07-24)


### Features

* **ImgSize:** add ability to override relative image URLs ([#1186](https://github.com/gravity-ui/markdown-editor/issues/1186)) ([fa6ca63](https://github.com/gravity-ui/markdown-editor/commit/fa6ca637672e0ecd61b4d19e1a8b3a31f59b1537))

## [15.44.0](https://github.com/gravity-ui/markdown-editor/compare/markdown-editor-v15.43.0...markdown-editor-v15.44.0) (2026-07-16)


### Features

* improve agent docs ([#1181](https://github.com/gravity-ui/markdown-editor/issues/1181)) ([0473789](https://github.com/gravity-ui/markdown-editor/commit/047378928dc0450c213afd72e7721e780991503d))


### Bug Fixes

* remove text about file size from image_upload_help ([#1178](https://github.com/gravity-ui/markdown-editor/issues/1178)) ([308ab55](https://github.com/gravity-ui/markdown-editor/commit/308ab55e9a16c22abc3ed0117d68a22317101276))

## [15.43.0](https://github.com/gravity-ui/markdown-editor/compare/markdown-editor-v15.42.0...markdown-editor-v15.43.0) (2026-07-07)


### Features

* **Link:** update link creation and editing view ([#1154](https://github.com/gravity-ui/markdown-editor/issues/1154)) ([c7fb421](https://github.com/gravity-ui/markdown-editor/commit/c7fb421f1614d5428bf26f0d8b6c249affa7c62f))
* **YfmTable:** inherit cell background on row/column add ([#1170](https://github.com/gravity-ui/markdown-editor/issues/1170)) ([c3ebbf7](https://github.com/gravity-ui/markdown-editor/commit/c3ebbf7f9c22a357e75a6293d70f2d463f085f11))
* **YfmTable:** remove background from selected table cells ([#1169](https://github.com/gravity-ui/markdown-editor/issues/1169)) ([89ca7a6](https://github.com/gravity-ui/markdown-editor/commit/89ca7a67d28b8a4895576bf8d04ebe2c6b23e3fe))


### Bug Fixes

* **CodeBlock:** preserve code content containing fence sequences ([#1172](https://github.com/gravity-ui/markdown-editor/issues/1172)) ([fefb171](https://github.com/gravity-ui/markdown-editor/commit/fefb17125f9d556f13f2431b3848c3051c08d665))
* **YfmTable:** fix color propagation to already colored cells ([#1168](https://github.com/gravity-ui/markdown-editor/issues/1168)) ([0fdabeb](https://github.com/gravity-ui/markdown-editor/commit/0fdabebd4f12cf8b09f2ed2f2a709a13bd48cd4b))
* **YfmTable:** include color value in row/column bg logging events ([#1173](https://github.com/gravity-ui/markdown-editor/issues/1173)) ([c708421](https://github.com/gravity-ui/markdown-editor/commit/c70842144e8aff345ced6d22c1367e7139624b81))

## [15.42.0](https://github.com/gravity-ui/markdown-editor/compare/markdown-editor-v15.41.1...markdown-editor-v15.42.0) (2026-06-30)


### Features

* **bundle:** add changePreviewVisible method to editor api ([#1153](https://github.com/gravity-ui/markdown-editor/issues/1153)) ([2d5a7bb](https://github.com/gravity-ui/markdown-editor/commit/2d5a7bbf0bbeef8ed1d3da82db6d26a716567773))


### Bug Fixes

* **bundle:** fixed opening of drop-down list in ToolbarSelect component ([#1165](https://github.com/gravity-ui/markdown-editor/issues/1165)) ([513b3b9](https://github.com/gravity-ui/markdown-editor/commit/513b3b90eac4fb8fc248bd3048995cc7c8eb6a09))
* **YfmHtmlBlock:** preserve nested html block serialization ([#1162](https://github.com/gravity-ui/markdown-editor/issues/1162)) ([58dffe0](https://github.com/gravity-ui/markdown-editor/commit/58dffe04b93ada8a2c41a271fc9a29c3eb93faba))

## [15.41.1](https://github.com/gravity-ui/markdown-editor/compare/markdown-editor-v15.41.0...markdown-editor-v15.41.1) (2026-06-24)


### Bug Fixes

* **Mermaid:** improve preformance when editing mermaid diagram in wysiwyg mode ([#1158](https://github.com/gravity-ui/markdown-editor/issues/1158)) ([0d1ddc1](https://github.com/gravity-ui/markdown-editor/commit/0d1ddc1e49d374054578d8320497e88976105249))
* **view:** avoid UI freeze when gallery processes data URI links ([#1159](https://github.com/gravity-ui/markdown-editor/issues/1159)) ([2d6be02](https://github.com/gravity-ui/markdown-editor/commit/2d6be02cb2e8ab7aa32a2dcccf576942c62fe6d9))

## [15.41.0](https://github.com/gravity-ui/markdown-editor/compare/markdown-editor-v15.40.0...markdown-editor-v15.41.0) (2026-06-11)


### Features

* add `insert()` method to editor API ([#1140](https://github.com/gravity-ui/markdown-editor/issues/1140)) ([6d78eb7](https://github.com/gravity-ui/markdown-editor/commit/6d78eb76d830074b401c7c8a097be01d1547ef5a))
* **Link:** do not insert url protocol for links from buffer in visible text ([#1043](https://github.com/gravity-ui/markdown-editor/issues/1043)) ([e8739a5](https://github.com/gravity-ui/markdown-editor/commit/e8739a5b2112ca34ab6b5c628aee5740591af760))
* **YfmTable:** add background color picker for rows and columns ([#1126](https://github.com/gravity-ui/markdown-editor/issues/1126)) ([d663632](https://github.com/gravity-ui/markdown-editor/commit/d663632c8e249ea8995ca2f537e0324919cdc991))
* **YfmTable:** support header rows in yfm-table ([#1132](https://github.com/gravity-ui/markdown-editor/issues/1132)) ([022fba6](https://github.com/gravity-ui/markdown-editor/commit/022fba6faae868d82ab5fe20a5e834d5e0183451))


### Bug Fixes

* **i18n:** fix English copy issues (step 3) ([#1123](https://github.com/gravity-ui/markdown-editor/issues/1123)) ([5c21055](https://github.com/gravity-ui/markdown-editor/commit/5c210557a00fe0f8b96bf45cc87ebe2abcd8fabb))

## [15.40.0](https://github.com/gravity-ui/markdown-editor/compare/markdown-editor-v15.39.0...markdown-editor-v15.40.0) (2026-04-29)


### Features

* **view:** support gallery preview for custom file types beyond images and videos ([#1110](https://github.com/gravity-ui/markdown-editor/issues/1110)) ([765022d](https://github.com/gravity-ui/markdown-editor/commit/765022d152508446abd199cd783f93e71a7e8b7b))

## [15.39.0](https://github.com/gravity-ui/markdown-editor/compare/markdown-editor-v15.38.1...markdown-editor-v15.39.0) (2026-04-24)


### Features

* **core:** add hasNodeSpec() and hasMarkSpec() helper methods to extensions builder ([#1063](https://github.com/gravity-ui/markdown-editor/issues/1063)) ([b7d8ccd](https://github.com/gravity-ui/markdown-editor/commit/b7d8ccdd39408021ae9b64c98b5876a163657190))


### Bug Fixes

* **behavior:** fix circular deps ([#1055](https://github.com/gravity-ui/markdown-editor/issues/1055)) ([97a83ce](https://github.com/gravity-ui/markdown-editor/commit/97a83ce7228457ae2cf289542a5b154fe9e5ef9e))
* **bundle:** fix circular deps ([#1061](https://github.com/gravity-ui/markdown-editor/issues/1061)) ([0baa85d](https://github.com/gravity-ui/markdown-editor/commit/0baa85d0d14eb33ae3ee35ada49d5d60dbb636b8))
* **gpt:** fix circular deps ([#1060](https://github.com/gravity-ui/markdown-editor/issues/1060)) ([a22ebfd](https://github.com/gravity-ui/markdown-editor/commit/a22ebfdd1d1b04f1a953a69756cd0273358a647b))
* **link:** fix circular deps ([#1058](https://github.com/gravity-ui/markdown-editor/issues/1058)) ([1fab434](https://github.com/gravity-ui/markdown-editor/commit/1fab434d882936b40576d962ff8fd2f9c082ae45))
* **markup:** fix circular deps ([#1057](https://github.com/gravity-ui/markdown-editor/issues/1057)) ([445923b](https://github.com/gravity-ui/markdown-editor/commit/445923be77a1ba19795a233295099ada59d449e9))
* **types:** fix circular deps ([#1099](https://github.com/gravity-ui/markdown-editor/issues/1099)) ([e0a96fa](https://github.com/gravity-ui/markdown-editor/commit/e0a96fa22009eec2ee54b6c235a80a67c983a0aa))
* **utils:** fix circular deps ([#1056](https://github.com/gravity-ui/markdown-editor/issues/1056)) ([54c1338](https://github.com/gravity-ui/markdown-editor/commit/54c1338db225566766224d325d7f804ef56f31bc))
* **yfm:** fix circular deps ([#1059](https://github.com/gravity-ui/markdown-editor/issues/1059)) ([06cc299](https://github.com/gravity-ui/markdown-editor/commit/06cc299a3bcc3f55aad9213c8c5e437fcbda8644))
* **YfmHeading:** remove implicit HeadingSpecs dependency ([#1065](https://github.com/gravity-ui/markdown-editor/issues/1065)) ([96c9e14](https://github.com/gravity-ui/markdown-editor/commit/96c9e14bc8f06e82fdf5136f434547289e44a063))


### Refactoring

* **BaseSchema:** use new builder methods to register nodes ([#1068](https://github.com/gravity-ui/markdown-editor/issues/1068)) ([3f27c6f](https://github.com/gravity-ui/markdown-editor/commit/3f27c6f3fc7193c315b510ef9df55fa2c96aaba0))
* **core:** unify node/mark/parser/serializer pipelines in ExtensionBuilder ([#1072](https://github.com/gravity-ui/markdown-editor/issues/1072)) ([81f9cb4](https://github.com/gravity-ui/markdown-editor/commit/81f9cb434acbe83cf25b9c8fe5bc902b709b8a6e))
* **Image,ImgSize:** extend Image base extension instead of replacing it ([#1052](https://github.com/gravity-ui/markdown-editor/issues/1052)) ([560df45](https://github.com/gravity-ui/markdown-editor/commit/560df45efdbfb10488d3740fa23089cfacf8e693))
* **Math:** deprecate the Math extension ([fa322c0](https://github.com/gravity-ui/markdown-editor/commit/fa322c0e4c617fa88e72d5d9736cdd5aad181e57))
* **Math:** use new builder methods to register nodes ([#1066](https://github.com/gravity-ui/markdown-editor/issues/1066)) ([bf23706](https://github.com/gravity-ui/markdown-editor/commit/bf23706d91dd8636adeacdb625569d1ce8794fd9))

## [15.38.1](https://github.com/gravity-ui/markdown-editor/compare/markdown-editor-v15.38.0...markdown-editor-v15.38.1) (2026-04-09)


### Bug Fixes

* **YfmHtmlBlock:** deprecate local sanitize utils ([#1050](https://github.com/gravity-ui/markdown-editor/issues/1050)) ([61360f0](https://github.com/gravity-ui/markdown-editor/commit/61360f04a18b7917763b8ac817eb6f4c5d0ae831))


### Performance Improvements

* **core:** add document-level and block-level caching to pm→markdown serialization ([#1047](https://github.com/gravity-ui/markdown-editor/issues/1047)) ([8fe6fa7](https://github.com/gravity-ui/markdown-editor/commit/8fe6fa73630a10c125d852d325c24284624afa5c))

## [15.38.0](https://github.com/gravity-ui/markdown-editor/compare/markdown-editor-v15.37.0...markdown-editor-v15.38.0) (2026-04-07)


### Features

* **core:** allow independent registration and override of node/mark specs in extensions ([#990](https://github.com/gravity-ui/markdown-editor/issues/990)) ([e4b156c](https://github.com/gravity-ui/markdown-editor/commit/e4b156cc38394dd9548820e2b669d3d4c90bad2b))
* **core:** backport 4 improvements to serializer from prosemirror-markdown upstream ([#1046](https://github.com/gravity-ui/markdown-editor/issues/1046)) ([aa6891b](https://github.com/gravity-ui/markdown-editor/commit/aa6891be59b63f137efa5cf4ffefac3bf1b3d3d3))
* **deps:** bump markdown-it-ins to 4.0.0 ([#1040](https://github.com/gravity-ui/markdown-editor/issues/1040)) ([0f6b5bb](https://github.com/gravity-ui/markdown-editor/commit/0f6b5bb40a012aa80cf0bd443a8610d0073652e5))
* **SelectionContext:** update selection context panel view ([#1044](https://github.com/gravity-ui/markdown-editor/issues/1044)) ([65b57bc](https://github.com/gravity-ui/markdown-editor/commit/65b57bcc7f562d04c340edd69a0f27741e310df3))


### Bug Fixes

* **core:** smarter underscore and exclamation mark escaping when serializing to markdown ([#1045](https://github.com/gravity-ui/markdown-editor/issues/1045)) ([69fcd72](https://github.com/gravity-ui/markdown-editor/commit/69fcd722a2ee0fa64e59d14b07e80d549d2ecddd))
* **Lists:** improve nested list collapse for deep structures ([#1041](https://github.com/gravity-ui/markdown-editor/issues/1041)) ([6dca6ae](https://github.com/gravity-ui/markdown-editor/commit/6dca6ae116ee0e9632b3d27ec31c4f36951e52b6))


### Refactoring

* **CodeBlock:** replace addNode workaround with direct parser token registration ([#991](https://github.com/gravity-ui/markdown-editor/issues/991)) ([66c3c08](https://github.com/gravity-ui/markdown-editor/commit/66c3c089a70d1c1b3d7de5112c16eb96e79c7572))
* **Heading,YfmHeading:** extend Heading base extension instead of replacing it entirely ([#1023](https://github.com/gravity-ui/markdown-editor/issues/1023)) ([b7f7d55](https://github.com/gravity-ui/markdown-editor/commit/b7f7d550fef3c444823c7af958126a9672cf44ae))


### Performance Improvements

* **SelectionContext:** reduce number of selection context tooltip re-renders ([#1037](https://github.com/gravity-ui/markdown-editor/issues/1037)) ([6372f3e](https://github.com/gravity-ui/markdown-editor/commit/6372f3efba782fa1aaeb2a4816b2fcba32397463))

## [15.37.0](https://github.com/gravity-ui/markdown-editor/compare/markdown-editor-v15.36.0...markdown-editor-v15.37.0) (2026-03-27)


### Features

* **Selection:** add smart hierarchical "select-all" behavior ([#989](https://github.com/gravity-ui/markdown-editor/issues/989)) ([984428c](https://github.com/gravity-ui/markdown-editor/commit/984428cf41e84ef3737690a24aee415db44ba97d))


### Bug Fixes

* **Clipboard:** copying no longer includes unrelated ancestor nodes ([#1020](https://github.com/gravity-ui/markdown-editor/issues/1020)) ([da0544e](https://github.com/gravity-ui/markdown-editor/commit/da0544edd83871124bf4110e8233f168bb226bbb))
* **CodeBlock:** fix styles of lang select in codeblock tooltip ([#1034](https://github.com/gravity-ui/markdown-editor/issues/1034)) ([58749fb](https://github.com/gravity-ui/markdown-editor/commit/58749fb2b107c9b4dccc67e7d8dea027d80fe9ef))
* **YfmNote:** fix yfm-note tooltip view and active state ([#1031](https://github.com/gravity-ui/markdown-editor/issues/1031)) ([27d023d](https://github.com/gravity-ui/markdown-editor/commit/27d023d84f93e53c79ef93cec31aa4f2ebf1b9d5))


### Refactoring

* **CodeBlock:** store lowlight instance in separate plugin state ([#1033](https://github.com/gravity-ui/markdown-editor/issues/1033)) ([1dd60c6](https://github.com/gravity-ui/markdown-editor/commit/1dd60c67deb2046d7d68b39f77c4116d1d4570b1))


### Performance Improvements

* **CodeBlock:** reduce number of code block tooltip re-renders ([#1029](https://github.com/gravity-ui/markdown-editor/issues/1029)) ([de59564](https://github.com/gravity-ui/markdown-editor/commit/de5956479deb03aecc9067aebc33f298ecdaf0fb))
* **YfmNote:** reduce number of yfm-note tooltip re-renders ([#1030](https://github.com/gravity-ui/markdown-editor/issues/1030)) ([cf56b15](https://github.com/gravity-ui/markdown-editor/commit/cf56b15497e4c9be4e921d826d6e918b7e557de9))

## [15.36.0](https://github.com/gravity-ui/markdown-editor/compare/markdown-editor-v15.35.1...markdown-editor-v15.36.0) (2026-03-17)


### Features

* expose `parser` via `ParserFacet` in editor state ([#993](https://github.com/gravity-ui/markdown-editor/issues/993)) ([afb3216](https://github.com/gravity-ui/markdown-editor/commit/afb32167f6058149cb9c03d787e6931f51ffc6b6))
* prevent applying inline marks on invalid markdown boundaries ([#987](https://github.com/gravity-ui/markdown-editor/issues/987)) ([672b26f](https://github.com/gravity-ui/markdown-editor/commit/672b26f7ef12db1702a60c15059adc72f542b4a8))


### Performance Improvements

* **CodeBlock:** optimization rerender line numbers and code highlighting in code blocks ([#984](https://github.com/gravity-ui/markdown-editor/issues/984)) ([8349f2a](https://github.com/gravity-ui/markdown-editor/commit/8349f2a29c3da24cc661bfb2849860705cfa58d7))
* **SelectionContext:** do not rerender hidden floating panel ([#985](https://github.com/gravity-ui/markdown-editor/issues/985)) ([c1b89b1](https://github.com/gravity-ui/markdown-editor/commit/c1b89b1a16f275d91b6898888b0d57a4c354fadc))

## [15.35.1](https://github.com/gravity-ui/markdown-editor/compare/markdown-editor-v15.35.0...markdown-editor-v15.35.1) (2026-03-11)


### Bug Fixes

* **Mermaid:** support configurable mermaid theme via options ([#982](https://github.com/gravity-ui/markdown-editor/issues/982)) ([27ecef1](https://github.com/gravity-ui/markdown-editor/commit/27ecef126dcd874d9f26e8e61020cc8ea8201450))

## [15.35.0](https://github.com/gravity-ui/markdown-editor/compare/v15.34.5...markdown-editor-v15.35.0) (2026-03-10)


### Features

* **deps:** allow to use `@diplodoc/mermaid-extension` v2.x.x in peer dependencies ([#981](https://github.com/gravity-ui/markdown-editor/issues/981)) ([f220d2f](https://github.com/gravity-ui/markdown-editor/commit/f220d2f314c1cf8bc92539801e396629b71e4c62))
* **dnd:** scroll table when dnd is out boundaries ([#976](https://github.com/gravity-ui/markdown-editor/issues/976)) ([1c1801f](https://github.com/gravity-ui/markdown-editor/commit/1c1801f436275e16132721c7d04544f06502e8ed))
* **emoji:** add check, red and green circles emoji ([#975](https://github.com/gravity-ui/markdown-editor/issues/975)) ([05d6653](https://github.com/gravity-ui/markdown-editor/commit/05d66530981c8a3a25a6893488656935cd30175a))
* **lists:** exit from list by press Backspace ([#977](https://github.com/gravity-ui/markdown-editor/issues/977)) ([9a48b4b](https://github.com/gravity-ui/markdown-editor/commit/9a48b4b85553983f1a5ab4897b5ef22e232c68f9))


### Bug Fixes

* **styles:** normalize hr horizontal margin ([#974](https://github.com/gravity-ui/markdown-editor/issues/974)) ([52ea523](https://github.com/gravity-ui/markdown-editor/commit/52ea523b710fdc9c286a9462e727d391124843f2))
* **toolbar:** revert broken z-index logic for popups ([#861](https://github.com/gravity-ui/markdown-editor/issues/861)) ([2859f7c](https://github.com/gravity-ui/markdown-editor/commit/2859f7cbb09bd9d24332e0bbe74f6816af84767c))
* **view:** do not render mermaid inside wysiwyg editor ([#979](https://github.com/gravity-ui/markdown-editor/issues/979)) ([d30d9b1](https://github.com/gravity-ui/markdown-editor/commit/d30d9b16868eeb3c0bef7ed10a542e7af129097d))


### Performance Improvements

* optimize toolbar rendering ([#978](https://github.com/gravity-ui/markdown-editor/issues/978)) ([c771392](https://github.com/gravity-ui/markdown-editor/commit/c771392ff4069b72e23736512efa28825a19047a))

## [15.34.5](https://github.com/gravity-ui/markdown-editor/compare/v15.34.4...v15.34.5) (2026-03-03)


### Performance Improvements

* **Placeholder:** optimize placeholders rendering ([#966](https://github.com/gravity-ui/markdown-editor/issues/966)) ([966a92e](https://github.com/gravity-ui/markdown-editor/commit/966a92eb121982741b0b73f946ca8a6734e4970a))

## [15.34.4](https://github.com/gravity-ui/markdown-editor/compare/v15.34.3...v15.34.4) (2026-02-26)


### Bug Fixes

* mermaid edit theme dependency ([#962](https://github.com/gravity-ui/markdown-editor/issues/962)) ([059d74b](https://github.com/gravity-ui/markdown-editor/commit/059d74b2dc1bd7d0e2345a79810045d57f44d462))

## [15.34.3](https://github.com/gravity-ui/markdown-editor/compare/v15.34.2...v15.34.3) (2026-02-25)


### Bug Fixes

* **SelectionContext:** skip updates on attribute-only DOM mutations ([#961](https://github.com/gravity-ui/markdown-editor/issues/961)) ([23ee605](https://github.com/gravity-ui/markdown-editor/commit/23ee6058d4597a27a1efc9d27db9b2a4b0f63f77))
* **styles:** added YFM styles overrides layer ([#951](https://github.com/gravity-ui/markdown-editor/issues/951)) ([ab8773d](https://github.com/gravity-ui/markdown-editor/commit/ab8773d05f00377196a41843a9eb3133c3c34c4d))
* **YfmHeading:** fix parsing custom ids in headings ([#959](https://github.com/gravity-ui/markdown-editor/issues/959)) ([a690b15](https://github.com/gravity-ui/markdown-editor/commit/a690b15274338dc4ffe7bf26a790361ccfbf23e0))

## [15.34.2](https://github.com/gravity-ui/markdown-editor/compare/v15.34.1...v15.34.2) (2026-02-18)


### Bug Fixes

* **view:** fix i18n for codeblock floating buttons ([#957](https://github.com/gravity-ui/markdown-editor/issues/957)) ([0825933](https://github.com/gravity-ui/markdown-editor/commit/0825933e72225209ae3a8326df30491e38ebe59f))

## [15.34.1](https://github.com/gravity-ui/markdown-editor/compare/v15.34.0...v15.34.1) (2026-02-18)


### Bug Fixes

* **search:** always anchor search panel to current editor instance ([#955](https://github.com/gravity-ui/markdown-editor/issues/955)) ([de93f3e](https://github.com/gravity-ui/markdown-editor/commit/de93f3e099f4e30447c8d3c5bdba34316c7742ff))
* **view:** fixed styles for codeblock floating buttons ([#954](https://github.com/gravity-ui/markdown-editor/issues/954)) ([e579ad2](https://github.com/gravity-ui/markdown-editor/commit/e579ad2c634f584ae96dfd0aa953bb509b3acb5e))

## [15.34.0](https://github.com/gravity-ui/markdown-editor/compare/v15.33.0...v15.34.0) (2026-02-18)


### Features

* **Clipboard:** remove empty blocks at edges of selected content when copying ([#945](https://github.com/gravity-ui/markdown-editor/issues/945)) ([5f76172](https://github.com/gravity-ui/markdown-editor/commit/5f761728018b3cfe08652e6909d3720a182063ed))

## [15.33.0](https://github.com/gravity-ui/markdown-editor/compare/v15.32.0...v15.33.0) (2026-02-18)


### Features

* **CodeBlock:** redesign the floating toolbar and add a toggle for text wrapping ([#949](https://github.com/gravity-ui/markdown-editor/issues/949)) ([cacfcf3](https://github.com/gravity-ui/markdown-editor/commit/cacfcf30da97e8f02723dad030107ea5bd08b412))
* **view:** add a HOC that adds floating actions to code blocks ([#950](https://github.com/gravity-ui/markdown-editor/issues/950)) ([57528f2](https://github.com/gravity-ui/markdown-editor/commit/57528f2590151a819bb034d9d44e2d595182be31))

## [15.32.0](https://github.com/gravity-ui/markdown-editor/compare/v15.31.0...v15.32.0) (2026-02-06)


### Features

* **YfmTable:** unpack single-cell tables on paste ([#943](https://github.com/gravity-ui/markdown-editor/issues/943)) ([c825e92](https://github.com/gravity-ui/markdown-editor/commit/c825e92d777021c2e12d9d3abce9f64d7afcc20e))


### Bug Fixes

* **CodeBlock:** handle pasting only from code-editors known to us ([#946](https://github.com/gravity-ui/markdown-editor/issues/946)) ([badebdc](https://github.com/gravity-ui/markdown-editor/commit/badebdc567aa592865c66fbac80f11675337f00b))

## [15.31.0](https://github.com/gravity-ui/markdown-editor/compare/v15.30.0...v15.31.0) (2026-01-28)


### Features

* **CodeBlock:** create new code blocks without line numbers ([#940](https://github.com/gravity-ui/markdown-editor/issues/940)) ([b641ae8](https://github.com/gravity-ui/markdown-editor/commit/b641ae8fa91e2761eafe3bee36a53922627f45ad))

## [15.30.0](https://github.com/gravity-ui/markdown-editor/compare/v15.29.0...v15.30.0) (2026-01-27)


### Features

* **Checkbox:** allow multi-line labels in checkboxes ([#938](https://github.com/gravity-ui/markdown-editor/issues/938)) ([fa94c5b](https://github.com/gravity-ui/markdown-editor/commit/fa94c5b544ad03ce54127765dfb5233021acd3b7))
* **Checkbox:** preserve newlines between checkboxes ([#939](https://github.com/gravity-ui/markdown-editor/issues/939)) ([befe4c3](https://github.com/gravity-ui/markdown-editor/commit/befe4c3d053e7f0fe6395866cd39d85a9b77e3df))
* **search:** make search panel semi-transparent when overlapping active search match ([#937](https://github.com/gravity-ui/markdown-editor/issues/937)) ([a96b4d6](https://github.com/gravity-ui/markdown-editor/commit/a96b4d684adabf87982f63faec31977d7a485c5b))


### Bug Fixes

* **Emoji:** allow Enter to create new line when no emoji is selected ([#906](https://github.com/gravity-ui/markdown-editor/issues/906)) ([d09ddc6](https://github.com/gravity-ui/markdown-editor/commit/d09ddc65e2e99a4998cda362d80a887a74167e6d))
* **Search:** auto-scroll to search match when only one result found ([#936](https://github.com/gravity-ui/markdown-editor/issues/936)) ([07b7738](https://github.com/gravity-ui/markdown-editor/commit/07b7738aadd0d40547c51276e08b4e6a6942b476))

## [15.29.0](https://github.com/gravity-ui/markdown-editor/compare/v15.28.1...v15.29.0) (2026-01-22)


### Features

* **bundle:** tidy up the layout of the settings panel contents ([#933](https://github.com/gravity-ui/markdown-editor/issues/933)) ([6273508](https://github.com/gravity-ui/markdown-editor/commit/6273508a8a9b32990d6032d498f539edb2423e34))
* **markup:** adjust overflow to prevent tooltip clipping ([#927](https://github.com/gravity-ui/markdown-editor/issues/927)) ([fdf0867](https://github.com/gravity-ui/markdown-editor/commit/fdf0867c2a44cc5295fd4fcd2088b1cac2331c20))
* **markup:** support codemirror tooltips config ([#923](https://github.com/gravity-ui/markdown-editor/issues/923)) ([089bd64](https://github.com/gravity-ui/markdown-editor/commit/089bd64eb75651614c5dbba5408c426bacc42012))

## [15.28.1](https://github.com/gravity-ui/markdown-editor/compare/v15.28.0...v15.28.1) (2026-01-15)


### Bug Fixes

* **useFilesGallery:** do not open the gallery if the user wants to open file in a new tab ([#925](https://github.com/gravity-ui/markdown-editor/issues/925)) ([cac5cd5](https://github.com/gravity-ui/markdown-editor/commit/cac5cd5a605b7d04777bda17ae460e69a99e3d6a))

## [15.28.0](https://github.com/gravity-ui/markdown-editor/compare/v15.27.2...v15.28.0) (2026-01-13)


### Features

* improve button a11y with aria labels ([#920](https://github.com/gravity-ui/markdown-editor/issues/920)) ([4bde8ba](https://github.com/gravity-ui/markdown-editor/commit/4bde8ba84023d1e220a6d80f9562e324acb14dc8))
* **view:** add support of yfm-files to `useFilesGallery()` hook ([#917](https://github.com/gravity-ui/markdown-editor/issues/917)) ([37e078c](https://github.com/gravity-ui/markdown-editor/commit/37e078ca8c4e6bfecdb4239d4bb852791490f7fb))


### Bug Fixes

* **CodeBlock:** prevent dispatch on destroyed `EditorView` ([#916](https://github.com/gravity-ui/markdown-editor/issues/916)) ([721b275](https://github.com/gravity-ui/markdown-editor/commit/721b275692a61404a036b97dbab9041d22be169b))
* **useFilesGallery:** add mov extension to the supported gallery video extensions ([#921](https://github.com/gravity-ui/markdown-editor/issues/921)) ([ec286eb](https://github.com/gravity-ui/markdown-editor/commit/ec286eb46f54ec3e30d3b82a30752d5c0a6ca54f))

## [15.27.2](https://github.com/gravity-ui/markdown-editor/compare/v15.27.1...v15.27.2) (2025-12-19)


### Bug Fixes

* **CodeBlock:** apply syntax highlighting on initial render ([#902](https://github.com/gravity-ui/markdown-editor/issues/902)) ([87d7d98](https://github.com/gravity-ui/markdown-editor/commit/87d7d981e7a2815ecae5d11bd0170abdfee5c45f))

## [15.27.1](https://github.com/gravity-ui/markdown-editor/compare/v15.27.0...v15.27.1) (2025-12-12)


### Bug Fixes

* **deps:** mark `@gravity-ui/components` as a required dependency ([#896](https://github.com/gravity-ui/markdown-editor/issues/896)) ([5638196](https://github.com/gravity-ui/markdown-editor/commit/5638196bd1e4c05bb7db86fcb62b268bbf4ea52d))

## [15.27.0](https://github.com/gravity-ui/markdown-editor/compare/v15.26.1...v15.27.0) (2025-12-11)


### Features

* **markup:** update search match styles ([437dc16](https://github.com/gravity-ui/markdown-editor/commit/437dc1640d18233364c5c63692af6b134b8d74fa))
* update appearance of search panel in markup mode ([13e2ec9](https://github.com/gravity-ui/markdown-editor/commit/13e2ec946be2fb488e6f028edec55162d010fabc))
* **wysiwyg:** add search and replace functionality to wysiwyg mode ([d168ab6](https://github.com/gravity-ui/markdown-editor/commit/d168ab64f3c78439080301601544fa08afd7e642))

## [15.26.1](https://github.com/gravity-ui/markdown-editor/compare/v15.26.0...v15.26.1) (2025-12-11)


### Bug Fixes

* **build:** resolve SCSS imports from node_modules ([#892](https://github.com/gravity-ui/markdown-editor/issues/892)) ([30f239b](https://github.com/gravity-ui/markdown-editor/commit/30f239b23cd60fe496808b28ece25f66e7780fe0))
* **view:** disable shadow mode by default to prevent XSS ([#891](https://github.com/gravity-ui/markdown-editor/issues/891)) ([bdfb039](https://github.com/gravity-ui/markdown-editor/commit/bdfb0394a047ef35dbab90c857080afa4099d8f7))

## [15.26.0](https://github.com/gravity-ui/markdown-editor/compare/v15.25.0...v15.26.0) (2025-12-10)


### Features

* **code-block:** support line numbers in code blocks ([#879](https://github.com/gravity-ui/markdown-editor/issues/879)) ([f57f153](https://github.com/gravity-ui/markdown-editor/commit/f57f153e17ec1e7c296188ef85b2ae3b43ab16fc))
* **Math:** parse TeX formulas when pasting from code editor and paste them as math block ([#888](https://github.com/gravity-ui/markdown-editor/issues/888)) ([c3c7a7f](https://github.com/gravity-ui/markdown-editor/commit/c3c7a7f87582df5caaf5d0b72b711a8f00c2611e))
* support yfm theme colors ([#889](https://github.com/gravity-ui/markdown-editor/issues/889)) ([5505a42](https://github.com/gravity-ui/markdown-editor/commit/5505a42e5c24a62060b487e3299f7d6eae115408))


### Bug Fixes

* **Checkbox:** handle checkbox without id attribute ([#883](https://github.com/gravity-ui/markdown-editor/issues/883)) ([578c103](https://github.com/gravity-ui/markdown-editor/commit/578c103a72135d002abe89bb64c56f36d5c545d4))
* **YfmTable:** fixed dragging a row in horizontally scrolled table ([cf6c9e4](https://github.com/gravity-ui/markdown-editor/commit/cf6c9e458cc6d22d073a7590acdbc4daff0462a0))
* **YfmTable:** fixed position of floating plus buttons when table is scrolled horizontally ([4f1e8cd](https://github.com/gravity-ui/markdown-editor/commit/4f1e8cdb0dc73ff36aa74784fd1925f2a411121c))
* **YfmTable:** fixed position of floating row and column controls when table scrolling horizontally ([acb01e2](https://github.com/gravity-ui/markdown-editor/commit/acb01e2d772f58161e3211c4d3a0ed96ab9fc523))

## [15.25.0](https://github.com/gravity-ui/markdown-editor/compare/v15.24.1...v15.25.0) (2025-11-14)


### Features

* **bundle:** improve cursor movement to specified line in wysiwyg mode ([fd04b7f](https://github.com/gravity-ui/markdown-editor/commit/fd04b7f57f14fa1c2d282eaf0b7f00e13b81f5c6))
* **Checkbox:** add data-line attribute to checkbox ([283c7d1](https://github.com/gravity-ui/markdown-editor/commit/283c7d1e9f6e2e31b8f8f23260062fa4d6ec120e))
* **CodeBlock:** add data-line attribute to code block ([783f099](https://github.com/gravity-ui/markdown-editor/commit/783f0997d26158f655b034fec44b83be1db0c261))
* **Deflist:** add data-line attribute to term ([86347bc](https://github.com/gravity-ui/markdown-editor/commit/86347bc656e99924ac18f6ce75dd8cd06d85a6ea))
* **Lists:** add data-line attribute to list item ([1077ae9](https://github.com/gravity-ui/markdown-editor/commit/1077ae994827b5ab4b98db40d844b602ffd7e4ce))
* **Table:** add data-line attribute to table row ([b956c55](https://github.com/gravity-ui/markdown-editor/commit/b956c5500b1a3c776130435ef4a869d960b20765))
* **YfmCut:** add data-line attribute to cut title ([426bfcf](https://github.com/gravity-ui/markdown-editor/commit/426bfcf541ea021251fdb544670ab3ff09ac0f9a))
* **YfmNote:** add data-line attribute to note title ([f55d176](https://github.com/gravity-ui/markdown-editor/commit/f55d176c13d25ec5b0240955900e7a981369941a))

## [15.24.1](https://github.com/gravity-ui/markdown-editor/compare/v15.24.0...v15.24.1) (2025-11-11)


### Bug Fixes

* **BaseSchema:** get paragraph attributes from token attributes ([#875](https://github.com/gravity-ui/markdown-editor/issues/875)) ([17a58e5](https://github.com/gravity-ui/markdown-editor/commit/17a58e53a86fc863638badbfa46aad579c43ccd1))

## [15.24.0](https://github.com/gravity-ui/markdown-editor/compare/v15.23.0...v15.24.0) (2025-10-18)


### Features

* **toolbar:** add dynamic z-index sync via useTargetZIndex hook ([#863](https://github.com/gravity-ui/markdown-editor/issues/863)) ([d03f6c9](https://github.com/gravity-ui/markdown-editor/commit/d03f6c905250bc610d5cc30f611ec86f4a6fa170))
* **YfmCut:** support diplodoc/cut-extension v1.x.x ([#869](https://github.com/gravity-ui/markdown-editor/issues/869)) ([14bf513](https://github.com/gravity-ui/markdown-editor/commit/14bf513f085203f5ecfbb967d981a2905ce196ca))


### Bug Fixes

* **imageSize:** fixed the insertion of the svg image ([#857](https://github.com/gravity-ui/markdown-editor/issues/857)) ([e70da1b](https://github.com/gravity-ui/markdown-editor/commit/e70da1be6deb09ef42041b0153c9522c747e3d97))
* **Table:** go to next row when pressing Enter or Shift+Enter ([#871](https://github.com/gravity-ui/markdown-editor/issues/871)) ([5cbdf0a](https://github.com/gravity-ui/markdown-editor/commit/5cbdf0a338e6993b855daf00ccac8c886f1f4bc9))
* **wysiwyg:** dont apply wrapping input rules within non-default textblocks ([#870](https://github.com/gravity-ui/markdown-editor/issues/870)) ([cd3cddd](https://github.com/gravity-ui/markdown-editor/commit/cd3cddd96944e4e70e4dc3454cb9aa7cfaed48e7))

## [15.23.0](https://github.com/gravity-ui/markdown-editor/compare/v15.22.2...v15.23.0) (2025-10-14)


### Features

* add replace func to markup search ([#860](https://github.com/gravity-ui/markdown-editor/issues/860)) ([5c36b3d](https://github.com/gravity-ui/markdown-editor/commit/5c36b3df0c56db79c74715d537a9383c9131b03e))


### Bug Fixes

* **YfmTable:** fix clearing table cells when pressing backspace ([#866](https://github.com/gravity-ui/markdown-editor/issues/866)) ([776de5c](https://github.com/gravity-ui/markdown-editor/commit/776de5ca649479874280875297177bd3c9cb6a53))

## [15.22.2](https://github.com/gravity-ui/markdown-editor/compare/v15.22.1...v15.22.2) (2025-10-09)


### Bug Fixes

* **toolbar:** revert broken z-index logic for popups ([#861](https://github.com/gravity-ui/markdown-editor/issues/861)) ([2859f7c](https://github.com/gravity-ui/markdown-editor/commit/2859f7cbb09bd9d24332e0bbe74f6816af84767c))

## [15.22.1](https://github.com/gravity-ui/markdown-editor/compare/v15.22.0...v15.22.1) (2025-10-08)


### Bug Fixes

* **Mermaid, YfmHtmlBlock:** improve autosave UI behavior ([#858](https://github.com/gravity-ui/markdown-editor/issues/858)) ([6da142b](https://github.com/gravity-ui/markdown-editor/commit/6da142bc6ac6b9c59b3c80363d9de134eb9f9bfe))
* **toolbar:** use helper to adjust z-index for popups ([#544](https://github.com/gravity-ui/markdown-editor/issues/544)) ([d452b02](https://github.com/gravity-ui/markdown-editor/commit/d452b0225d10de319a7181731ac2ac0042a16e0c))

## [15.22.0](https://github.com/gravity-ui/markdown-editor/compare/v15.21.0...v15.22.0) (2025-10-02)


### Features

* add autosave while editing Mermaid and YfmHtmlblock ([#852](https://github.com/gravity-ui/markdown-editor/issues/852)) ([5ddd9d5](https://github.com/gravity-ui/markdown-editor/commit/5ddd9d5ee8c56510a380b9841c5a9d5971f76045))
* **YfmTable:** add ghost when dragging rows and columns ([#849](https://github.com/gravity-ui/markdown-editor/issues/849)) ([b1ca9c6](https://github.com/gravity-ui/markdown-editor/commit/b1ca9c64c7b4610c3d12b5611c880278db228468))
* **YfmTable:** change border color for selected cells ([#850](https://github.com/gravity-ui/markdown-editor/issues/850)) ([46f5168](https://github.com/gravity-ui/markdown-editor/commit/46f516883a25b3b5bf8bcd0026ccbcd68d0d4ee4))
* **YfmTableControls:** update plus button styles ([#848](https://github.com/gravity-ui/markdown-editor/issues/848)) ([2482d89](https://github.com/gravity-ui/markdown-editor/commit/2482d8931a88f5ab6a9ebfe4ca77051905fb686a))


### Bug Fixes

* **BaseSchema:** fix serialization of empty paragraphs inside other blocks ([#846](https://github.com/gravity-ui/markdown-editor/issues/846)) ([196f9f6](https://github.com/gravity-ui/markdown-editor/commit/196f9f634a39b4b77d1be1d9f8b243abbc6052c7))
* **FoldingHeading:** some blocks remained visible when heading was collapsed ([#845](https://github.com/gravity-ui/markdown-editor/issues/845)) ([1c0005d](https://github.com/gravity-ui/markdown-editor/commit/1c0005dd44edc4a480a8b6123ef2a428c50b2356))
* **YfmTableControls:** fix drag-n-drop false positives ([#853](https://github.com/gravity-ui/markdown-editor/issues/853)) ([ea018a1](https://github.com/gravity-ui/markdown-editor/commit/ea018a1c9474ebf83c787532dd9128e78746805d))
* **YfmTable:** fix button display while dragging ([#854](https://github.com/gravity-ui/markdown-editor/issues/854)) ([54bd192](https://github.com/gravity-ui/markdown-editor/commit/54bd1922dc1da8dfce74ec907776f5f50652c1b7))

## [15.21.0](https://github.com/gravity-ui/markdown-editor/compare/v15.20.0...v15.21.0) (2025-09-23)


### Features

* **view:** support `no-stripe-table` modifier ([8f4cfb0](https://github.com/gravity-ui/markdown-editor/commit/8f4cfb048ccef957119f054a385c1f5f8f22032e))
* **YfmConfigs:** support yfm modifiers ([26157cd](https://github.com/gravity-ui/markdown-editor/commit/26157cd73e7c44e20f0780a6c894ee71577b9759))


### Bug Fixes

* **YfmTableControls:** fix row deletion when dnd is enabled ([#844](https://github.com/gravity-ui/markdown-editor/issues/844)) ([b696dd3](https://github.com/gravity-ui/markdown-editor/commit/b696dd3c6cbdc2da6c798f9470c0e2893d76c38e))

## [15.20.0](https://github.com/gravity-ui/markdown-editor/compare/v15.19.1...v15.20.0) (2025-09-15)


### Features

* **icons:** update monospace, tabs, mermaid and drawio icons ([#837](https://github.com/gravity-ui/markdown-editor/issues/837)) ([1acf377](https://github.com/gravity-ui/markdown-editor/commit/1acf3772166665be6458682ee5e175b462ff85ce))
* **YfmTable:** rework table controls – add drag-n-drop, rows and columns insertion ([#831](https://github.com/gravity-ui/markdown-editor/issues/831)) ([f8fd37f](https://github.com/gravity-ui/markdown-editor/commit/f8fd37ff59ea2e318513c670f144bb6c956559bc))


### Bug Fixes

* **toolbar:** hide tooltip when menu open to prevent overlap ([#839](https://github.com/gravity-ui/markdown-editor/issues/839)) ([9c80b9d](https://github.com/gravity-ui/markdown-editor/commit/9c80b9d25ff24e500975e435e26edcaee9761b3f))

## [15.19.1](https://github.com/gravity-ui/markdown-editor/compare/v15.19.0...v15.19.1) (2025-08-28)


### Bug Fixes

* **bundle:** dont pass invalid props to dom in ToolbarColors component ([#836](https://github.com/gravity-ui/markdown-editor/issues/836)) ([93a97b6](https://github.com/gravity-ui/markdown-editor/commit/93a97b645d1a1b1411b4b07804248302db620a07))
* ellipsis rule in inline code ([#829](https://github.com/gravity-ui/markdown-editor/issues/829)) ([53cc46f](https://github.com/gravity-ui/markdown-editor/commit/53cc46f6b67b2667225d66453f4160dab304c8f6))
* **Lists:** enable tight lists by default to eliminate unnecessary spacing ([#826](https://github.com/gravity-ui/markdown-editor/issues/826)) ([28b7368](https://github.com/gravity-ui/markdown-editor/commit/28b736899b9de7198a9d53e2fa6826cc7b6fdee8))

## [15.19.0](https://github.com/gravity-ui/markdown-editor/compare/v15.18.0...v15.19.0) (2025-08-12)


### Features

* **view/useFilesGallery:** add possibility to override gallery item props ([#824](https://github.com/gravity-ui/markdown-editor/issues/824)) ([5d6269f](https://github.com/gravity-ui/markdown-editor/commit/5d6269ff5899d0a22dabf969bb025413cfca89a2))

## [15.18.0](https://github.com/gravity-ui/markdown-editor/compare/v15.17.0...v15.18.0) (2025-08-04)


### Features

* support mobile view ([#588](https://github.com/gravity-ui/markdown-editor/issues/588)) ([4c32e51](https://github.com/gravity-ui/markdown-editor/commit/4c32e51ff0f2470c28b95e2996134152fbfaadf1))


### Bug Fixes

* **CodeBlock:** skip lang init on import fail ([#817](https://github.com/gravity-ui/markdown-editor/issues/817)) ([7c4827a](https://github.com/gravity-ui/markdown-editor/commit/7c4827a687f5ea1af9e614fa92aa97fc730cc876))
* **wysiwyg:** fix pasting empty text into code and from code editor ([#820](https://github.com/gravity-ui/markdown-editor/issues/820)) ([efd9be1](https://github.com/gravity-ui/markdown-editor/commit/efd9be1ab702985df44b485b91aba4a85abaa799))

## [15.17.0](https://github.com/gravity-ui/markdown-editor/compare/v15.16.2...v15.17.0) (2025-07-16)


### Features

* add aliases to heading toolbar ([#814](https://github.com/gravity-ui/markdown-editor/issues/814)) ([2d1e1fb](https://github.com/gravity-ui/markdown-editor/commit/2d1e1fbfba796ce84dabd699bf48cb250c9a67ba))


### Bug Fixes

* **Link:** fix popup position when anchor DOM changes ([#815](https://github.com/gravity-ui/markdown-editor/issues/815)) ([0b19930](https://github.com/gravity-ui/markdown-editor/commit/0b19930ea063b27c12253260fc8accac9e980e1b))

## [15.16.2](https://github.com/gravity-ui/markdown-editor/compare/v15.16.1...v15.16.2) (2025-07-10)


### Bug Fixes

* **core:** process child tokens in MarkdownParserDynamicModifier ([#809](https://github.com/gravity-ui/markdown-editor/issues/809)) ([f1a5088](https://github.com/gravity-ui/markdown-editor/commit/f1a50888aca1fc1ed565888049a72680272feda6))

## [15.16.0](https://github.com/gravity-ui/markdown-editor/compare/v15.15.0...v15.16.0) (2025-07-08)


### Features

* **core:** make dynamic modifiers are public ([#805](https://github.com/gravity-ui/markdown-editor/issues/805)) ([ce0c9e0](https://github.com/gravity-ui/markdown-editor/commit/ce0c9e0db9548a21c2006a044b6d17c8e80e0b72))
* **core:** markdown-parser can parse an existing stream of md tokens ([#806](https://github.com/gravity-ui/markdown-editor/issues/806)) ([e642c51](https://github.com/gravity-ui/markdown-editor/commit/e642c517b17e68f1971d2b870e42fb2814702399))
* **forms:** allow custom upload hints ([#802](https://github.com/gravity-ui/markdown-editor/issues/802)) ([b407ce4](https://github.com/gravity-ui/markdown-editor/commit/b407ce423b96c6ca0cb18997bb701b24776d63d0))

## [15.15.0](https://github.com/gravity-ui/markdown-editor/compare/v15.14.2...v15.15.0) (2025-07-03)


### Features

* **YfmTable:** support for ignoring splitters in table content ([#800](https://github.com/gravity-ui/markdown-editor/issues/800)) ([23c68ac](https://github.com/gravity-ui/markdown-editor/commit/23c68acb1aa7bbd583cad33795056263b4857005))


### Bug Fixes

* correct TextAreaFixed display name ([#796](https://github.com/gravity-ui/markdown-editor/issues/796)) ([7b65f78](https://github.com/gravity-ui/markdown-editor/commit/7b65f786e8f5fa75d1bd68a0ae4ff203e0537535))
* **Link:** paste URL with trailing question mark ([#798](https://github.com/gravity-ui/markdown-editor/issues/798)) ([51d0fe7](https://github.com/gravity-ui/markdown-editor/commit/51d0fe7976ca30c9fe4a130ab99f0e5c13294b5f))

## [15.14.2](https://github.com/gravity-ui/markdown-editor/compare/v15.14.1...v15.14.2) (2025-06-30)


### Bug Fixes

* **view:** support anchor links using `name` instead of `id` ([#792](https://github.com/gravity-ui/markdown-editor/issues/792)) ([3079054](https://github.com/gravity-ui/markdown-editor/commit/3079054a4bf3b05af1cdda22f28970a06a9c03d5))

## [15.14.1](https://github.com/gravity-ui/markdown-editor/compare/v15.14.0...v15.14.1) (2025-06-18)


### Bug Fixes

* **GPT:** fixed open gpt-widget in safari browser ([#781](https://github.com/gravity-ui/markdown-editor/issues/781)) ([5a21ae6](https://github.com/gravity-ui/markdown-editor/commit/5a21ae66de9f768ddf11710f2e704fc7f6756586))

## [15.14.0](https://github.com/gravity-ui/markdown-editor/compare/v15.13.3...v15.14.0) (2025-06-17)


### Features

* added data attribute for searching toolbar button ([#783](https://github.com/gravity-ui/markdown-editor/issues/783)) ([0aca8d8](https://github.com/gravity-ui/markdown-editor/commit/0aca8d855090a978bdeec673249e225bc9666184))

## [15.13.3](https://github.com/gravity-ui/markdown-editor/compare/v15.13.2...v15.13.3) (2025-06-05)


### Bug Fixes

* **YfmNote:** improved note removal on Backspace ([#778](https://github.com/gravity-ui/markdown-editor/issues/778)) ([2c5c0f6](https://github.com/gravity-ui/markdown-editor/commit/2c5c0f67f3122c804d40dad41a3bb720dcc4bc9b))

## [15.13.2](https://github.com/gravity-ui/markdown-editor/compare/v15.13.1...v15.13.2) (2025-05-29)


### Bug Fixes

* **wysiwyg:** preserve markup for bold and italic marks ([#774](https://github.com/gravity-ui/markdown-editor/issues/774)) ([ef69f89](https://github.com/gravity-ui/markdown-editor/commit/ef69f892035b1b6f2d2db8753317ab9f185459a0))
* **YfmTable:** fixed styles and added qa attrs ([cc2582b](https://github.com/gravity-ui/markdown-editor/commit/cc2582ba45e8adaf6595d373e994283dd5918f82))

## [15.13.1](https://github.com/gravity-ui/markdown-editor/compare/v15.13.0...v15.13.1) (2025-05-27)


### Bug Fixes

* **SelectionContext:** fixed ESM import error for `prosemirror-utils` ([#771](https://github.com/gravity-ui/markdown-editor/issues/771)) ([10ce81c](https://github.com/gravity-ui/markdown-editor/commit/10ce81c3ebbd0b76c58e445fc7e3eca7e6c2183e))

## [15.13.0](https://github.com/gravity-ui/markdown-editor/compare/v15.12.1...v15.13.0) (2025-05-27)


### Features

* **core, Сolor:** added support for custom escape characters ([#746](https://github.com/gravity-ui/markdown-editor/issues/746)) ([1ad1ba4](https://github.com/gravity-ui/markdown-editor/commit/1ad1ba4a0732feaa4537d0671bcbab15c716975f))
* **SelectionContext:** allow to disabling context menu within node via node spec ([8b12d87](https://github.com/gravity-ui/markdown-editor/commit/8b12d8787494b4d0aa0e530ada34a92275a39387))
* **view:** `openFilesGallery` returns true if the gallery was opened ([#769](https://github.com/gravity-ui/markdown-editor/issues/769)) ([4bad59f](https://github.com/gravity-ui/markdown-editor/commit/4bad59fb5588c00ceaa5cd43e158d58bbb5771d0))


### Bug Fixes

* **Link:** fixed addLink action behavior ([#763](https://github.com/gravity-ui/markdown-editor/issues/763)) ([7472f56](https://github.com/gravity-ui/markdown-editor/commit/7472f56292536b51ce17bf99b573b06aa56b1a1e))
* **YfmTabs:** disable drag of tab title ([#766](https://github.com/gravity-ui/markdown-editor/issues/766)) ([86468b2](https://github.com/gravity-ui/markdown-editor/commit/86468b258ca8b370919e5c1f9a01e8355dc3f5ab))
* **YfmTabs:** disable selection-context menu inside tab title ([dce8e11](https://github.com/gravity-ui/markdown-editor/commit/dce8e11a6412d4d6ba42b0c0f1101a4ddfae88d6))

## [15.12.1](https://github.com/gravity-ui/markdown-editor/compare/v15.12.0...v15.12.1) (2025-05-19)


### Bug Fixes

* **bundle:** do not render preview button if there is no preview ([#762](https://github.com/gravity-ui/markdown-editor/issues/762)) ([ef962e1](https://github.com/gravity-ui/markdown-editor/commit/ef962e1224155ad5f21a133266bdd3657b1edf53))
* **GPT:** fixed popup position in markup mode ([#760](https://github.com/gravity-ui/markdown-editor/issues/760)) ([bb6fbf1](https://github.com/gravity-ui/markdown-editor/commit/bb6fbf11ffe07815f03e3d94e19c90f99417d84a))

## [15.12.0](https://github.com/gravity-ui/markdown-editor/compare/v15.11.1...v15.12.0) (2025-05-15)


### Features

* **view:** added hook for opening files gallery ([#742](https://github.com/gravity-ui/markdown-editor/issues/742)) ([622fdaa](https://github.com/gravity-ui/markdown-editor/commit/622fdaacd563551373119a2837df9e1672ed098a))

## [15.11.1](https://github.com/gravity-ui/markdown-editor/compare/v15.11.0...v15.11.1) (2025-05-13)


### Bug Fixes

* don't paste url as image if shift pressed ([#750](https://github.com/gravity-ui/markdown-editor/issues/750)) ([1dd30c8](https://github.com/gravity-ui/markdown-editor/commit/1dd30c8cc4dabfc650f399f922259a710bf0f2aa))
* **markup:** fixed paste handling in markup mode ([7ae1d59](https://github.com/gravity-ui/markdown-editor/commit/7ae1d59710b93cd559c7903992c691cac484610a))
* **styles:** added spacing rules to prevent jumps when editing lists ([#751](https://github.com/gravity-ui/markdown-editor/issues/751)) ([9059b84](https://github.com/gravity-ui/markdown-editor/commit/9059b84c25e558a77bcc2cdd06a528f5dfdedf47))

## [15.11.0](https://github.com/gravity-ui/markdown-editor/compare/v15.10.1...v15.11.0) (2025-04-29)


### Features

* **bundle:** added customization of display of the settings block ([#740](https://github.com/gravity-ui/markdown-editor/issues/740)) ([6e863a3](https://github.com/gravity-ui/markdown-editor/commit/6e863a350f5ad1cf6f7801e600afd4fd3930eeba))
* **Gpt:** changed hotkey to open gpt popup ([#741](https://github.com/gravity-ui/markdown-editor/issues/741)) ([ccdf761](https://github.com/gravity-ui/markdown-editor/commit/ccdf76102488db57f51c8f1cca8e67f84f563007))


### Bug Fixes

* **Lists:** fixed toolbar button activation for sink list item ([#744](https://github.com/gravity-ui/markdown-editor/issues/744)) ([f556e08](https://github.com/gravity-ui/markdown-editor/commit/f556e08df79c1bbadb43c70e53e533c68cc0f589))

## [15.10.1](https://github.com/gravity-ui/markdown-editor/compare/v15.10.0...v15.10.1) (2025-04-25)


### Bug Fixes

* **markup:** fix pasting image urls to link lines ([#738](https://github.com/gravity-ui/markdown-editor/issues/738)) ([2dfba92](https://github.com/gravity-ui/markdown-editor/commit/2dfba92d97884c0d2506ec2d558cb91e7b7a301d))

## [15.10.0](https://github.com/gravity-ui/markdown-editor/compare/v15.9.0...v15.10.0) (2025-04-24)


### Features

* **markup:** allow to disable search panel ([#736](https://github.com/gravity-ui/markdown-editor/issues/736)) ([1ecb513](https://github.com/gravity-ui/markdown-editor/commit/1ecb5137e4170d7eab7a4d433721ef21b76272a4))

## [15.9.0](https://github.com/gravity-ui/markdown-editor/compare/v15.8.1...v15.9.0) (2025-04-23)


### Features

* **SelectionContext:** allow to change popup placement behavior ([#732](https://github.com/gravity-ui/markdown-editor/issues/732)) ([52e72e7](https://github.com/gravity-ui/markdown-editor/commit/52e72e74c2b3f90f8bfc0f28155383da1573d1ec))


### Bug Fixes

* resolved log func via named import to avoid default mismatch ([#733](https://github.com/gravity-ui/markdown-editor/issues/733)) ([13906ed](https://github.com/gravity-ui/markdown-editor/commit/13906edfeb639ef6ffbe06bc4c77c58981127f28))

## [15.8.1](https://github.com/gravity-ui/markdown-editor/compare/v15.8.0...v15.8.1) (2025-04-18)


### Bug Fixes

* **gpt:** fix gpt markup action for preset ([#727](https://github.com/gravity-ui/markdown-editor/issues/727)) ([9221b3a](https://github.com/gravity-ui/markdown-editor/commit/9221b3a5d9efb6c336f58cae5bfe620e61d87ab4))

## [15.8.0](https://github.com/gravity-ui/markdown-editor/compare/v15.7.0...v15.8.0) (2025-04-17)


### Features

* **image:** move selection to the image title on toolbar item click ([#725](https://github.com/gravity-ui/markdown-editor/issues/725)) ([68096df](https://github.com/gravity-ui/markdown-editor/commit/68096df110a5d232290a35d30b31c4d99766d5e7))


### Bug Fixes

* **markup:** fix pasting image urls to link lines ([#721](https://github.com/gravity-ui/markdown-editor/issues/721)) ([2fddf0a](https://github.com/gravity-ui/markdown-editor/commit/2fddf0a80d43a53630f2228b78ba89ec335c916c))
* **QuoteLink:** move clipboard button style to the plugin styles ([#724](https://github.com/gravity-ui/markdown-editor/issues/724)) ([8b65ebd](https://github.com/gravity-ui/markdown-editor/commit/8b65ebd426945de60e986874c8241921c0adf252))


### Refactoring

* **bundle:** move editor content to additional component ([#722](https://github.com/gravity-ui/markdown-editor/issues/722)) ([2b94fd3](https://github.com/gravity-ui/markdown-editor/commit/2b94fd36c4a9717252fb8dae790dc0c5574fa4a4))
  
## [15.7.0](https://github.com/gravity-ui/markdown-editor/compare/v15.6.1...v15.7.0) (2025-04-15)


### Features

* **deps:** updated prosemirror-view to 1.38.0 ([#717](https://github.com/gravity-ui/markdown-editor/issues/717)) ([dbae4a8](https://github.com/gravity-ui/markdown-editor/commit/dbae4a8e7b967530e578b4b76342997664028f44))

## [15.6.1](https://github.com/gravity-ui/markdown-editor/compare/v15.6.0...v15.6.1) (2025-04-14)


### Bug Fixes

* **deps:** updated codemirror, prosemirror, lezer versions ([#715](https://github.com/gravity-ui/markdown-editor/issues/715)) ([c2e4a8e](https://github.com/gravity-ui/markdown-editor/commit/c2e4a8e7f8a069942730eebe06dc37a0cb1854a2))

## [15.6.0](https://github.com/gravity-ui/markdown-editor/compare/v15.5.1...v15.6.0) (2025-04-07)


### Features

* **toolbar:** show current heading level in editor toolbar ([#696](https://github.com/gravity-ui/markdown-editor/issues/696)) ([bac13dc](https://github.com/gravity-ui/markdown-editor/commit/bac13dc95af7d60f8e75be5014a32277144ba505))


### Bug Fixes

* **Clipboard:** fixed trimContent ([#709](https://github.com/gravity-ui/markdown-editor/issues/709)) ([d325e39](https://github.com/gravity-ui/markdown-editor/commit/d325e39f5006cae7e69ae13468a3b92b9539c631))

## [15.5.1](https://github.com/gravity-ui/markdown-editor/compare/v15.5.0...v15.5.1) (2025-03-31)


### Bug Fixes

* **QuoteLink:** fixed cjs build ([#701](https://github.com/gravity-ui/markdown-editor/issues/701)) ([d1a2270](https://github.com/gravity-ui/markdown-editor/commit/d1a2270aeba67879b5fe5ce84281b2c01ee43c6c))

## [15.5.0](https://github.com/gravity-ui/markdown-editor/compare/v15.4.2...v15.5.0) (2025-03-31)


### Features

* **Lists:** added sinkOnlySelectedListItem ([#687](https://github.com/gravity-ui/markdown-editor/issues/687)) ([6f54ee7](https://github.com/gravity-ui/markdown-editor/commit/6f54ee7b0244587230a61c764c6a80d6ade3fda1))
* **QuoteLink:** added QuoteLink additional extension for wysiwyg mode ([#667](https://github.com/gravity-ui/markdown-editor/issues/667)) ([138120a](https://github.com/gravity-ui/markdown-editor/commit/138120ac63725bd3f11720ccc216263f6cd96642))
* **wysiwyg:** allow to disable `markdown-it-attrs` in yfm preset ([#690](https://github.com/gravity-ui/markdown-editor/issues/690)) ([da1c209](https://github.com/gravity-ui/markdown-editor/commit/da1c20949ec83d1395ee77d0313f7f4cb0d8d084))


### Bug Fixes

* **bundle:** added qa-attributes ([c16aa59](https://github.com/gravity-ui/markdown-editor/commit/c16aa5994f6edfbaf8df513ef2f0b03e463e37cb))
* import of sanitize ([#700](https://github.com/gravity-ui/markdown-editor/issues/700)) ([8ad83fa](https://github.com/gravity-ui/markdown-editor/commit/8ad83fab6e849840a30c25430c51c035efb1cf6f))
* sanitize default import ([#698](https://github.com/gravity-ui/markdown-editor/issues/698)) ([878ed96](https://github.com/gravity-ui/markdown-editor/commit/878ed96199b2af8b9b3764e90c3d611b0b51f337))

## [15.4.2](https://github.com/gravity-ui/markdown-editor/compare/v15.4.1...v15.4.2) (2025-03-17)


### Bug Fixes

* **view:** setupRuntimeConfig is not a function on old html-extension peer ([#685](https://github.com/gravity-ui/markdown-editor/issues/685)) ([9b44af4](https://github.com/gravity-ui/markdown-editor/commit/9b44af47aa5e41094f6fe9d39a6886ea75887e6c))

## [15.4.1](https://github.com/gravity-ui/markdown-editor/compare/v15.4.0...v15.4.1) (2025-03-14)


### Bug Fixes

* **link:** fixed link cursor focus ([#648](https://github.com/gravity-ui/markdown-editor/issues/648)) ([c4797ef](https://github.com/gravity-ui/markdown-editor/commit/c4797efa456eb32f01afbe832d1c4b2a1d26c854))
* **Mermaid:** removed unnecessary consolelog in nodeview ([#681](https://github.com/gravity-ui/markdown-editor/issues/681)) ([dadecdb](https://github.com/gravity-ui/markdown-editor/commit/dadecdb70b2a030a1bca0e38df7ae18acf6224f1))
* use primitive boolean type in `useSharedEditingState` hook ([#682](https://github.com/gravity-ui/markdown-editor/issues/682)) ([e476365](https://github.com/gravity-ui/markdown-editor/commit/e476365c153665ba2cd70f01866c52e0b010069e))

## [15.4.0](https://github.com/gravity-ui/markdown-editor/compare/v15.3.1...v15.4.0) (2025-03-13)


### Features

* **Mermaid:** use shared state to manage editing state ([8568fb9](https://github.com/gravity-ui/markdown-editor/commit/8568fb94acc190aa20dd5c276156b5c9cee86e43))
* **react-utils:** added helper hook for manage shared editing state ([b1b4e6b](https://github.com/gravity-ui/markdown-editor/commit/b1b4e6b268df017b1929cd7fdc4664226fe15388))
* **utils:** added helpers to generating and validating entity ids ([280d8ed](https://github.com/gravity-ui/markdown-editor/commit/280d8edf1aa115d233f42953be3d29a133c9143c))
* **view:** added option to control HTML block runtimes ([#674](https://github.com/gravity-ui/markdown-editor/issues/674)) ([ad03230](https://github.com/gravity-ui/markdown-editor/commit/ad0323059a6e1c42280995e054af0db83d90687d))
* **wysiwyg:** implemented shared state extension ([d3de016](https://github.com/gravity-ui/markdown-editor/commit/d3de016c9b40021d783f3b8de48dc5d44d1df4ee))
* **YfmHtmlBlock:** use shared state to manage editing state ([a63b121](https://github.com/gravity-ui/markdown-editor/commit/a63b1214f1450d2b14870705ce9d263db2405ed4))


### Bug Fixes

* **Clipboard:** correct handling of pasting into code ([#678](https://github.com/gravity-ui/markdown-editor/issues/678)) ([ea31ecc](https://github.com/gravity-ui/markdown-editor/commit/ea31ecc01baec650b1199c593f58b99c49cd6f39))
* get actual range when selecting item in suggests (command menu, emoji suggest) ([#673](https://github.com/gravity-ui/markdown-editor/issues/673)) ([d70644a](https://github.com/gravity-ui/markdown-editor/commit/d70644a0e557465e0a27d2122175a5b894517616))

## [15.3.1](https://github.com/gravity-ui/markdown-editor/compare/v15.3.0...v15.3.1) (2025-03-07)


### Bug Fixes

* **CodeBlock:** resolved async import loading for CodeBlockHighlight ([#672](https://github.com/gravity-ui/markdown-editor/issues/672)) ([2f68e16](https://github.com/gravity-ui/markdown-editor/commit/2f68e163e77d43d48bdba32fc4ff3290c77b1d40))
* **gpt:** added onClose props in plugin for  markup mode ([#669](https://github.com/gravity-ui/markdown-editor/issues/669)) ([689cc20](https://github.com/gravity-ui/markdown-editor/commit/689cc2067dfe9ccac531beee107feacaea90ae70))

## [15.3.0](https://github.com/gravity-ui/markdown-editor/compare/v15.2.2...v15.3.0) (2025-03-05)


### Features

* **Clipboard:** added trim empty list items before copying ([#658](https://github.com/gravity-ui/markdown-editor/issues/658)) ([ed88851](https://github.com/gravity-ui/markdown-editor/commit/ed88851821de069d9c6f1b2dfa4891580057937a))
* **Lists:** improved collapsing of empty list items with nested lists ([#653](https://github.com/gravity-ui/markdown-editor/issues/653)) ([c828137](https://github.com/gravity-ui/markdown-editor/commit/c828137f726a80722772583bf5f6a2985b51021e))
* **YfmHtmlBlock:** added compatibility for sanitize named export ([#668](https://github.com/gravity-ui/markdown-editor/issues/668)) ([e76af56](https://github.com/gravity-ui/markdown-editor/commit/e76af563426c75aea80ee8168176f9c8563f4030))

## [15.2.2](https://github.com/gravity-ui/markdown-editor/compare/v15.2.1...v15.2.2) (2025-02-27)


### Bug Fixes

* **Color:** fixed import of color md plugin ([#661](https://github.com/gravity-ui/markdown-editor/issues/661)) ([d260605](https://github.com/gravity-ui/markdown-editor/commit/d2606052c366d3f01c31cbb62bb460757171fa86))

## [15.2.1](https://github.com/gravity-ui/markdown-editor/compare/v15.2.0...v15.2.1) (2025-02-26)


### Bug Fixes

* added file extensions to full-path imports for esm-build ([#651](https://github.com/gravity-ui/markdown-editor/issues/651)) ([2bfcd5d](https://github.com/gravity-ui/markdown-editor/commit/2bfcd5de0ebf66427f733c7cc94327cf34d4ec4e))
* **Emoji:** added file extension to plugin import path ([#654](https://github.com/gravity-ui/markdown-editor/issues/654)) ([77d3c0c](https://github.com/gravity-ui/markdown-editor/commit/77d3c0c85ab4347bcf6c0146a7bfd74f81cb01f1))

## [15.2.0](https://github.com/gravity-ui/markdown-editor/compare/v15.1.0...v15.2.0) (2025-02-21)


### Features

* add more event logs ([#650](https://github.com/gravity-ui/markdown-editor/issues/650)) ([9ab291e](https://github.com/gravity-ui/markdown-editor/commit/9ab291eee3c35c618c7acd45d161d456d11f2e11))
* new logger implementation ([#646](https://github.com/gravity-ui/markdown-editor/issues/646)) ([c0bf2ca](https://github.com/gravity-ui/markdown-editor/commit/c0bf2cafef236dfca80ff9bc81c02c200bbff0db))

## [15.1.0](https://github.com/gravity-ui/markdown-editor/compare/v15.0.2...v15.1.0) (2025-02-19)


### Features

* **ImgSize:** added ability to render custom form in image widget ([#639](https://github.com/gravity-ui/markdown-editor/issues/639)) ([b529453](https://github.com/gravity-ui/markdown-editor/commit/b52945349472656eb0f21c6e6b3f93919126987d))


### Bug Fixes

* **ImgSize:** support enableNewImageSizeCalculation in ImageWidget ([#641](https://github.com/gravity-ui/markdown-editor/issues/641)) ([f6a7899](https://github.com/gravity-ui/markdown-editor/commit/f6a7899332adeced9e7bc87447b0ee5a5c19bf7a))
* **YfmCut:** fixed open state styles for nested cuts ([#643](https://github.com/gravity-ui/markdown-editor/issues/643)) ([25089b3](https://github.com/gravity-ui/markdown-editor/commit/25089b312fddb6486b9e1921bbfa9cdfa3b541ea))

## [15.0.2](https://github.com/gravity-ui/markdown-editor/compare/v15.0.1...v15.0.2) (2025-02-17)


### Bug Fixes

* **bundle:** fixed YfmTable serialization inside quotes at any nesting level ([#635](https://github.com/gravity-ui/markdown-editor/issues/635)) ([52b421c](https://github.com/gravity-ui/markdown-editor/commit/52b421c3eeb847685a2c5d8ce113814a6a0cad6c))
* **ImagePaste:** make image paste priority higher than link to make image link paste working ([#634](https://github.com/gravity-ui/markdown-editor/issues/634)) ([9b98e40](https://github.com/gravity-ui/markdown-editor/commit/9b98e401ccfdf9b9b6617b489e9dbd1e36c3c0c7))
* **view:** updated cut open logic to use attributes instead of classes due to extension update ([#628](https://github.com/gravity-ui/markdown-editor/issues/628)) ([0985395](https://github.com/gravity-ui/markdown-editor/commit/0985395c0c6586ac9687e7a36356a0123c630e2d))

## [15.0.1](https://github.com/gravity-ui/markdown-editor/compare/v15.0.0...v15.0.1) (2025-02-12)


### Bug Fixes

* **bundle:** added missing toolbar types ([#611](https://github.com/gravity-ui/markdown-editor/issues/611)) ([40a5ff2](https://github.com/gravity-ui/markdown-editor/commit/40a5ff2f7354ece6bc783bf3a3a89e6fa7e02e88))
* **bundle:** added preview in toolbar select ([#615](https://github.com/gravity-ui/markdown-editor/issues/615)) ([4dfb4fc](https://github.com/gravity-ui/markdown-editor/commit/4dfb4fca360c20307f4a2f64e03e230fab97a01c))
* **bundle:** fixed active list element ([#625](https://github.com/gravity-ui/markdown-editor/issues/625)) ([60e16d4](https://github.com/gravity-ui/markdown-editor/commit/60e16d4126f7533d61dba98fbdfc837aff670130))
* **cut:** fixed open state styles ([#616](https://github.com/gravity-ui/markdown-editor/issues/616)) ([f80fe92](https://github.com/gravity-ui/markdown-editor/commit/f80fe922af88d9e547d25b9d590ac40a94f7de2d))
* **plugins:** mark TooltipButtonPlugin and TooltipSelectPlugin deprecated ([#621](https://github.com/gravity-ui/markdown-editor/issues/621)) ([06d4c6c](https://github.com/gravity-ui/markdown-editor/commit/06d4c6ce6c78e6667b5253d5797592ef3515c21d))
* **toolbar:** dont render tooltip if preview is empty ([#622](https://github.com/gravity-ui/markdown-editor/issues/622)) ([4e9d19f](https://github.com/gravity-ui/markdown-editor/commit/4e9d19fe13d79e0724732f48fe6c9073f8c197e2))
* **toolbar:** fixed preview tooltip placement ([#607](https://github.com/gravity-ui/markdown-editor/issues/607)) ([de141f2](https://github.com/gravity-ui/markdown-editor/commit/de141f22ea0d8b770e9737ff21dd25da20d9e3ff))

## [15.0.0](https://github.com/gravity-ui/markdown-editor/compare/v14.12.2...v15.0.0) (2025-02-11)

See [the migration guide here](https://github.com/gravity-ui/markdown-editor/discussions/610).

### ⚠ BREAKING CHANGES

* markdown-editor@15 ([#604](https://github.com/gravity-ui/markdown-editor/issues/604))
* `@gravity-ui/uikit` updated to v7
* removed `toaster` prop from `<MarkdownEditorView />` component
* removed deprecated props from `useMarkdownEditor()` hook
* removed generics from `useMarkdownEditor()` and `UseMarkdownEditorProps`
* removed deprecated `PluginPriority` field from `ExtensionBuilder`
* removed deprecated constants with node and mark names; similarly for attributes
* removed deprecated `<YfmHtml />` and `YfmHtmlProps`
* removed deprecated `disabledPopoverVisible` field from `ToolbarItemData` type
* removed `typesVersions` from `package.json`
* build react-jsx using new jsx-transform
* dropped support of `react@16.8.0`; changed minimal `react@16` version: `^16.14.0`
* changed build target to ES2022 
* dropped support of `@diplodoc/transform` lower then `^4.43.0`
* dropped support of `@diplodoc/cut-extension` lower then `^0.5.0`
* added `@diplodoc/file-extension` to peer dependencies
* updated `SerializerMarkToken` — parent parameter now uses `Node` instead of `Fragment`

### Features

* moved `lodash` to dependencies
* updated `codemirror` packages to latest versions
* updated `prosemirror` packages to latest versions
* added sourcemaps for builded files 

## [14.12.2](https://github.com/gravity-ui/markdown-editor/compare/v14.12.0...v14.12.2) (2025-02-11)


### chore

* release 14.12.2 ([12a8ef1](https://github.com/gravity-ui/markdown-editor/commit/12a8ef1d6a4b8fba5f9741d0d974a8549992acc6))

## [14.12.0](https://github.com/gravity-ui/markdown-editor/compare/v14.11.2...v14.12.0) (2025-02-11)


### Features

* **actions:** add heading previews ([#582](https://github.com/gravity-ui/markdown-editor/issues/582)) ([0bf2af1](https://github.com/gravity-ui/markdown-editor/commit/0bf2af1a65c52f82559930e1f31dab78f9c16b34))
* **core:** added preserving and managing original markdown formatting for YfmTable ([#558](https://github.com/gravity-ui/markdown-editor/issues/558)) ([59549eb](https://github.com/gravity-ui/markdown-editor/commit/59549ebb4ee04296ae32e68c4e6289559d037330))

## [14.11.2](https://github.com/gravity-ui/markdown-editor/compare/v14.11.1...v14.11.2) (2025-02-07)


### Bug Fixes

* **deps:** updated @diplodoc/cut-extension ([#593](https://github.com/gravity-ui/markdown-editor/issues/593)) ([30d0d8c](https://github.com/gravity-ui/markdown-editor/commit/30d0d8cb3732869d9142e15398315f78a4a8ea31))

## [14.11.1](https://github.com/gravity-ui/markdown-editor/compare/v14.11.0...v14.11.1) (2025-02-03)


### Bug Fixes

* **BaseSchema:** fixed definition of an empty string during serialization ([#571](https://github.com/gravity-ui/markdown-editor/issues/571)) ([2926d71](https://github.com/gravity-ui/markdown-editor/commit/2926d71d88e89f6cb85512f39a9be944331644d9))
* fixed critical circular dependencies ([#549](https://github.com/gravity-ui/markdown-editor/issues/549)) ([0540dc9](https://github.com/gravity-ui/markdown-editor/commit/0540dc95b23b8c866a4834e3ee6e6853d67e43e3))
* **Link:** set high priority to link mark ([#568](https://github.com/gravity-ui/markdown-editor/issues/568)) ([6da4e70](https://github.com/gravity-ui/markdown-editor/commit/6da4e70e396eb9554ed55779bc364173171c6c26))
* **markup:** show initial search state in search popup ([#570](https://github.com/gravity-ui/markdown-editor/issues/570)) ([0749cb3](https://github.com/gravity-ui/markdown-editor/commit/0749cb3edcc8ccc30f6f8ab7b75b515e28f582e6))
* **Mermaid:** fixed serialization of mermaid block inside other blocks ([#577](https://github.com/gravity-ui/markdown-editor/issues/577)) ([5277645](https://github.com/gravity-ui/markdown-editor/commit/5277645c8914c996bf004ced55249f83f7737335))

## [14.11.0](https://github.com/gravity-ui/markdown-editor/compare/v14.10.5...v14.11.0) (2025-01-22)


### Features

* **YfmTabs:** switch between tabs using tabs-extension runtime ([#550](https://github.com/gravity-ui/markdown-editor/issues/550)) ([3d223cc](https://github.com/gravity-ui/markdown-editor/commit/3d223cc9617d73c8e31e282a9f716b0f7ef663df))

## [14.10.5](https://github.com/gravity-ui/markdown-editor/compare/v14.10.4...v14.10.5) (2025-01-21)


### Bug Fixes

* **modules/toolbars:** fixed strikethrough action in default toolbar preset ([#555](https://github.com/gravity-ui/markdown-editor/issues/555)) ([221b0ef](https://github.com/gravity-ui/markdown-editor/commit/221b0efc70be69ae8332ef71a083eb193b658e7b))

## [14.10.4](https://github.com/gravity-ui/markdown-editor/compare/v14.10.3...v14.10.4) (2025-01-20)


### Bug Fixes

* **modules/toolbars:** fixed tabs actions in yfm toolbar preset [#551](https://github.com/gravity-ui/markdown-editor/issues/551) ([b2dd0f3](https://github.com/gravity-ui/markdown-editor/commit/b2dd0f369b4d48839c822a524d5cfc6a8bca2f35))

## [14.10.3](https://github.com/gravity-ui/markdown-editor/compare/v14.10.2...v14.10.3) (2025-01-14)


### Bug Fixes

* fixed serialization of empty nodes ([#545](https://github.com/gravity-ui/markdown-editor/issues/545)) ([26a4b6b](https://github.com/gravity-ui/markdown-editor/commit/26a4b6b37139ba76aa98ca48183ff227f9ba8419))
* **toolbars:** added math to ListName ([#547](https://github.com/gravity-ui/markdown-editor/issues/547)) ([c8bfa70](https://github.com/gravity-ui/markdown-editor/commit/c8bfa702aebe53bdf87d6c6fb6fb1a7634c5d83a))

## [14.10.2](https://github.com/gravity-ui/markdown-editor/compare/v14.10.1...v14.10.2) (2024-12-25)


### Bug Fixes

* fixed imports with relative paths ([#540](https://github.com/gravity-ui/markdown-editor/issues/540)) ([98ea54f](https://github.com/gravity-ui/markdown-editor/commit/98ea54fc053b8fa2eadf138182d83984f8a84d75))

## [14.10.1](https://github.com/gravity-ui/markdown-editor/compare/v14.10.0...v14.10.1) (2024-12-25)


### Bug Fixes

* **bundle:** fixed imports with relative paths ([#538](https://github.com/gravity-ui/markdown-editor/issues/538)) ([747a3fd](https://github.com/gravity-ui/markdown-editor/commit/747a3fdc1b76c8eed3ad975d06d852fdf5bc2a6b))

## [14.10.0](https://github.com/gravity-ui/markdown-editor/compare/v14.9.0...v14.10.0) (2024-12-24)


### Features

* added support for an empty string ([#505](https://github.com/gravity-ui/markdown-editor/issues/505)) ([a3f8b50](https://github.com/gravity-ui/markdown-editor/commit/a3f8b50c7fd973c3db6bfa7e92f981db8d6a11c6))
* **Selection:** made all top-level nodes selectable ([#533](https://github.com/gravity-ui/markdown-editor/issues/533)) ([09e8e55](https://github.com/gravity-ui/markdown-editor/commit/09e8e5537d86bdfe991ed42addcbda70882c6537))
* **toolbars:** updated flattenPreset ([#531](https://github.com/gravity-ui/markdown-editor/issues/531)) ([deafe20](https://github.com/gravity-ui/markdown-editor/commit/deafe20cc364474580d993801e32fee227cc8832))


### Bug Fixes

* disable escaping when serializing content for code_block ([#537](https://github.com/gravity-ui/markdown-editor/issues/537)) ([617a1cc](https://github.com/gravity-ui/markdown-editor/commit/617a1ccf50c83e4deddc495162c86023f9be4760))
* **toolbars:** add reexport /modules/toolbars/types ([#534](https://github.com/gravity-ui/markdown-editor/issues/534)) ([cc026a3](https://github.com/gravity-ui/markdown-editor/commit/cc026a3923dd87c0d519df2d7c53bfae910887b6))

## [14.9.0](https://github.com/gravity-ui/markdown-editor/compare/v14.8.0...v14.9.0) (2024-12-20)


### Features

* **markup:** smart re-indent on paste ([#530](https://github.com/gravity-ui/markdown-editor/issues/530)) ([15767d7](https://github.com/gravity-ui/markdown-editor/commit/15767d7d3b0334126e34149d811ce6b6d62909d2))
* **toolbars:** restructured toolbar configuration and presets ([#509](https://github.com/gravity-ui/markdown-editor/issues/509)) ([3ebf14f](https://github.com/gravity-ui/markdown-editor/commit/3ebf14fd580ce29dc0133715cd2cb6bb6ea4ca8a))


### Bug Fixes

* **Link:** fixed pasting link to empty selection ([#528](https://github.com/gravity-ui/markdown-editor/issues/528)) ([bd52bee](https://github.com/gravity-ui/markdown-editor/commit/bd52bee93aceaf0af5bd9b8da284e93338b89a32))

## [14.8.0](https://github.com/gravity-ui/markdown-editor/compare/v14.7.0...v14.8.0) (2024-12-17)


### Features

* **build:** added a sideEffects property for tree shaking package ([#522](https://github.com/gravity-ui/markdown-editor/issues/522)) ([03b3962](https://github.com/gravity-ui/markdown-editor/commit/03b39624c32adde84adae74c4e320ce389d0eddb))

## [14.7.0](https://github.com/gravity-ui/markdown-editor/compare/v14.6.0...v14.7.0) (2024-12-17)


### Features

* **bundle:** added empty row placeholder ([#506](https://github.com/gravity-ui/markdown-editor/issues/506)) ([dc049af](https://github.com/gravity-ui/markdown-editor/commit/dc049af1c5d3a1016406afec3237b85bad2211c0))


### Bug Fixes

* **Checkbox:** added parse dom rules and fixed pasting of checkboxes ([#523](https://github.com/gravity-ui/markdown-editor/issues/523)) ([a7c23b5](https://github.com/gravity-ui/markdown-editor/commit/a7c23b59af7f2d7a8fd52e3cdb927468854f6c09))

## [14.6.0](https://github.com/gravity-ui/markdown-editor/compare/v14.5.1...v14.6.0) (2024-12-10)


### Features

* **bundle:** update view of text color action item in toolbar ([#514](https://github.com/gravity-ui/markdown-editor/issues/514)) ([54ac0d3](https://github.com/gravity-ui/markdown-editor/commit/54ac0d36499e572844e42cfff8f7781387731b00))


### Bug Fixes

* **Cursor:** input-rules does not work when cursor in virtual selection (GapCursorSelection) ([#515](https://github.com/gravity-ui/markdown-editor/issues/515)) ([9126756](https://github.com/gravity-ui/markdown-editor/commit/9126756fe5e241c6ab2badec4689b1df8f0009c3))
* **deps:** bumped @lezer/markdown to fix large text hang ([#512](https://github.com/gravity-ui/markdown-editor/issues/512)) ([8a8fce8](https://github.com/gravity-ui/markdown-editor/commit/8a8fce8ff5f9603f6e755264fc474c03a36d6bb7))
* Gpt extension render ([#519](https://github.com/gravity-ui/markdown-editor/issues/519)) ([89c9881](https://github.com/gravity-ui/markdown-editor/commit/89c9881331df2b0fae5968258a29b9c9eed179ef))

## [14.5.1](https://github.com/gravity-ui/markdown-editor/compare/v14.5.0...v14.5.1) (2024-12-02)


### Bug Fixes

* **Checkbox:** correct handling of checkbox click ([#510](https://github.com/gravity-ui/markdown-editor/issues/510)) ([c214076](https://github.com/gravity-ui/markdown-editor/commit/c2140766a32f9820498345d4eab907fcb803c9fc))

## [14.5.0](https://github.com/gravity-ui/markdown-editor/compare/v14.4.0...v14.5.0) (2024-11-28)


### Features

* **core:** autoconvert html to md when pasting in markdown mode ([#476](https://github.com/gravity-ui/markdown-editor/issues/476)) ([e3f6fbc](https://github.com/gravity-ui/markdown-editor/commit/e3f6fbc4b033cc109d503a1ca1ce21bcc915ccf0))
* **deps:** update diplodoc packages ([#504](https://github.com/gravity-ui/markdown-editor/issues/504)) ([5186fab](https://github.com/gravity-ui/markdown-editor/commit/5186fab62ca28a76ff5bc7db879c8517de34e86a))
* **EditorView:** add sticky toolbar border variable ([#499](https://github.com/gravity-ui/markdown-editor/issues/499)) ([3e1d2e2](https://github.com/gravity-ui/markdown-editor/commit/3e1d2e25d5d37fc4b21a1ba1ab6626639255cf69))
* **YfmFile:** support directive syntax ([#503](https://github.com/gravity-ui/markdown-editor/issues/503)) ([0340dce](https://github.com/gravity-ui/markdown-editor/commit/0340dce6ec00e8ab28cdf666e55bea9f46bfaccc))

## [14.4.0](https://github.com/gravity-ui/markdown-editor/compare/v14.3.1...v14.4.0) (2024-11-22)


### Features

* add directiveSyntax experiment ([ed85f71](https://github.com/gravity-ui/markdown-editor/commit/ed85f7116e419451bb7bad19ac4c96d88d0ee7cc))
* **YfmCut:** support directiveSyntax experiment ([da8fef7](https://github.com/gravity-ui/markdown-editor/commit/da8fef765e3eb35e4e19d92491d089c583099a6f))
* **YfmFile:** import plugin and consts from file-extension ([#488](https://github.com/gravity-ui/markdown-editor/issues/488)) ([3d68c53](https://github.com/gravity-ui/markdown-editor/commit/3d68c5353b25e91fcb5088a33d66b3a05a516b43))

## [14.3.1](https://github.com/gravity-ui/markdown-editor/compare/v14.3.0...v14.3.1) (2024-11-21)


### Bug Fixes

* **base:** disabled smart quotes ([#491](https://github.com/gravity-ui/markdown-editor/issues/491)) ([fbc977c](https://github.com/gravity-ui/markdown-editor/commit/fbc977c6d60d15205594ddb6f5d5eb23b08d0041))

## [14.3.0](https://github.com/gravity-ui/markdown-editor/compare/v14.2.3...v14.3.0) (2024-11-20)


### Features

* **EditorView:** add padding variables ([#477](https://github.com/gravity-ui/markdown-editor/issues/477)) ([ef7851f](https://github.com/gravity-ui/markdown-editor/commit/ef7851f0dae70834b57d3d95f1fc479b824b9e47))


### Bug Fixes

* **bundle:** added emoji to toolbar actions for full preset in markup mode ([#483](https://github.com/gravity-ui/markdown-editor/issues/483)) ([3c8fe45](https://github.com/gravity-ui/markdown-editor/commit/3c8fe453d42ebadf65bef99586b0743e5c59eb84))

## [14.2.3](https://github.com/gravity-ui/markdown-editor/compare/v14.2.2...v14.2.3) (2024-11-15)


### Bug Fixes

* **Video:** backward compability between diferent versions of `@diplodoc/transform` ([#478](https://github.com/gravity-ui/markdown-editor/issues/478)) ([602e2c0](https://github.com/gravity-ui/markdown-editor/commit/602e2c0a92d895b7a263a032768415be4f8dc63e))

## [14.2.2](https://github.com/gravity-ui/markdown-editor/compare/v14.2.1...v14.2.2) (2024-11-14)


### Bug Fixes

* **markup:** fix image paste by link with title from popup ([#474](https://github.com/gravity-ui/markdown-editor/issues/474)) ([a291ae9](https://github.com/gravity-ui/markdown-editor/commit/a291ae9786fc952a04eff831466833ac053df5de))

## [14.2.1](https://github.com/gravity-ui/markdown-editor/compare/v14.2.0...v14.2.1) (2024-11-13)


### Bug Fixes

* **deps:** removed @storybook/react from dependencies ([#472](https://github.com/gravity-ui/markdown-editor/issues/472)) ([d8e30bd](https://github.com/gravity-ui/markdown-editor/commit/d8e30bd33c3e94d4168c3ec82c1bd9eee669cab6))

## [14.2.0](https://github.com/gravity-ui/markdown-editor/compare/v14.1.0...v14.2.0) (2024-11-13)


### Features

* **CodeBlock:** removed automatic language identification for performance optimization ([#468](https://github.com/gravity-ui/markdown-editor/issues/468)) ([031504b](https://github.com/gravity-ui/markdown-editor/commit/031504baa06f108657fae7a0098c6ecf19e758c1))
* **ImgSize, markup:** rework image styling to get more control  ([#451](https://github.com/gravity-ui/markdown-editor/issues/451)) ([526074d](https://github.com/gravity-ui/markdown-editor/commit/526074dc9f0cc38c067a8b38925c830e675d9701))
* **markup:** convert pasted urls to images ([#469](https://github.com/gravity-ui/markdown-editor/issues/469)) ([720215b](https://github.com/gravity-ui/markdown-editor/commit/720215b11f52d7005428c469caead3db05eac230))
* **Image**: convert pasted image urls to images ([#464](https://github.com/gravity-ui/markdown-editor/pull/464)) ([64d389e](https://github.com/gravity-ui/markdown-editor/commit/64d389e592109db642daeabee5a086566ee320ca))

## [14.1.0](https://github.com/gravity-ui/markdown-editor/compare/v14.0.3...v14.1.0) (2024-11-11)


### Features

* **emoji:** updated emoji suggest popup logic ([#462](https://github.com/gravity-ui/markdown-editor/issues/462)) ([844667d](https://github.com/gravity-ui/markdown-editor/commit/844667d5f1365f4c2df5318d0a621ef0e18db88c))
* **lists:** added input rule for ordered lists with parenthesis ([#461](https://github.com/gravity-ui/markdown-editor/issues/461)) ([05ba62d](https://github.com/gravity-ui/markdown-editor/commit/05ba62deb68d1a0fb558c2672e48d26db617b6bc))


### Bug Fixes

* **Mermaid:** fix MermaidView edit buttons texts ([#465](https://github.com/gravity-ui/markdown-editor/issues/465)) ([0a16c61](https://github.com/gravity-ui/markdown-editor/commit/0a16c612e822e70e4bcc39e27bfd4fdcd3318c91))

## [14.0.3](https://github.com/gravity-ui/markdown-editor/compare/v14.0.2...v14.0.3) (2024-11-05)


### Bug Fixes

* **core:** added escaping the underscore character via serializing ([#452](https://github.com/gravity-ui/markdown-editor/issues/452)) ([d9d7279](https://github.com/gravity-ui/markdown-editor/commit/d9d72791a309a8ef68560f4472ac19717eadacf7))

## [14.0.2](https://github.com/gravity-ui/markdown-editor/compare/v14.0.1...v14.0.2) (2024-11-02)


### Bug Fixes

* **bundle:** file upload handler is not passed in wysiwyg mode ([#453](https://github.com/gravity-ui/markdown-editor/issues/453)) ([46fbe46](https://github.com/gravity-ui/markdown-editor/commit/46fbe46c0c0a7eeb85305d1a8fe8f33ef1257df0))
* **deps:** sync version of markdown-it-attrs with @diplodoc/transform ([#457](https://github.com/gravity-ui/markdown-editor/issues/457)) ([3f7e260](https://github.com/gravity-ui/markdown-editor/commit/3f7e2603761be8ed184c57aa14138fb45e8d0202))
* **markup:** correct key formatting for codemirror keymap ([#456](https://github.com/gravity-ui/markdown-editor/issues/456)) ([2f8f91d](https://github.com/gravity-ui/markdown-editor/commit/2f8f91df2a6c19b060667a495b496ed713fefa00))
* **markup:** fix hotkey Esc not working in markup mode ([#455](https://github.com/gravity-ui/markdown-editor/issues/455)) ([28bc59f](https://github.com/gravity-ui/markdown-editor/commit/28bc59f77356464b7aa81f9c89fa8d96bacf3ed1))

## [14.0.1](https://github.com/gravity-ui/markdown-editor/compare/v14.0.0...v14.0.1) (2024-10-25)


### Bug Fixes

* **note:** deleted unused import (_note.scss was used before for scss variables) ([#441](https://github.com/gravity-ui/markdown-editor/issues/441)) ([3615444](https://github.com/gravity-ui/markdown-editor/commit/3615444c17fe3cc0ffff1a0f2f656e4b87888a8c))

## [14.0.0](https://github.com/gravity-ui/markdown-editor/compare/v13.25.1...v14.0.0) (2024-10-23)


### ⚠ BREAKING CHANGES

* **bundle:** remove default deps for useMemo inside useMarkdownEditor ([#438](https://github.com/gravity-ui/markdown-editor/issues/438))
* import yfmTabs plugin from separate tabs-extension package
* import yfmCut plugin from separate cut-extension package
* bump diplodoc/transform to v4.33.0 and update import of runtime styles and scripts
* **deps:** updated transform version 4.32.2 ([#417](https://github.com/gravity-ui/markdown-editor/issues/417))
* **extensions:** move YfmHtmlBlock extension from yfm to additional folder
* **extensions:** move FoldingHeading extension from yfm to additional folder
* **extensions:** move Math extension from yfm to additional folder
* **extensions:** move Mermaid extension from yfm to additional folder

### refactor

* **extensions:** move FoldingHeading extension from yfm to additional folder ([e5f34d5](https://github.com/gravity-ui/markdown-editor/commit/e5f34d503aa81eee12d408394e03125a05c06a8f))
* **extensions:** move Math extension from yfm to additional folder ([f6531ac](https://github.com/gravity-ui/markdown-editor/commit/f6531ace38928ccf84303b1e66c61f7bc2c00601))
* **extensions:** move Mermaid extension from yfm to additional folder ([79eb06b](https://github.com/gravity-ui/markdown-editor/commit/79eb06bfb1312f4af9537876d963bc4540f4691a))
* **extensions:** move YfmHtmlBlock extension from yfm to additional folder ([8499538](https://github.com/gravity-ui/markdown-editor/commit/849953829d13e4e2fc4003fe34e228c7d5e81c33))


### Features

* bump diplodoc/transform to v4.33.0 and update import of runtime styles and scripts ([6dbbc52](https://github.com/gravity-ui/markdown-editor/commit/6dbbc52e7e3e187a0ad980182881edc747d6462d))
* **bundle:** group editor settings by scope ([#433](https://github.com/gravity-ui/markdown-editor/issues/433)) ([d4097c2](https://github.com/gravity-ui/markdown-editor/commit/d4097c2253e1d815c4547db3eb3195c5d0e2762c))
* **bundle:** pass md options to renderPreview callback ([#435](https://github.com/gravity-ui/markdown-editor/issues/435)) ([2676b45](https://github.com/gravity-ui/markdown-editor/commit/2676b45dce71cb1083757f876564f99949454c2b))
* **bundle:** remove default deps for useMemo inside useMarkdownEditor ([#438](https://github.com/gravity-ui/markdown-editor/issues/438)) ([573c82e](https://github.com/gravity-ui/markdown-editor/commit/573c82e0236508354bfc6ad6b961b6d794eab5cd))
* **deps:** updated transform version 4.32.2 ([#417](https://github.com/gravity-ui/markdown-editor/issues/417)) ([56e53fb](https://github.com/gravity-ui/markdown-editor/commit/56e53fb291e23d1681fc7ad7f7fc3906179920fc))
* import yfmCut plugin from separate cut-extension package ([fd43a36](https://github.com/gravity-ui/markdown-editor/commit/fd43a36ebecc3012e61d16021a1dc5ed326aabb5))
* import yfmTabs plugin from separate tabs-extension package ([6f229f1](https://github.com/gravity-ui/markdown-editor/commit/6f229f1f8b16b00076a5bdcb2e37a38b2896e9f1))
* update codemirror deps ([#430](https://github.com/gravity-ui/markdown-editor/issues/430)) ([40d4a98](https://github.com/gravity-ui/markdown-editor/commit/40d4a98d57a74d01b948b1dd84c076a69bf44fa8))
* update prosemirror deps ([#429](https://github.com/gravity-ui/markdown-editor/issues/429)) ([27ce483](https://github.com/gravity-ui/markdown-editor/commit/27ce48340ed266a7f6e93296cdabb5c6ae53ebf7))


### Bug Fixes

* **YfmTabs:** fixed switching between tabs in wysiwyg mode ([736fc0a](https://github.com/gravity-ui/markdown-editor/commit/736fc0a3285ad500a89a311699ba8b6abeab8467))

## [13.25.1](https://github.com/gravity-ui/markdown-editor/compare/v13.25.0...v13.25.1) (2024-10-18)


### Bug Fixes

* generics in GPT ([#425](https://github.com/gravity-ui/markdown-editor/issues/425)) ([e24aa27](https://github.com/gravity-ui/markdown-editor/commit/e24aa274c15edfb8a0d6ee3e10282ceeb098bbad))
* **yfmCut:** reverted details, summary tags ([#431](https://github.com/gravity-ui/markdown-editor/issues/431)) ([8be5211](https://github.com/gravity-ui/markdown-editor/commit/8be5211001bd3023bd9fb9472239466b9a8199d0))

## [13.25.0](https://github.com/gravity-ui/markdown-editor/compare/v13.24.0...v13.25.0) (2024-10-15)


### Features

* add GPT in markup mode ([#404](https://github.com/gravity-ui/markdown-editor/issues/404)) ([c2e06b3](https://github.com/gravity-ui/markdown-editor/commit/c2e06b36f86b4af1f466faf2019c121d2d3428ea))
* Update editor settings ([#416](https://github.com/gravity-ui/markdown-editor/issues/416)) ([e4b3ac0](https://github.com/gravity-ui/markdown-editor/commit/e4b3ac024581a802a8c62ecaf9b70225d8efcc43))


### Bug Fixes

* hotKey cmd + a shows the tooltip ([#422](https://github.com/gravity-ui/markdown-editor/issues/422)) ([7dd24ef](https://github.com/gravity-ui/markdown-editor/commit/7dd24ef95176bc2ac724189aaf93c4748763413a))
* **MarkdownEditorView:** prevent the default preview shortcut behaviour ([#421](https://github.com/gravity-ui/markdown-editor/issues/421)) ([1fa5c90](https://github.com/gravity-ui/markdown-editor/commit/1fa5c905ab09204ab3c066e091e7707a61a3da8d))

## [13.24.0](https://github.com/gravity-ui/markdown-editor/compare/v13.23.0...v13.24.0) (2024-10-11)


### Features

* **yfmCut:** updated yfmCut ([#408](https://github.com/gravity-ui/markdown-editor/issues/408)) ([3be1e41](https://github.com/gravity-ui/markdown-editor/commit/3be1e41c4540b14a6ed068a14954fa6af1b2e846))


### Bug Fixes

* **bundle:** submit in preview mode: remove outline and return edit mode on submit ([#418](https://github.com/gravity-ui/markdown-editor/issues/418)) ([e8ed1ba](https://github.com/gravity-ui/markdown-editor/commit/e8ed1bae5955b6562db9fcb4cac2ce3b9e4f46ea))
* **math:** fixed right direction ([#406](https://github.com/gravity-ui/markdown-editor/issues/406)) ([f01277f](https://github.com/gravity-ui/markdown-editor/commit/f01277f7ab33757d7a47a988341c88450ff4e6da))

## [13.23.0](https://github.com/gravity-ui/markdown-editor/compare/v13.22.0...v13.23.0) (2024-10-09)


### Features

* **bundle:** add submit in preview mode ([#411](https://github.com/gravity-ui/markdown-editor/issues/411)) ([019084a](https://github.com/gravity-ui/markdown-editor/commit/019084a4f117660cfdbeef0eadde27bbd3674942))


### Bug Fixes

* **Lists:** check that list items are being serialized with correct markup ([#412](https://github.com/gravity-ui/markdown-editor/issues/412)) ([9bf88d0](https://github.com/gravity-ui/markdown-editor/commit/9bf88d03ba967636b961b85c35352c1a20b5bdc2))

## [13.22.0](https://github.com/gravity-ui/markdown-editor/compare/v13.21.4...v13.22.0) (2024-10-08)


### Features

* **yfmHTMLBlock:** updated html-extension ([#407](https://github.com/gravity-ui/markdown-editor/issues/407)) ([54dfd2d](https://github.com/gravity-ui/markdown-editor/commit/54dfd2d947f17be19f2e756d23891b0855df6733))


### Bug Fixes

* updated README.md read more links ([#400](https://github.com/gravity-ui/markdown-editor/issues/400)) ([ae80119](https://github.com/gravity-ui/markdown-editor/commit/ae80119e578567222fde05a851e0e2b1948c05ac))

## [13.21.4](https://github.com/gravity-ui/markdown-editor/compare/v13.21.3...v13.21.4) (2024-10-02)


### Bug Fixes

* **bundle:** scroll to top of screen after calling moveCursorToLine method in wysiwyg mode ([#397](https://github.com/gravity-ui/markdown-editor/issues/397)) ([bf570b6](https://github.com/gravity-ui/markdown-editor/commit/bf570b646d141fdbfbfa84251268e7560de9f0b0))

## [13.21.3](https://github.com/gravity-ui/markdown-editor/compare/v13.21.2...v13.21.3) (2024-10-02)


### Bug Fixes

* **SelectionContext:** save editor state when start to select content with mouse ([#395](https://github.com/gravity-ui/markdown-editor/issues/395)) ([74d3b80](https://github.com/gravity-ui/markdown-editor/commit/74d3b80a2beb96cb04fb74f9d956e78ee7158d68))

## [13.21.2](https://github.com/gravity-ui/markdown-editor/compare/v13.21.1...v13.21.2) (2024-09-30)


### Bug Fixes

* command menu config ([#392](https://github.com/gravity-ui/markdown-editor/issues/392)) ([909ab9c](https://github.com/gravity-ui/markdown-editor/commit/909ab9c26a71565cc44a879019ae0006fe121b4f))

## [13.21.1](https://github.com/gravity-ui/markdown-editor/compare/v13.21.0...v13.21.1) (2024-09-30)


### Bug Fixes

* **YfmTable:** fixed styles of table ([#389](https://github.com/gravity-ui/markdown-editor/issues/389)) ([81cbe57](https://github.com/gravity-ui/markdown-editor/commit/81cbe57864143e109903b80a1cf2ae7ddfaa81ca))

## [13.21.0](https://github.com/gravity-ui/markdown-editor/compare/v13.20.0...v13.21.0) (2024-09-26)


### Features

* **CodeBlock:** unification of code block creation logic ([#384](https://github.com/gravity-ui/markdown-editor/issues/384)) ([d139318](https://github.com/gravity-ui/markdown-editor/commit/d139318500baa4b60c633191daf73204035dcfac))
* **markup:** update codemirror and add correct enter hotkeys ([#382](https://github.com/gravity-ui/markdown-editor/issues/382)) ([eef229a](https://github.com/gravity-ui/markdown-editor/commit/eef229a1befb8b2d57d81d2ca561cdaf231b18a4))

## [13.20.0](https://github.com/gravity-ui/markdown-editor/compare/v13.19.0...v13.20.0) (2024-09-26)


### Features

* **YfmTabs:** support vertical (radio) tabs ([#357](https://github.com/gravity-ui/markdown-editor/issues/357)) ([4baff56](https://github.com/gravity-ui/markdown-editor/commit/4baff5661f9dfdd83825545d3ce868d7a8e0110d))

## [13.19.0](https://github.com/gravity-ui/markdown-editor/compare/v13.18.2...v13.19.0) (2024-09-25)


### Features

* **markup:** added ability to override default placeholder in markup mode ([#376](https://github.com/gravity-ui/markdown-editor/issues/376)) ([b6b61f8](https://github.com/gravity-ui/markdown-editor/commit/b6b61f8137f9b8ac1f4ea0ba0cb390fe07876e88))


### Bug Fixes

* remove marks from breaks that are first node inside that mark ([#378](https://github.com/gravity-ui/markdown-editor/issues/378)) ([6b148fd](https://github.com/gravity-ui/markdown-editor/commit/6b148fd8adc023d2cf31d0cf982aa428f4d28c74))
* **YfmTable:** revert serialization logic for yfm-table row and cell ([#380](https://github.com/gravity-ui/markdown-editor/issues/380)) ([5d0e931](https://github.com/gravity-ui/markdown-editor/commit/5d0e9316d774b3d41ddbbd63b2dfc50ef04d2d98))

## [13.18.2](https://github.com/gravity-ui/markdown-editor/compare/v13.18.1...v13.18.2) (2024-09-23)


### Bug Fixes

* **lists:** fixed merge list ([#373](https://github.com/gravity-ui/markdown-editor/issues/373)) ([94917ee](https://github.com/gravity-ui/markdown-editor/commit/94917ee7b0ce240150ac58d736dbf2b4ded61901))

## [13.18.1](https://github.com/gravity-ui/markdown-editor/compare/v13.18.0...v13.18.1) (2024-09-19)


### Bug Fixes

* **code:** fixed paste in code and block code ([#370](https://github.com/gravity-ui/markdown-editor/issues/370)) ([f1f0068](https://github.com/gravity-ui/markdown-editor/commit/f1f00684ea37813ba41620c0a036bd357721ca92))
* **react-utils:** fixed useNodeResizing ([#372](https://github.com/gravity-ui/markdown-editor/issues/372)) ([4f8977a](https://github.com/gravity-ui/markdown-editor/commit/4f8977adeb60a823ca8530555da62abaa6f57823))
* **yfm:** correction of the gpt popup ([#367](https://github.com/gravity-ui/markdown-editor/issues/367)) ([2adfe7f](https://github.com/gravity-ui/markdown-editor/commit/2adfe7fbe94d1c31626d9695b9e2b623dedf5d51))

## [13.18.0](https://github.com/gravity-ui/markdown-editor/compare/v13.17.1...v13.18.0) (2024-09-13)


### Features

* support colspan and rowspan in table actions ([#356](https://github.com/gravity-ui/markdown-editor/issues/356)) ([65e4327](https://github.com/gravity-ui/markdown-editor/commit/65e43271ea524f58fbab55e39b62c762fda188cf))
* **yfm:** add GPT extensions ([#361](https://github.com/gravity-ui/markdown-editor/issues/361)) ([74d6e67](https://github.com/gravity-ui/markdown-editor/commit/74d6e67c3bcbcb980818a7445b6fd3eee9d52b73))

## [13.17.1](https://github.com/gravity-ui/markdown-editor/compare/v13.17.0...v13.17.1) (2024-09-12)


### Bug Fixes

* **ImgSize:** added ResizableImage ([#338](https://github.com/gravity-ui/markdown-editor/issues/338)) ([66ca04d](https://github.com/gravity-ui/markdown-editor/commit/66ca04d82f0b75752613edf5abee37fb4d9c9cd6))
* **packages:** fixed @diplodoc/transform version ([#364](https://github.com/gravity-ui/markdown-editor/issues/364)) ([054611a](https://github.com/gravity-ui/markdown-editor/commit/054611aad77f97cfbf3bc6192bbfcb5fd492d46a))

## [13.17.0](https://github.com/gravity-ui/markdown-editor/compare/v13.16.0...v13.17.0) (2024-09-05)


### Features

* **yfmHtmlBlock:** updated yfm-html-block ([#354](https://github.com/gravity-ui/markdown-editor/issues/354)) ([c63eadb](https://github.com/gravity-ui/markdown-editor/commit/c63eadbd2104a419a1a941ce510f2799e43765b0))

## [13.16.0](https://github.com/gravity-ui/markdown-editor/compare/v13.15.0...v13.16.0) (2024-08-29)


### Features

* **bundle:** scroll to top of screen when scrolling to line in markup mode ([#350](https://github.com/gravity-ui/markdown-editor/issues/350)) ([bd85a1c](https://github.com/gravity-ui/markdown-editor/commit/bd85a1c4c073c665c7fa9b8c7277a8441c6f378b))
* **yfmHtmlBlock:** updated css white list ([#349](https://github.com/gravity-ui/markdown-editor/issues/349)) ([049dc29](https://github.com/gravity-ui/markdown-editor/commit/049dc293b9831e022206c3399a2d942da108054b))

## [13.15.0](https://github.com/gravity-ui/markdown-editor/compare/v13.14.0...v13.15.0) (2024-08-29)


### Features

* add autocompletionConfig to markupConfig ([#325](https://github.com/gravity-ui/markdown-editor/issues/325)) ([ad9ce27](https://github.com/gravity-ui/markdown-editor/commit/ad9ce271620bf5fcf4d47e164eed944bfa9d334e))


### Bug Fixes

* **YfmHeading:** ignore anchor links inside headings when parse dom ([#348](https://github.com/gravity-ui/markdown-editor/issues/348)) ([a50d8a7](https://github.com/gravity-ui/markdown-editor/commit/a50d8a7a18c4c6375324f45a54fd58c274034ea5))
* **yfmHtmlBlock:** fixed types ([#344](https://github.com/gravity-ui/markdown-editor/issues/344)) ([a762690](https://github.com/gravity-ui/markdown-editor/commit/a762690bf3c76dd2dae8be373ffac31ff2607e1d))

## [13.14.0](https://github.com/gravity-ui/markdown-editor/compare/v13.13.0...v13.14.0) (2024-08-21)


### Features

* beforeEditorModeChange (experimental) ([#341](https://github.com/gravity-ui/markdown-editor/issues/341)) ([7a0bdcb](https://github.com/gravity-ui/markdown-editor/commit/7a0bdcb7ce69f7d72af4d82345a6ebf8b351558c))
* **yfmHtmlBlock:** updated @diplodoc/html-extension ([#343](https://github.com/gravity-ui/markdown-editor/issues/343)) ([4a6df56](https://github.com/gravity-ui/markdown-editor/commit/4a6df5662aa19b759653eef2e095a6e46874604c))


### Bug Fixes

* move escape config story to experiment ([#340](https://github.com/gravity-ui/markdown-editor/issues/340)) ([14d4d3e](https://github.com/gravity-ui/markdown-editor/commit/14d4d3e9357c1d1a0b7310fcae184b3b1f08dc4a))

## [13.13.0](https://github.com/gravity-ui/markdown-editor/compare/v13.12.1...v13.13.0) (2024-08-20)


### Features

* support custom escape regexp ([#337](https://github.com/gravity-ui/markdown-editor/issues/337)) ([a6dd38e](https://github.com/gravity-ui/markdown-editor/commit/a6dd38ed78f90984a3054e6fc0470fb715cf82ec))

## [13.12.1](https://github.com/gravity-ui/markdown-editor/compare/v13.12.0...v13.12.1) (2024-08-15)


### Bug Fixes

* **YfmHtmlBlock:** added YfmHtmlBlockOptions, added getSanitizeYfmHtmlBlock ([#332](https://github.com/gravity-ui/markdown-editor/issues/332)) ([999ba68](https://github.com/gravity-ui/markdown-editor/commit/999ba68ee6004fe732f380428b4188f081b5ba3e))

## [13.12.0](https://github.com/gravity-ui/markdown-editor/compare/v13.11.0...v13.12.0) (2024-08-15)


### Features

* emit flag for setEditorMode ([#334](https://github.com/gravity-ui/markdown-editor/issues/334)) ([e633ab4](https://github.com/gravity-ui/markdown-editor/commit/e633ab413b57ba1aef6a002fb5f5a1b0c38c8b99))

## [13.11.0](https://github.com/gravity-ui/markdown-editor/compare/v13.10.0...v13.11.0) (2024-08-15)


### Features

* support overriding codemirror history extension ([#331](https://github.com/gravity-ui/markdown-editor/issues/331)) ([333a816](https://github.com/gravity-ui/markdown-editor/commit/333a8163cb33ef01399916396c664ae663e55111))

## [13.10.0](https://github.com/gravity-ui/markdown-editor/compare/v13.9.0...v13.10.0) (2024-08-09)


### Features

* **yfHtmlBlock:** updated YfmHtmlBlock options ([#327](https://github.com/gravity-ui/markdown-editor/issues/327)) ([1b6b9e0](https://github.com/gravity-ui/markdown-editor/commit/1b6b9e028f57f182aa73223efb8e6dfbf94a2a86))

## [13.9.0](https://github.com/gravity-ui/markdown-editor/compare/v13.8.0...v13.9.0) (2024-08-05)


### Features

* **YfmTable:** added support of colspan, rowspan and cell-align in yfm-tables ([#324](https://github.com/gravity-ui/markdown-editor/issues/324)) ([14dd054](https://github.com/gravity-ui/markdown-editor/commit/14dd0544ed445629b3802e0f1ce00e9ea9b044b8))

## [13.8.0](https://github.com/gravity-ui/markdown-editor/compare/v13.7.0...v13.8.0) (2024-08-01)


### Features

* **bundle:** improve drilling of codemirror config ([#323](https://github.com/gravity-ui/markdown-editor/issues/323)) ([9bf6d5d](https://github.com/gravity-ui/markdown-editor/commit/9bf6d5d6fb05b20a3091cfba30562dc08f7b9eea))
* support YfmLangOptions drilling to markup editor ([#303](https://github.com/gravity-ui/markdown-editor/issues/303)) ([4564256](https://github.com/gravity-ui/markdown-editor/commit/4564256e34183f0081afedb841de0f1fe8349535))


### Bug Fixes

* **FoldingHeading:** correct position of separator on bottom edge of section ([#322](https://github.com/gravity-ui/markdown-editor/issues/322)) ([5fff3ca](https://github.com/gravity-ui/markdown-editor/commit/5fff3caa3e94ca19f6a7177bb1c1f2b4e8fad5cd))
* **view:** add support for opening folding-headings in useYfmShowElemWithId() hook ([#320](https://github.com/gravity-ui/markdown-editor/issues/320)) ([05c363b](https://github.com/gravity-ui/markdown-editor/commit/05c363b2b6e8a35fbe20dcd33ece8918c64ba441))

## [13.7.0](https://github.com/gravity-ui/markdown-editor/compare/v13.6.1...v13.7.0) (2024-08-01)


### Features

* **markup:** added yfmLang autocomplete options ([#315](https://github.com/gravity-ui/markdown-editor/issues/315)) ([31e2a79](https://github.com/gravity-ui/markdown-editor/commit/31e2a79a9d6b35dfd93f4088525514d5fc283ec8))

## [13.6.1](https://github.com/gravity-ui/markdown-editor/compare/v13.6.0...v13.6.1) (2024-08-01)


### Bug Fixes

* **build:** fixed build of styles ([#317](https://github.com/gravity-ui/markdown-editor/issues/317)) ([0349c71](https://github.com/gravity-ui/markdown-editor/commit/0349c71b597cab9ce72679d1854bb7e0357daaec))

## [13.6.0](https://github.com/gravity-ui/markdown-editor/compare/v13.5.3...v13.6.0) (2024-08-01)


### Features

* add FoldingHeading extension ([#314](https://github.com/gravity-ui/markdown-editor/issues/314)) ([b904704](https://github.com/gravity-ui/markdown-editor/commit/b9047045c77656e4721eb1852f8d2ec018d9f5db))


### Bug Fixes

* **bundle:** scroll to current line after moving cursor in markup mode ([#313](https://github.com/gravity-ui/markdown-editor/issues/313)) ([dd56733](https://github.com/gravity-ui/markdown-editor/commit/dd567333865914d7be1de734cb4413737e2a9b62))

## [13.5.3](https://github.com/gravity-ui/markdown-editor/compare/v13.5.2...v13.5.3) (2024-07-29)


### Bug Fixes

* **toolbar:** show hint in ToolbarButton tooltip ([#311](https://github.com/gravity-ui/markdown-editor/issues/311)) ([0b9000b](https://github.com/gravity-ui/markdown-editor/commit/0b9000bf8afb0e55fc9bd7d43a7bb97c42805adc))

## [13.5.2](https://github.com/gravity-ui/markdown-editor/compare/v13.5.1...v13.5.2) (2024-07-29)


### Bug Fixes

* **forms:** added utils re-export ([#310](https://github.com/gravity-ui/markdown-editor/issues/310)) ([13733ed](https://github.com/gravity-ui/markdown-editor/commit/13733ed2d53c8561305b2e2475f77f95751488c8))
* **yfmHtmlBlock:** added sanitize prop to YfmHtmlBlockView ([#307](https://github.com/gravity-ui/markdown-editor/issues/307)) ([a4ad5cd](https://github.com/gravity-ui/markdown-editor/commit/a4ad5cdc3bf6a4641882870a45b3bf4d00b3bbb9))

## [13.5.1](https://github.com/gravity-ui/markdown-editor/compare/v13.5.0...v13.5.1) (2024-07-26)


### Bug Fixes

* **yfmHtmlBlock:** added sanitize prop to YfmHtmlBlock wysiwyg extension ([#304](https://github.com/gravity-ui/markdown-editor/issues/304)) ([d620fe7](https://github.com/gravity-ui/markdown-editor/commit/d620fe7c8f4d7aba37883b11bcfbfa235870dec6))
* **yfmHtmlBlock:** added sanitize prop to YfmHtmlBlock wysiwyg extension ([#306](https://github.com/gravity-ui/markdown-editor/issues/306)) ([f3a480e](https://github.com/gravity-ui/markdown-editor/commit/f3a480e84b0a16146257f8d31f6d7826dbdca925))

## [13.5.0](https://github.com/gravity-ui/markdown-editor/compare/v13.4.2...v13.5.0) (2024-07-26)


### Features

* **markup:** added markup search ([#295](https://github.com/gravity-ui/markdown-editor/issues/295)) ([48372a6](https://github.com/gravity-ui/markdown-editor/commit/48372a62db3da4ec92bd09e89ff5aee688cacdd7))

## [13.4.2](https://github.com/gravity-ui/markdown-editor/compare/v13.4.1...v13.4.2) (2024-07-25)


### Bug Fixes

* **main:** fix en yfm syntax documentation link ([#300](https://github.com/gravity-ui/markdown-editor/issues/300)) ([9b80812](https://github.com/gravity-ui/markdown-editor/commit/9b808128a2042a91cfeead70a2d1113c4fe55961))
* **table:** fixed scroll for wide table inside the cut ([#296](https://github.com/gravity-ui/markdown-editor/issues/296)) ([33970cd](https://github.com/gravity-ui/markdown-editor/commit/33970cd23fd1230c5a43a32a2fe37fb3340dbcf5))

## [13.4.1](https://github.com/gravity-ui/markdown-editor/compare/v13.4.0...v13.4.1) (2024-07-19)


### Bug Fixes

* **presets:** fixed yfm and full presets ([#294](https://github.com/gravity-ui/markdown-editor/issues/294)) ([1cc1881](https://github.com/gravity-ui/markdown-editor/commit/1cc1881c048c0634db42728104c3fd01e0b76d79))
* **table-utils:** fixed remove first column ([#291](https://github.com/gravity-ui/markdown-editor/issues/291)) ([a27d454](https://github.com/gravity-ui/markdown-editor/commit/a27d454f3a29671f5707805fc23bd1c0746ac192))

## [13.4.0](https://github.com/gravity-ui/markdown-editor/compare/v13.3.0...v13.4.0) (2024-07-15)


### Features

* **YfmHtmlBlock:** added YfmHtmlBlock extension ([#281](https://github.com/gravity-ui/markdown-editor/issues/281)) ([1eb4d11](https://github.com/gravity-ui/markdown-editor/commit/1eb4d11f1f51668252d04da4f16900620a634894))

## [13.3.0](https://github.com/gravity-ui/markdown-editor/compare/v13.2.0...v13.3.0) (2024-07-15)


### Features

* **bundle:** prevent loss of focus after pressing tab or shift+tab ([#287](https://github.com/gravity-ui/markdown-editor/issues/287)) ([63feec2](https://github.com/gravity-ui/markdown-editor/commit/63feec2ffbe46d540f9003698be887511f84f725))
* pass extra codemirror extensions ([#289](https://github.com/gravity-ui/markdown-editor/issues/289)) ([4996b12](https://github.com/gravity-ui/markdown-editor/commit/4996b122da55a9505af591353d33484af30b66d9))


### Bug Fixes

* **markup:** insert tab when selection is empty ([#286](https://github.com/gravity-ui/markdown-editor/issues/286)) ([cba9f28](https://github.com/gravity-ui/markdown-editor/commit/cba9f286ba7def9211a3038b263c6c7c779541d3))

## [13.2.0](https://github.com/gravity-ui/markdown-editor/compare/v13.1.2...v13.2.0) (2024-07-10)


### Features

* **SelectionContext:** support for hiding menu items when action in selection menu is disabled ([#283](https://github.com/gravity-ui/markdown-editor/issues/283)) ([6948cc4](https://github.com/gravity-ui/markdown-editor/commit/6948cc49d4f3208382572d95157b67612a8d9255))
* **YfmHeading:** support folding attribute ([#285](https://github.com/gravity-ui/markdown-editor/issues/285)) ([100a548](https://github.com/gravity-ui/markdown-editor/commit/100a5488b3a8fde8489677d60cf36c049cf8515a))


### Bug Fixes

* **markup:** add gravity theme to autocomplete snippet ([#279](https://github.com/gravity-ui/markdown-editor/issues/279)) ([0836bce](https://github.com/gravity-ui/markdown-editor/commit/0836bcefdfcb86cf97ea6bb86cbed6a1e4d14262))

## [13.1.2](https://github.com/gravity-ui/markdown-editor/compare/v13.1.1...v13.1.2) (2024-06-25)


### Bug Fixes

* **Lists:** fixed merging of nested lists ([#276](https://github.com/gravity-ui/markdown-editor/issues/276)) ([2c435bd](https://github.com/gravity-ui/markdown-editor/commit/2c435bd42d603e97c6849e67538c5d7790660fe8))
* **Lists:** preserve markup of list items ([#278](https://github.com/gravity-ui/markdown-editor/issues/278)) ([70ee410](https://github.com/gravity-ui/markdown-editor/commit/70ee410f8eb52c93a601253fec8f68e233672899))

## [13.1.1](https://github.com/gravity-ui/markdown-editor/compare/v13.1.0...v13.1.1) (2024-06-21)


### Bug Fixes

* **YfmTable:** fix runtime error in table cell nodeView ([#274](https://github.com/gravity-ui/markdown-editor/issues/274)) ([15e0cd4](https://github.com/gravity-ui/markdown-editor/commit/15e0cd4fbbfe3bd75a0138daf5b98e949f602a2a))

## [13.1.0](https://github.com/gravity-ui/markdown-editor/compare/v13.0.0...v13.1.0) (2024-06-10)


### Features

* add i18n submodule ([#270](https://github.com/gravity-ui/markdown-editor/issues/270)) ([23f71f1](https://github.com/gravity-ui/markdown-editor/commit/23f71f1374cad86ed30c6961d8188b38a67dd887))
* **deps:** update prosemirror dependencies ([#272](https://github.com/gravity-ui/markdown-editor/issues/272)) ([c1ae1e2](https://github.com/gravity-ui/markdown-editor/commit/c1ae1e272a51779258b818bdd2fcdfcf173d4338))

## [13.0.0](https://github.com/gravity-ui/markdown-editor/compare/v12.4.0...v13.0.0) (2024-06-07)


### ⚠ BREAKING CHANGES

* transfer connection of markdown-it-attrs plugin to YfmConfigs extension ([#263](https://github.com/gravity-ui/markdown-editor/issues/263))
* **bundle:** rename editorType ––> editorMode ([#260](https://github.com/gravity-ui/markdown-editor/issues/260))
* **bundle:** rename yfm ––> markdown in variable and file names ([#259](https://github.com/gravity-ui/markdown-editor/issues/259))
* **bundle:** remove deprecated YfmEditor component ([#258](https://github.com/gravity-ui/markdown-editor/issues/258))
* change package name ([#254](https://github.com/gravity-ui/markdown-editor/issues/254))
* rename yfm -> md in core and dependent modules ([#249](https://github.com/gravity-ui/markdown-editor/issues/249))
* update markup mode to codemirror6 ([#234](https://github.com/gravity-ui/markdown-editor/issues/234))

### Features

* add editor presets ([#265](https://github.com/gravity-ui/markdown-editor/issues/265)) ([a2d8153](https://github.com/gravity-ui/markdown-editor/commit/a2d815346b230ae1d593fe499dd76f7e7b4f14d3))
* add g-md-editor classname to editor dom elem, change default prefix for internal classnames ([#257](https://github.com/gravity-ui/markdown-editor/issues/257)) ([82b42ce](https://github.com/gravity-ui/markdown-editor/commit/82b42ceb1d8e450b3697c98c9b8b4a2210beb085))
* add re-export from bundle to root export ([#267](https://github.com/gravity-ui/markdown-editor/issues/267)) ([86fcb00](https://github.com/gravity-ui/markdown-editor/commit/86fcb00f776edaf022e620b21c03bdb6285e9f34))
* add re-export of codemirror core modules ([#266](https://github.com/gravity-ui/markdown-editor/issues/266)) ([9ccf3b1](https://github.com/gravity-ui/markdown-editor/commit/9ccf3b1a6d0207c0587ffda58f84318670993e3b))
* **bundle:** remove deprecated YfmEditor component ([#258](https://github.com/gravity-ui/markdown-editor/issues/258)) ([db3749a](https://github.com/gravity-ui/markdown-editor/commit/db3749ae150686a33ee1b07ce8b5129535dca292))
* **bundle:** rename editorType ––&gt; editorMode ([#260](https://github.com/gravity-ui/markdown-editor/issues/260)) ([bd0afe8](https://github.com/gravity-ui/markdown-editor/commit/bd0afe8093120d27857d553d149f81676dc55634))
* **bundle:** rename yfm ––&gt; markdown in variable and file names ([#259](https://github.com/gravity-ui/markdown-editor/issues/259)) ([c63381f](https://github.com/gravity-ui/markdown-editor/commit/c63381f6990a1f1bd6b708f09f31ae38e46c9c83))
* change package name ([#254](https://github.com/gravity-ui/markdown-editor/issues/254)) ([85cc2af](https://github.com/gravity-ui/markdown-editor/commit/85cc2affc4b52a3dacfd02995e5d8e02221fe260))
* **Lists:** add auto merging of adjacent list of same type ([#241](https://github.com/gravity-ui/markdown-editor/issues/241)) ([c02de80](https://github.com/gravity-ui/markdown-editor/commit/c02de80168cdc492106efc34c6485a0002feb165))
* **note, tabs:** added leave block logic for second enter ([#248](https://github.com/gravity-ui/markdown-editor/issues/248)) ([ed8ba66](https://github.com/gravity-ui/markdown-editor/commit/ed8ba6617d20ed7e7a31034a1e94697a4f4dc55d))
* rename yfm -&gt; md in core and dependent modules ([#249](https://github.com/gravity-ui/markdown-editor/issues/249)) ([e12abda](https://github.com/gravity-ui/markdown-editor/commit/e12abdaef26a1c5624183cdfae40c61bdf5e5e91))
* transfer connection of markdown-it-attrs plugin to YfmConfigs extension ([#263](https://github.com/gravity-ui/markdown-editor/issues/263)) ([2816c18](https://github.com/gravity-ui/markdown-editor/commit/2816c18f2176edccb9e3523ecbf1dad76105da5a))
* update markup mode to codemirror6 ([#234](https://github.com/gravity-ui/markdown-editor/issues/234)) ([5b416b2](https://github.com/gravity-ui/markdown-editor/commit/5b416b295396ff3791192ecbd45f842f6294cfd7))


### Bug Fixes

* **CodeBlock:** Fixed code insert ([#251](https://github.com/gravity-ui/markdown-editor/issues/251)) ([df9848e](https://github.com/gravity-ui/markdown-editor/commit/df9848eb23c045f87803444db2bbb1b7a645022c))
* don't split code_block in lists when pressing enter key ([#243](https://github.com/gravity-ui/markdown-editor/issues/243)) ([c494301](https://github.com/gravity-ui/markdown-editor/commit/c4943018be617bdfc8eaf7024e792937a8e56411))
* **forms:** deleted unused iframe_ keysets ([#242](https://github.com/gravity-ui/markdown-editor/issues/242)) ([e6d6ba4](https://github.com/gravity-ui/markdown-editor/commit/e6d6ba443db4856036d0d637a0cf50cd4894e7e8))
* **ImageForm:** updated autofocus logic, added useAutoFocus ([#245](https://github.com/gravity-ui/markdown-editor/issues/245)) ([c4da6bd](https://github.com/gravity-ui/markdown-editor/commit/c4da6bd98a6279dc9a2326f304d0a3a99cc39480))
* **Link:** ascape parentheses in link url ([#244](https://github.com/gravity-ui/markdown-editor/issues/244)) ([046dd2e](https://github.com/gravity-ui/markdown-editor/commit/046dd2e21265958e56b594e897f475a47e8f39ee))
* **react-utils:** fix for useNodeEditing and useNodeHover hooks ([#239](https://github.com/gravity-ui/markdown-editor/issues/239)) ([48d018d](https://github.com/gravity-ui/markdown-editor/commit/48d018d05de01ab30b75cc0cc03b36a99c5f5e83))

## [12.4.0](https://github.com/yandex-cloud/yfm-editor/compare/v12.3.0...v12.4.0) (2024-04-19)


### Features

* **BaseKeymap:** remove keymap for joinUp and joinDown commands ([#233](https://github.com/yandex-cloud/yfm-editor/issues/233)) ([c34ef8a](https://github.com/yandex-cloud/yfm-editor/commit/c34ef8ab7b02cb02feee3c8896844c896a744271))
* **toolbar, bundle:** add ToolbarButtonPopup type and use it for link, image and file actions in murkup mode ([#228](https://github.com/yandex-cloud/yfm-editor/issues/228)) ([0040e2a](https://github.com/yandex-cloud/yfm-editor/commit/0040e2a0d1c91b39cf5c50a270abdc37d435d3af))


### Bug Fixes

* fixed position of HelpPopover ([#230](https://github.com/yandex-cloud/yfm-editor/issues/230)) ([bb9c9b6](https://github.com/yandex-cloud/yfm-editor/commit/bb9c9b6ddf7056bb612124b460a6331bc632c281))
* **table-utils:** fix deleting columns in tables with nested tables ([#231](https://github.com/yandex-cloud/yfm-editor/issues/231)) ([64d81a6](https://github.com/yandex-cloud/yfm-editor/commit/64d81a65dc5ff245f543d68294328419dac9a01a))
* **YfmTableAdditions:** fix positioning of floating buttons of yfm-table ([#232](https://github.com/yandex-cloud/yfm-editor/issues/232)) ([52ef503](https://github.com/yandex-cloud/yfm-editor/commit/52ef503862c0ee1e59da4eccada71761bca247ec))

## [12.3.0](https://github.com/yandex-cloud/yfm-editor/compare/v12.2.1...v12.3.0) (2024-04-17)


### Features

* support button changes in uikit 6.11.0 ([#227](https://github.com/yandex-cloud/yfm-editor/issues/227)) ([cdbc022](https://github.com/yandex-cloud/yfm-editor/commit/cdbc022b9bb2275ffa5a96d46bdb206af88b618b))
* support uploading files dragged and dropped from device in markup mode ([#226](https://github.com/yandex-cloud/yfm-editor/issues/226)) ([c60f72e](https://github.com/yandex-cloud/yfm-editor/commit/c60f72e2d0a5b1285b10b5cee585b90a79177d04))


### Bug Fixes

* do not apply input rule to text with code mark ([#224](https://github.com/yandex-cloud/yfm-editor/issues/224)) ([237c77c](https://github.com/yandex-cloud/yfm-editor/commit/237c77c3a096f80eb30b5be32672ed5944475409))

## [12.2.1](https://github.com/yandex-cloud/yfm-editor/compare/v12.2.0...v12.2.1) (2024-04-09)


### Bug Fixes

* added more exports to package.json ([#222](https://github.com/yandex-cloud/yfm-editor/issues/222)) ([87817ae](https://github.com/yandex-cloud/yfm-editor/commit/87817ae81291f284a9f2bde77df593216930ad59))

## [12.2.0](https://github.com/yandex-cloud/yfm-editor/compare/v12.1.0...v12.2.0) (2024-04-08)


### Features

* **Checkbox:** improve checkbox insertion ([#220](https://github.com/yandex-cloud/yfm-editor/issues/220)) ([cbcebf3](https://github.com/yandex-cloud/yfm-editor/commit/cbcebf3f60c8a8583422499b146b61dcb7cb07de))
* **HorizontalRule:** improve horizontal line insertion ([#218](https://github.com/yandex-cloud/yfm-editor/issues/218)) ([71813a2](https://github.com/yandex-cloud/yfm-editor/commit/71813a294e97fd1e5262da043a4d20dfccf9a8dc))


### Bug Fixes

* fixed `typesVersions` field in package.json ([#221](https://github.com/yandex-cloud/yfm-editor/issues/221)) ([66dbcc5](https://github.com/yandex-cloud/yfm-editor/commit/66dbcc5fbc0fc0193b478f708c6676a4d91d0594))

## [12.1.0](https://github.com/yandex-cloud/yfm-editor/compare/v12.0.1...v12.1.0) (2024-04-05)


### Features

* added colors from uikit, added nore exports ([#216](https://github.com/yandex-cloud/yfm-editor/issues/216)) ([feefd82](https://github.com/yandex-cloud/yfm-editor/commit/feefd820a8051c45f08ce9e6cd337f4844a864dc))
* support uploading files dragged and dropped from device ([#214](https://github.com/yandex-cloud/yfm-editor/issues/214)) ([3367f4b](https://github.com/yandex-cloud/yfm-editor/commit/3367f4b83143d6b370e08d931cfdbabf393788d5))

## [12.0.1](https://github.com/yandex-cloud/yfm-editor/compare/v12.0.0...v12.0.1) (2024-04-04)


### Bug Fixes

* fixed style, exports and typings after adding more functionality ([#213](https://github.com/yandex-cloud/yfm-editor/issues/213)) ([ad320a7](https://github.com/yandex-cloud/yfm-editor/commit/ad320a7dfed28d94c578a39296208cfabdd9e668))
* **LinkEnhance:** show creation widget when create link with whitespaces at end of selected text ([#211](https://github.com/yandex-cloud/yfm-editor/issues/211)) ([978a828](https://github.com/yandex-cloud/yfm-editor/commit/978a828784ed829689a3266f14bbf4b325530bba))
* **Placeholder:** fixed issue with displaying a fake cursor in Safari ([#212](https://github.com/yandex-cloud/yfm-editor/issues/212)) ([c9c6fb5](https://github.com/yandex-cloud/yfm-editor/commit/c9c6fb581ac00198504c9d8425b3656c924e3fdd))
* **SelectionContext:** dont show selection menu until mouse is pressed ([#209](https://github.com/yandex-cloud/yfm-editor/issues/209)) ([cde768c](https://github.com/yandex-cloud/yfm-editor/commit/cde768c66c291970b4b7104b38fce1be3b3fb613))

## [12.0.0](https://github.com/yandex-cloud/yfm-editor/compare/v11.0.0...v12.0.0) (2024-03-26)


### ⚠ BREAKING CHANGES

* added more functionality ([#207](https://github.com/yandex-cloud/yfm-editor/issues/207))

### Features

* added more functionality ([#207](https://github.com/yandex-cloud/yfm-editor/issues/207)) ([de54991](https://github.com/yandex-cloud/yfm-editor/commit/de549914279be23f6b45dda50aec5ba7fdb7c439))

## [11.0.0](https://github.com/yandex-cloud/yfm-editor/compare/v10.2.3...v11.0.0) (2024-03-04)


### ⚠ BREAKING CHANGES

* update @gravity-ui/uikit to verison 6 ([#205](https://github.com/yandex-cloud/yfm-editor/issues/205))

### Features

* update @gravity-ui/uikit to verison 6 ([#205](https://github.com/yandex-cloud/yfm-editor/issues/205)) ([7cf7347](https://github.com/yandex-cloud/yfm-editor/commit/7cf7347740392e53520d9940d753c6a9cf356421))

## [10.2.3](https://github.com/yandex-cloud/yfm-editor/compare/v10.2.2...v10.2.3) (2024-03-01)


### Bug Fixes

* **Clipboard:** copy only text content from codeblock ([#204](https://github.com/yandex-cloud/yfm-editor/issues/204)) ([67e55fc](https://github.com/yandex-cloud/yfm-editor/commit/67e55fc1bbe1b52cf407a340efbd43534c0957c8))
* **CodeBlock:** fixed parsing of language from token.info and added support for different code_block markup ([#202](https://github.com/yandex-cloud/yfm-editor/issues/202)) ([85509ff](https://github.com/yandex-cloud/yfm-editor/commit/85509ff30bf91b3ec9afa6b0f987f45f3f6ebf7f))

## [10.2.2](https://github.com/yandex-cloud/yfm-editor/compare/v10.2.1...v10.2.2) (2024-02-22)


### Bug Fixes

* **Table:** correct serialization of the table inside blockquote ([#199](https://github.com/yandex-cloud/yfm-editor/issues/199)) ([9d27a3f](https://github.com/yandex-cloud/yfm-editor/commit/9d27a3fcf381894c009b676916911d3fc232eb95))
* **YfmTabs:** correct serialization of yfm-tabs inside blockqoute ([#201](https://github.com/yandex-cloud/yfm-editor/issues/201)) ([e2f5d27](https://github.com/yandex-cloud/yfm-editor/commit/e2f5d2792f1646eae48252bca3bb26e7831bd27b))

## [10.2.1](https://github.com/yandex-cloud/yfm-editor/compare/v10.2.0...v10.2.1) (2024-02-20)


### Bug Fixes

* **Math:** allow to modify dom-attributes of math nodes ([#197](https://github.com/yandex-cloud/yfm-editor/issues/197)) ([c7fd967](https://github.com/yandex-cloud/yfm-editor/commit/c7fd96764e61f4d086b431c87901f0ed2331c8ba))

## [10.2.0](https://github.com/yandex-cloud/yfm-editor/compare/v10.1.0...v10.2.0) (2024-02-20)


### Features

* adding a link to image when pasting a link on selected image node ([#194](https://github.com/yandex-cloud/yfm-editor/issues/194)) ([c64dd68](https://github.com/yandex-cloud/yfm-editor/commit/c64dd68e4b46551903894d73fdae9a13e99b2d89))
* option to not highlighting active list button and toParagraph action improvement ([#196](https://github.com/yandex-cloud/yfm-editor/issues/196)) ([35d0219](https://github.com/yandex-cloud/yfm-editor/commit/35d0219b8414ec210c5442497f24ba982c512991))

## [10.1.0](https://github.com/yandex-cloud/yfm-editor/compare/v10.0.0...v10.1.0) (2024-02-16)


### Features

* heading button that resets heading back to paragraph ([#190](https://github.com/yandex-cloud/yfm-editor/issues/190)) ([475c879](https://github.com/yandex-cloud/yfm-editor/commit/475c87942897e775f6a8dd922373aa0f746879f7))
* **toolbar:** add property to show custom hint when action is disabled ([#193](https://github.com/yandex-cloud/yfm-editor/issues/193)) ([f08366a](https://github.com/yandex-cloud/yfm-editor/commit/f08366a2efcd1564ad01fcd6add3af80a411e8b1))
* **YfmCut:** add border to editable yfm-cut nodes ([#189](https://github.com/yandex-cloud/yfm-editor/issues/189)) ([03a1ad2](https://github.com/yandex-cloud/yfm-editor/commit/03a1ad257b4439ec2b30339ff7d13bc45feb8839))
* **YfmCut:** improve the behavior when creating yfm-cut ([#191](https://github.com/yandex-cloud/yfm-editor/issues/191)) ([67c2300](https://github.com/yandex-cloud/yfm-editor/commit/67c230025cea5c763d7754e7805c1b4783c23db7))
* **YfmTabs:** change text color of yfm-tabs tab placeholder ([#192](https://github.com/yandex-cloud/yfm-editor/issues/192)) ([42be1aa](https://github.com/yandex-cloud/yfm-editor/commit/42be1aa7bc89a3a194da82e3f31efd57030487be))


### Bug Fixes

* **deps:** add markdown-it-attrs to deps ([#187](https://github.com/yandex-cloud/yfm-editor/issues/187)) ([21fdd74](https://github.com/yandex-cloud/yfm-editor/commit/21fdd74e3cdc2566e5cb49543014392da3afb07d))

## [10.0.0](https://github.com/yandex-cloud/yfm-editor/compare/v9.3.1...v10.0.0) (2024-02-06)

### ⚠ BREAKING CHANGES

* feat!: use diplodoc/latex-extension instead of markdown-it-katex ([#184](https://github.com/yandex-cloud/yfm-editor/issues/184))
  > - added packages to peerDependencies: `@diplodoc/latex-extension`, `katex`, `markdown-it`
  > - editor's Math extension now use `@diplodoc/latex-extension` instead of `markdown-it-katex`
  > - Math extension removed from YfmPreset/YfmSpecsPreset and package root export
  > - added options to Math extension
  >
  > Example of using a Math extension:
  >
  > ```js
  > import {Math} from '@doc-tools/yfm-editor/_/extensions/yfm/Math';
  >
  > // ...
  >
  > builder.use(Math, {
  > // required
  > loadRuntimeScript: async () => {
  >     await Promise.all([
  >     import('@diplodoc/latex-extension/runtime'),
  >     import('@diplodoc/latex-extension/runtime/styles'),
  >     ]);
  > },
  > // optional; if you need custom sanitizing
  > sanitize: (html) => /* sanitize html */ html,
  > // optional; options to be passed to katex
  > katexOptions: {},
  > });
  > ```

### Features

* feat!: use diplodoc/latex-extension instead of markdown-it-katex ([#184](https://github.com/yandex-cloud/yfm-editor/issues/184)) ([80ad40f](https://github.com/yandex-cloud/yfm-editor/commit/80ad40f822a92eebc7215a6adb21f1f1007f32c8))

### Bug Fixes

* **YfmCut:** reduce code duplication ([#185](https://github.com/yandex-cloud/yfm-editor/issues/185)) ([76974ce](https://github.com/yandex-cloud/yfm-editor/commit/76974ceede9d2345980b7d11dcd6dc3deccf3b49))

## [9.3.1](https://github.com/yandex-cloud/yfm-editor/compare/v9.3.0...v9.3.1) (2024-02-01)


### Bug Fixes

* increased priority of list keymap ([#182](https://github.com/yandex-cloud/yfm-editor/issues/182)) ([96fed08](https://github.com/yandex-cloud/yfm-editor/commit/96fed08bdb1841ea81979bcff6d805ee9323bf15))

## [9.3.0](https://github.com/yandex-cloud/yfm-editor/compare/v9.2.0...v9.3.0) (2024-01-26)


### Features

* **core:** allow to parse blocks with noCloseToken=true with content from children tokens ([#180](https://github.com/yandex-cloud/yfm-editor/issues/180)) ([d362717](https://github.com/yandex-cloud/yfm-editor/commit/d36271755e96a0807bcf64d75014a4fc6f599f78))

## [9.2.0](https://github.com/yandex-cloud/yfm-editor/compare/v9.1.1...v9.2.0) (2024-01-25)


### Features

* add re-export of markdown-it plugins ([#179](https://github.com/yandex-cloud/yfm-editor/issues/179)) ([affd462](https://github.com/yandex-cloud/yfm-editor/commit/affd462578a1a4158fd209fbddcdc3d1c6806dc3))
* added ability to pass marks to updateAttributes method of ReactNodeView ([#177](https://github.com/yandex-cloud/yfm-editor/issues/177)) ([93e63de](https://github.com/yandex-cloud/yfm-editor/commit/93e63de452f1743a99e5e60ab3364cc84bccb9e0))

## [9.1.1](https://github.com/yandex-cloud/yfm-editor/compare/v9.1.0...v9.1.1) (2023-12-26)


### Bug Fixes

* update lint rules and remove import of lodash global object ([#175](https://github.com/yandex-cloud/yfm-editor/issues/175)) ([64c83fb](https://github.com/yandex-cloud/yfm-editor/commit/64c83fb163906c7b3e390367023ee58f5f3da5ea))

## [9.1.0](https://github.com/yandex-cloud/yfm-editor/compare/v9.0.0...v9.1.0) (2023-12-21)


### Features

* add core submodule to package exports ([#171](https://github.com/yandex-cloud/yfm-editor/issues/171)) ([2c967b5](https://github.com/yandex-cloud/yfm-editor/commit/2c967b5e5340766fbf0f0b642e3a106d9fba5d62))
* add re-export of prosemirror-test-builder ([#174](https://github.com/yandex-cloud/yfm-editor/issues/174)) ([6eaf21b](https://github.com/yandex-cloud/yfm-editor/commit/6eaf21b26980d5348c385087c8f8f79bac2c575b))
* update prosemirror packages ([#173](https://github.com/yandex-cloud/yfm-editor/issues/173)) ([bee420d](https://github.com/yandex-cloud/yfm-editor/commit/bee420d7af377a21146b8106eecacc156efcb83b))

## [9.0.0](https://github.com/yandex-cloud/yfm-editor/compare/v8.2.1...v9.0.0) (2023-12-20)


### ⚠ BREAKING CHANGES

* add package exports ([#169](https://github.com/yandex-cloud/yfm-editor/issues/169))

### Features

* add package exports ([#169](https://github.com/yandex-cloud/yfm-editor/issues/169)) ([b312dc7](https://github.com/yandex-cloud/yfm-editor/commit/b312dc7934890c8304815d0f6e461d8f280812b3))

## [8.2.1](https://github.com/yandex-cloud/yfm-editor/compare/v8.2.0...v8.2.1) (2023-12-18)


### Bug Fixes

* wrong position when adding new row ([#167](https://github.com/yandex-cloud/yfm-editor/issues/167)) ([a40557a](https://github.com/yandex-cloud/yfm-editor/commit/a40557ac3873b7a7de538d796adc43d4a1260c15))

## [8.2.0](https://github.com/yandex-cloud/yfm-editor/compare/v8.1.0...v8.2.0) (2023-12-11)


### Features

* support image loading attribute ([#165](https://github.com/yandex-cloud/yfm-editor/issues/165)) ([6750a3f](https://github.com/yandex-cloud/yfm-editor/commit/6750a3f654775b6244846b28d171202832970ae1))

## [8.1.0](https://github.com/yandex-cloud/yfm-editor/compare/v8.0.0...v8.1.0) (2023-12-07)


### Features

* added a node view for rendering react block ([#163](https://github.com/yandex-cloud/yfm-editor/issues/163)) ([67a325a](https://github.com/yandex-cloud/yfm-editor/commit/67a325a048694dd44ce1e5da8b408e4c79ce70eb))

## [8.0.0](https://github.com/yandex-cloud/yfm-editor/compare/v7.2.0...v8.0.0) (2023-12-01)


### ⚠ BREAKING CHANGES

* content node for yfm note ([#161](https://github.com/yandex-cloud/yfm-editor/issues/161))

### Features

* content node for yfm note ([#161](https://github.com/yandex-cloud/yfm-editor/issues/161)) ([6566d78](https://github.com/yandex-cloud/yfm-editor/commit/6566d78460f93dea8b0378d044fff56250ed64ba))

## [7.2.0](https://github.com/yandex-cloud/yfm-editor/compare/v7.1.0...v7.2.0) (2023-11-20)


### Features

* **YfmTabs:** auto-switching tabs in yfm-tabs when dragging over it ([#157](https://github.com/yandex-cloud/yfm-editor/issues/157)) ([c4fdcbc](https://github.com/yandex-cloud/yfm-editor/commit/c4fdcbc65e0d3a4cde44fa6f748411feff32da4a))


### Bug Fixes

* improvements for toolbar hidden actions ([#155](https://github.com/yandex-cloud/yfm-editor/issues/155)) ([d15839b](https://github.com/yandex-cloud/yfm-editor/commit/d15839b3dd04b5ea917f4ae86a03cad25a2f1fd4))

## [7.1.0](https://github.com/yandex-cloud/yfm-editor/compare/v7.0.0...v7.1.0) (2023-11-17)


### Features

* **YfmCut:** auto-opening yfm-cut when dragging over it ([#152](https://github.com/yandex-cloud/yfm-editor/issues/152)) ([a7612c3](https://github.com/yandex-cloud/yfm-editor/commit/a7612c3118866709a225db391ac999118c2a7ec9))
* Add data-line attrs support for heading and paragraph ([#152](https://github.com/yandex-cloud/yfm-editor/issues/158))

## [7.0.0](https://github.com/yandex-cloud/yfm-editor/compare/v6.7.0...v7.0.0) (2023-11-09)


### ⚠ BREAKING CHANGES

* replace @doc-tools/transform@3.10.2 with @diplodoc/transform@4.2.1 ([#151](https://github.com/yandex-cloud/yfm-editor/issues/151))

### Features

* replace @doc-tools/transform@3.10.2 with @diplodoc/transform@4.2.1 ([#151](https://github.com/yandex-cloud/yfm-editor/issues/151)) ([b6c0c73](https://github.com/yandex-cloud/yfm-editor/commit/b6c0c73b5747a1f1424bb172d14bd510579a61d3))

## [6.7.0](https://github.com/yandex-cloud/yfm-editor/compare/v6.6.0...v6.7.0) (2023-10-31)


### Features

* **Breaks:** parse &lt;br/&gt; to preffered break ([#147](https://github.com/yandex-cloud/yfm-editor/issues/147)) ([8253496](https://github.com/yandex-cloud/yfm-editor/commit/82534968f743b37449ef38f411bc6cbfe054a692))
* **Breaks:** replace double breaks with new paragraph ([#149](https://github.com/yandex-cloud/yfm-editor/issues/149)) ([2189de1](https://github.com/yandex-cloud/yfm-editor/commit/2189de1579be45656a1237663f08f86254746a21))


### Bug Fixes

* **toolbar:** correct calc of actions to show in presence of hiddenActions ([#150](https://github.com/yandex-cloud/yfm-editor/issues/150)) ([f91113d](https://github.com/yandex-cloud/yfm-editor/commit/f91113dcc2a204109997b43c040eee412adbe829))

## [6.6.0](https://github.com/yandex-cloud/yfm-editor/compare/v6.5.0...v6.6.0) (2023-10-27)


### Features

* add options for placeholders ([#141](https://github.com/yandex-cloud/yfm-editor/issues/141)) ([875d025](https://github.com/yandex-cloud/yfm-editor/commit/875d0256f23565c3f81714d29fff25ba23a7d950))

## [6.5.0](https://github.com/yandex-cloud/yfm-editor/compare/v6.4.0...v6.5.0) (2023-10-26)


### Features

* ability to add hidden action to toolbar ([#144](https://github.com/yandex-cloud/yfm-editor/issues/144)) ([d100d9b](https://github.com/yandex-cloud/yfm-editor/commit/d100d9bd8ef95a350b3d169c4cd288c92f0a768e))

## [6.4.0](https://github.com/yandex-cloud/yfm-editor/compare/v6.3.0...v6.4.0) (2023-10-25)


### Features

* **CodeBlock:** add custom tab key press handling in the codeblock ([fb3284c](https://github.com/yandex-cloud/yfm-editor/commit/fb3284c45bb980b9b86be73caa3a0179fad78203))
* **CodeBlock:** do not select codeblock node when clicking on it ([67bad99](https://github.com/yandex-cloud/yfm-editor/commit/67bad99b18e6216e6e066810dc6700fc9d9f5a0c))

## [6.3.0](https://github.com/yandex-cloud/yfm-editor/compare/v6.2.0...v6.3.0) (2023-10-10)


### Features

* **Color:** add parseDOM rules to specs ([#137](https://github.com/yandex-cloud/yfm-editor/issues/137)) ([198f805](https://github.com/yandex-cloud/yfm-editor/commit/198f8059878d2970d2eee62918868232d4195e46))


### Bug Fixes

* correct parsing of `\n` in inline code ([#135](https://github.com/yandex-cloud/yfm-editor/issues/135)) ([ebf37d7](https://github.com/yandex-cloud/yfm-editor/commit/ebf37d71488afa554031af349fa5d835f92ee08c))
* selected node styles appear only if ProseMirror is focused ([#138](https://github.com/yandex-cloud/yfm-editor/issues/138)) ([dd873de](https://github.com/yandex-cloud/yfm-editor/commit/dd873deae5f87cc80045067bd2a50934f2589ee5))
* trying to add a row or column to an outer table caused it to be added into inner one ([#139](https://github.com/yandex-cloud/yfm-editor/issues/139)) ([41d4a46](https://github.com/yandex-cloud/yfm-editor/commit/41d4a46fad15e77368d08eeee231f5486faf2f9a))

## [6.2.0](https://github.com/yandex-cloud/yfm-editor/compare/v6.1.4...v6.2.0) (2023-09-29)


### Features

* add esbuild compatability tests ([#125](https://github.com/yandex-cloud/yfm-editor/issues/125)) ([58e1135](https://github.com/yandex-cloud/yfm-editor/commit/58e113597e34cf9c779eb0a241023945b469e3c7))


### Bug Fixes

* remove ambiguous export ([#134](https://github.com/yandex-cloud/yfm-editor/issues/134)) ([3a276e8](https://github.com/yandex-cloud/yfm-editor/commit/3a276e84202ad01b847f609526166e5ec498739f))

## [6.1.4](https://github.com/yandex-cloud/yfm-editor/compare/v6.1.3...v6.1.4) (2023-09-25)


### Bug Fixes

* **YfmTabs:** fix tab-panel content spec ([#131](https://github.com/yandex-cloud/yfm-editor/issues/131)) ([4e61d57](https://github.com/yandex-cloud/yfm-editor/commit/4e61d574346e488a02cb671585c17fdb3cf0efb8))

## [6.1.3](https://github.com/yandex-cloud/yfm-editor/compare/v6.1.2...v6.1.3) (2023-09-23)


### Bug Fixes

* replace require() with esm import ([#129](https://github.com/yandex-cloud/yfm-editor/issues/129)) ([fcb3422](https://github.com/yandex-cloud/yfm-editor/commit/fcb3422e58367f0cf638551773fc5ad49b1f7937))

## [6.1.2](https://github.com/yandex-cloud/yfm-editor/compare/v6.1.1...v6.1.2) (2023-09-20)


### Bug Fixes

* import lodash methods directly ([#126](https://github.com/yandex-cloud/yfm-editor/issues/126)) ([16c423b](https://github.com/yandex-cloud/yfm-editor/commit/16c423ba01c244ee892fd6b5799b79343dbe235c))

## [6.1.1](https://github.com/yandex-cloud/yfm-editor/compare/v6.1.0...v6.1.1) (2023-09-04)


### Bug Fixes

* new attributes when creating tabs ([#123](https://github.com/yandex-cloud/yfm-editor/issues/123)) ([592fcdf](https://github.com/yandex-cloud/yfm-editor/commit/592fcdfc82da7b60563e63f0d2879a3e64686754))

## [6.1.0](https://github.com/yandex-cloud/yfm-editor/compare/v6.0.0...v6.1.0) (2023-09-04)


### Features

* upd @doc-tools/transform ([#121](https://github.com/yandex-cloud/yfm-editor/issues/121)) ([96c6c9b](https://github.com/yandex-cloud/yfm-editor/commit/96c6c9b8bcd61a66c816abe4aba055fd8f6a32ec))

## [6.0.0](https://github.com/yandex-cloud/yfm-editor/compare/v5.6.0...v6.0.0) (2023-07-28)


### ⚠ BREAKING CHANGES

* update to uikit@5, node@18, storybook@7; remove assets ([#116](https://github.com/yandex-cloud/yfm-editor/issues/116))

### Features

* update to uikit@5, node@18, storybook@7; remove assets ([#116](https://github.com/yandex-cloud/yfm-editor/issues/116)) ([01e021f](https://github.com/yandex-cloud/yfm-editor/commit/01e021fcce856b6f47cb40442473dcc90b78cce8))

## [5.6.0](https://github.com/yandex-cloud/yfm-editor/compare/v5.5.1...v5.6.0) (2023-07-04)


### Features

* tabs action ([#114](https://github.com/yandex-cloud/yfm-editor/issues/114)) ([ae45a72](https://github.com/yandex-cloud/yfm-editor/commit/ae45a729651eff01b31cab1a6ecdd03ccee9c215))

## [5.5.1](https://github.com/yandex-cloud/yfm-editor/compare/v5.5.0...v5.5.1) (2023-06-29)


### Bug Fixes

* **Deflist:** use internal isNodeSelection helper ([#112](https://github.com/yandex-cloud/yfm-editor/issues/112)) ([1eeb0c0](https://github.com/yandex-cloud/yfm-editor/commit/1eeb0c0752e5c6df59c89af7c0b0f1aa20abf116))

## [5.5.0](https://github.com/yandex-cloud/yfm-editor/compare/v5.4.0...v5.5.0) (2023-06-29)


### Features

* **deps:** support @doc-tools/transform@3 ([#110](https://github.com/yandex-cloud/yfm-editor/issues/110)) ([495ecf1](https://github.com/yandex-cloud/yfm-editor/commit/495ecf173d7098c553d621b2e426673d6cd66018))

## [5.4.0](https://github.com/yandex-cloud/yfm-editor/compare/v5.3.0...v5.4.0) (2023-06-26)


### Features

* add re-export serializeForClipboard function from prosemirror-view ([#107](https://github.com/yandex-cloud/yfm-editor/issues/107)) ([3574ea2](https://github.com/yandex-cloud/yfm-editor/commit/3574ea2cbaa5f97c08440946523ccfcfbe207a14))
* allow selection for list-item, heading and checkbox ([#109](https://github.com/yandex-cloud/yfm-editor/issues/109)) ([e0ade05](https://github.com/yandex-cloud/yfm-editor/commit/e0ade05fed9fc9d4caabd6cf4f1f3d7e727c10c4))

## [5.3.0](https://github.com/yandex-cloud/yfm-editor/compare/v5.2.0...v5.3.0) (2023-06-16)


### Features

* add logging keymap actions ([#106](https://github.com/yandex-cloud/yfm-editor/issues/106)) ([20a2657](https://github.com/yandex-cloud/yfm-editor/commit/20a2657cab3ac1ff5199a0a4c8335bf19b22de8b))


### Bug Fixes

* escape whitespaces within superscript and subscript ([#104](https://github.com/yandex-cloud/yfm-editor/issues/104)) ([db35e5b](https://github.com/yandex-cloud/yfm-editor/commit/db35e5b13a6c7f9281927be1953a9e08b102969c))

## [5.2.0](https://github.com/yandex-cloud/yfm-editor/compare/v5.1.0...v5.2.0) (2023-05-22)


### Features

* **Math:** add background on hover ([#103](https://github.com/yandex-cloud/yfm-editor/issues/103)) ([ab869cd](https://github.com/yandex-cloud/yfm-editor/commit/ab869cd1deaf0315d9fc654bfec2414af97d397b))
* **Selecion:** support backspace action for fake paragraph ([#100](https://github.com/yandex-cloud/yfm-editor/issues/100)) ([efaa359](https://github.com/yandex-cloud/yfm-editor/commit/efaa359842228b06f510f48033b1b0a20a115832))
* **YfmCut:** add a border when hovering ([#102](https://github.com/yandex-cloud/yfm-editor/issues/102)) ([b316f08](https://github.com/yandex-cloud/yfm-editor/commit/b316f085f9d9cf8d68a4636ed5cd0fde0f13d0b4))
* **YfmCut:** allow inline nodes in cut title ([1408cee](https://github.com/yandex-cloud/yfm-editor/commit/1408cee299e3cb910d4bad9311f958f90e363b85))
* **YfmNote:** allow inline nodes in note title ([8b40679](https://github.com/yandex-cloud/yfm-editor/commit/8b40679b2a8e679cbdfaa90b3cd65b53bcaec6da))


### Bug Fixes

* remove marks from breaks that are the last node inside that mark ([#101](https://github.com/yandex-cloud/yfm-editor/issues/101)) ([88c3d1a](https://github.com/yandex-cloud/yfm-editor/commit/88c3d1a9f3a26e8e401553fdd776c3ba6a272683))

## [5.1.0](https://github.com/yandex-cloud/yfm-editor/compare/v5.0.0...v5.1.0) (2023-04-12)


### Features

* improvements for tabs UX ([#93](https://github.com/yandex-cloud/yfm-editor/issues/93)) ([7d618c2](https://github.com/yandex-cloud/yfm-editor/commit/7d618c24f54f60196bd5e218c275a4957d03d000))


### Bug Fixes

* **CodeBlock:** fix parsing and serialization of code and fence blocks ([#96](https://github.com/yandex-cloud/yfm-editor/issues/96)) ([4824813](https://github.com/yandex-cloud/yfm-editor/commit/4824813f15886e45797003cbb96893c4e5ef1141))

## [5.0.0](https://github.com/yandex-cloud/yfm-editor/compare/v4.5.0...v5.0.0) (2023-04-11)


### ⚠ BREAKING CHANGES

* **Math:** add math hints

### Features

* add i18n ([4e2c49c](https://github.com/yandex-cloud/yfm-editor/commit/4e2c49c5f4a562738724f0739b7de359e697c56e))
* add ReactRenderer extension ([d73eb8e](https://github.com/yandex-cloud/yfm-editor/commit/d73eb8e1afcf2dee3cc7c70f26ce99d9490dd681))
* **Blockquote:** support for joining the previous blockquote ([#90](https://github.com/yandex-cloud/yfm-editor/issues/90)) ([9d055c4](https://github.com/yandex-cloud/yfm-editor/commit/9d055c41ef5df17a505399968f7e5e186f09ed2c))
* **Lists:** support for joining the previous list ([#92](https://github.com/yandex-cloud/yfm-editor/issues/92)) ([3e38618](https://github.com/yandex-cloud/yfm-editor/commit/3e38618445165267979ab7489e1b0b5a338dad55))
* **Math:** add math hints ([9d7293d](https://github.com/yandex-cloud/yfm-editor/commit/9d7293d928a2604322489b8fede5d2b826a44153))

## [4.5.0](https://github.com/yandex-cloud/yfm-editor/compare/v4.4.1...v4.5.0) (2023-03-21)


### Features

* **Lists:** return true from toList command when selection is in list with current list type ([#88](https://github.com/yandex-cloud/yfm-editor/issues/88)) ([74dd90c](https://github.com/yandex-cloud/yfm-editor/commit/74dd90c99e62413172830728d37ce52eee610e33))


### Bug Fixes

* improvements for checkbox behavior ([#87](https://github.com/yandex-cloud/yfm-editor/issues/87)) ([12d0702](https://github.com/yandex-cloud/yfm-editor/commit/12d070219f741f43c307fe8453ceef51cb9ad945))

## [4.4.1](https://github.com/yandex-cloud/yfm-editor/compare/v4.4.0...v4.4.1) (2023-03-16)


### Bug Fixes

* support react18 strict mode ([#85](https://github.com/yandex-cloud/yfm-editor/issues/85)) ([03832d6](https://github.com/yandex-cloud/yfm-editor/commit/03832d6a9fd5b89c43cca4f2ff093e828950beaa))

## [4.4.0](https://github.com/yandex-cloud/yfm-editor/compare/v4.3.0...v4.4.0) (2023-03-13)


### Features

* **deps:** support uikit@4 ([#82](https://github.com/yandex-cloud/yfm-editor/issues/82)) ([1964b59](https://github.com/yandex-cloud/yfm-editor/commit/1964b59602efca99aa1c86b948dd7fc8589c2171))
* **deps:** support react@18 ([#83](https://github.com/yandex-cloud/yfm-editor/issues/83)) ([f77b68b](https://github.com/yandex-cloud/yfm-editor/commit/f77b68b758e669709f185315dca5b5b7ba77d396))

## [4.3.0](https://github.com/yandex-cloud/yfm-editor/compare/v4.2.0...v4.3.0) (2023-02-27)


### Features

* move schema, parser and serializer specs to separate extensions ([#80](https://github.com/yandex-cloud/yfm-editor/issues/80)) ([38064ac](https://github.com/yandex-cloud/yfm-editor/commit/38064ac7f156cc8bf1d283b0b522818db4d73f71))


### Bug Fixes

* optimisation for large tables ([#79](https://github.com/yandex-cloud/yfm-editor/issues/79)) ([bf8d961](https://github.com/yandex-cloud/yfm-editor/commit/bf8d96122187369e58098c2821ece146013ce4f6))

## [4.2.0](https://github.com/yandex-cloud/yfm-editor/compare/v4.1.0...v4.2.0) (2023-02-15)


### Features

* apllying codemark when typing text between backticks ([#75](https://github.com/yandex-cloud/yfm-editor/issues/75)) ([50560f2](https://github.com/yandex-cloud/yfm-editor/commit/50560f2c06d827f5069ad074631431e16b215521))
* **Clipboard:** get markup from html that has only text ([#78](https://github.com/yandex-cloud/yfm-editor/issues/78)) ([6a4628f](https://github.com/yandex-cloud/yfm-editor/commit/6a4628f6d06d14a445d507d8b2049d04c676a3ee))
* **HorizontalRule:** add input rules for horizontal line ([#77](https://github.com/yandex-cloud/yfm-editor/issues/77)) ([d11e9e0](https://github.com/yandex-cloud/yfm-editor/commit/d11e9e037b712fc8530956978674dc4afb3e2f4b))

## [4.1.0](https://github.com/yandex-cloud/yfm-editor/compare/v4.0.1...v4.1.0) (2023-02-09)


### Features

* add more items from Cursor and Selection extensions to root export ([#73](https://github.com/yandex-cloud/yfm-editor/issues/73)) ([8499232](https://github.com/yandex-cloud/yfm-editor/commit/8499232569e06dbd7257efa6a7ba1c58f3d16230))
* **Placeholder:** don't render placeholder when content is null ([#72](https://github.com/yandex-cloud/yfm-editor/issues/72)) ([a91d1cd](https://github.com/yandex-cloud/yfm-editor/commit/a91d1cd9bb35611c96b157179592f02e10e1aeee))

## [4.0.1](https://github.com/yandex-cloud/yfm-editor/compare/v4.0.0...v4.0.1) (2023-02-07)


### Bug Fixes

* **Selection:** fix creation of fake cursor on edges of blocks with flag gapcursor:false ([#71](https://github.com/yandex-cloud/yfm-editor/issues/71)) ([63dcdf2](https://github.com/yandex-cloud/yfm-editor/commit/63dcdf23142b31191da27117984d834864cf0ee0))
* **YfmCut:** allow editing of yfm-cut title ([#69](https://github.com/yandex-cloud/yfm-editor/issues/69)) ([b440844](https://github.com/yandex-cloud/yfm-editor/commit/b4408442386078be8356c3e577a51bb18771963a))

## [4.0.0](https://github.com/yandex-cloud/yfm-editor/compare/v3.7.0...v4.0.0) (2023-02-01)


### ⚠ BREAKING CHANGES

* **toolbar:** update @gravity-ui/uikit@3.18 and use Hotkey and ActionTooltip components in Toolbar ([#66](https://github.com/yandex-cloud/yfm-editor/issues/66))
* **Selection, Cursor:** rewrite code for fake-paragraph behaviour ([#65](https://github.com/yandex-cloud/yfm-editor/issues/65))

### Features

* **Selection, Cursor:** rewrite code for fake-paragraph behaviour ([#65](https://github.com/yandex-cloud/yfm-editor/issues/65)) ([991107a](https://github.com/yandex-cloud/yfm-editor/commit/991107a749d9572a414d39c4ce4af1231ee52386))
* **toolbar:** update @gravity-ui/uikit@3.18 and use Hotkey and ActionTooltip components in Toolbar ([#66](https://github.com/yandex-cloud/yfm-editor/issues/66)) ([c67453f](https://github.com/yandex-cloud/yfm-editor/commit/c67453f2cbcafd1fced0130d1b86fa77e6613c35))

## [3.7.0](https://github.com/yandex-cloud/yfm-editor/compare/v3.6.0...v3.7.0) (2023-02-01)


### Features

* parser and serializer props ([190384b](https://github.com/yandex-cloud/yfm-editor/commit/190384b7b9b3aa0a90975b98a8f7d60067d7d235))
* serialization of selection content when creating codeblock ([#67](https://github.com/yandex-cloud/yfm-editor/issues/67)) ([c170560](https://github.com/yandex-cloud/yfm-editor/commit/c170560df5f4669d9258726ca7ea273fda825dc7))


### Bug Fixes

* **Placeholder:** create new decorations on every EditorProps.decorations() call ([#62](https://github.com/yandex-cloud/yfm-editor/issues/62)) ([e6a8320](https://github.com/yandex-cloud/yfm-editor/commit/e6a83206988834565226a33ae8ef265967c8a791))

## [3.6.0](https://github.com/yandex-cloud/yfm-editor/compare/v3.5.0...v3.6.0) (2023-01-25)


### Features

* improvements for tabs removement ([f21f6f5](https://github.com/yandex-cloud/yfm-editor/commit/f21f6f5d9818a1a8bd0faaa4f18a7c7a1008a5b6))

## [3.5.0](https://github.com/yandex-cloud/yfm-editor/compare/v3.4.5...v3.5.0) (2023-01-24)


### Features

* **Placeholder:** pass the parent node to the placeholder's content callback ([#59](https://github.com/yandex-cloud/yfm-editor/issues/59)) ([96cf1d3](https://github.com/yandex-cloud/yfm-editor/commit/96cf1d3b741fdabe9a39de5a93c1644f33acf786))

## [3.4.5](https://github.com/yandex-cloud/yfm-editor/compare/v3.4.4...v3.4.5) (2023-01-24)


### Bug Fixes

* **Clipboard:** replace require with es-import ([#57](https://github.com/yandex-cloud/yfm-editor/issues/57)) ([0347ed0](https://github.com/yandex-cloud/yfm-editor/commit/0347ed0556797670c25de9f207d8f8a68c381766))

## [3.4.4](https://github.com/yandex-cloud/yfm-editor/compare/v3.4.3...v3.4.4) (2023-01-23)


### Bug Fixes

* replace asterisk exports with named exports ([#55](https://github.com/yandex-cloud/yfm-editor/issues/55)) ([e46c512](https://github.com/yandex-cloud/yfm-editor/commit/e46c5129547bbfb6de989d2237e14643f46cbdd0))

## [3.4.3](https://github.com/yandex-cloud/yfm-editor/compare/v3.4.2...v3.4.3) (2023-01-23)


### Bug Fixes

* add missing exports from extensions ([#53](https://github.com/yandex-cloud/yfm-editor/issues/53)) ([25c3668](https://github.com/yandex-cloud/yfm-editor/commit/25c36684198d43af35156ad02cca662ff711e8da))

## [3.4.2](https://github.com/yandex-cloud/yfm-editor/compare/v3.4.1...v3.4.2) (2022-12-16)


### Bug Fixes

* blockquote button breaks when selection has 0 depth ([2a38575](https://github.com/yandex-cloud/yfm-editor/commit/2a38575ea142ec652aa47705768661e41012b188))

## [3.4.1](https://github.com/yandex-cloud/yfm-editor/compare/v3.4.0...v3.4.1) (2022-12-13)


### Bug Fixes

* **YfmNote:** serialize placeholder content if node content is empty ([#48](https://github.com/yandex-cloud/yfm-editor/issues/48)) ([f999943](https://github.com/yandex-cloud/yfm-editor/commit/f9999434ed3cf37ee2690acf1b54315a79fba56a))

## [3.4.0](https://github.com/yandex-cloud/yfm-editor/compare/v3.3.0...v3.4.0) (2022-12-09)


### Features

* **Math:** improve ux with inline math ([#43](https://github.com/yandex-cloud/yfm-editor/issues/43)) ([e09dca4](https://github.com/yandex-cloud/yfm-editor/commit/e09dca4603696ab0e10648347db86a42a32fe3e2))
* **YfmCut:** auto openning yfm-cut if selection is inside cut's content ([#46](https://github.com/yandex-cloud/yfm-editor/issues/46)) ([f3084f8](https://github.com/yandex-cloud/yfm-editor/commit/f3084f8fa953c2a7c79a7089f4236928d66630a6))
* **YfmCut:** don't open/close yfm-cut by clicking on the title ([#47](https://github.com/yandex-cloud/yfm-editor/issues/47)) ([1e13715](https://github.com/yandex-cloud/yfm-editor/commit/1e13715a6cc1fff5586d784df4c060a00c3fa0a8))


### Bug Fixes

* **Placeholder:** show placeholders immediately after initialization ([#45](https://github.com/yandex-cloud/yfm-editor/issues/45)) ([723a79d](https://github.com/yandex-cloud/yfm-editor/commit/723a79d55c486243fa8f47a68f30f7937d3dcaf9))

## [3.3.0](https://github.com/yandex-cloud/yfm-editor/compare/v3.2.0...v3.3.0) (2022-11-23)


### Features

* parse html from the clipboard when pasting ([#40](https://github.com/yandex-cloud/yfm-editor/issues/40)) ([b27e9b8](https://github.com/yandex-cloud/yfm-editor/commit/b27e9b8d59f4d717258c9ebd88f777be861ff1fb))
* **YfmNote:** do not fill in the note title when creating a new note ([#41](https://github.com/yandex-cloud/yfm-editor/issues/41)) ([f65b342](https://github.com/yandex-cloud/yfm-editor/commit/f65b3424232629a1c5f56c1818fd62b26f5f4da8))
* **YfmTable:** clear selected table cells and delete empty rows or a table when the backspace button is pressed ([d4e1623](https://github.com/yandex-cloud/yfm-editor/commit/d4e1623e9f074523d595eb82729dad4a687e0bda))


### Bug Fixes

* **core:** escape the pipe symbol during serialization to markdown ([#36](https://github.com/yandex-cloud/yfm-editor/issues/36)) ([f766021](https://github.com/yandex-cloud/yfm-editor/commit/f76602119fffe0d83d1c17b15c438b59a180a327))
* re-export MathNode classes ([#38](https://github.com/yandex-cloud/yfm-editor/issues/38)) ([b4ee9b4](https://github.com/yandex-cloud/yfm-editor/commit/b4ee9b4361bddcbe8b6be7031d24d108ef30df60))

## [3.2.0](https://github.com/yandex-cloud/yfm-editor/compare/v3.1.0...v3.2.0) (2022-11-10)


### Features

* add support to linkify urls with custom tlds ([#31](https://github.com/yandex-cloud/yfm-editor/issues/31)) ([1b0d44a](https://github.com/yandex-cloud/yfm-editor/commit/1b0d44a041f3a1854ce25ff54fb77acdd5e893f6))
* **Clipboard:** insert markup, html and text of the selected fragment into the clipboard ([#30](https://github.com/yandex-cloud/yfm-editor/issues/30)) ([f438588](https://github.com/yandex-cloud/yfm-editor/commit/f438588ff0394be405db07e73d170112b636f969))
* **Clipboard:** smarter copying ([#33](https://github.com/yandex-cloud/yfm-editor/issues/33)) ([a458d46](https://github.com/yandex-cloud/yfm-editor/commit/a458d469bfe7fc254e0954c5ecf244beecc363c1))
* **core:** added priority for marks in extension builder ([395f97b](https://github.com/yandex-cloud/yfm-editor/commit/395f97b2951e61524a1633ed79dbac020b958127))
* **Link:** when pasting, create a link with the pasted URL and selected text ([#28](https://github.com/yandex-cloud/yfm-editor/issues/28)) ([1230601](https://github.com/yandex-cloud/yfm-editor/commit/1230601a767ad0b0bb586003e9b6cee9ae87a3fa))


### Bug Fixes

* **Checkbox:** write placeholder content when label constains only whitespace characters ([#32](https://github.com/yandex-cloud/yfm-editor/issues/32)) ([3ded049](https://github.com/yandex-cloud/yfm-editor/commit/3ded049a01b2c042b482e40170b5d3b11a77c421))
* **Code:** set lowest priority for inline code mark ([b4f9ae0](https://github.com/yandex-cloud/yfm-editor/commit/b4f9ae0ac0e031c4cc3a53647ad255f8b3a2b43a))

## [3.1.0](https://github.com/yandex-cloud/yfm-editor/compare/v3.0.0...v3.1.0) (2022-10-27)


### Features

* **core:** when appending replace last empty paragraph with new content and add empty paragraph after ([#25](https://github.com/yandex-cloud/yfm-editor/issues/25)) ([a7333ad](https://github.com/yandex-cloud/yfm-editor/commit/a7333ad52cdfdbee9e1b399a75bdb5504a078cf8))
* **Lists:** breaking the list when deleting a list item ([#26](https://github.com/yandex-cloud/yfm-editor/issues/26)) ([a5e5362](https://github.com/yandex-cloud/yfm-editor/commit/a5e5362be18056c7297019b390a8b82857cc652a))

## [3.0.0](https://github.com/yandex-cloud/yfm-editor/compare/v2.1.0...v3.0.0) (2022-10-14)


### ⚠ BREAKING CHANGES

* **core:** use one builder for all plug-in extensions

### Features

* **core:** add context to extension builder ([#22](https://github.com/yandex-cloud/yfm-editor/issues/22)) ([dc66438](https://github.com/yandex-cloud/yfm-editor/commit/dc66438151542a436409253a1f3c8b7776ff693d))
* **core:** move plugins sorting to the extension builder ([fcc4d35](https://github.com/yandex-cloud/yfm-editor/commit/fcc4d35c3c9dec80abe5e6c45d21a3d2fce7006c))
* **core:** use one builder for all plug-in extensions ([66de15e](https://github.com/yandex-cloud/yfm-editor/commit/66de15edcd73b8c5a07375b31a02ddc875373cfc))
* table arrow controls ([3e00e6a](https://github.com/yandex-cloud/yfm-editor/commit/3e00e6aee7a6a1c93ee1ba42963d80605dfd57f6))

## [2.1.0](https://github.com/yandex-cloud/yfm-editor/compare/v2.0.0...v2.1.0) (2022-10-05)


### Features

* added new field for selection interface ([4ccfdaa](https://github.com/yandex-cloud/yfm-editor/commit/4ccfdaa2f5c5f6e27c89d87181f1d6c615888c9c))
* **core:** escape corner brackets during serialization ([#17](https://github.com/yandex-cloud/yfm-editor/issues/17)) ([01ad8a8](https://github.com/yandex-cloud/yfm-editor/commit/01ad8a8717e902cbe74e2461b452ef1c94ff8e10))
* **toolbar:** add tooltip to list-buttons ([af158ff](https://github.com/yandex-cloud/yfm-editor/commit/af158ffdc75e68d1d993744a790892f09944a184))
* **tooltip:** add delay before open and close tooltip ([2c17593](https://github.com/yandex-cloud/yfm-editor/commit/2c17593dd31a3f5d7f5907ab63223216a73bdb85))

## [2.0.0](https://github.com/yandex-cloud/yfm-editor/compare/v1.2.0...v2.0.0) (2022-10-04)


### ⚠ BREAKING CHANGES

* update to uikit@3

### Features

* **Html:** use html sanitizer from yfm-transform ([#14](https://github.com/yandex-cloud/yfm-editor/issues/14)) ([cf8ce23](https://github.com/yandex-cloud/yfm-editor/commit/cf8ce23513a2e3cddbc7321e6b890447c4f3085c))
* update to uikit@3 ([bd6c517](https://github.com/yandex-cloud/yfm-editor/commit/bd6c517cf43c12a9c1f6301901f48ad76e528232))

## [1.2.0](https://github.com/yandex-cloud/yfm-editor/compare/v1.1.1...v1.2.0) (2022-09-28)


### Features

* **YfmCut:** move cursor to end of cut's title when press backspace in the beginning of its content ([007773a](https://github.com/yandex-cloud/yfm-editor/commit/007773a6e6577bcab4e85a8493c38d7a860a9432))
* **YfmCut:** remove cut on press backspace in the beginning of his title ([b715b38](https://github.com/yandex-cloud/yfm-editor/commit/b715b38ef3b2004b735f3d0f0fff898bc578923a))
* **YfmNote:** move cursor to end of note's title when press backspace in the beginning of its content ([a485fc9](https://github.com/yandex-cloud/yfm-editor/commit/a485fc9298c3a149281b1715d63444f05fd01e33))
* **YfmNote:** remove note on press backspace in the beginning of his title ([c1865ed](https://github.com/yandex-cloud/yfm-editor/commit/c1865edd488c70f7effb3c5418c9bf4cd19c4dc7))

## [1.1.1](https://github.com/yandex-cloud/yfm-editor/compare/v1.1.0...v1.1.1) (2022-09-26)


### Bug Fixes

* **Placeholder:** fix display of fake cursor before placeholder ([#8](https://github.com/yandex-cloud/yfm-editor/issues/8)) ([5ffdd35](https://github.com/yandex-cloud/yfm-editor/commit/5ffdd35b144dae2b9bdceb85a9386409e0a8ca9d))

## [1.1.0](https://github.com/yandex-cloud/yfm-editor/compare/v1.0.0...v1.1.0) (2022-09-22)


### Features

* hints ([14360de](https://github.com/yandex-cloud/yfm-editor/commit/14360de3d7dc1b5838649eda3313759a77a36d8e))

## 1.0.0 (2022-09-21)


### Features

* **clipboard:** parse text without processing attributes ([65417b4](https://github.com/yandex-cloud/yfm-editor/commit/65417b4a5a684775ba611e1f8a1e05b4f00edff6))


### Bug Fixes

* instanceof issue ([cb079db](https://github.com/yandex-cloud/yfm-editor/commit/cb079db91bfe9863e7614df97b1ceff72bc3fe5a))
* lint ([3a53e7e](https://github.com/yandex-cloud/yfm-editor/commit/3a53e7eb4e486242112cd8dbd4e5bc5a9cb43d93))
