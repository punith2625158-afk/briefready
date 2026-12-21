# BriefReady · Team Lion · Round 2 release evidence

## What the organizers will judge

The team invitation says judges score the main workflow in a functional build they can open without assistance. No numeric judging weights were supplied. The checklist below maps the nine required interactions; a test name is not evidence of a passing run unless linked to the results for that build.

| Requirement | Implementation and quality check | Reproduce |
|---|---|---|
| 1. Paste a vague request | First-screen labeled textarea, examples optional; empty input staff-free recovery | Paste “Build a modern website quickly.” |
| 2. Generate a structured brief | Browser analyzer plus a pure draft builder; no login or key | Select **Review request**, then **Brief**. |
| 3. Separate confirmed and unclear wording | Distinct findings and source labels; exits and constraints are separate | Confirm website is required and “modern” is unclear. |
| 4. Identify missing decisions | Questions and gaps follow active scope; dates and page details behave separately | Verify the missing pages, date and content ownership. |
| 5. Quote the original request | Immutable source, UTF-16 span validation, clickable evidence | Select an exclusion; verify only the exact phrase is highlighted. |
| 6. Generate deliverables | Grounded tasks become checkboxes; excluded and on-hold work stay outside active work | Try the solar quote-page request in the judge guide. |
| 7. Generate client questions | Context-specific, ranked questions with reasons; no forced guess in a conflict | Paste “Send reminders via email. Do not send email.” Verify the single channel question. |
| 8. Edit the result | Separate editors for brief, checklist and questions; unsaved edits preserved when switching | Edit Checklist, open Brief, and return. |
| 9. Copy the edited result | Section and full export, with a manual fallback; Copy all preserves the original | Copy after editing and paste into a blank document. |

**Team-leader package:** [Working app](https://briefready-team-lion.fitpeacock64.chatgpt.site/) · [Public source](https://github.com/punith2625158-afk/briefready) · [Round 2 PDF](https://briefready-team-lion.fitpeacock64.chatgpt.site/BriefReady_Round2.pdf) · [Judge guide](../docs/JUDGE_GUIDE.md). The PDF and guide cover the completed features, tech and implementation, deviations from Round 1, and exactly three Round 3 improvements. Only the team leader submits, once. This documentation does not confirm a submission or receipt.

## What changed after independent review

- Exact named-page tasks and explicit approval survive both command and required/passive forms.
- Removed chat or login is not a build task. In-production dashboards are not added again.
- A payment-email ban does not ban payment collection. Fields collected “on signup” do not commission a login feature.
- Reported customer suggestions stay unconfirmed. A conflicting reminder channel stays out of active tasks until resolved, with one focused channel question.
- The single-choice review selector exposes its state to assistive technology and supports arrows, Home and End. No separate screen-reader accessibility certification.

## Semantic check: 12 originally blind synthetic requests

Run `node qa/semantic-review.cjs`. Fixtures are in this directory. This checks coarse active task IDs, specific exclusions, and exact offsets; exact offsets do not imply semantic correctness. The same cases became regression cases after review, **not a new blind holdout**.

| Measure | v14 before work | Patched replay |
|---|---:|---:|
| Positive task precision | 14/16 (87.5%) | 14/14 (100%) |
| Positive task recall | 14/15 (93.3%) | 14/15 (93.3%) |
| Exact task sets | 9/12 | 11/12 |
| Clean exclusions recognized | 4/6 | 6/6 |
| Exact evidence offsets | 35/35 | 35/35 |

The remaining recall miss is reported under the original annotation: generic reminders were expected as an active task, but the app keeps the requested reminder on hold when its named channel is expressly prohibited. Approval-cancellation, nonstandard uploads, and complex scheduled exports still need human review. Population-level accuracy, contradiction or missing-decision F1, cross-browser/device compatibility, Lighthouse, and branch coverage were not measured here.

## Engineering and privacy

The source runs with Node for logic checks and Python Playwright for Chromium. Serve `dist` locally as described in the [README](../README.md). There is no app API, inference provider, runtime package, user account, or persistent app database. The engine bounds both input and dense outputs, retains original quotes, and renders untrusted content as text. Copying, printing or downloading intentionally exports the review.

Independent defensive source and ordinary response-header review of v14 found no confirmed critical/high issue in scope. That is not a penetration test or certification. The app has a restrictive meta CSP; host-level CSP/frame controls were not observed in that response and the hosting layer may inject code or set its own challenge cookie. CI action versions and browser automation remain supply-chain dependencies. Do not use real confidential requests in a judging demo.

## Independent assessments

Reviewers scored **v14**, not the patched replay. The strict judge gave 90/100 under the earlier internal rubric, not official scoring. Engineering gave 17/20 functionality and 9/10 reliability; design gave 13/15 UX; the security reviewer gave 9/10 for scoped engineering security/reliability (overlaps the engineering category). These lenses are not additive. Later fixes directly address several deductions, but no fresh panel score, placement estimate, or 99+ claim is supported.

**Release decision:** prioritize the verified mandatory workflow and a stable public package. Do not wait for a large synthetic test count to replace an authentic end-to-end judging run.

### Historical release-candidate logic checks

- Node suite: **1,140/1,140** registered checks passed, including the new scope and question regressions.
- Expanded generated audit: **10,000/10,000** passed across **9,400 distinct inputs**.
- Test counts from the separate ten-million audit target an earlier pinned commit and are not claimed for this release.

## Final application revision — 22 December 2026

The [verified engine](https://github.com/punith2625158-afk/briefready/tree/ee7b4dbe69410b104fbe148003dbdbe2c0690126) passed all four GitHub workflows after the deployment integrity gate was rerun against Version 28. The current submission report and judge guide consolidate these results. See [Scope upgrade](SCOPE_UPGRADE.md) for 1,234 Node test entries, 30/30 targeted cases, 48/48 established cases, 12/12 follow-up cases and 244/244 evidence citations. No population-level accuracy estimate or independent security certification is claimed.

### Final approval-question patch

The merged approval-question improvement was locally replayed with 1,237/1,237 Node test entries and all 90 curated, targeted and follow-up scenarios. All 244 source spans matched. The [engineering reference](../docs/ENGINEERING.md) includes the reproducible performance sample and release procedure.
