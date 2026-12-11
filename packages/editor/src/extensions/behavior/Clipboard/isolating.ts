import {type Fragment, type ResolvedPos, Slice} from '#pm/model';
import {Plugin, type Transaction} from '#pm/state';
import {Mapping, ReplaceAroundStep, ReplaceStep, Transform} from '#pm/transform';

/**
 * The edges of pasted content, the depth of their closest common ancestor before the paste and
 * the depth of the deepest isolating node down to it.
 */
type PastedRange = {from: number; to: number; shared: number; isolating: number};

/** The ranges pasted or dropped into isolating nodes, in the document after `transactions`. */
function pastedRanges(transactions: readonly Transaction[]): PastedRange[] {
    const mapping = new Mapping();
    const found: (PastedRange & {index: number})[] = [];
    for (const tr of transactions) {
        const pasted = ['paste', 'drop'].includes(tr.getMeta('uiEvent'));
        tr.steps.forEach((step, i) => {
            if (pasted && (step instanceof ReplaceStep || step instanceof ReplaceAroundStep)) {
                const {from, to} = step;
                const $from = tr.docs[i].resolve(from);
                const shared = $from.sharedDepth(to);
                let isolating = shared;
                while (isolating > 0 && !$from.node(isolating).type.spec.isolating) isolating--;
                if (isolating) {
                    found.push({from, to, shared, isolating, index: mapping.maps.length});
                }
            }
            mapping.appendMap(step.getMap());
        });
    }
    return found.map(({index, ...range}) => ({
        ...range,
        from: mapping.slice(index).map(range.from, -1),
        to: mapping.slice(index).map(range.to, 1),
    }));
}

/** Deletes the range and joins the nodes around it; `null` where the schema rejects the result. */
function joinAcross(tr: Transaction, from: number, to: number): Transform | null {
    const repair = new Transform(tr.doc);
    try {
        return repair.maybeStep(new ReplaceStep(from, to, Slice.empty)).failed ? null : repair;
    } catch {
        // `maybeStep` throws a `RangeError` on content that the schema rejects.
        return null;
    }
}

/**
 * ProseMirror splits the ancestors of the paste at `depth` and below around pasted blocks that an
 * isolating node does not accept, and fills the pieces with the nodes their schema requires. The
 * pieces join back without the fill, and the blocks between them go after the joined node. When
 * the pieces do not join, the pasted content goes after the node.
 */
function rejoin(
    tr: Transaction,
    $from: ResolvedPos,
    $to: ResolvedPos,
    depth: number,
    shared: number,
) {
    const between = tr.doc.slice($from.after(depth), $to.before(depth)).content;
    let repair = joinAcross(tr, $from.end(shared), $to.start(shared));
    let moved: Fragment = between;
    if (!repair && $from.depth === shared && $to.depth === shared) {
        repair = joinAcross(tr, $from.pos, $to.pos);
        moved = tr.doc
            .slice($from.pos, $from.end(shared))
            .content.append(between)
            .append(tr.doc.slice($to.start(shared), $to.pos).content);
    }
    if (!repair) return;
    const after = repair.mapping.map($to.after(depth));
    for (const step of repair.steps) tr.step(step);
    tr.insert(after, moved);
}

/** Content pasted or dropped into an isolating node that the node does not accept goes after it. */
export const pasteIntoIsolatingPlugin = () =>
    new Plugin({
        appendTransaction(transactions, _oldState, {tr}) {
            for (const {from, to, shared, isolating} of pastedRanges(transactions)) {
                const $from = tr.doc.resolve(tr.mapping.map(from, -1));
                const $to = tr.doc.resolve(tr.mapping.map(to, 1));
                // The outermost node that the paste split.
                const split = $from.sharedDepth($to.pos) + 1;
                if (split <= isolating && $from.depth >= shared && $to.depth >= shared) {
                    rejoin(tr, $from, $to, split, shared);
                }
            }
            return tr.docChanged ? tr : null;
        },
    });
