import {DOMParser, DOMSerializer} from 'prosemirror-model';
import {EditorState, TextSelection} from 'prosemirror-state';
import {builders} from 'prosemirror-test-builder';
import {EditorView} from 'prosemirror-view';
import dd from 'ts-dedent';
import {describe, expect, it, onTestFinished} from 'vitest';

import {ExtensionsManager} from '#core';
import {BaseNode, BaseSchemaSpecs} from 'src/wysiwyg/extensions/base/specs';
import {
    BoldSpecs,
    BreakNodeName,
    BreaksSpecs,
    boldMarkName,
} from 'src/wysiwyg/extensions/markdown/specs';

import {dispatchPasteEvent} from '../../../../../tests/dispatch-event';
import {parseDOM} from '../../../../../tests/parse-dom';
import {createMarkupChecker} from '../../../../../tests/sameMarkup';

import {CheckboxAttr, CheckboxNode, CheckboxSpecs} from './CheckboxSpecs';
import {fixPastePlugin} from './plugins/fix-paste';

const {
    schema,
    markupParser: parser,
    serializer,
} = new ExtensionsManager({
    extensions: (builder) =>
        builder
            .use(BaseSchemaSpecs, {})
            .use(BoldSpecs)
            .use(BreaksSpecs, {})
            .use(CheckboxSpecs, {checkboxLabelPlaceholder: 'checkbox-placeholder'}),
}).buildDeps();

const {doc, p, b, checkbox, cbInput, cbLabel} = builders<
    'doc' | 'p' | 'b' | 'checkbox' | 'cbInput' | 'cbLabel'
>(schema, {
    doc: {nodeType: BaseNode.Doc},
    p: {nodeType: BaseNode.Paragraph},
    b: {nodeType: boldMarkName},
    checkbox: {nodeType: CheckboxNode.Checkbox},
    cbInput: {nodeType: CheckboxNode.Input},
    cbLabel: {nodeType: CheckboxNode.Label},
});

const markdownEnv = {checkboxIdPrefix: 'yfm-editor-checkbox'};
const {same, serialize} = createMarkupChecker({parser, serializer, markdownEnv});

