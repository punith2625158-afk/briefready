# BriefReady — Round 3 release & submission evidence

**Team Lion · Purushothaman R · CodeUnited India 2026**  
Verified runtime on 28 December 2026. The public application and the report package have separate check records. [Jump to new tests](#policy-and-boundary-tests) · [Roadmap](#roadmap) · [Three-minute walkthrough](../README.md#evaluate-in-three-minutes)

[Open public product](https://briefready-team-lion.vercel.app/) · [Product PDF](BriefReady_Round3.pdf) · [Repository](https://github.com/punith2625158-afk/briefready) · [Original Round 2 commitments](BriefReady_Round2.pdf)

## Release identification

| Item | Evidence |
| --- | --- |
| Source runtime tested | [`eda284e`](https://github.com/punith2625158-afk/briefready/commit/eda284ea9e08cb279183cf0f0a4a8be8ace95496) · [PR #128](https://github.com/punith2625158-afk/briefready/pull/128) · policy, calendar and numerical checks · [PR #129](https://github.com/punith2625158-afk/briefready/pull/129) · sign-off and booking forms |
| Vercel production runtime | READY `dpl_GPnAXLzeAmQMprtnocUwh6TtHdcT`, canonical alias matched this source at qualification. The following documentation package keeps the same application files. |
| Core/logic and browser workflow | [Run 52251998050](https://github.com/punith2625158-afk/briefready/actions/runs/52251998050): **2,039/2,039 Node entries passed**, zero failures, cancellations or skips; exact runtime qualification. |
| Security regression | [Run 52251998039](https://github.com/punith2625158-afk/briefready/actions/runs/52251998039): passed. |
| Anonymous production asset/header/PDF parity | [Run 52251998080](https://github.com/punith2625158-afk/briefready/actions/runs/52251998080): passed for runtime package. |
| Public browser journey | [Run 52251998144](https://github.com/punith2625158-afk/briefready/actions/runs/52251998144): passed, including planner on Chromium and WebKit at 360 and 1280 px. |
| Dedicated planner/documentation gate | [Run 52251998033](https://github.com/punith2625158-afk/briefready/actions/runs/52251998033): passed. |
| PDF package | `docs/BriefReady_Round3.pdf`: nine A4 pages, 771,485 bytes, SHA-256 `a5575129ef6232959500b90792a7ae656e5df5bc17b3adedd2b678d133e57d52`; five genuine [screenshots](evidence/b49b527/README.md), nine bookmarks, 19 link annotations. Pins eda284e; document-only packaging is qualified separately. |

The runtime checks verify all 11 application assets. The refreshed report ships in a later documentation commit so it can cite the completed runs. For the final file package, use the [report history](https://github.com/punith2625158-afk/briefready/commits/main/docs/BriefReady_Round3.pdf) and [public parity history](https://github.com/punith2625158-afk/briefready/actions/workflows/live-verification.yml) for the same commit. Round 2 PDF SHA-256 `106cd96c1857c4995f11c55e0dae5bb22b509b4c3b81e16600f55b306258b800`.

## Three commitments

The exact short names below follow page 4 of the repository's Round 2 PDF. The long names describe the delivered engineering scope; this is the same product.

| Round 2 promise | Round 3 implementation | Judge / test evidence |
| --- | --- | --- |
| **Client replies and approval** — Interactive Client Clarification & Requirement Resolution Engine | Separately sourced client reply; preview before change, accept/reject, explicit count/clause replacement, undo and immutable original; duplicate/stale preview refusal. | [Judge journey](../README.md#evaluate-in-three-minutes), `round3-workflow-regressions.cjs`, `qa/round3_browser.py`. |
| **Cross-requirement conflict review** — Requirement Dependency & Scope Conflict Intelligence | Exact conflicting source spans; compatible/incompatible bounds; project and role scope; explicit prerequisite graph, cycle and excluded prerequisites; blocked downstream work; non-destructive change comparison; named approval-before-work conditions. | `round3-conflict-regressions.cjs`, `work-approval-regressions.cjs`, `bare-upload-dependency-regressions.cjs`, `qa/convergence-browser.py`. |
| **Readiness by deliverable** — Explainable Brief Readiness & Acceptance Validation System | Five evidence-backed checks: scope, acceptance wording, testability, accountable delivery owner, prerequisites; contradictory acceptance bounds and exact opposed acceptance wording; unsupported owners and scoped criteria handled conservatively. The evidence-linked planner proposes checks and records observations without asserting verified delivery. No coverage percentage on truncated analysis. | `acceptance-bounds-regressions.cjs`, `boolean-acceptance-regressions.cjs`, `readiness-association-regressions.cjs`, [planner qualification](#acceptance-test-planner), full CI above. |

## Policy and boundary tests

Try **Privacy: restricted customer export** in [the app](https://briefready-team-lion.vercel.app/). Select **Review request**. Under **Start here**, follow the export ban, the client’s classification of customer emails as personal data, and the CSV request back to their source. **Checklist** should keep the dashboard actionable and hold the export. In a real project, confirm whether removing emails is acceptable before quoting. The client’s text supplies the classification. The app makes no legal determination.

[PR #128](https://github.com/punith2625158-afk/briefready/pull/128) adds [34 regression tests](../policy-boundary-regressions.cjs). Both releases passed the disclosed 1,030 requests, yet the previous one failed 19 of the 34 new checks. These are synthetic development cases. Several reorder the same clauses or change one boundary, so each row measures specified behavior only.

| Check and implementation | Earlier 6ff36ca | Runtime eda284e | Public verification |
| --- | ---: | ---: | --- |
| P1 · `scope-intelligence.js` joins the prohibition, explicit field classification and export order. A named exception applies only to that field. | 4/9 | 9/9 | Three quote selections by keyboard, dashboard and held export checked in both engines |
| P2 · Same module compares retention with deletion in hours, days and weeks. | 3/5 | 5/5 | Asset parity |
| P3 · Same module checks both named approvers, revocation and exclusive authority. `workflow.js` preserves preview, acceptance and undo. | 2/11 | 11/11 | Asset parity |
| P4 · Same module compares complete UTC dates across leap day. A missed calendar buffer holds launch. | 3/4 | 4/4 | Asset parity |
| P5 · `readiness.js` compares compatible decimal and binary byte limits using integer scaling. | 3/5 | 5/5 | Asset parity |

[Scope sign-off and booking forms](evidence/6ff36ca/signoff-booking-recovery.md) add a separate [15 cases](../signoff-booking-regressions.cjs). These improved from **3/15 to 15/15**. A booking form no longer adds a contact form. An explicit request to wait for client scope sign-off holds work until a matching statement is supplied. Unrelated approval or a withdrawal cannot clear that hold. The combined fixed comparison is **18/49 to 49/49**.

On this checkout run `node qa/approval-combinations.cjs` for the separate [interaction test](../qa/approval-combinations.cjs). All 96 generated combinations passed with 168 exact issue references on Node 24.24.0. The test varies the approver, three form types, project sign-off, legal and security approval, and forward or reverse clause order. These repeat common templates and are excluded from the Node suite count.

The privacy browser test covers the P1 example only. Public asset parity confirms matching code, while Node exercises the remaining cases. The rules do not infer arbitrary nested conditions, role hierarchies, holidays or unsigned exceptions. File-size conflicts can prompt a question even where the planner leaves the actual measurement to a reviewer.

### Reproduce the comparison

Use a clean clone with full Git history, Bash and Node 22 or later. The local comparison used Node 24.24.0. Both test files come from the new commit. Expect the baseline to return a nonzero status with 31 failures. Run the commands in a shell that continues after a failed test.

```sh
current=eda284ea9e08cb279183cf0f0a4a8be8ace95496
previous=6ff36caecc19b126e397ded5e23a1ec8281ccc73
work=$(mktemp -d)
for rev in "$previous" "$current"; do
  mkdir "$work/$rev"
  git archive "$rev" dist | tar -x -C "$work/$rev"
  git show "$current:policy-boundary-regressions.cjs" > "$work/$rev/check.cjs"
  git show "$current:signoff-booking-regressions.cjs" > "$work/$rev/signoff.cjs"
  node --test "$work/$rev/check.cjs" "$work/$rev/signoff.cjs"
done
```

[Local browser checks and Node log](https://github.com/punith2625158-afk/briefready/actions/runs/52251998050) used Ubuntu, Node 22 and Python 3.12. [Earlier a41cbf6 timing](https://github.com/punith2625158-afk/briefready/actions/runs/52251164729) for warm Chromium processing and DOM update took 2.1 ms median and 2.6 ms p95 over 90 development inputs repeated three times. Round 2 measured 1.4 and 1.8 ms in the same run. This excludes network, paint and typing. [Public browser checks](https://github.com/punith2625158-afk/briefready/actions/runs/52251998144) use 360 and 1280 px viewports, without a claim of physical device or screen reader coverage.

For the disclosed replay, use the [frozen inputs](https://github.com/punith2625158-afk/briefready/tree/c1d5bb924347caf19652db65d8ffd40a1342870f/qa/cross-industry-05c436c) and replace only the runner’s engine pin in the temporary copy. Both builds matched 98/98 authored labels and 2,000/2,000 generated labels, 410/410 expected blockers, zero extra blockers, 13,693/13,693 exact references and zero execution errors.

```sh
bank=c1d5bb924347caf19652db65d8ffd40a1342870f:qa/cross-industry-05c436c
git show "$bank/bank.json" > "$work/bank.json"
git show "$bank/generate-variants.cjs" | node > "$work/generated.json"
for rev in "$previous" "$current"; do
  git show "$bank/run.cjs" | sed "s/05c436c7e46c50cbc4e9192b59a0d28c74604735/$rev/" > "$work/run.cjs"
  node "$work/run.cjs"
  node "$work/run.cjs" "$work/generated.json"
done
```

## Complete feature list

- Capture: English request, input validation, exact quote evidence, confirmed/excluded/unclear/constraints/ownership, missing decisions, actionable deliverables and specific clarification questions.
- Analyze: contradiction and dependency review, source-backed holds, risk-first questions, scope comparison and user-supplied estimate comparison; per-deliverable readiness and separate project-level blockers.
- Verify delivery conditions: proposed acceptance checks, supported exact numeric thresholds, illustrative boundaries, clarification for unsupported or blocked criteria, local user observations and conservative invalidation when the effective request changes.
- Resolve: exact client-reply history, preview/accept/reject/undo, explicit append or replacement, separate evidence and immutable original.
- Share: concise editable brief, checklist and questions; collapsed full detailed evidence, copy a section/top five/all, print, text and redacted export with optional fingerprint; explicit editable JSON save and validated restore.
- Recover: empty input, malformed/oversized import rejection, stale preview rejection, unsaved-work and full-history-export warning, clipboard fallback, bounded processing.
- Access: responsive mobile/desktop and keyboard/source navigation; no login or API key.

## Architecture and implementation

The product serves plain HTML/CSS/JavaScript from Vercel. Parsing, conflict recognition, readiness, revisions and draft generation happen locally in the browser. Source spans remain associated with their original request or separately reviewed reply. Modules: see [README architecture](../README.md#architecture). No server-side client analysis, paid model, external data flow or persistent account is necessary.

Security features include a restrictive static CSP with no outbound application connections, text-only untrusted rendering, input and history bounds, validated imports and revision replay. Explicit JSON exports are unencrypted. Redaction and approval handling are not security certifications or legal authorization.

## Measured evidence and limits

| Evidence | What was measured |
| --- | --- |
| [Latest source qualification](https://github.com/punith2625158-afk/briefready/actions/runs/52251998050) | 2,039/2,039 Node entries, no failed, cancelled or skipped tests, plus logic/semantic and browser workflow. |
| [1,030-case development replay](https://github.com/punith2625158-afk/briefready/blob/70f2e36b60d3e6123c722cf84b1e0a2e805f383f/qa/cross-industry-05c436c/replay-28d4c16/README.md) | **Pinned to earlier bba8e4d**, not rerun on ca1cbf5. Across 30 authored briefs, 92/98 targeted labels and 442/442 exact references; across 1,000 generated English variations, 1,872/2,000 targeted labels, 322/400 expected blocker hits, 13,196/13,196 exact references, no execution errors. Baseline 1,790/2,000 and 260/400 respectively. These are disclosed regression cases, not independent human truth or general accuracy. |
| [10-million property checks](https://github.com/punith2625158-afk/briefready/blob/30d34b154797c29bad41d46c18ae8510b361f77c/qa/GENERATED_10M_RESULTS.md) | Historical fbd319e: 10,000,000/10,000,000 generated checks across 20 shards; not 10 million unique users, real briefs, browser journeys or security tests. |
| [Accessibility/timing pilot](https://github.com/punith2625158-afk/briefready/blob/audit/pinned-browser-quality/qa/PINNED_BROWSER_QUALITY_RESULTS.md) | Historical 6052725: 12 automated axe states, zero detected violations; nine node instances need manual contrast review. Local click-to-second-frame median about 51 ms (360/1280px). No WCAG certification or field performance claim. |

The readiness engine recognizes bounded English. Broader dependency variants, implicit actor approval, mixed scopes and unfamiliar terminology remain limitations. Earlier disclosed replays missed dependency and approval cases; the latest version-pinned replay below passes all defined labels. Novel phrasing and missing information remain genuine limits. The UI asks for clarification when possible; this is a planning aid, not an approval system. Full manual accessibility review, independently annotated semantic corpus, independent human usability testing and penetration testing remain pending.

## Roadmap

These are measurable targets, **not achieved results**.

| Horizon | Priority | Acceptance target |
| --- | --- | --- |
| 30 days | Real user adoption & workflow fit | Approx. 20 target users; report independent task completion (aim at least 95%), SUS (aim at least 90), task time and errors vs manual brief preparation. |
| 60 days | Generalization and accessibility | Freeze 1,000 independently annotated briefs, separate development set, target 99% accuracy and 100% valid evidence refs on that defined bank. Manual WCAG 2.2 AA review incl. keyboard, focus and screen-reader behavior. |
| 90 days | Secure collaboration | Threat-model and independently test opt-in encrypted local persistence and multi-reviewer decision trails. Preserve private offline use; no unencrypted automatic client storage. |

### Roadmap execution gates

| Horizon | Dependencies and approach | Complexity / principal risk | Validation and customer benefit |
| --- | --- | --- | --- |
| 30 days | Recruit freelancers and small teams; freeze representative tasks and compare with manual preparation. | Medium; recruitment and selection bias. | Record unaided completion, errors, time and SUS with denominators; identify friction before expanding features. |
| 60 days | Freeze independent annotation guidelines and holdout corpus; review keyboard, focus, contrast and screen-reader behavior. | High; annotation disagreement and overfitting. | Report per-category precision/recall, evidence validity and disagreement; publish manual accessibility findings and retest fixes. |
| 90 days | Threat model opt-in encrypted persistence and reviewer identity before implementation. | High; key loss, unauthorized access and misleading approval claims. | Test recovery, access boundaries and offline compatibility; commission independent security review before enabling collaboration. |

Milestones depend on evidence from the preceding phase. The numerical targets above are aspirations, not guarantees; publish actual outcomes including failures.

## Judge evaluation protocol

Use the canonical product in a fresh browser session; do not rely on the developer's saved state. Suggested time budget: 30 seconds for the problem and original request, 60 seconds for conflicting evidence and a reviewed reply, 60 seconds for deliverable readiness and editable handoff, 30 seconds for release evidence and limitations.

Record whether the judge can independently locate the original evidence, distinguish a pending decision from confirmed scope, preview a correction before accepting it, identify a blocked deliverable, and export an editable review. Record task completion, elapsed time and errors separately. The three-minute budget is a proposed walkthrough, not a measured independent usability result. Use the qualified release only. A separate planner check is available: follow the [delivery verification example](../README.md#commercial-value-and-review-boundaries), inspect the recorded observation and revise the criterion. No independent human completion-time measurement is claimed.

## Submission checklist

| Official item | Where to find it |
| --- | --- |
| Working project | [Canonical public product](https://briefready-team-lion.vercel.app/) |
| Source-code repository | [Public repository](https://github.com/punith2625158-afk/briefready) |
| Final product PDF | [Report PDF](BriefReady_Round3.pdf); public copy at [Vercel](https://briefready-team-lion.vercel.app/BriefReady_Round3.pdf); report pins eda284e source; packaging and public parity are verified separately. |
| Complete features | Feature list above and PDF |
| Technical implementation | Architecture above and README |
| Changes after Round 2 | Three mapped commitments above |
| Testing notes | Version-pinned run links and measured results above |
| Product roadmap | 30/60/90-day targets above |
| Individual role / contribution | The participant must write both certificate lines in their own words truthfully. Do not submit an invented role or claim unaided engineering. |

Team Lion is a solo registered team. Purushothaman R is the product owner; ChatGPT/Codex substantially assisted design, code, tests, deployment and documentation. Team leader files one submission, not a separate submission per member. No official score, placement or submission receipt is claimed.

Round 3 runs from 26 Dec 2026 at 23:59 IST to 29 Dec at 23:59 IST. The chronology review below ends at 0df053c. To inspect later changes, run `git log --format='%H %aI %cI' 0df053c..HEAD` in a full clone. Preserve both dates and exclude pre-opening experimental work. The organizers determine eligibility.

## Reproduce the report and its illustrations

The generator `docs/generate_round3_pdf.py` uses five [Chromium captures and their checksums](evidence/b49b527/README.md) from the earlier b49b527 build at 1280×900 and 390×844. They illustrate the workflows at capture time. The current runtime is verified by the linked public browser run. Use Python with ReportLab and Pillow and the Inter regular/bold TrueType fonts (`Inter_400Regular.ttf`, `Inter_700Bold.ttf`). Generate to a temporary path to avoid accidentally overwriting the final artifact:

```sh
python -m pip install reportlab pillow
python docs/generate_round3_pdf.py --font-dir /path/to/Inter --output /tmp/BriefReady_Round3.pdf
```

Check page render, bookmarks, actual screenshot dimensions, selectable text and clickable evidence links, then verify the packaged public PDF bytes against the committed artifact. The PDF is not claimed to be a formally tagged accessible PDF.

## Historical material

[Archive before this refresh](https://github.com/punith2625158-afk/briefready/blob/6ff36caecc19b126e397ded5e23a1ec8281ccc73/docs/ROUND3_CURRENT.md) preserves the earlier release tables, CI links, and chronology. The records below retain their original version scope.

[Release evidence](ROUND3_RELEASE.md) · [Module audit](ROUND3_MODULE_AUDIT.md) · [Defect register](ROUND3_ELITE_DEFECT_REGISTER.md) · [Earlier verification index](ROUND3_VERIFICATION_INDEX.md). These preserve the development history, not an additional count of current results.

## Acceptance test planner

[PR #113](https://github.com/punith2625158-afk/briefready/pull/113) integrated the earlier [PR #109](https://github.com/punith2625158-afk/briefready/pull/109) candidate on qualified main and corrected fractional count thresholds that had no executable boundary cases. The planner extends the third commitment without changing the original promise. Observations are user-entered, not independent test executions or client approval.

| Requirement | Implementation | Reproduction / evidence | Qualification on 072bdbc |
| --- | --- | --- | --- |
| ATP-01 Exact criterion evidence | `dist/acceptance-planner.js`, plan | `node acceptance-planner-regressions.cjs`: mismatch/deduplication; `acceptance-planner-integration-regressions.cjs` integrated evidence | Pass |
| ATP-02 Numeric comparison | Same module, evaluate and boundaryCases | Fractional count, valid integer/decimal, compound rate and boundary assertions | Pass |
| ATP-03 Proposed verification display | `dist/app.js`, readiness panel | 19 against minimum 20 fails; 20 meets the numerical threshold, with user-supplied observation | Pass, four browser combinations |
| ATP-04 Observation retention and removal | `dist/app.js`, editable review export/import | Save through browser download, reload and restore exact value/evidence; remove observation and verify Not tested | Pass, four browser combinations |
| ATP-05 Change safety | `dist/app.js`, active observation keys | Review and accept 20→30 row criterion; prior result no longer current. Opposed criteria withheld and restored after undo in integration tests. | Pass, four browser combinations + integration tests |
| ATP-06 Restore integrity | Planner validator before workspace replacement | Reject malformed numeric results, blank observation evidence and duplicate active keys; current work remains intact | Pass, four browser combinations |

The actual browser test `qa/acceptance-planner-browser.py` passed on both [local CI](https://github.com/punith2625158-afk/briefready/actions/runs/52184295865) and the [public alias](https://github.com/punith2625158-afk/briefready/actions/runs/52184295875), Chromium and WebKit at 360/1280 px. Candidate planner testing was separately performed on exact `53e9f48` and repeated on merged runtime. PR115 then hardened imported observations. The initial planner change fixed 2/7 targeted development checks that previously failed; it does not establish universal semantic accuracy. The planner consumes existing mapped criteria rather than introducing a second classifier. Its decimal comparator uses scaled integers; supported bounds are deliberately limited. Fractional count thresholds, compound criteria and rates require clarification; performance measurements need specified measurement conditions. Any effective-request change conservatively invalidates observations, including unrelated edits. Local JSON files and text exports may contain private observations. No automatic test execution, authenticated evidence, independently measured outcomes or universal requirement interpretation is claimed.

Reproduce: `node acceptance-planner-regressions.cjs`; `node --test acceptance-planner-integration-regressions.cjs`; `python qa/acceptance-planner-browser.py`. Run the same browser test against production via `BRIEFREADY_TEST_URL=https://briefready-team-lion.vercel.app`. Dedicated workflow: `.github/workflows/acceptance-planner.yml`.

### Historical qualification checkpoint

Original planner candidate `7c98fa8fe9257a137c71c3601d8363dd9bb3d3f8` passed [focused checks](https://github.com/punith2625158-afk/briefready/actions/runs/52154965733) and [security](https://github.com/punith2625158-afk/briefready/actions/runs/52154965597), but [full functional CI](https://github.com/punith2625158-afk/briefready/actions/runs/52154965567) failed because a convergence browser selector matched parent and nested summaries. Correction `c041861f` scoped the locator to the direct child, preserving assertions. Earlier candidate security run [52154895789](https://github.com/punith2625158-afk/briefready/actions/runs/52154895789) and these checkpoints are historical, superseded by the exact merged production qualification above.

### Historical observation integrity and measurement scope

PR [#118](https://github.com/punith2625158-afk/briefready/pull/118) was merged as [af3e66e](https://github.com/punith2625158-afk/briefready/commit/af3e66e37e06484968787dd9edddc34e804cb15b), with exact production metadata and all five push workflows successful: [full](https://github.com/punith2625158-afk/briefready/actions/runs/52194198665), [security](https://github.com/punith2625158-afk/briefready/actions/runs/52194198568), [parity](https://github.com/punith2625158-afk/briefready/actions/runs/52194198688), [planner](https://github.com/punith2625158-afk/briefready/actions/runs/52194198668), and [public browser](https://github.com/punith2625158-afk/briefready/actions/runs/52194198663). Full job 161400709827 passed 1,848/1,848 with zero failures, cancellations or skips. At that historical checkpoint the report PDF pinned 072bdbc; the later report pinned fe64deb; the current report pins 0df053c.

| Candidate gate | Behavior | Reproduction |
| --- | --- | --- |
| ATP-07 Measurement scope | A threshold followed by a qualification, rate, extra acceptance condition or undefined percentage metric requires clarification; unsupported precision fails closed. | Integrated workflow cases for contextual wording and standalone bounds; seven previously misleading examples reproduced and corrected locally. |
| ATP-08 Historical observations | Scope changes retire observations into clearly labelled historical evidence. Undo does not reactivate them; review JSON and full text retain history, with a combined 100-observation limit. | Archive shape, malformed comparator and long escaped-source restore tests; browser lifecycle covers change, save, restore and undo. |
| ATP-09 Unrecorded input protection | Preserve in-tab input while its criterion stays current; require Record or Discard before an editable backup; warn before scope-changing actions may discard it. | Browser lifecycle checks blocked backup, discard and restored value. |

Local source validation: focused planner assertions passed; 26/26 integrated Node tests passed on Node 24.24.0; application/engine syntax checks and Python browser-script compilation passed. These are developer-authored automated cases, not independent human or delivery tests. Exact merged CI and public deployment parity passed as above. Percentage thresholds deliberately remain unqualified until the measurement context can be represented; historical observations are not validated against the implementation and do not establish approval. Unrecorded input is not exported. The historical release measurements above remain unchanged.


### Historical: scoped alias correction — local candidate qualification

The frozen cross-industry bank was replayed against exact af3e66e and the two-alias local correction. The engine recognized the feature itself but omitted explicit graph/work-approval gates when the target was “file uploads” (plural) or the approver was a specific officer. Exact alias normalization and existing bounded actor grammar were corrected; no new work inferred from mere mentions. Eight newly authored tests reproduced seven failures on af3e66e; all eight passed after correction. The complete local Node suite passed 1,856/1,856 (Node 24.24.0).

| Frozen development replay | af3e66e | Local correction |
| --- | ---: | ---: |
| 30 authored targeted labels | 92/98 | 92/98 |
| 30 authored expected blockers | 6/10 | 6/10 |
| 1,000 generated targeted labels | 1,872/2,000 | 1,950/2,000 |
| 1,000 generated expected blockers | 322/400 | 400/400 |
| Targeted required-state false positives, generated | 78 | 0 |
| Exact source references, all cases | 13,638/13,638 | 13,848/13,848 |

All prior passing target states and expected blockers remained passing; zero execution errors. Fifty extra generated blocker labels remain, and four authored expected blockers remain missed; these are targeted synthetic regression results, not general accuracy or human ground truth. The disclosed matrix was used to diagnose the aliases, so it is not an independent holdout. Reproduce using frozen [runner and cases](https://github.com/punith2625158-afk/briefready/tree/c1d5bb924347caf19652db65d8ffd40a1342870f/qa/cross-industry-05c436c), changing the pinned module source to the specified revision; use `node --test scoped-alias-regressions.cjs` for focused regressions. Subsequent qualification and replay are documented below.


### Historical release: consolidated scope, limits and recovery

[PR #122](https://github.com/punith2625158-afk/briefready/pull/122) retains the isolated date correction and its verified browser navigation, improves excluded prerequisite and non-commissioning logic, prevents question-only reminders becoming confirmed work, compares supported numerical bounds exactly, and guides the reviewer back to unrecorded observations. The previous browser assertion expected an implementation hold for conflicting launch dates: the new regression verifies the distinct Launch hold, both exact source buttons, and an independently actionable Website checklist item. Work approval, ownership, non-integer counts, cross-unit durations, restore rejection and undo remain controlled.

Frozen disclosed development corpus from [this versioned archive](https://github.com/punith2625158-afk/briefready/tree/c1d5bb924347caf19652db65d8ffd40a1342870f/qa/cross-industry-05c436c) was replayed against exact `87a7318631ffff4ad6b1661f392f38ac844d9b09` and exact `d3ae732fbd3d2d507260d8d14e84c7f201949e16`; the merged `fe64deb` tree is byte-identical to the latter. The bank is disclosed and used for development, not an independent held-out human evaluation.

| Defined evaluation | Prior 87a7318 | Historical fe64deb |
| --- | ---: | ---: |
| Authored targeted labels (30 briefs) | 92/98 | 98/98 |
| Authored expected blocker labels | 8/10 | 10/10 |
| Generated targeted labels (1,000 variants) | 1,950/2,000 | 2,000/2,000 |
| Generated expected blocker labels | 400/400 | 400/400 |
| Additional blocker labels | 54 | 0 |
| Exact source references | 13,866/13,866 | 13,693/13,693 |
| Execution errors | 0 | 0 |

[Per-case replay evidence](evidence/fe64deb/replay.json) records exact bank hashes, target states and blocker results. No earlier passing targeted label or expected blocker regressed. The reference count varies with the output, not an error. Run the archive's `generate-variants.cjs` and `run.cjs` with the pinned source revision substituted (set `BR_REPO` to the checked-out repository); run `node --test launch-date-scope-regressions.cjs scope-decision-regressions.cjs acceptance-bounds-regressions.cjs` for new cases. These results do **not** establish perfect accuracy, human usability, independent security testing or a competition score.

Window audit at fe64deb: 250/250 post-frozen-Round-2 reachable commit author and committer timestamps inside 26 Dec 23:59–29 Dec 23:59 IST, earliest 27 Dec 00:04:40 and latest 28 Dec 09:11:25 IST. The 16 pre-opening experimental commits were excluded; this is chronology evidence, not a guarantee of organizer eligibility.


## Historical runtime 0df053c and concise output

The user asked for less clutter. PR124 makes default Brief and Checklist concise while retaining exact source evidence, critical holds, explicit constraints and responsibilities, reopened decisions and the full questions list. Detailed generated evidence is collapsed by default and copyable; the editable draft and full-history exports remain separate. Two omissions (report recipient/time and reopened page-name warning) were reproduced in the browser and fixed before release.

PR125 added 64 focused checks on page-bound direction, incompatible intervals, optional or excluded payment feature/integration. PR126 added 21 focused checks covering pending global written approval, design prerequisite for development, passive production-data export exclusion versus an export order, guest checkout versus mandatory customer login, fully offline app versus online-only API calls, and distinct notification channels. See [adverse probe](evidence/3fba288/strong-mistakes.md) and [policy recovery](evidence/89a8e58/policy-recovery.md). The explicitly reproduced examples pass; this does not prove arbitrary paraphrases or role/resource inference.

Fresh replay on exact b49b527 (runtime tree matches 0df053c) used the same frozen, disclosed 30 authored + 1,000 generated requests:

| Defined check | Result |
| --- | ---: |
| Authored / generated target labels | 98/98 and 2,000/2,000 |
| Authored / generated expected blocker labels | 10/10 and 400/400 |
| Extra blocker labels | 0 |
| Exact source references | 13,693/13,693 |
| Execution errors | 0 |
| Full → compact brief words | 406,388 → 89,521 (−77.97%) |
| Full → compact checklist words | 74,159 → 36,809 (−50.36%) |
| Brief shorter / identical actionable task lines / full questions equal | 1,030/1,030 each |
| Critical questions retained | 414/414 |

[Reproducible summary, procedure, and screenshots](evidence/b49b527/README.md). This is a disclosed development replay and projection comparison, not independent human accuracy or time-savings measurement.

Window audit at runtime 0df053c: 259/259 post-frozen-Round-2 new reachable Git author and committer timestamps inside the official window (27 Dec 00:04:40 to 28 Dec 11:28:23 IST); no overlap with the 16 pre-opening experimental commits. This is timestamp and ancestry evidence, not an organizer eligibility ruling.
