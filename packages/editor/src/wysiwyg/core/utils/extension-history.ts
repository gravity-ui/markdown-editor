import diff from 'fast-diff';
import {closeHistory, history, redo, redoDepth, undo, undoDepth} from 'prosemirror-history';
import type {Node} from 'prosemirror-model';
import {EditorState, type Plugin, type Transaction} from 'prosemirror-state';
import {Mapping, Step, StepMap} from 'prosemirror-transform';

// Walk both branches on detached states. Only the history plugin should see the replay.
export function reparseState(
    current: EditorState,
    plugins: Plugin[],
    reparse: (doc: Node, mapped?: Node) => Node,
    preserve: (before: Node, after: Node) => void,
): EditorState {
    let remaining = undoDepth(current);
    const depth = remaining + redoDepth(current);
    const isolated = [history({depth})];
    let source = current.reconfigure({plugins: isolated});
    const advance = (tr: Transaction) => {
        preserve(source.doc, tr.doc);
        source = source.apply(tr);
    };
    for (let i = 0; i < remaining; i++) undo(source, advance);

    const doc = reparse(source.doc);
    let mapping = positions(source.doc, doc);
    let state = EditorState.create({
        doc,
        selection: source.selection.map(doc, mapping),
        plugins: isolated,
    });
    let ahead = 0;
    const replay = (tr: Transaction) => {
        advance(tr);
        const version = --remaining === 0 ? current : source;
        const mapped = translateSteps(state, tr, mapping);
        const parsed = reparse(version.doc, mapped?.change.doc);
        let change = mapped?.change;
        if (mapped && change?.doc === parsed) mapping = mapped.mapping;
        else {
            mapping = positions(version.doc, parsed);
            change = state.tr;
            if (!parsed.eq(state.doc))
                change.replaceWith(0, state.doc.content.size, parsed.content);
        }
        if (remaining < 0 && change.docChanged) ahead++;
        const selection = version.selection.map(change.doc, mapping);
        state = state.apply(closeHistory(change.setSelection(selection)));
    };
    for (let i = 0; i < depth; i++) redo(source, replay);

    const restore = (tr: Transaction) => {
        state = state.apply(tr);
    };
    while (ahead-- > 0) undo(state, restore);
    state.doc.check();
    const selection = current.selection.map(state.doc, positions(current.doc, state.doc));
    const tr = state.tr.setSelection(selection);
    const marks = current.storedMarks?.flatMap(
        ({type, attrs}) => state.schema.marks[type.name]?.create(attrs) ?? [],
    );
    if (marks) tr.setStoredMarks(selection.$from.parent.type.allowedMarks(marks));
    return state.apply(closeHistory(tr)).reconfigure({plugins});
}

function translateSteps(state: EditorState, tr: Transaction, initial: Mapping) {
    const change = state.tr;
    let mapping = initial;
    try {
        for (const step of tr.steps) {
            const mapped = step.map(mapping);
            if (!mapped) return undefined;
            const applied = Step.fromJSON(state.schema, mapped.toJSON());
            change.step(applied);
            if (mapping.maps.length) {
                // Move from the old document to the new one through the same edit.
                const next = new Mapping([step.getMap().invert()]);
                next.appendMapping(mapping);
                next.appendMap(applied.getMap(), 0);
                mapping = next;
            }
        }
        return {change, mapping};
    } catch {
        // A removed node or mark can still occur in a previous version.
        return undefined;
    }
}

// Pad non-text content so a string offset is a ProseMirror position.
function textPositions(doc: Node) {
    let text = '';
    doc.descendants((node, pos) => {
        if (node.isText) text = text.padEnd(pos, '\0') + node.text;
    });
    return text.padEnd(doc.content.size, '\0');
}

function positions(before: Node, after: Node) {
    const ranges: number[] = [];
    let pos = 0;
    for (const [op, text] of diff(textPositions(before), textPositions(after))) {
        if (op === diff.DELETE) ranges.push(pos, text.length, 0);
        if (op === diff.INSERT) {
            const last = ranges.length - 3;
            if (last >= 0 && ranges[last] + ranges[last + 1] === pos)
                ranges[last + 2] = text.length;
            else ranges.push(pos, 0, text.length);
        } else pos += text.length;
    }
    return new Mapping(ranges.length ? [new StepMap(ranges)] : []);
}

// Keep the input's escapes in unchanged ranges, even if edits surround an
// unrecognized directive. Fall back to the serializer for other transformations.
export function updateSource(source: string, before: string, after: string) {
    let pos = 0;
    let value = '';
    for (const [op, text] of diff(before, after)) {
        if (op === diff.INSERT) {
            value += text;
            continue;
        }
        const start = pos;
        for (let i = 0; i < text.length; i++) {
            if (text[i] === source[pos]) pos++;
            else if (text[i] !== '\\') return after;
        }
        if (op === diff.EQUAL) value += source.slice(start, pos);
    }
    return pos === source.length ? value : after;
}
