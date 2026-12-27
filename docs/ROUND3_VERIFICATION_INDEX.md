# BriefReady — Round 3 verification index

Team Lion · Purushothaman R · CodeUnited India 2026

## Start here

- **Judge / customer:** [Open BriefReady](https://briefready-team-lion.vercel.app/) (no login). Paste a client request, review the evidence, clarify one decision and export an editable handoff.
- **Submission reviewer:** [Round 3 product PDF](https://github.com/punith2625158-afk/briefready/blob/05c436c7e46c50cbc4e9192b59a0d28c74604735/docs/BriefReady_Round3.pdf) is a version-pinned snapshot of runtime [2315345](https://github.com/punith2625158-afk/briefready/commit/23153452afb5714fffb52cab2dc0382a95da3faa), not evidence of every later feature. [Round 2 PDF](https://github.com/punith2625158-afk/briefready/blob/05c436c7e46c50cbc4e9192b59a0d28c74604735/docs/BriefReady_Round2.pdf) records the earlier commitments.
- **Developer:** [Repository and quick start](../README.md) · [architecture, promises and release detail](ROUND3_RELEASE.md).
- **QA and audit:** [module audit](ROUND3_MODULE_AUDIT.md) · [adversarial defect register](ROUND3_ELITE_DEFECT_REGISTER.md) · [scoped module qualification](https://github.com/punith2625158-afk/briefready/blob/30d34b154797c29bad41d46c18ae8510b361f77c/qa/ROUND3_MODULE_QUALIFICATION.md) · [research-to-acceptance matrix](https://github.com/punith2625158-afk/briefready/blob/30d34b154797c29bad41d46c18ae8510b361f77c/qa/RESEARCH_ACCEPTANCE_MATRIX.md).

**Evidence snapshot:** qualified runtime [05c436c](https://github.com/punith2625158-afk/briefready/commit/05c436c7e46c50cbc4e9192b59a0d28c74604735). The following statements describe that revision or the historical revisions explicitly identified. This index doesn't qualify later commits or open engineering PRs. Independent judgement remains pending; 92/100 is the current conservative internal planning baseline, not official marks or proof of placement.

## What a judge should be able to do

1. Paste `Build a three-page website. Build a five-page website. Add a contact form.` and select **Review request**. Inspect paired source evidence, held Website, and the independently confirmed form.
2. Resolve the page count with `Make it five pages.` and explicitly choose **Replace previous page count**. Compare current/proposed checklist and evidence; accept only after reviewing.
3. Inspect the revised five-page scope and its separately sourced client reply; original request remains verbatim. Undo the last accepted reply to restore the prior conflict.
4. Edit the generated draft, copy or print it. Save an editable review JSON and restore it on a new session. A redacted export and fingerprint are optional; inspect redaction before sharing.

The three Round 2 commitments remain the basis of the journey:

| Round 3 commitment | Implemented behavior |
| --- | --- |
| Interactive client clarification and requirement resolution | Answer/preview/accept/reject/undo, explicit replacement, traceable decision history, stale and duplicate preview refusal. |
| Requirement dependency and scope conflict intelligence | Source-linked contradictions, explicit dependencies, blocked work kept separate from actionable work, non-destructive change comparison. |
| Explainable brief readiness and acceptance validation | Per-deliverable checks for explicit scope, acceptance wording, testability, accountable delivery owner and prerequisites; coverage and blockers explained, not a guarantee of acceptance. |

## How it works

`index.html` + `app.css` + `app.js` render and connect the user workflow. The bounded deterministic English parser (`review.js`) extracts exact source spans. `scope-intelligence.js` reconciles clauses and dependencies; `integrated-review.js` combines those results with `readiness.js` checks. `requirement-state.js` projects states/change impacts. `workflow.js` manages the separately sourced replies and immutable original, and reruns derived analysis after reviewed revisions. `drafts.js` assembles editable, source-linked handoffs and exports. `vercel.json` describes the static build and security policy. No model API, database, account, runtime dependency or server-side request analysis; app traffic is constrained by CSP.

Clone locally with Python 3 and a browser (Node.js 22+ and Python 3.12+ for QA). Copy both archived PDFs from `docs/` into `dist/` and run `python -m http.server 8080 --directory dist`. Run the exact regression, semantic, browser and deployment verification commands in [README](../README.md#run-locally).

## Evidence by tested release (not additive)

| Tested revision | Actual result | Reproduce / inspect |
| --- | --- | --- |
| **05c436c** | 1,603/1,603 Node tests passed; 0 failed, 0 skipped, 0 cancelled. Chromium and WebKit at 360/1280px passed conflict, preview, reply lineage, undo, import recovery and convergence workflows. Main production source parity, public anonymous smoke and security regression passed. | [Logic/browser logs](https://github.com/punith2625158-afk/briefready/actions/runs/52122555494), [security](https://github.com/punith2625158-afk/briefready/actions/runs/52122555666), [asset/header verification](https://github.com/punith2625158-afk/briefready/actions/runs/52122555633), [public browser smoke](https://github.com/punith2625158-afk/briefready/actions/runs/52122555490). Four gates recorded success; public parity is byte verification, not a claim that automatic Git deployment integration works. |
| **b51f160** | Earlier verified candidate 1,595/1,595; four main gates green. Independent ancestry/timestamp and anonymous product checks documented separately. | [Logic](https://github.com/punith2625158-afk/briefready/actions/runs/52112287581), [security](https://github.com/punith2625158-afk/briefready/actions/runs/52112287493), [production browser](https://github.com/punith2625158-afk/briefready/actions/runs/52112287522), [parity](https://github.com/punith2625158-afk/briefready/actions/runs/52112287485), [module register](https://github.com/punith2625158-afk/briefready/blob/30d34b154797c29bad41d46c18ae8510b361f77c/qa/ROUND3_MODULE_QUALIFICATION.md). |
| **6052725** | Frozen ten-brief synthetic bank: 30/32 targeted states, TP16/FP0/FN2, 100% precision and 88.89% recall on those labels, 55/55 exact refs; extra blocker labels included two false holds later fixed ([PR #60](https://github.com/punith2625158-afk/briefready/pull/60)). | [Raw semantic results](https://github.com/punith2625158-afk/briefready/blob/6525e012580d627664c283f91296f8823400a4bc/qa/round3-fresh-semantic-audit-6052725.json). Authored labels, not independent human validation; reused cases are regressions. |
| **6052725** | Automated axe: 12 states, 0 detected violations, seven incomplete contrast-rule instances affecting nine node instances. Local timing pilot: 24 samples; fresh median FCP 56/76 ms (360/1280px); fresh click-to-second-frame 50.6/50.4 ms. | [Pinned browser quality report](https://github.com/punith2625158-afk/briefready/blob/audit/pinned-browser-quality/qa/PINNED_BROWSER_QUALITY_RESULTS.md), [axe run](https://github.com/punith2625158-afk/briefready/actions/runs/52111660804), [timing run](https://github.com/punith2625158-afk/briefready/actions/runs/52112005777). Loopback lab data, not field performance or WCAG certification. |
| **fbd319e** | 10,000,000/10,000,000 generated property checks passed, 20/20 shards, zero failures: 4M classifier, 2M workflow ledger, 2M scope/readiness/lifecycle, 2M draft/export. Historical 9 scoped PASS / 11 PARTIAL module register. | [Pinned generated report](https://github.com/punith2625158-afk/briefready/blob/30d34b154797c29bad41d46c18ae8510b361f77c/qa/GENERATED_10M_RESULTS.md), [workflow](https://github.com/punith2625158-afk/briefready/actions/runs/52107686050). Generated families are not 10M unique human briefs, browser journeys or security tests. |

### Known limitations and measurable roadmap

| Area | Actual evidence / limitation | Future acceptance target (not achieved) |
| --- | --- | --- |
| Semantic generalization and readiness | Finite labeled cases; unfamiliar English, ambiguous entities, conditions and compound constraints may require human clarification. Whole-project completeness, client identity and performed acceptance testing cannot be inferred. | Freeze 1,000 diverse independently reviewed briefs; report precision, recall, false confirmations and missed blockers; aim 99% semantic accuracy and 100% valid evidence refs on that defined benchmark. |
| Human workflow and accessibility | Automated mobile/desktop and keyboard scenarios; no recruited participant study or screen-reader/physical-device certification. Ranking study resolved 48/53 vs 47/53 decisions but at higher effort; no demonstrated human time saving. | Independently evaluate approximately 20 users; ≥95% task completion, SUS ≥90, compare actual time and errors with manual workflow; manually review WCAG 2.2 AA criteria (reflow, contrast, focus, screen-reader status). |
| Security and recovery | Restrictive CSP, bounded inputs/history, controlled local processing and explicit validated files. Local editable file is unencrypted; redact carefully. Regression checks are not penetration testing. | Independent threat-model audit, no unresolved detected critical/high findings, complete repeat/recovery test on production. |
| Release stability | Direct production content verified at the stated revision. Historical reports and current release may differ; CI green is not comprehensive proof. | Pin and verify final release URL, source, assets, security and tests together; maintain rollback and automate synchronized Git deployment only when available. |

No score increase is claimed solely from the test count or this document. Further runtime fixes must be reviewed and verified before qualifying them. Round 3 window: 26 Dec 2026 23:59 IST – 29 Dec 2026 23:59 IST. Build ancestry and chronology evidence is in the [module register](https://github.com/punith2625158-afk/briefready/blob/30d34b154797c29bad41d46c18ae8510b361f77c/qa/ROUND3_MODULE_QUALIFICATION.md); no organizer ruling or submission receipt is claimed. The solo participant is the product owner; ChatGPT/Codex substantially assisted design, engineering, testing, deployment and documentation. Actual certificate contribution statements remain the participant's own words.
