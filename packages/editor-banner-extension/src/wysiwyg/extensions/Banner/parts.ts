import type {Node} from '@gravity-ui/markdown-editor/pm/model.js';
import {
    bannerContentTokenName,
    bannerImageTokenName,
    bannerTitleTokenName,
} from '@gravity-ui/markdown-plugin-banner';

import {isButton, isButtonRow} from '../Button/ButtonSpecs';

/** The parts that the settings turn on and off as whole nodes. */
export type BannerPart = 'title' | 'content' | 'image';

/** `buttons` holds the switches turned on. */
export type BannerParts = Record<BannerPart, boolean> & {buttons: readonly number[]};

export type FoundNode = {node: Node; pos: number};

export type FoundParts = Record<BannerPart, FoundNode[]> & {
    buttons: (FoundNode & {row: FoundNode})[];
};

/** Every part and button of the banner at `pos`; a loaded banner can have two titles. */
export function findParts(banner: Node, pos: number): FoundParts {
    const parts: FoundParts = {title: [], content: [], image: [], buttons: []};
    banner.forEach((node, offset) => {
        const found = {node, pos: pos + 1 + offset};
        if (node.type.name === bannerTitleTokenName) {
            parts.title.push(found);
        } else if (node.type.name === bannerContentTokenName) {
            parts.content.push(found);
        } else if (node.type.name === bannerImageTokenName) {
            parts.image.push(found);
        } else if (isButtonRow(node)) {
            node.forEach((button, buttonOffset) => {
                if (!isButton(button)) return;
                parts.buttons.push({node: button, pos: found.pos + 1 + buttonOffset, row: found});
            });
        }
    });
    return parts;
}

/**
 * The switch of each button: the stored ones while the number of buttons stays the same,
 * otherwise the first switches, as after an undo or a reload.
 */
export function buttonSwitches(count: number, stored: readonly number[]): number[] {
    return stored.length === count ? [...stored] : Array.from({length: count}, (_, index) => index);
}

export function bannerParts(banner: Node, switches: readonly number[] = []): BannerParts {
    const {title, content, image, buttons} = findParts(banner, 0);
    return {
        title: title.length > 0,
        content: content.length > 0,
        image: image.length > 0,
        buttons: buttonSwitches(buttons.length, switches),
    };
}
