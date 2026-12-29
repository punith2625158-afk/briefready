# Accessibility and practical scope audit

29 December 2026. Baseline: `e24e75a1e3c5defd76562fa5618a6cda366d2415`.

## Realistic scope regressions

The latest changes add 19 deterministic cases (17 reproduced failures, two additional passing controls). They cover coordinated optional and deferred features, informal exclusions, public visitor authentication versus admin login, customer-data storage rather than storefront creation, overlapping storage prohibitions and retention deadlines, and the boundary between collection and persistence. A question about storage must never authorize storage.

The local focused regression command passed 1,232 entries. The existing fast-check property script passed all 3,000 generated checks, the external public input corpus passed 515 input round trips and 515 reply lifecycles, and the existing twelve domain and ten scripted decision cases passed. These test groups overlap in purpose and do not measure general natural-language accuracy.

## Accessible workflow

Using axe-core 4.10.3 and local Chromium 143, the browser audit inspected ten states each at 320, 360 and 1,280 CSS pixels: landing, empty input validation, help, findings, expanded findings, brief, checklist, questions, client handoff and reply preview. No automatically detected violations or horizontal overflow were reported. Twenty color-contrast rule instances were incomplete because axe could not determine colors for partially obscured or overlapping elements. This is a limitation of the automated scan.

The observed-result field was about 21 pixels high before the change. The footer links were 20–22 pixels high. The new controls and links have 44-pixel minimum heights; the observation fields use visible focus styling and programmatically associated validation feedback. The audit checks focus restoration from dialogs, field ordering and invalid input recovery, arrow-key navigation, the minimum target heights and a 200% root-font-size simulation. Computed observation-field contrast was approximately 14.57:1 for text, 3.18:1 for its border against the field fill, and 7.59:1 for the focus outline against that fill.

Reproduce from a disposable checkout with the pinned test-only dependency:

```sh
npm install --no-save --ignore-scripts --no-audit --no-fund axe-core@4.10.3
python -m pip install -r requirements-test.txt
python -m playwright install --with-deps chromium
python qa/accessibility-browser.py
```

The audit injects axe only into the test context. Deployment CSP and the browser-local privacy architecture remain unchanged. This is an automated accessibility audit plus scripted interaction and computed-style checks, not independent human usability testing, assistive technology testing, or WCAG conformance certification.
