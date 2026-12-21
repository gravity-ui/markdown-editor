# Banner scrolling performance

Run the benchmark on its own from the repository root after installing dependencies.

```sh
pnpm --filter @markdown-editor/markup-url build
BANNER_PERF=1 pnpm --dir demo run playwright:docker BannerPerformance --workers=1
```

The demo preview loads a generated 1920 × 1080 JPEG at ten URLs. One page uses the images as banner backgrounds. The control page uses the same URLs in Markdown images.

Chromium runs at 1280 × 800 with 4× CPU throttling. After one warm-up per page, five pairs of runs alternate between the pages. Each run scrolls from top to bottom in ten seconds and switches themes five times. The test counts tasks over 50 ms with PerformanceObserver. The banner median may exceed the control median by at most one task.

## Results on 2026-12-21

Playwright 1.62.1, Jammy Docker image, Linux x86-64.

| Page    | Run 1 | Run 2 | Run 3 | Run 4 | Run 5 | Median |
| ------- | ----: | ----: | ----: | ----: | ----: | -----: |
| Banners |     0 |     0 |     0 |     0 |     0 |      0 |
| Images  |     0 |     0 |     0 |     0 |     0 |      0 |
