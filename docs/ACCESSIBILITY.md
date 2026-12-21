# Accessibility and responsive UI release record

Date: 22 December 2026 | Team Lion | CodeUnited India Round 2

Application candidate: [8d1dde8](https://github.com/punith2625158-afk/briefready/commit/8d1dde8d5b6d732109689f3a6b80e3e197e50d3f).

## Changes and rationale

| Source-level issue | Change in dist/app.css | Relevant WCAG 2.2 criterion |
|---|---|---|
| Mobile navigation requires horizontal scrolling | Two-column wrapping navigation at widths up to 810px | 1.4.10 Reflow |
| Focus outlines can be clipped by panel overflow | Visible panel overflow and stronger focus-within outline | 2.4.7 Focus Visible, 2.4.11 Focus Not Obscured |
| Some controls have small touch targets | 44px minimum height for enabled controls and key actions | 2.5.8 Target Size (Minimum); 44px is a design target, not proof of conformance |
| Selected state relies heavily on color | Underline and stronger font weight for selected navigation and filters | 1.4.1 Use of Color |
| Muted text and control borders may be difficult to distinguish | Darker text and border colors | 1.4.3 Contrast (Minimum), 1.4.11 Non-text Contrast |
| Narrow layouts can crowd results and evidence | Single-column cards, wrapping controls, flexible grid sizing | 1.4.10 Reflow |

The change is CSS-only. The analysis engine, source evidence model, security policies and export logic are unchanged. These are source-level improvements, not a claim of WCAG conformance.

## Observed CI results for the candidate

- [Core application checks](https://github.com/punith2625158-afk/briefready/actions/runs/50907509438): passed.
- [Security regressions](https://github.com/punith2625158-afk/briefready/actions/runs/50907509426): passed.
- [Production browser smoke](https://github.com/punith2625158-afk/briefready/actions/runs/50907509401): passed against the existing live deployment, not proof that the candidate is deployed.
- [Deployment verification](https://github.com/punith2625158-afk/briefready/actions/runs/50907509392): failed because app.css differs from the live asset. The other five application assets matched.

## Release gate and manual verification

Publish the candidate to the existing hosting URL, verify all six assets and security headers, and rerun production smoke. Test at 320, 360, 768 and 1280 CSS pixels, 200% text enlargement, keyboard-only operation, forced colors, and with a screen reader. Verify focus visibility, navigation order, dialogs, status announcements, touch target dimensions and computed contrast. Run an automated accessibility scanner and record findings, including any unresolved violations. Do not claim a Lighthouse score or WCAG compliance without measurements.

## Rollback

If candidate validation fails, restore the previous known-good hosting version and revert the CSS commit through normal Git review. Preserve the existing URL and security policies. Do not weaken the asset verification gate.

## Status

Source changes committed; core and security CI passed. Publishing, candidate-specific live testing and independent accessibility validation remain outstanding.


## Alternative production deployment — 22 December 2026

Vercel production URL: https://briefready-team-lion.vercel.app/ . Deployment `dpl_6XHMBxqHsJLVD8oZpca7NqxfVGE3` reported READY. All six application routes returned HTTP 200 through the authenticated Vercel fetch connector, and their complete decoded text matched GitHub commit `d31a3e5053686f0b2ce49b96f0d9d6d7ae62b92d` exactly. This includes the revised stylesheet. The original Sites URL remains unchanged and its earlier mismatch is unresolved. Anonymous access, live security headers, interactive browser accessibility and automatic Git deployment remain unverified; the Git integration was rejected because a GitHub login connection is missing. This is a manually transferred release snapshot, not automatic synchronization.
