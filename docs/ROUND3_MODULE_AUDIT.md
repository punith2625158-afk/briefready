# Round 3 module and large generated audit — 27 December 2026

> **Historical evidence, not the current release status.** This document preserves earlier measurements, candidate observations and pending gates at the original stated commits. For the current tested runtime, live verification, PDF and submission checklist, see [ROUND3_CURRENT.md](ROUND3_CURRENT.md).


This audit was performed after the official final-round opening. The original Round 2 baseline remains unchanged.

## Reproducible evidence

- Exact baseline reviewed: `cd3e1ff24a13b1a0cf76800f507026ff912b6e2c`; all four GitHub workflows succeeded. Public production independently returned 12/12 runtime/report files matching the source byte-for-byte, with nine security headers.
- `node million-audit.cjs cd3e1ff24a13b1a0cf76800f507026ff912b6e2c`: **1,000,000 / 1,000,000 generated checks passed**, 50 annotated base scenarios varied across whitespace, casing and headings, 290.456 seconds, no invariant failures. This calls the core classifier, not the full browser/graph/workflow. The core classifier has not changed in this repair. The variations are not a million independently authored requests or human trials.
- Baseline Node coverage run: 1,509/1,509 passing; the additional workflow probes nevertheless exposed four false/missed conflict behaviors.
- Candidate: `node --test --experimental-test-coverage *regressions.cjs tests.cjs benchmark.cjs generated-audit.cjs` recorded **1,519/1,519 passing** after all four fixes. Ten additional named tests include 72 budget variants and 12 storage-policy variants. Coverage below is from the final local Node run, not browser line coverage.

| Node-loaded module | Line % | Branch % |
|---|---:|---:|
| review.js | 99.83 | 98.28 |
| scope-intelligence.js | 99.19 | 93.81 |
| integrated-review.js | 88.98 | 81.31 |
| readiness.js | 99.55 | 94.82 |
| requirement-state.js | 98.84 | 89.29 |
| workflow.js | 100.00 | 89.78 |
| drafts.js | 97.44 | 94.82 |

The separate Chromium/WebKit browser suites cover app.js and HTML/CSS presentation. Four new production-compatible browser journey cases exercise the actual final brief at 360 and 1280 pixels; CI must pass before publishing. Browser code coverage, formal accessibility conformance, human usability and penetration testing are not claimed.

## Repairs reproduced and independently guarded

1. Explicit `cannot exceed`, `can not exceed` and `may not exceed` are finite budget ceilings, not exclusions. The same-currency bound reconciler compares minimum and maximum, preserves both quotes and flags infeasibility.
2. Compatible card-number prohibitions and transaction-history storage no longer leak an obsolete commerce-store conflict into the handoff. A conflict is removed only when every original span is covered by explicit storage classification. Actual same-object conflicts still block.
3. A tightly scoped `Analysts may view data but must not export CSV` preserves the explicit actor and export denial. Exclusive manager export remains valid, a contradictory same-role grant remains blocked, and unspecified view scope remains open.
4. An explicit website/app release prohibition until content approval is a launch gate, not a prohibition on building. Independent app scope stays active. Actual build exclusions are not overridden. An isolated legacy graph blocker is cleared only when all conflict evidence was reconciled and no explicit related edge, cycle or scoped block exists.

Limits: natural language is open-ended. Unrecognized variants, mixed scopes and inferred prerequisites need clarification; no claim of zero defects or general precision beyond executed fixtures.


## Follow-up quantity-scope repair — 27 Dec 2026

A separately reproduced fault in a mixed deliverable sentence assigned neither count when the request explicitly named a three-page website and a five-page brochure. The repair associates an adjacent quantity and noun phrase with its local deliverable, records the exact expanded source span and formats only the quantity in the editable brief. Unassigned follow-ups and complex compound bounds stay unresolved instead of guessing. Same-deliverable contradictory counts still block; conditional wording is not promoted.

- Qualified runtime: [c2df79b](https://github.com/punith2625158-afk/briefready/commit/c2df79b7c1477149204f31e466093185325f9676), merged via [PR 30](https://github.com/punith2625158-afk/briefready/pull/30).
- 1,525/1,525 Node regression entries passed; six new tests and five browser handoff cases, including the mixed website/app example. Semantic and domain diagnostics, disclosed replay and ranking experiment completed successfully. Both [push CI](https://github.com/punith2625158-afk/briefready/actions/runs/52073939159) and [PR CI](https://github.com/punith2625158-afk/briefready/actions/runs/52073951923) passed, including browser tests.
- Fresh generated audit: **1,000,000/1,000,000** passes, 50 base scenarios, zero invariant failures, 371.993 seconds. Local command `node million-audit.cjs 'page-scope final candidate on ffc6456'`; tested `dist/review.js` Git blob d86021e14bc5c3cf148e7b40482031e6be7715fd, byte-identical to qualified runtime c2df79b. The original command label refers to the base and working candidate. This is a repeated generated classifier corpus, not one million unique briefs, browser actions or human assessments. It is not additive evidence of accuracy.

## Independent judge replay — 27 Dec 2026, afternoon

A fresh, anonymous browser reviewer exercised a dental booking request, SMS
clarification preview/apply, editing, Copy all (clipboard independently read),
empty input, refresh and a separate brochure request. It detected a release-only
approval being incorrectly treated as a development blocker. Independent
semantic replay also uncovered an incompatible "up to" budget bound and a bare
passive field prohibition not recognized as negative evidence.

The candidate fixes exact clause-level release scope, separates associated
requirements from actually blocked requirements in readiness, compares explicit
upper/lower budget limits in common currencies, and recognizes unconditional
unscoped passive field exclusions. Actor-scoped/conditional passive clauses
remain unresolved rather than asserting global prohibitions. No general
natural-language comprehension or human usability study is claimed.

Six new regression entries; two of the launch checks verify explicit
build remains actionable and the release remains blocked. Full candidate
suite: 1,531/1,531 Node entries passed. Three new end-to-end cases are
included in the existing Chromium/WebKit convergence test. The version-pinned
PDF remains unchanged; this audit records subsequent engineering work.

A separate visual review of the prior production release at 1363×936 showed
three narrow action cards within a 585px review workspace. A 390px landing
screenshot otherwise showed responsive stacking; the native restore-file control
was only 21px high. The follow-up CSS candidate gives confirmed scope a full
row and two equal next-action cards on desktop, preserves the mobile stack,
and enlarges the restore input and button to 44px. Browser acceptance checks
assert the actual bounding boxes and layout, not a screenshot-only claim.

The semantic repair passed the completed [push suite](https://github.com/punith2625158-afk/briefready/actions/runs/52099208145)
and [PR suite](https://github.com/punith2625158-afk/briefready/actions/runs/52099213631),
including eight convergence cases at 360 and 1280 pixels in Chromium and WebKit.
[PR 31](https://github.com/punith2625158-afk/briefready/pull/31) merged to
`5a1b3b99413d95cb0a16b41454802e4c2a34ed45`; production READY at the
original alias. Earlier failing browser assertions were corrected to test
the actual release-only readiness semantics and exact source provenance.
