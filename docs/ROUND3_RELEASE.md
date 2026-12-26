# BriefReady Round 3 — release evidence

**Team Lion · Purushothaman R · CodeUnited India 2026**

## Eligibility and baseline

Official Round 3 window: 26 Dec 2026 23:59 IST to 29 Dec 2026 23:59 IST. Final qualification target: 29 Dec 17:59 IST. Round 2 source baseline: `a7a5635b97667241a7d7b61729dac663275d42bd` (preflight tree `c6c80978443b3536c0178284947bd31780c5a728`). The six original runtime assets matched the Vercel primary before opening. A separate pre-opening experimental branch `round3-engineering` was preserved and not merged or counted as judged work. Both recorded converging lineages started from the frozen Round 2 commit after opening; the earlier experimental branch remains excluded. Main’s reviewed workflow and ordering study were preserved, and the separate final-window scope/readiness work was integrated onto main through a review branch. The actual Git commit times establish the release chronology; no timestamps were changed.

The saved Round 2 report dated 20 Dec, p3 (native Library copy; filing receipt not independently checked here), names (1) cross-clause conflicts, (2) client reply history, and (3) adaptive question ordering. The repository's 22 Dec Round 2 report p4 additionally calls for launch-vs-required-copy holds and readiness per deliverable. Both records are incorporated into these three improvements. There was no change of product direction. The original Round 1 hybrid model had already been replaced by local deterministic rules in Round 2; that privacy-first stack remains.

## Promise-to-test map

| Promise | Implemented behavior | Reproducible evidence |
|---|---|---|
| Cross-clause conflict review | Exact paired source evidence, named project/count scopes, bounds, date milestones, explicit role/format grants and restrictions, dependency propagation. New work is not implied by a prerequisite. Affected website release blocks when required copy is late. | `round3-conflict-regressions.cjs`, `launch-approval-regressions.cjs`, `audit-browser.py` |
| Client reply history | Source-local UTF-16 offsets and immutable original; preview before/after facts and checklist; explicit append, page-count or clause replacement; accepted/rejected/undone history; duplicates and stale preview refusal; validated editable JSON import/export. | `round3-workflow-regressions.cjs`, `qa/round3_browser.py` |
| Adaptive question ordering + readiness | Critical conflicts/approvals first; marginal open decisions covered / estimated effort; explicit prerequisites and risk/impact tie-breaks; answered decisions leave pool, stale decisions reopen, undo restores prior scope; owner/acceptance evidence per named task and missing flags. | `round3-workflow-regressions.cjs`, `qa/round3-ordering.cjs`, `qa/round3-heldout.json`, browser journey |

The private Round 2 audit contained 30 diagnoses. Exact reported regressions were re-executed: page-count conflict and separate site/app/brochure; compatible negative maximum; launch-date variants; full export permission clauses, separate roles and formats; optional, existing, explicit and excluded login prerequisites; approvals and phased exclusions. The retest uses the documented synthetic requests, not independent user feedback. The audit workbook is kept private. The corresponding synthetic reproductions are covered by targeted regression tests.

## Reliability and test interpretation

The test command includes all `*regressions.cjs`, including `scope-regressions.cjs` that older CI omitted. The earlier main candidate at ad41b586 passed 1,364 of 1,364 entries. The convergence runtime 76db941 passed 1,463 of 1,463 entries, including original, domain scope/readiness, and five independently authored canonical workflow acceptance tests. The old and new totals are not additive. New Round 3 checks cover conflict pairs and scope, exact provenance, readiness, preview, commit/reject/undo/replay, duplicate and invalid inputs, ranking and same-state value change. Existing assertions for conflicting page counts, unresolved prerequisites and launch before required copy were intentionally updated to require a held affected task rather than an active one. Quote, exclusion and independent-task checks remain.

The 10,000 generated expansion runs are a separate regression corpus (9,400 distinct inputs), not an accuracy estimate. Semantic-review and cross-domain diagnostics remain separate from the new held-out ordering study.

### Held-out ordering evaluation

The 12 synthetic examples and their response oracles were committed in-window in a fixture commit timestamped before the ranking commit, as `6a4fff8b470e99f6e7066af5bea7c593f4f028b9`. They are disjoint from the known private audit cases and are authored, not user research. They model an answer settling one or more open decisions for declared effort units. Fixed and adaptive methods share the same eligible pool, five-turn budget and six-unit effort budget per case. Both account for downstream eligibility. The fixed method uses the engine's original fixed priority order. After each oracle answer both remove covered decisions; adaptive reranks the remaining pool. Unmapped decisions use an explicit singleton one-unit fallback and are counted. The simulation isolates ordering, not NLP parsing of natural answers.

