import type {Page} from '@playwright/test';

import {expect} from 'playwright/core';
import {test} from 'playwright/core/extensions/banner';

import {BannerStories} from './Banner.helpers';

test('should add at most one long task when scrolling ten banners @markup', async ({
    page,
    mount,
    editor,
    banner,
}) => {
    test.skip(!process.env.BANNER_PERF, 'Run the benchmark alone in Docker.');
    test.setTimeout(240_000);
    await page.setViewportSize({width: 1280, height: 800});
    const session = await page.context().newCDPSession(page);
    await session.send('Emulation.setCPUThrottlingRate', {rate: 4});

    const urls = Array.from({length: 10}, (_, i) => `/assets/background-${i}.jpg`);
    const jpeg = await page.evaluate(() => {
        const canvas = document.createElement('canvas');
        canvas.width = 1920;
        canvas.height = 1080;
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('Canvas is unavailable');
        const gradient = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
        gradient.addColorStop(0, 'lightblue');
        gradient.addColorStop(1, 'seagreen');
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        return canvas.toDataURL('image/jpeg').split(',')[1];
    });
    const body = Buffer.from(jpeg, 'base64');
    await page.route('**/assets/background-*.jpg', (route) =>
        route.fulfill({contentType: 'image/jpeg', body}),
    );
    const banners = urls.map((url) => `:::banner{bg-image="${url}" height="l"}\n:::`).join('\n\n');
    const control = urls.map((url) => `![](${url})`).join('\n\n');
    const results = {banners: [] as number[], control: [] as number[]};
    for (let run = 0; run <= 5; run++) {
        for (const kind of ['banners', 'control'] as const) {
            await page.emulateMedia({colorScheme: 'light'});
            const initial = kind === 'banners' ? banners : control;
            const component = await mount(
                <BannerStories.Banner width={900} mode="markup" initial={initial} />,
            );
            await editor.switchPreview('visible');
            const blocks =
                kind === 'banners'
                    ? banner.previewBlocks
                    : editor.locators.previewContent.locator('img');
            await expect(blocks).toHaveCount(10);
            await blocks.evaluateAll(async (elements) => {
                await Promise.all(
                    elements.map(async (el) => {
                        const image = new Image();
                        image.src =
                            el.getAttribute('data-bg-image') ?? el.getAttribute('src') ?? '';
                        await image.decode();
                        if (image.naturalWidth !== 1920 || image.naturalHeight !== 1080)
                            throw new Error('Unexpected image size');
                    }),
                );
                await document.fonts.ready;
            });
            const count = await measure(page);
            if (run) results[kind].push(count);
            await component.unmount();
        }
    }
    console.info(JSON.stringify(results));
    const median = (values: number[]) => [...values].sort((a, b) => a - b)[2];
    expect(median(results.banners)).toBeLessThanOrEqual(median(results.control) + 1);
});

async function measure(page: Page) {
    const scrolling = page.evaluate(async () => {
        if (!PerformanceObserver.supportedEntryTypes.includes('longtask'))
            throw new Error('Long tasks are unavailable');
        const distance = document.documentElement.scrollHeight - innerHeight;
        if (distance <= 0) throw new Error('The preview must scroll');
        window.scrollTo(0, 0);
        let count = 0;
        const record = (entries: PerformanceEntry[]) => {
            count += entries.filter((entry) => entry.duration > 50).length;
        };
        const observer = new PerformanceObserver((list) => record(list.getEntries()));
        observer.observe({type: 'longtask'});
        const start = performance.now();
        await new Promise<void>((resolve) => {
            const scroll = () => {
                const progress = Math.min((performance.now() - start) / 10_000, 1);
                window.scrollTo(0, progress * distance);
                if (progress < 1) requestAnimationFrame(scroll);
                else resolve();
            };
            requestAnimationFrame(scroll);
        });
        record(observer.takeRecords());
        observer.disconnect();
        if (Math.abs(scrollY - distance) > 1) throw new Error('Incomplete scroll');
        return count;
    });
    for (const colorScheme of ['dark', 'light', 'dark', 'light', 'dark'] as const) {
        await page.waitForTimeout(1600);
        await page.emulateMedia({colorScheme});
        await expect(page.locator('body')).toHaveClass(new RegExp(`g-root_theme_${colorScheme}`));
    }
    return scrolling;
}
