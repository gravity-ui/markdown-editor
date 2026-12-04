import {type BannerSession, createBannerSession} from '../../commands';

// Kept per banner element, so a part or a button turned off and on again stays unchanged.
const sessions = new WeakMap<HTMLElement, BannerSession>();

export function bannerSessionOf(block: HTMLElement | null): BannerSession {
    if (!block) return createBannerSession();
    const session = sessions.get(block) ?? createBannerSession();
    sessions.set(block, session);
    return session;
}