| Measure | Fixed | Adaptive |
|---|---:|---:|
| Covered / initial decisions | 47 / 53 | 48 / 53 |
| Effort units spent | 63 | 68 |
| Turns | 46 | 47 |
| Unresolved decisions | 6 | 5 |
| Unmapped answer choices | 1 | 1 |

Coverage wins/ties/losses: 1/11/0. Adaptive coverage improved by one decision but spent five additional estimated effort units and one additional turn. This does **not** establish greater efficiency or human satisfaction. The original order traces are in `qa/round3-ordering-results.json`; the convergence rerun reproduced the same measured outcomes in `qa/round3-convergence-ordering-results.json`. No tuning against the held-out results was performed; correction of approval priority was driven by the existing browser regression and rerun on the frozen scenarios.

### Performance

`qa/round3-performance.cjs` compares the same 90 development requests against a separate baseline checkout, with warmup and 900 observations per version. Run `node qa/round3-performance.cjs /path/to/round2-checkout`. The measured local engine p50/p95 was 0.178 / 0.889 ms for Round 2 and 0.223 / 0.843 ms for Round 3 (Node 24, AMD EPYC). Round 3 performs additional readiness, ledger and ranking calculations; this is not UI or network latency. `qa/round3-browser-performance.py` runs the same set through Chromium, measuring synchronous generation plus DOM update. UI reuses the lifecycle projection per generation rather than repeating extraction on filter changes. Candidate commit 0a27431a5b61c22c3b2d76a2a12987cf94be3bd9 passed GitHub Actions runs [51992540798](https://github.com/punith2625158-afk/briefready/actions/runs/51992540798) and [51992540768](https://github.com/punith2625158-afk/briefready/actions/runs/51992540768). Browser p50/p95: Round 2 **2.4 / 3.4 ms**, Round 3 **2.7 / 3.6 ms**, 270 observations each, excluding network and paint. Both browser suites passed (Chrome and WebKit at 360/1280px, original mobile touch and desktop suite). These are candidate-run results; the final PDF and save guard were packaged after that run and the final release is qualified separately.

## Convergence evidence and release verification

Tested runtime [76db941a2067cd9024db34df65541d5af3a704d5](https://github.com/punith2625158-afk/briefready/commit/76db941a2067cd9024db34df65541d5af3a704d5). Packaging and deployment checks are separate. **Runtime qualification passed.** [Logic and browser CI](https://github.com/punith2625158-afk/briefready/actions/runs/51997730409) and [security CI](https://github.com/punith2625158-afk/briefready/actions/runs/51997730434) succeeded on the tested runtime. Packaging, alias and deployed-file checks are tracked separately.

| Gate | Measured convergence result |
|---|---|
| Full local regression suite | 1,463/1,463 passing; original tests preserved and new cases added |
| Generated expansion | 10,000/10,000, 9,400 distinct inputs; not independent client projects |
| Disclosed semantic replay | 27/28 fixed predicates, 266/266 exact source references; all 28 intended behaviors independently inspected. H12 fixed predicate expects literal Budget identifier; actual contradictory ₹40k/₹35k constraint remains a priority-11 blocker with both exact quotations. |
| Adaptive ordering | 47/53 fixed vs 48/53 adaptive decision coverage, 63 vs 68 estimated effort, 46 vs 47 turns; one win, 11 ties, 0 losses |
| Workflow acceptance | 5/5 independent canonical checks, including reviewed/rejected/undone ledger, malformed/duplicate or stale data, adaptive critical-first ordering, unrecognized response stays unresolved, 3→5 & Jan4→Jan10 source preservation and testable acceptance |
| Existing editable schema | Prior v1 fixture with accepted/rejected/undone history restored and round-tripped |
| Browser qualification | Original 360px/desktop, mobile touch/rotation, denied clipboard; four Chromium/WebKit 360/1280 contexts each for the reviewed-reply and release-blocker journeys (8 context executions across two scripts) |
| Final packaged product PDF | Six-page A4 report, visually checked; SHA-256 `1cbdb3ca5c1d545bb539cf1f6478d3a26f47a40c7161dcdee9330f5f0798befd` |
| Deployment integrity | Verify final packaged commit, Vercel alias, all runtime assets and both PDFs separately |

The disclosed semantic replay (`node qa/round3-disclosed-replay.cjs`) evaluates two banks (12 and 16 cases). Earlier they were independently evaluated at 3/12 and 8/16 respectively on frozen Round 2; after diagnostic disclosure they became development regressions, **not a fresh holdout**. A prior independent candidate scored 11/16 on the second bank before further fixes. Exact spans establish evidence traceability, not general language accuracy.

The original nine mandatory interactions remain release gates: paste, generate, separate confirmed/unclear, missing decisions, exact evidence, checklist, questions, edit, copy. The launch demo shows exact source quotes, affected task hold, reviewed change, updated readiness, preserved original, and unresolved approval when required. Readiness is five transparent checks per deliverable; project-wide blockers are a separate count, not an additive score.

Earlier main public release ad41b586 passed four independent workflow checks: [logic/browser](https://github.com/punith2625158-afk/briefready/actions/runs/51993383007), [security](https://github.com/punith2625158-afk/briefready/actions/runs/51993383011), [integrity](https://github.com/punith2625158-afk/briefready/actions/runs/51993382988), [production browser](https://github.com/punith2625158-afk/briefready/actions/runs/51993383050). These are historical, not proof of the converged deployment.

### Final runtime performance and defensive review

The exact qualified runtime CI measured Chromium synchronous UI generation plus DOM update on 90 identical development requests, three repetitions each: Round 2 p50/p95 1.7/2.2 ms; convergence 2.2/2.8 ms (270 observations per version, excluding network, paint and user input). Additional analysis costs some time; no speed-up claim is made.

A separate defensive reviewer reproduced two defects before release: a scoped export could ignore manual Hold, and a 4,024-character dense permission request could save oversized generated drafts that the importer rejected. The final runtime corrects both; the later public-browser review also identified a legacy acceptance label incorrectly attaching a website-only criterion to Launch. It was aligned with the scoped readiness assessment and regression-tested on the export and browser UI. Targeted regressions cover Hold/Resume, normal sparse cases, over-limit generation/preview and preserving the existing review. The reviewer ran 32 existing security regressions and seven focused synthetic security checks; this is not a third-party penetration test or an exhaustive vulnerability guarantee.

## Privacy and threat model

No external inference, tracking, paid APIs, accounts or client-text requests. CSP uses `connect-src 'none'`. Explicit saves may contain the unredacted original and all reply text, including rejected/undone messages. No automatic new browser storage. Generated drafts are bounded at 262,144 UTF-16 code units per section; overly dense generation or preview is refused without applying changes. Import limits guard sizes, validate ledger revisions and exact replacement evidence, and replay operations through the same engine. Untrusted text is inserted as text, never executable HTML. Redaction is best-effort. The app cannot authenticate a client's identity or prove that a purported reply was sent by them.

## Known limitations and roadmap

- **Current:** English rules, explicit scopes and supported date/quantity formats. Ambiguous or unsupported phrases require review. An explicit reviewer-selected reply may be recorded without semantic recognition; the unresolved question remains open. Complex natural-language revisions require selecting a clause. Approval and dependencies are product planning, not legal authorization. Missing owner/acceptance is flagged, not guessed. No independent user study, WCAG conformance certification or penetration test. Frozen synthetic ordering results are modest and do not demonstrate improved effort efficiency.
- **Next 30 days:** independently recruit target freelancers for blinded usability and real-world request annotation; publish inter-rater agreement and false-hold/false-commit rates; improve unsupported phrasing only with separate development data.
- **Next 60 days:** improve phrase-level scoping and multi-object requirements, enrich local Spanish/Tamil support only with native-language annotation; integrate accessibility review and larger real-world performance measurements.
- **Next 90 days:** evaluate opt-in encrypted persistent sharing and multi-reviewer audit trails, with consent and a separate threat model. Retain offline/local mode.

## Participant role and contribution — proposed for leader review

Role: Solo product owner and engineering lead, responsible for requirements, scope decisions, release acceptance and submission.

Contribution: Defined the requirement-review product and Round 3 acceptance criteria; directed AI-assisted implementation, regression validation, deployment and documentation. ChatGPT/Codex performed substantial code generation, test execution, release engineering and report drafting. The leader should verify and edit the certificate text in their own words before submission.
