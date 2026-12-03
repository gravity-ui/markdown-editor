import type {RemovedParts} from '../../commands';

// Kept per banner element, so a part or a button turned off and on again stays unchanged.
const removedParts = new WeakMap<HTMLElement, RemovedParts>();

export function removedPartsOf(block: HTMLElement | null): RemovedParts {
    if (!block) return new Map();
    const removed = removedParts.get(block) ?? new Map();
    removedParts.set(block, removed);
    return removed;
}
