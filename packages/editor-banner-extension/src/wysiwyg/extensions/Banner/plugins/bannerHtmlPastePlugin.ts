import {Plugin} from '@gravity-ui/markdown-editor/pm/state.js';
import {
    bannerClassName,
    bannerContentClassName,
    bannerContentTokenName,
    bannerImageClassName,
    bannerImageFrameClassName,
    bannerImageTokenName,
    bannerParts,
    bannerTitleClassName,
    bannerTitleTokenName,
} from '@gravity-ui/markdown-plugin-banner';

const bannerSelector = `div.${bannerClassName}`;
const partSelectors: Record<string, string> = {
    [bannerTitleTokenName]: `.${bannerTitleClassName}`,
    [bannerContentTokenName]: `.${bannerContentClassName}`,
    paragraph: 'p',
    [bannerImageTokenName]: `.${bannerImageFrameClassName}, img.${bannerImageClassName}`,
};
const partOrder = bannerParts.map((part) => partSelectors[part]);

function orderBannerParts(banner: Element): boolean {
    const parts = Array.from(banner.children, (node) => ({
        node,
        rank: partOrder.findIndex((selector) => node.matches(selector)),
    })).filter(({rank}) => rank >= 0);
    const ordered = [...parts].sort((a, b) => a.rank - b.rank);
    if (ordered.every((part, index) => part === parts[index])) return false;

    const recognized = new Set<Node>(parts.map(({node}) => node));
    let index = 0;
    for (const child of Array.from(banner.childNodes)) {
        banner.append(recognized.has(child) ? ordered[index++].node : child);
    }
    return true;
}

export const bannerHtmlPastePlugin = () =>
    new Plugin({
        props: {
            transformPastedHTML(html, view) {
                if (!html.includes(bannerClassName)) return html;
                const template = view.dom.ownerDocument.createElement('template');
                template.innerHTML = html;
                let changed = false;
                for (const banner of Array.from(
                    template.content.querySelectorAll(bannerSelector),
                )) {
                    if (orderBannerParts(banner)) changed = true;
                }
                return changed ? template.innerHTML : html;
            },
        },
    });
