# Round 3 module and large generated audit — 27 December 2026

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
