import type StateCore from 'markdown-it/lib/rules_core/state_core';
import type Token from 'markdown-it/lib/token';

export type SlotMatch = (group: readonly Token[]) => boolean;

export type SlotRule = {
    match: SlotMatch;
    limit?: number;
};

export type Unwrap = (group: Token[], state: StateCore) => Token[];

export const byType =
    (...types: string[]): SlotMatch =>
    (group) =>
        types.includes(group[0].type);

export function slotsRule(block: string, rules: readonly SlotRule[]) {
    const openType = `${block}_open`;
    const closeType = `${block}_close`;
    return ({tokens}: StateCore) => {
        // Inner blocks first: the groups they move out land in the body of the outer block.
        for (let i = tokens.length - 1; i >= 0; i--) {
            if (tokens[i].type !== openType) continue;
            const close = groupEnd(tokens, i);
            if (tokens[close].type !== closeType) continue;
            const {kept, rest} = route(tokens.slice(i + 1, close), rules);
            [...kept, tokens[close], ...rest].forEach((token, index) => {
                tokens[i + 1 + index] = token;
            });
        }
    };
}

export function outsideRule(block: string, unwrap: Record<string, Unwrap>) {
    const openType = `${block}_open`;
    return (state: StateCore) => {
        let changed = false;
        const walk = (tokens: Token[]): Token[] => {
            const kept: Token[] = [];
            for (let i = 0; i < tokens.length; i++) {
                const {type} = tokens[i];
                if (type !== openType && !Object.hasOwn(unwrap, type)) {
                    kept.push(tokens[i]);
                    continue;
                }
                const end = groupEnd(tokens, i);
                const group = tokens.slice(i, end + 1);
                if (type !== openType) changed = true;
                append(kept, type === openType ? group : walk(unwrap[type](group, state)));
                i = end;
            }
            return kept;
        };
        const tokens = walk(state.tokens);
        if (changed) state.tokens = tokens;
    };
}

function route(body: readonly Token[], rules: readonly SlotRule[]) {
    const slots: Token[][][] = rules.map(() => []);
    const rest: Token[] = [];
    for (let i = 0; i < body.length; ) {
        const end = groupEnd(body, i);
        const group = body.slice(i, end + 1);
        i = end + 1;
        const index = rules.findIndex(
            ({match, limit = Infinity}, slot) => slots[slot].length < limit && match(group),
        );
        if (index >= 0) slots[index].push(group);
        else append(rest, group);
    }
    return {kept: slots.flat(2), rest};
}

// Avoids spreading into `push`: a long block exceeds the argument limit.
function append(target: Token[], tokens: readonly Token[]) {
    for (const token of tokens) target.push(token);
}

export function groupEnd(tokens: readonly Token[], start: number): number {
    let end = start;
    for (let depth = tokens[start].nesting; depth > 0 && end + 1 < tokens.length; ) {
        depth += tokens[++end].nesting;
    }
    return end;
}
