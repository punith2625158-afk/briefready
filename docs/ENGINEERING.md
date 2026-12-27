# BriefReady engineering reference

> **Historical snapshot.** This file records earlier Round 2 or intermediate Round 3 material. Product URLs, feature status, scores and test counts below describe the stated historical context. For the current judge walkthrough, release evidence and submission checklist, use the [README](../README.md) and [ROUND3_CURRENT.md](ROUND3_CURRENT.md).


**Team Lion · CodeUnited India Round 2 · 22 December 2026**

[Live application](https://briefready-team-lion.fitpeacock64.chatgpt.site/) · [Tested application source](https://github.com/punith2625158-afk/briefready/tree/b714c0a487ca85d2cbc393ff3da5b4d3633d872e) · [Judge guide](JUDGE_GUIDE.md) · [Submission report](BriefReady_Round2.pdf)

## 1. System scope and design decisions

BriefReady transforms an English client message into an editable, evidence-linked scope review. Its primary safety goal is to prevent a detected exclusion, unresolved dependency or manual draft edit from becoming an active deliverable without review.

| Decision | Rationale | Trade-off |
|---|---|---|
| Browser-local deterministic analyzer | Private input, reproducibility, no inference service or runtime credentials | Limited language and implicit intent coverage |
| Shared finding model | Brief, checklist and questions derive from the same analysis | Categories and rule priorities must be maintained together |
| Exact UTF-16 source spans | Evidence remains traceable to the original message | A correct span does not prove the interpretation is correct |
| Read-only requirement-state projection | Makes blocked scope and exclusions visible | Client replies and verified approval are future work |
| Static assets served through a Worker | Simple deployment and explicit response security policies | Releasing code requires synchronizing the hosting checkout |

## 2. Architecture and trust boundary

```mermaid
flowchart TD
  H[Public Worker] --> A[Browser assets]
  U[Client request] --> R[Review engine]
  A --> R
  R --> F[Validated findings]
  F --> S[Requirement states]
  F --> D[Draft builder]
  S --> V[Review interface]
  D --> V
  V --> E[User-controlled export]
  V -->|Hold or resume| R
```

The Worker serves public assets and handles no review data. The original request and editable drafts exist in the browser tab. No analysis API, database, account, telemetry or model endpoint is used by the application. Clipboard, download and print are intentional data-export boundaries.

### Module contracts

| Component | Input → output | Responsibility |
|---|---|---|
| `dist/review.js` | `review(source, held?) → Review` | Clause classification, polarity, constraints, dependencies, gaps and ranked questions |
| `dist/requirement-state.js` | `project(review, source) → Requirement[]` | Derive states, preserve blockers and check exact evidence |
| `dist/drafts.js` | `make(review) → string[]` | Generate four section slots: findings placeholder, brief, checklist, questions |
| `dist/drafts.js` | `section(i, text, original)`, `full(source, drafts, originals)` | Mark modified exports for review, preserve the original source |
| `dist/app.js` | User input and UI events | Coordinate state, evidence highlight, holds, editing and export |
| `dist/index.html`, `dist/app.css` | HTML and styles | Labeled controls, responsive layout, keyboard navigation and print |
| Hosting checkout `scripts/build.mjs`, `scripts/handler.mjs` | Allowlisted public files → Worker bundle | Serve GET/HEAD; reject unknown paths and unsupported methods |

## 3. Domain model

The review contains `facts`, `tasks`, `gaps`, `questions`, `choices`, and optional `dependencies`. Relevant record fields are:

| Record | Fields |
|---|---|
| Finding | `id`, `kind`, `quote`, `at`, optional `field`, `held`, `conflict` |
| Question | `id`, `q`, `w`, `reason` |
| Dependency | `task`, `prerequisite`, `at` |
| State projection | `id`, `label`, `state`, `evidence[]`, `blockers[]`, `history[]` |
| Evidence span | `quote`, `sourceStart`, `sourceEnd` |

Finding kinds include Required, Excluded, Constraint, Owner and Unclear. Offsets are zero-based UTF-16 code units. A span is valid when `source.slice(sourceStart, sourceEnd) === quote`. Question weight is a deterministic rule priority, not a probability.

### Invariants and failure behavior

- Generated task groups must have a required finding. Explicit exclusions, unresolved conditional work and held items stay outside executable scope.
- Findings and the source remain unchanged when a draft is edited. Changed checklist lines are exported as requiring confirmation.
- Approval-dependent work is blocked or unclear until further client review. The state projection does not authorize implementation.
- The input cap is 8,000 UTF-16 units. Dense analysis is bounded by clause length and finding/decision limits. If the engine rejects density or invalid evidence, the UI does not issue a partial checklist.
- Source quote validation is distinct from semantic truth. Users must verify interpretation.

The separate testable transition API rejects illegal state transitions and requires an explicit human-confirmation boolean and absence of blockers for READY. It is not wired to a client approval UI, identity provider or persistent audit log. Its current evidence validation is structural, its identifiers use a non-cryptographic 32-bit hash, and its history is in memory. A production approval workflow needs stable collision-resistant identifiers, validated new source evidence and authenticated approval provenance.

## 4. Security and operational limits

| Risk | Control in this release | Residual risk |
|---|---|---|
| Script/markup in request | Text rendering, suspicious-input handling, restrictive CSP | Novel payloads and hosting behavior need separate review |
| Resource exhaustion | Bounded request length, analysis density and draft size | Long unusual inputs can still create client-side work |
| Data disclosure | No application submission of request text; connect-src none | Exported text can contain sensitive information; host infrastructure is separate |
| False scope authorization | Separate exclusions/uncertainty, held tasks, evidence highlight, edit labels | Rules can miss unfamiliar wording; human review required |
| Hosting path/method misuse | Asset allowlist, GET/HEAD only, 404/405 for others | Host/platform changes and supply-chain risk |
| Framing and content sniffing | CSP frame-ancestors none, DENY and nosniff headers; deployment gate | Automated checks are limited to observed response policies |

The security regressions and response-header checks are reproducible. They do not constitute an independent penetration test, privacy certification or a guarantee of zero vulnerabilities.

## 5. Verification strategy

| Layer | Run/evidence |
|---|---|
| Logic, lifecycle, security and export | `node --test *regressions.cjs tests.cjs benchmark.cjs generated-audit.cjs` |
| Curated cases | `node scenario-audit.cjs` |
| Scope interpretation regression | `node scope-audit.cjs` |
| Additional follow-up cases | `node novel-audit.cjs` |
| Generated variants | `node expanded-audit.cjs` |
| Browser and navigation | `python audit-browser.py` after installing dependencies and Chromium |
| Live deployment | [asset/headers gate](https://github.com/punith2625158-afk/briefready/actions/runs/50903554659) and [production smoke](https://github.com/punith2625158-afk/briefready/actions/runs/50903554617) |

The final approval-question candidate passed 1,237 Node test entries and 30/30 targeted requests, 48/48 original scenarios and 12/12 follow-up scenarios in a fresh local replay. All 244 recorded citations matched source offsets. See [scope upgrade](../qa/SCOPE_UPGRADE.md) for the comparison and test hashes. Tests are synthetic, overlapping and regression-oriented.

### Local performance sample

Run `node qa/performance-audit.cjs`. The script warms up the engine three times over 90 existing requests, then times review, draft construction and state projection for 900 samples. Results on Node v24.24.0, Linux, AMD EPYC 9V74 in the execution environment:

| Metric | Time |
|---|---:|
| Median | 0.284 ms |
| 95th percentile | 2.798 ms |
| Maximum | 12.575 ms |

[Raw measurement](../qa/performance-results.json). This is an observed local microbenchmark, not browser interaction latency or a service-level objective. It excludes DOM rendering, hardware variability, network and clipboard/export work.

### Release, rollback and investigation

1. Pin the reviewed application commit and pass logic/browser checks.
2. Compare all six application files with the hosting checkout. Include the submission PDF and source archive; update the archive with the exact reviewed source.
3. Build and validate the Worker in the hosting checkout, publish to the existing public URL and preserve audience settings.
4. Verify all six served bytes against GitHub and check security header values; run production browser smoke.
5. If a check fails, inspect the file or policy difference. Repair, rerun and publish only after verifying the candidate; restore the previous known-good Site version if the new release breaks.

For a blank UI, inspect asset loading and console errors. For missing tasks, inspect Unclear, Excluded and the original quote first. For oversized requests, split the request into smaller scopes. See [README](../README.md) for local setup and troubleshooting.

## 6. Known limitations and next-round development

Implicit requirements, unusual paraphrases and complex dependencies require human judgment. For example, “Only staff can sign in” without a separate request to build login may be retained as an access constraint; the engine conservatively does not automatically commission login. The current browser experience supports local review, not a durable approval workflow, authenticated users, collaboration or client reply processing.

Round 3 commitments remain the three in the [judge guide](JUDGE_GUIDE.md): client replies and approval, broader cross-requirement reconciliation, and owner/acceptance-driven deliverable readiness. Preserve the original evidence and add independent, previously unseen human-rated test cases to evaluate semantic correctness.