describe('Checkbox extension', () => {
    it('should link each label to a unique checkbox across parsed documents', () => {
        const first = parser.parse('[ ] first').child(0);
        const second = parser.parse('[ ] second').child(0);

        expect(first.child(0).attrs.id).toBeTruthy();
        expect(second.child(0).attrs.id).toBeTruthy();
        expect(first.child(0).attrs.id).not.toBe(second.child(0).attrs.id);
        expect(first.child(1).attrs.for).toBe(first.child(0).attrs.id);
        expect(second.child(1).attrs.for).toBe(second.child(0).attrs.id);
    });

    it('should parse unchecked checkbox', () =>
        same(
            '[ ] checkbox',
            doc(
                checkbox(
                    cbInput({id: 'yfm-editor-checkbox0'}),
                    cbLabel({for: 'yfm-editor-checkbox0'}, 'checkbox'),
                ),
            ),
        ));

    it('should parse checked checkbox', () =>
        same(
            '[X] checkbox',
            doc(
                checkbox(
                    cbInput({checked: 'true', id: 'yfm-editor-checkbox0'}),
                    cbLabel({for: 'yfm-editor-checkbox0'}, 'checkbox'),
                ),
            ),
        ));

    it('should not escape characters', () =>
        same(
            '[ ] abobo +',
            doc(
                checkbox(
                    cbInput({id: 'yfm-editor-checkbox0'}),
                    cbLabel({for: 'yfm-editor-checkbox0'}, 'abobo +'),
                ),
            ),
        ));

    it('should parse and serialize inline markup in label', () =>
        same(
            '[X] **bold** text',
            doc(
                checkbox(
                    cbInput({checked: 'true', id: 'yfm-editor-checkbox0'}),
                    cbLabel({for: 'yfm-editor-checkbox0'}, b('bold'), ' text'),
                ),
            ),
        ));

    it.each(['[X] **done**', '[ ] **todo**'])('should preserve %s through HTML', (markdown) => {
        const {content} = parser.parse(markdown);
        const html = DOMSerializer.fromSchema(schema).serializeFragment(content);
        serialize(DOMParser.fromSchema(schema).parse(html), markdown);
    });

    it('should preserve a selection that starts inside a checkbox label through HTML', () => {
        const source = doc(
            checkbox(cbInput({checked: 'true'}), cbLabel(b('o<from>ne'))),
            checkbox(cbInput(), cbLabel('two<to>')),
        );
        const selection = TextSelection.create(source, source.tag.from, source.tag.to);
        const html = DOMSerializer.fromSchema(schema).serializeFragment(
            selection.content().content,
        );
        serialize(DOMParser.fromSchema(schema).parse(html), '[ ] **ne**\n\n[ ] two');
    });

    it('should substitute placeholder when label is empty', () => {
        serialize(doc(checkbox(cbInput(), cbLabel())), '[ ] checkbox-placeholder');
    });

    it('should substitute placeholder when label contains only whitespace characters', () => {
        serialize(
            doc(checkbox(cbInput(), cbLabel('    \t    \n    '))),
            '[ ] checkbox-placeholder',
        );
    });

    it('should preserve formatting and line breaks when pasting a checkbox from Transform', () => {
        parseDOM(
            schema,
            `
<meta charset='utf-8'>
<div class="checkbox">
<input type="checkbox" id="checkbox1" disabled="" checked="true">
<label for="checkbox1"><strong>one</strong><br />
two</label>
</div>`,
            doc(
                checkbox(
                    cbInput({checked: 'true'}),
                    cbLabel(
                        b({'data-markup': null}, 'one'),
                        schema.nodes[BreakNodeName.HardBreak].create(),
                        'two',
                    ),
                ),
            ),
            [fixPastePlugin()],
        );
    });

    it.each([
        ['a wrapping label', '<label><input type="checkbox" checked><b>done</b></label>'],
        ['the editor DOM', '<input type="checkbox" checked><span><b>done</b></span>'],
    ])('should paste a formatted checkbox from %s', (_, html) => {
        parseDOM(
            schema,
            `<div class="checkbox">${html}</div>`,
            doc(checkbox(cbInput({checked: 'true'}), cbLabel(b('done')))),
            [fixPastePlugin()],
        );
    });

    it('should paste a checkbox without a wrapper inside another checkbox label', () => {
        const source = doc(checkbox(cbInput(), cbLabel('a<cursor>b')));
        const selection = TextSelection.create(source, source.tag.cursor);
        const view = new EditorView(null, {
            state: EditorState.create({doc: source, selection}),
            plugins: [fixPastePlugin()],
        });
        onTestFinished(() => view.destroy());

        dispatchPasteEvent(view, {
            'text/html': '<input type="checkbox" checked><label><b>done</b></label>',
        });

        expect(view.state.doc).toMatchNode(
            doc(
                checkbox(cbInput(), cbLabel('a')),
                checkbox(cbInput({checked: 'true'}), cbLabel(b('done'))),
                checkbox(cbInput(), cbLabel('b')),
            ),
        );
    });

    it('should parse dom with input[type=checkbox]', () => {
        parseDOM(
            schema,
            `
<input type="checkbox" id="checkbox2" disabled="">
<span></span>
<label for="checkbox2">todo2</label>
`,
            doc(checkbox(cbInput(), cbLabel('todo2'))),
            [fixPastePlugin()],
        );
    });

    it('should parse dom with multiple checkboxes without id', () => {
        parseDOM(
            schema,
            `
<input type="checkbox">
<label>First checkbox</label>
<input type="checkbox" checked="">
<label>Second checkbox</label>
`,
            doc(
                checkbox(cbInput(), cbLabel('First checkbox')),
                checkbox(cbInput({checked: 'true'}), cbLabel('Second checkbox')),
            ),
            [fixPastePlugin()],
        );
    });

    it('should create empty label when next sibling is not a label', () => {
        parseDOM(
            schema,
            `<input type="checkbox"><span>Not a label</span>`,
            doc(checkbox(cbInput(), cbLabel()), p('Not a label')),
            [fixPastePlugin()],
        );
    });

    it('should parse multiple checkboxes wrapped in div.checkbox', () => {
        parseDOM(
            schema,
            `
<div class="checkbox">
  <input type="checkbox" id="checkbox0">
  <label for="checkbox0">Task 1</label>
</div>
<div class="checkbox">
  <input type="checkbox" id="checkbox1" checked="true">
  <label for="checkbox1">Task 2</label>
</div>`,
            doc(
                checkbox(cbInput(), cbLabel('Task 1')),
                checkbox(cbInput({checked: 'true'}), cbLabel('Task 2')),
            ),
            [fixPastePlugin()],
        );
    });

    it('should parse checkboxes with special characters in id', () => {
        parseDOM(
            schema,
            `
<div class="checkbox">
  <input type="checkbox" id="my:invalid[id]">
  <label for="my:invalid[id]">Task with invalid ID</label>
</div>
<div class="checkbox">
  <input type="checkbox" id="checkbox1" checked="true">
  <label for="checkbox1">Task with valid ID</label>
</div>`,
            doc(
                checkbox(cbInput(), cbLabel('Task with invalid ID')),
                checkbox(cbInput({checked: 'true'}), cbLabel('Task with valid ID')),
            ),
            [fixPastePlugin()],
        );
    });

    describe('allow multiline', () => {
        const {
            schema,
            markupParser: parser,
            serializer,
        } = new ExtensionsManager({
            extensions: (builder) =>
                builder.use(BaseSchemaSpecs, {}).use(BreaksSpecs, {}).use(CheckboxSpecs, {
                    multiline: true,
                    checkboxLabelPlaceholder: 'checklist',
                }),
        }).buildDeps();

        const {doc, p, soft, chBox, chInput, chLabel} = builders<
            'doc' | 'p' | 'soft' | 'chBox' | 'chInput' | 'chLabel'
        >(schema, {
            doc: {nodeType: BaseNode.Doc},
            p: {nodeType: BaseNode.Paragraph},
            soft: {nodeType: BreakNodeName.SoftBreak},
            chBox: {nodeType: CheckboxNode.Checkbox},
            chInput: {nodeType: CheckboxNode.Input},
            chLabel: {nodeType: CheckboxNode.Label},
        });

        const checker = createMarkupChecker({parser, serializer, markdownEnv});

        it('should parse multiline checkbox', () => {
            checker.same(
                dd`
                [ ] long
                long
                checkbox
                `,
                doc(
                    chBox(
                        chInput({[CheckboxAttr.Id]: 'yfm-editor-checkbox0'}),
                        chLabel(
                            {[CheckboxAttr.For]: 'yfm-editor-checkbox0'},
                            'long',
                            soft(),
                            'long',
                            soft(),
                            'checkbox',
                        ),
                    ),
                ),
            );
        });

        it('should remember tight checkboxes', () => {
            checker.same(
                dd`
                [ ] one
                [ ] two

                [X] three
                3
                [X] four
                4

                five
                `,
                doc(
                    chBox(
                        {[CheckboxAttr.Tight]: true},
                        chInput({[CheckboxAttr.Id]: 'yfm-editor-checkbox0'}),
                        chLabel({[CheckboxAttr.For]: 'yfm-editor-checkbox0'}, 'one'),
                    ),
                    chBox(
                        {[CheckboxAttr.Tight]: false},
                        chInput({[CheckboxAttr.Id]: 'yfm-editor-checkbox1'}),
                        chLabel({[CheckboxAttr.For]: 'yfm-editor-checkbox1'}, 'two'),
                    ),
                    chBox(
                        {[CheckboxAttr.Tight]: true},
                        chInput({
                            [CheckboxAttr.Checked]: 'true',
                            [CheckboxAttr.Id]: 'yfm-editor-checkbox2',
                        }),
                        chLabel({[CheckboxAttr.For]: 'yfm-editor-checkbox2'}, 'three', soft(), '3'),
                    ),
                    chBox(
                        {[CheckboxAttr.Tight]: null},
                        chInput({
                            [CheckboxAttr.Checked]: 'true',
                            [CheckboxAttr.Id]: 'yfm-editor-checkbox3',
                        }),
                        chLabel({[CheckboxAttr.For]: 'yfm-editor-checkbox3'}, 'four', soft(), '4'),
                    ),
                    p('five'),
                ),
            );
        });
    });
});
