import {type NodeSpec, Schema} from 'prosemirror-model';
import {EditorState} from 'prosemirror-state';
import {describe, expect, it} from 'vitest';

import {GapCursorSelection} from '../../behavior/Cursor/GapCursorSelection';

import {canInsertImage, insertImage} from './commands';

describe('image insertion between blocks', () => {
    it('should prefer a paragraph when more than one wrapper fits', () => {
        const {doc} = insertBetweenRules('block+', {
            figure: {group: 'block', content: 'image*'},
            paragraph: {group: 'block', content: 'inline*'},
        });
        expect(doc.toString()).toBe('doc(rule, paragraph(image), rule)');
    });

    it('should use a wrapper that needs no attributes from the caller', () => {
        const {doc} = insertBetweenRules('block+', {
            paragraph: {group: 'block', content: 'inline*', attrs: {kind: {validate: 'string'}}},
            figure: {group: 'block', content: 'image*'},
        });
        expect(doc.toString()).toBe('doc(rule, figure(image), rule)');
    });

    it('should insert the image in a figure when the schema has no paragraph', () => {
        const {doc} = insertBetweenRules('block+', {
            figure: {group: 'block', content: 'image*'},
        });
        expect(doc.toString()).toBe('doc(rule, figure(image), rule)');
    });

    it('should leave the document intact when no wrapper fits between the rules', () => {
        const {doc, enabled, ran} = insertBetweenRules('rule rule', {});
        expect({enabled, ran}).toEqual({enabled: false, ran: false});
        expect(doc.toString()).toBe('doc(rule, rule)');
    });
});

function insertBetweenRules(content: string, wrappers: Record<string, NodeSpec>) {
    const schema = new Schema({
        nodes: {
            doc: {content},
            ...wrappers,
            rule: {group: 'block'},
            text: {group: 'inline'},
            image: {group: 'inline', inline: true, attrs: {src: {}}},
        },
    });
    let doc = schema.node('doc', null, [schema.node('rule'), schema.node('rule')]);
    const state = EditorState.create({doc, selection: new GapCursorSelection(doc.resolve(1))});
    const enabled = canInsertImage(state);
    const ran = insertImage(schema.node('image', {src: 'picture.png'}))(state, (tr) => {
        doc = tr.doc;
        doc.check();
    });
    expect(ran).toBe(enabled);
    return {doc, enabled, ran};
}
