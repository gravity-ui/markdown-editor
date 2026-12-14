import type {Node} from '@gravity-ui/markdown-editor/pm/model.js';
import {
    type EditorState,
    Plugin,
    PluginKey,
    type Transaction,
} from '@gravity-ui/markdown-editor/pm/state.js';

import {type BannerPart, buttonSwitches, findParts} from '../parts';

export type BannerSession = {
    removed: Map<BannerPart | 'centered' | number, readonly Node[]>;
    buttons: number[];
};

type Sessions = ReadonlyMap<number, BannerSession>;
const key = new PluginKey<Sessions>('banner-session');

export const bannerSessionOf = (state: EditorState, pos: number) => key.getState(state)?.get(pos);

export function editBannerSession(state: EditorState, tr: Transaction, pos: number): BannerSession {
    const current = bannerSessionOf(state, pos);
    const session = {removed: new Map(current?.removed), buttons: current?.buttons.slice() ?? []};
    tr.setMeta(key, {pos, session});
    return session;
}

const buttonCount = (banner: Node | null) => (banner ? findParts(banner, 0).buttons.length : 0);

/**
 * After the number of buttons changes outside the settings, as on an undo, the buttons take the
 * first switches and the turned-off buttons take the next ones in their order.
 */
function renumberButtons(
    session: BannerSession,
    before: Node | null,
    after: Node | null,
): BannerSession {
    if (before === after) return session;
    const count = buttonCount(after);
    const previous = buttonCount(before);
    if (count === previous) return session;
    const on = buttonSwitches(previous, session.buttons);
    const entries = [...session.removed];
    const removed: BannerSession['removed'] = new Map(
        entries.filter(([index]) => typeof index !== 'number'),
    );
    entries
        .filter((entry): entry is [number, readonly Node[]] => typeof entry[0] === 'number')
        .filter(([index]) => !on.includes(index))
        .sort(([a], [b]) => a - b)
        .forEach(([, nodes], order) => removed.set(count + order, nodes));
    return {removed, buttons: []};
}

export const bannerSessionPlugin = () =>
    new Plugin<Sessions>({
        key,
        state: {
            init: () => new Map(),
            apply(tr, sessions) {
                const edit: {pos: number; session: BannerSession} | undefined = tr.getMeta(key);
                if (!tr.docChanged || (!edit && !sessions.size)) return sessions;
                const next = new Map<number, BannerSession>();
                for (const [pos, session] of sessions) {
                    const {pos: at, deleted} = tr.mapping.mapResult(pos);
                    if (deleted || at === edit?.pos) continue;
                    next.set(
                        at,
                        renumberButtons(session, tr.before.nodeAt(pos), tr.doc.nodeAt(at)),
                    );
                }
                if (edit) next.set(edit.pos, edit.session);
                return next;
            },
        },
    });
