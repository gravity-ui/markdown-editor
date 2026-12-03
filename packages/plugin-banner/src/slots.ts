import type StateCore from 'markdown-it/lib/rules_core/state_core';
import type Token from 'markdown-it/lib/token';

export type SlotMatch = (group: readonly Token[]) => boolean;

export type SlotRule = {
    match: SlotMatch;
    limit?: number;
};

export const byType =
    (...types: string[]): SlotMatch =>
    (group) =>
        types.includes(group[0].type);

export function slotsRule(block: string, rules: readonly SlotRule[]) {
    const openType = `${block}_open`;
    const closeType = `${block}_close`;
    return (state: StateCore) => {
        const {tokens} = state;
        for (let i = 0; i < tokens.length; i++) {
            if (tokens[i].type !== openType) continue;
            const close = groupEnd(tokens, i);
            if (tokens[close].type !== closeType) continue;
            tokens.splice(i + 1, close - i - 1, ...route(tokens.slice(i + 1, close), rules));
        }
    };
}

export function outsideRule(block: string, match: SlotMatch) {
    const openType = `${block}_open`;
    return (state: StateCore) => {
        const {tokens} = state;
        const kept: Token[] = [];
        for (let i = 0; i < tokens.length; ) {
            const end = groupEnd(tokens, i);
            if (tokens[i].type === openType) {
                for (let index = i; index <= end; index++) kept.push(tokens[index]);
                i = end + 1;
            } else if (tokens[i].nesting >= 0 && match(tokens.slice(i, end + 1))) {
                i = end + 1;
            } else {
                kept.push(tokens[i]);
                i++;
            }
        }
        if (kept.length !== tokens.length) tokens.splice(0, tokens.length, ...kept);
    };
}

function route(body: readonly Token[], rules: readonly SlotRule[]): Token[] {
    const slots: Token[][][] = rules.map(() => []);
    for (let i = 0; i < body.length; ) {
        const end = groupEnd(body, i);
        const group = body.slice(i, end + 1);
        i = end + 1;
        const index = rules.findIndex(
            ({match, limit = Infinity}, slot) => slots[slot].length < limit && match(group),
        );
        if (index >= 0) slots[index].push(group);
    }
    return slots.flat(2);
}

export function groupEnd(tokens: readonly Token[], start: number): number {
    let end = start;
    for (let depth = tokens[start].nesting; depth > 0 && end + 1 < tokens.length; ) {
        depth += tokens[++end].nesting;
    }
    return end;
}
