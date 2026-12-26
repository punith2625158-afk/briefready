# BriefReady

**Round 2 judges:** [Open the verified submission links, test evidence and one-minute replay](docs/VERIFIED_SUBMISSION.md).

**[Try BriefReady](https://briefready-team-lion.vercel.app/)** · [Submission report](docs/BriefReady_Round2.pdf) · [One-minute review](docs/JUDGE_GUIDE.md) · [Test cases](qa/scenarios.json) · [Engineering reference](docs/ENGINEERING.md)

Team Lion · CodeUnited India 2026 · Round 2

**Round 2 submission · 22 December 2026.** Start with the [verified submission record](docs/VERIFIED_SUBMISSION.md) and [one-minute judge guide](docs/JUDGE_GUIDE.md). The record distinguishes deployed source snapshots from moving main and links reproducible evidence.

Freelancers can check a client message before agreeing to a scope of work. BriefReady separates required work from exclusions, unclear phrases and missing decisions. Every quoted finding links back to the exact text in the original message. The result screen also shows a **Scope safety summary**: how many items were excluded, how many still need a decision, and how many findings can be traced to exact source text. It deliberately avoids invented confidence scores.

## Latest verified production snapshot — 23 December 2026

Production was verified against source commit [`4454b3c`](https://github.com/punith2625158-afk/briefready/commit/4454b3c62f8ffdca61093b617431e41224accf09). Vercel reported READY and the production alias matched that source commit.

| Release gate | Evidence |
|---|---|
| Production browser smoke | [Passed](https://github.com/punith2625158-afk/briefready/actions/runs/51113870420) |
| Security and functional regressions | [Passed](https://github.com/punith2625158-afk/briefready/actions/runs/51113870523) |
| Logic, phone and desktop regressions; submission PDF | [Passed](https://github.com/punith2625158-afk/briefready/actions/runs/51113870536) |
| Deployed assets and security headers | [Passed](https://github.com/punith2625158-afk/briefready/actions/runs/51113870517) |

These results apply to the pinned snapshot, not automatically to subsequent commits. Independent usability, accessibility and penetration testing remain unverified.

## Round 3 engineering branch

The production links above describe the earlier release. To try this branch locally, serve the entire `dist` directory and follow these examples in the request picker. Use **Review request** after selecting an example.

| Example | Try this | Expected result |
|---|---|---|
| Role permissions | Expand **Permissions by role** and **Delivery order and acceptance checks**. Select a quote. | Managers may export CSV files. Interns may not. The source selection matches the rule. |
| Optional prerequisite | Open **Review client decisions**. Give a reason and include Login. Undo and defer it. | Export follows Login in the delivery order. Deferral leaves both off the checklist. |
| Store and guest checkout | Open **Simulate a scope change**. Choose **Add or remove features**. Enter “Remove login and allow guest checkout.” | Other work remains in scope. The preview asks how guests verify order ownership and receive receipts. The source and drafts stay unchanged. |

### What the review can decide

- Complete English statements about supported roles, actions, objects and formats become permission rules. An exclusive grant that overlaps another role needs a membership decision. Excel and XLSX share a format. A short reference such as “Interns can view reports but cannot export them” uses the preceding clause as evidence.
- When two rules for the same role, action, resource and format directly oppose each other, the reviewer can record an authorized choice with a reason. The other quote moves to **Superseded**. The choice records the reviewer's statement. BriefReady cannot verify the client's identity or grant real access.
- For an unnamed implementation responsibility in “Export depends on login”, choose **Available** if login exists, **Include** to add it to the work, or **Defer** to block export. An explicit optional feature remains undecided until confirmed. The checklist excludes work waiting on prerequisites. Independent tasks can share a stage.
- Scope edits reopen acceptance and other answers whose supporting facts changed. Earlier answers remain in the history, marked inactive when they no longer apply. A client must confirm the actual acceptance criteria. Suggested checks are examples for human review. They do not execute tests on the client's product.
- The preview compares a full replacement or up to 60 simple add/remove instructions. Full replacement highlights revised wording even when the requirement status stays the same. Incremental previews retain omitted features and separate explicit dependency paths from possible consequences. The latter currently cover guest checkout, tracking and receipts. Use full replacement for detailed policy rewrites.

### Boundaries and verification

The parser uses a bounded English vocabulary and explicit clause patterns. It does not model arbitrary role hierarchies or reliably resolve references across sentences. Unrecognized phrasing can still be misclassified. Check each source quote. Complex conflicts, conditional approvals and ambiguous groups need a revised request. Holds are category-level. Export your work before replacing the request.

`node --test easa-semantics-regressions.cjs` checks role distinctions, negative wording, permission decisions, sequencing, revalidation and previews. Its 384 generated role cases vary two roles, a format, a negative phrase and clause order. They measure these patterns only. Run `python qa/semantic_workflows.py` for the standalone Chromium journeys. The main browser audit also runs them at 360 and 1280 pixels.

## BriefReady at a glance

| Question | Answer |
|---|---|
| Who is it for? | Freelancers and teams reviewing client requests before accepting work. |
| What problem does it solve? | Ambiguous requests become accidental commitments, causing scope creep and rework. |
| How does it work? | Local deterministic rules identify requirements, exclusions, dependencies and missing decisions. |
| What makes it different? | Exact source evidence and explicit blockers prevent unsupported work from entering the generated checklist. |
| What does it produce? | An editable brief, actionable checklist and prioritized client questions. |
| Where is the evidence? | [Judge walkthrough](docs/JUDGE_GUIDE.md) and [production verification](docs/vercel-release-verification.md). |

**Example:** “Add checkout, but only after legal approval.” BriefReady marks checkout as blocked, links the approval clause and asks for clarification rather than treating checkout as ready to execute.

## Try a tricky request

> Build a simple appointment page. Collect name and email. Send reminders, but never send email.

Select **Try a 30-second example** or paste the text and press **Review request**. The first question asks which channel is allowed for reminders. The client asked to collect an address and explicitly ruled out outbound email.

1. Select **Outbound email · Excluded** to highlight the exact phrase.
2. Click **Hold** beside **Reminders**. The task moves to **Unclear** and leaves the generated checklist. The first question now checks whether reminders belong in scope. **Resume** reverses the decision.
3. Edit **Brief**, **Checklist** or **Questions**. Changes persist while you switch sections. Copy one section, the top five questions when there are more than five, or the whole review. Print and plain-text export include the unchanged request.

## Requirement states

### Record a client decision

Try “Build a dashboard. Export depends on login. Maybe add login.” Open **Review client decisions** and choose **Login**. Enter the client's reason and choose **Include**. Check that Export appears on the checklist. Undo the entry and choose **Defer** to keep both tasks off the checklist. Confirm **Acceptance** with a measurable criterion to remove that gap. The brief and checklist include the decision record. Export before leaving or editing the original request. Entries only live in the current review.

[Clarifications](dist/clarifications.js) ranks questions using the review engine's severity and downstream impact. Explicit choices on supported optional features become source-linked assertions replayed through [EasaTwin](dist/easa-twin.js). The review engine applies them before recomputing holds, prerequisites and open questions. Confirmed details close matching questions only while applicable. A client answer is self-reported and its factual accuracy is unverified. Conflicts beyond exact opposing permission pairs, conditional approvals and unsupported wording accept notes only. A note never releases a blocked task. Correct the source and review again to change those conditions.

Run `node --test easa-*-regressions.cjs` to check decisions, replay and impact. For a browser check install Python Playwright and Chromium, then run `python qa/clarifications.py`. Set CHROMIUM_PATH to use an existing browser.

Open **Requirement states** in the findings to inspect detected, proposed, blocked and excluded scope. Select Show evidence to return to its exact quote. Confirmed describes the wording detected by the rules; it does not establish client authorization. The lifecycle module is a read-only projection in the browser. The transition API is separately regression-tested and is not a client approval workflow.

## Run the project

Open `dist/index.html` in a browser or serve the folder locally.

```sh
python -m http.server 8080 --directory dist
```

Visit [localhost:8080](http://localhost:8080). No account, runtime packages, backend, API key or build step is needed. The application files under `dist/` can be published together on a static host.

## How a finding becomes a task

| File | Responsibility |
|---|---|
| [review.js](dist/review.js) | Separate clauses, mask URLs and email addresses during matching, verify quotes against UTF-16 offsets, check polarity and uncertainty, and rank open decisions. |
| [requirement-state.js](dist/requirement-state.js) | Project source-linked requirement states, preserve blockers and prevent unsupported readiness transitions. Browser projection is read-only. |
| [clarifications.js](dist/clarifications.js) | Replay human decisions, prioritize prerequisite questions and check whether earlier answers still apply. |
| [delivery.js](dist/delivery.js) | Derive suggested checks, affected decisions and risk questions from scope and dependency paths. |
| [drafts.js](dist/drafts.js) | Build a brief, task list, questions and export text from the same records. Mark manual edits separately. |
| [app.js](dist/app.js) | Coordinate evidence selection, holds, draft state, clipboard fallback, text download and print. |
| [index.html](dist/index.html) and [app.css](dist/app.css) | Provide labeled controls, keyboard navigation, mobile layout and print styling. |

Only required items become generated checkboxes. Confirmed exclusions, responsibilities and constraints are separate. A held item keeps its quote and is temporarily removed from active work. Holds operate on a category or individual contact field. They rebuild all three drafts, with a confirmation before discarding manual edits. Free-text edits affect just one draft. The original message and findings stay unchanged. Edited exports include a verification label.

## Reproduce the tests

Use Node.js 20 or later. The Python browser suite needs the packages listed in [requirements-test.txt](requirements-test.txt).

```sh
node --test *regressions.cjs tests.cjs benchmark.cjs generated-audit.cjs
node scope-audit.cjs
node novel-audit.cjs
node scenario-audit.cjs
node expanded-audit.cjs
node million-audit.cjs
python -m pip install -r requirements-test.txt
python -m playwright install chromium
python audit-browser.py
```

[Results and test definitions](qa/README.md) include all failures from the baseline, the release comparison and the difference between a test entry and an independently authored request. The browser script starts its own temporary local server.

[Round 2 requirements, benchmark and review findings](qa/ROUND2_EVIDENCE.md)

## Architecture and safety invariants

```mermaid
flowchart TD
  A[Client request] --> B[Match clauses and verify quotes]
  B --> C[Required work]
  B --> D[Exclusions and constraints]
  B --> E[Unclear or missing decisions]
  B --> J[Requirement states]
  C --> F[Active checklist]
  C -->|Hold| E
  C --> G[Brief]
  D --> G
  E --> H[Client questions]
  F --> I[Editable review and export]
  G --> I
  H --> I
```

The original request is the source of truth. Evidence offsets must reproduce the exact quoted substring. Unclear or excluded requirements must not silently become tasks. Approval-dependent features remain unclear until the client resolves the prerequisite. Oversized or excessively dense requests fail closed. Suspicious markup, instruction overrides and selected invisible control characters are quarantined for review; legitimate multilingual input may also trigger this safeguard.

## Historical Vercel evidence — commit 06774ed

| Release gate | Result | Reproducible evidence |
|---|---|---|
| Production application | READY | [Live app](https://briefready-team-lion.vercel.app/) |
| Asset equality and security headers | Passed | [Deployment verification](https://github.com/punith2625158-afk/briefready/actions/runs/50961611618) |
| Security regression | Passed | [Security checks](https://github.com/punith2625158-afk/briefready/actions/runs/50961611470) |
| Historical browser smoke and recovery | Passed at 320, 360 and 1280 px | [Browser checks](https://github.com/punith2625158-afk/briefready/actions/runs/50961611494) |
| Functional regression | Passed | [Core checks](https://github.com/punith2625158-afk/briefready/actions/runs/50961611439) |

This historical deployment corresponded to commit `06774ed`. All four release workflows passed at that time. Export or copy your review before leaving; new requests are not saved automatically. Unsaved work may still be lost. Automatic Git deployment, independent human usability, manual accessibility and independent penetration testing remain unverified.

## Judge challenge: verify the safety claim

Use the same request in BriefReady and any competing workflow: “Build a website. Add checkout pending legal approval.” Check whether checkout appears as an executable task, whether the approval dependency is explicit, and whether the original evidence is recoverable. Then edit a checklist and copy or export it before leaving.

This is a reproducible demonstration, not a measured competitor comparison. For a fair comparative study, use identical requests, blind human labels, and report false-ready tasks, missed requirements, evidence accuracy and completion time. No measured time savings or superiority over another product is claimed.

## Historical release verification

The following records describe earlier releases and are retained for audit history, not as the current production status.

| Check | Evidence |
|---|---|
| Full repository validation | [GitHub Actions](https://github.com/punith2625158-afk/briefready/actions) |
| Security and deterministic stress tests | [security-regressions.cjs](security-regressions.cjs) |
| Production browser smoke | [Passing production smoke](https://github.com/punith2625158-afk/briefready/actions/runs/50903554617) |
| Deployment integrity and HTTP headers | [Passing release gate](https://github.com/punith2625158-afk/briefready/actions/runs/50903554659) |

The seeded stress test covers 5,000 generated mixed requests, each evaluated twice for deterministic output, exact evidence, task uniqueness and other structural invariants. It is not a measure of human-rated semantic accuracy.

Production browser checks cover 320, 360 and 1280 pixel viewports. Automated keyboard checks do not establish WCAG conformance or replace manual screen-reader testing.

### Historical Sites application release

The engine revision `ee7b4dbe69410b104fbe148003dbdbe2c0690126` passed all four GitHub workflows, including [logic and browser regressions](https://github.com/punith2625158-afk/briefready/actions/runs/50903554673) and [security regressions](https://github.com/punith2625158-afk/briefready/actions/runs/50903554635). Deployment verification matched all six application assets and checked required response security headers after Version 28 was published. The subsequent approval-question patch consolidates duplicate approval clarifications. Its fresh local replay passed 1,237 Node entries and the same 90 scenario requests; deployment verification should be run against the current source. A Cloudflare Worker serves these assets and two public downloads; client analysis takes place in the browser.

The [scope evaluation](qa/SCOPE_UPGRADE.md) records 1,234 passing Node test entries, 30/30 targeted requests (previously 4/30), 48/48 original scenarios, 12/12 additional follow-up scenarios and 244/244 source spans. These synthetic cases overlap and do not estimate population-level accuracy.

### Historical Sites release procedure

1. Run the regression and browser checks above. Review any changed findings against their original quotes.
2. Sync all files from `dist/` into the existing Sites checkout. Preserve the report and source download. Run `node scripts/build.mjs` and `node scripts/validate-artifact.mjs` in that checkout. The build checks response bodies, headers, HEAD, unknown paths and unsupported methods.
3. Publish to the existing project and verify the live URL. A GitHub commit alone does not publish the Worker. The Vercel configuration has no effect on this host.
4. Run the [deployment verification workflow](https://github.com/punith2625158-afk/briefready/actions/workflows/live-verification.yml) and production browser smoke checks. If a body differs, inspect the diff before releasing. If delivery breaks, redeploy the previous working Sites version and repeat both checks.

### Current Vercel release procedure

1. Run repository regression checks and review the changed source.
2. Deploy all pinned dist assets and vercel.json to Vercel; Git integration is not yet established.
3. Confirm production READY and run the deployment integrity workflow against the public alias.
4. Inspect byte comparisons for every runtime asset and security assertions. Run browser checks against the production target and record limitations. If verification fails, restore the previous verified deployment and repeat the gate.

[Detailed release evidence](docs/vercel-release-verification.md).

## Troubleshooting

| Symptom | Action |
|---|---|
| Blank or unresponsive page | Serve the complete dist directory; inspect browser console and asset requests. |
| Request rejected | Reduce length or split dense requests into smaller, coherent scopes. |
| Feature absent from checklist | Inspect exclusions, unclear findings and held items before editing manually. |
| Clipboard unavailable | Use text download or select and copy the draft manually. |
| Live release gate fails | Inspect asset differences and HTTP headers in the workflow logs; correct the hosting configuration before declaring the release verified. |

## Data, limitations and attribution

The app processes English text in memory. It has no analytics, model calls, request database or account. Keep confidential information out of inputs. Copies, downloads and printouts can contain the original message. Save work before refreshing. Request size is limited to 8,000 UTF-16 units. Very dense input is rejected before a partial checklist can be issued.

English rules can miss paraphrases, complex conditions and implicit roles. Always review the scope with the client. The test fixtures are synthetic. There is no independent certification or external user study.

Purushothaman R is the Team Lion participant. ChatGPT/Codex assisted with planning, implementation, test design and execution, deployment and documentation. Node.js and Python Playwright are development tools. No third-party model, dataset or UI framework is used at runtime. See the [judge guide](docs/JUDGE_GUIDE.md) for plan changes and the three Round 3 commitments.

## Latest scope interpretation validation

See [the targeted scope upgrade evidence](qa/SCOPE_UPGRADE.md) for the paired before/after evaluation and reproducible regression commands.


### Accessibility candidate update

The CSS-only accessibility candidate `8d1dde8` passed core and security CI. The historical Sites stylesheet was not synchronized at the time of that record; the current Vercel release passed byte-for-byte verification. see the [accessibility release record](docs/ACCESSIBILITY.md) for changes, evidence and remaining validation. No WCAG conformance claim is made.
