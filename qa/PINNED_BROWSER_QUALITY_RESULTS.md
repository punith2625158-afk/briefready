# Pinned browser accessibility and performance pilot results

Tested exact release [`6052725f9f5cb87e9d84eb2dfdb0eb67f398b82f`](https://github.com/punith2625158-afk/briefready/commit/6052725f9f5cb87e9d84eb2dfdb0eb67f398b82f). No runtime/main/deployment modification or production requests. Evidence: [axe run 52111660804](https://github.com/punith2625158-afk/briefready/actions/runs/52111660804), [performance-only rerun 52112005777](https://github.com/punith2625158-afk/briefready/actions/runs/52112005777), and [parsed raw results](./PINNED_BROWSER_QUALITY_RESULTS.json).

M15 and M17 remain **PARTIAL**: this is an automated lab diagnostic, not certification or field performance.

## M15 — accessibility audit

Actual axe-core **4.10.3**, Chromium **151.0.7922.34**, Playwright **1.62.0**. Completed 12/12 real UI-state scans (six each at 360px and 1280px) using WCAG 2.0/2.1 A/AA and 2.2 AA tagged rules:

- **0 automatically detected violations**, 0 violation-node instances.
- **7 incomplete color-contrast rule instances affecting 9 node instances** requiring human review. They are not confirmed contrast defects or passes.
- All 12 states had named request textbox and no horizontal document overflow. All four edited/restored states had named Copy and nearby Save controls. At both widths, downloaded JSON restored the exact edited Checklist; no recorded page errors.

| Viewport | State | Incomplete node target(s) | Axe reason |
|---|---|---|---|
| 360 | Reply preview | #reply-text | Partially obscured; background indeterminate |
| 360 | Edited Checklist | #reply-text, #out | Partially obscured; background indeterminate |
| 360 | Restored Checklist | #out | Partially obscured; background indeterminate |
| 1280 | Generated | .dependency-arrow | Non-text content only |
| 1280 | Reply preview | #reply-text | Partially obscured; background indeterminate |
| 1280 | Edited Checklist | #reply-text, #out | Partially obscured; background indeterminate |
| 1280 | Restored Checklist | #out | Partially obscured; background indeterminate |

No manual contrast measurement of these exact states, physical-device or assistive-technology testing was done in this pilot. A zero automated violation result is not equivalent to WCAG compliance.

## M17 — controlled local browser timing

The first timing harness failed because Playwright wait-for-function used a string evaluation blocked by the app's intentional CSP. This was a measurement-harness error, not a runtime failure. The approved bounded performance-only rerun used direct test-side evaluation/polling without changing or bypassing app CSP. Its exact release is unchanged.

Both runs used the same pinned Chromium/Playwright versions, Python 3.12.16, Ubuntu Azure runner class with 4 reported CPUs, loopback static server and no network throttling. Rerun produced **24/24 navigation and trusted-click timing samples**, six per viewport/context mode. All six fresh navigations per width report navigation type `navigate`; all reloads report `reload`. Each cell reports **min / median / nearest-rank p95 / max** in milliseconds. With n=6, nearest-rank p95 is the maximum, not a reliable population-tail estimate.

| Width | Context | Navigation response end | DOMContentLoaded end | Load event end | FCP | Review click to second animation frame |
|---|---|---:|---:|---:|---:|---:|
| 360px | Fresh context | 2.3 / 2.75 / 13.8 / 13.8 | 75.9 / 78.65 / 118.1 / 118.1 | 75.9 / 78.85 / 118.4 / 118.4 | 56 / 56 / 108 / 108 | 49.8 / 50.6 / 52.3 / 52.3 |
| 360px | Same-context reload | 2.9 / 3.15 / 3.8 / 3.8 | 16.5 / 17.05 / 18.1 / 18.1 | 19.6 / 20.1 / 21.2 / 21.2 | 32 / 32 / 32 / 32 | 28.1 / 28.7 / 31.7 / 31.7 |
| 1280px | Fresh context | 2.4 / 2.9 / 4.3 / 4.3 | 82.6 / 86.65 / 244.8 / 244.8 | 82.6 / 86.7 / 245.3 / 245.3 | 68 / 76 / 100 / 100 | 50.1 / 50.4 / 51.3 / 51.3 |
| 1280px | Same-context reload | 2.1 / 3.05 / 3.5 / 3.5 | 16.4 / 18.05 / 43.6 / 43.6 | 20.1 / 21.35 / 47.5 / 47.5 | 36 / 40 / 208 / 208 | 27.2 / 27.95 / 28.5 / 28.5 |

First paint matched FCP for these samples; the raw JSON includes both and all individual measurements. The 1280px reload FCP group includes a 208ms outlier. This small lab sample is not a universal SLA. Fresh context is not a full browser/system cold boot; same-context reload is not a guaranteed warm-cache hit. Navigation measures local loopback, not public Internet/CDN delivery. Click-to-second-frame is a bounded browser interaction/render proxy, not INP, and this audit does not measure LCP, TBT, end-user network, physical devices or field performance.

## Reproduction and sources

See [pilot instructions](./PINNED_BROWSER_QUALITY.md), [script](./pinned-browser-quality.py), official [axe-core 4.10.3 API](https://github.com/dequelabs/axe-core/blob/v4.10.3/doc/API.md), [Playwright accessibility limits](https://playwright.dev/docs/accessibility-testing) and [MDN Navigation and Resource Timing](https://developer.mozilla.org/en-US/docs/Web/Performance/Guides/Navigation_and_resource_timings). No new product dependency or deployment was introduced.
