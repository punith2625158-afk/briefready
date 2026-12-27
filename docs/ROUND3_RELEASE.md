# BriefReady Round 3 — release evidence

> **Historical evidence, not the current release status.** This document preserves earlier measurements, candidate observations and pending gates at the original stated commits. For the current tested runtime, live verification, PDF and submission checklist, see [ROUND3_CURRENT.md](ROUND3_CURRENT.md).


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

### Final runtime qualification

[Runtime 2315345](https://github.com/punith2625158-afk/briefready/commit/23153452afb5714fffb52cab2dc0382a95da3faa) passed [logic and browser checks](https://github.com/punith2625158-afk/briefready/actions/runs/52053491410) and [security regressions](https://github.com/punith2625158-afk/briefready/actions/runs/52053491419) on push. The report and release notes are packaged separately.

| Evidence | Observation |
|---|---|
| Node | 1,506 passing including the 1,342 baseline entries and 43 revision-integrity checks |
| Expansion | 10,000 passes over 9,400 distinct generated inputs |
| Disclosed regressions | 28/28 predicates and 266/266 exact references. The previously mismatched Budget topic now stays stable. |
| Private workbook | All 30 known outcomes passed including 11 former errors and 4 partials. Verified 119 references. |
| Additional diagnostics | 16 semantic briefs, 8 domain cases and 48 scenario, 30 scope and 12 novel cases passed |
| Browser | Three workflows each on Chromium and WebKit at 360 and 1280px. Additional keyboard, rotation and clipboard checks. |
| Final report SHA-256 | `5a7f1a2609948a590d7b0c00720a85a83a2445fac5083cf53631ed3d1c54770b` |

Run `node qa/round3-performance.cjs /path/to/round2` and `python qa/round3-browser-performance.py /path/to/round2` with a separate checkout of a7a5635. Both replay the same 90 development inputs. Median and p95 in milliseconds follow.

| Layer | Round 2 | Round 3 | Samples per version |
|---|---:|---:|---:|
| Local Node 24 engine | 0.174 / 0.524 | 0.350 / 1.114 | 900 |
| CI Chromium generation and DOM update | 1.8 / 2.3 | 2.3 / 2.8 | 270 |

The extra checks cost time. Measurements exclude network and paint. The filter test verifies zero additional extraction calls. See `revision-integrity-regressions.cjs` and `qa/round3_browser.py` for scoped suppliers, task holds, two further page names after a revision, stale answers, save/restore intent and manual edit invalidation.

The disclosed semantic replay (`node qa/round3-disclosed-replay.cjs`) evaluates two banks (12 and 16 cases). Earlier they were independently evaluated at 3/12 and 8/16 respectively on frozen Round 2; after diagnostic disclosure they became development regressions, **not a fresh holdout**. A prior independent candidate scored 11/16 on the second bank before further fixes. Exact spans establish evidence traceability, not general language accuracy.

The original nine mandatory interactions remain release gates: paste, generate, separate confirmed/unclear, missing decisions, exact evidence, checklist, questions, edit, copy. The launch demo shows exact source quotes, affected task hold, reviewed change, updated readiness, preserved original, and unresolved approval when required. Readiness is five transparent checks per deliverable; project-wide blockers are a separate count, not an additive score.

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

## Live audit correction — 27 Dec 2026

The public interactive appointment example exposed a specific question-eligibility defect: choosing the reminder-channel question and accepting “Send SMS reminders.” left that same question open. Direct channel-before-reminder wording was not recognized by the missing-channel check; the same inconsistency let “Send email reminders. Never send email.” leave reminders active. Both forms now share channel recognition with the prohibition check. An optional, contradictory or excluded response remains unresolved or held. The workflow regression covers five explicit allowed response variants, evidence from the separate reply, removal of the answered question and restoration on undo; it also tests three prohibited email formulations and ambiguous alternatives. The new browser regression exercises the actual interactive example on both browser engines and viewport sizes.

Local qualification at 27 Dec 2026: 1,509/1,509 Node entries passed (including three new tests); 10,000/10,000 expansion runs, 16/16 semantic, 8/8 domain and 28/28 disclosed cases passed. Frozen ordering results were unchanged (47 vs 48 covered decisions, 63 vs 68 effort units, 46 vs 47 turns). The PDF remains the measured report for the earlier qualified release; this addendum is the follow-up evidence and does not change the three promises or claim a new accuracy rate.
