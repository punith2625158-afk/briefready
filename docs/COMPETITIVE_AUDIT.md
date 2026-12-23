# BriefReady — independent pre-submission audit

**Team Lion · CodeUnited India 2026, Round 2 · 23 December 2026**

This is engineering evidence, not an organizer score or a promise of placement. The published reference release at the time of this audit was `eebafa3d56952fd0105c16eecbbec84d841186d6`. The follow-up fixes are tested separately before promotion.

## Acceptance and evidence

- Production and backup each served all six runtime files and the canonical submission PDF byte-for-byte from that release; all nine configured security headers were present.
- [Core CI](https://github.com/punith2625158-afk/briefready/actions/runs/51307770125): 1,228 Node test entries passed, 10,000 generated checks (9,400 distinct inputs), 16 curated semantic briefs with 16 exact task sets and 45 exact quotes; phone/desktop plus Chromium and WebKit mobile touch, rotation and clipboard-failure regressions passed. [Security regressions](https://github.com/punith2625158-afk/briefready/actions/runs/51307770085) and [public deployment verification](https://github.com/punith2625158-afk/briefready/actions/runs/51307770049) passed.
- An independent simulated judge used the live app: exact source evidence, dependency paths, hypothetical comparison without mutation, editing, and clipboard payload all worked. This is browser automation, not a study of human participants.
- The fixture scores cover only their respective labeled samples; generated variants are not independently labeled briefs. No claim is made about population-level precision, recall or a calibrated confidence probability.

## Prioritized findings and acceptance criteria

| Priority | Reproduced input / issue | Root cause | Acceptance criteria |
|---|---|---|---|
| High | `Build a dashboard. Send a weekly email report to teachers every Friday at 4pm.` | Direct recurring report command omitted the report; date classifier treated cadence as deadline | Dashboard and report tasks, exact recipient and cadence; project deadline distinct when needed; do not confirm prohibited delivery. Merged in [PR 24](https://github.com/punith2625158-afk/briefready/pull/24), live on reference release. |
| High | `Build an app. Use no external APIs. Integrate Stripe.` | API token misclassified as app exclusion; provider integration treated as ready | App stays confirmed; external API restriction and exact provider wording retained, integration held for clarification; independent checkout survives. Targeted regression. |
| High | `Build a dashboard. Do not store student names. Store teacher names.` | Storage verb collided with shop feature, conflating unrelated data scopes | Distinct bounded named-field storage, real same-field or global storage restrictions block unsafe work; online-store scope remains independent. Targeted regression. |
| High | `Build a dashboard. Only administrators can export CSV. Managers can export CSV.` | Role-qualified exclusive permission lost its full source wording and membership uncertainty | Preserve role/format scope; ask whether manager is included/exception, do not infer hierarchy or suppress unrelated format. |
| Medium | `Build a dashboard. No payment processing. Add a payment history table.` | Historical display and transaction processing conflated | Do not infer transaction processing from a read-only display. Requires separate semantic validation; retained as residual risk. |

These examples are adversarial development regressions, not a held-out evaluation dataset. Continue broader independent evaluation across unfamiliar domains without overfitting.

## Fair positioning

- [QRA QVscribe features](https://qracorp.com/qvscribe-features/) describe deterministic rule checks and text-level evidence. Rule-based explainability is established, not unique to BriefReady.
- [IBM DOORS Next traceability](https://www.ibm.com/docs/en/engineering-lifecycle-management-suite/doors-next/7.2.0?topic=requirements-traceability) documents requirement links, traceability and change impact in a lifecycle system. Dependency and impact analysis are established techniques.
- [Keeping Engineers in the Loop: Explainable Requirement Defect Screening](https://ieeexplore.ieee.org/abstract/document/11677830) describes explainable requirement defect screening. Context-sensitive judgments still benefit from review.

BriefReady's defensible **positioning** is a lightweight, browser-local intake-to-handoff experience at the point when a client's scope is still vague. It combines exact source evidence, blocked tasks, dependency reasoning and reversible what-if review without login or external AI requests. This is a workflow emphasis, not a novelty or superiority claim. No head-to-head performance benchmark against these products was run.

## 90-second judge demonstration (live replay verified)

Paste: `Build a dashboard. Add login. Export depends on login. Notifications depend on export. No login. Collect email addresses. Never send email.`

1. 0–15 s: review the raw client request.
2. 15–30 s: show confirmed dashboard/contact field, excluded outbound email, and exact source quotations.
3. 30–45 s: follow Login → Export → Notifications. Point to the two downstream blocked requirements and the clarification question.
4. 45–65 s: use the scope comparison, removing only `No login.`. Show all three blocked groups moving to confirmed in the hypothetical, with the original unchanged. The newly confirmed login still introduces a missing access-rule decision.
5. 65–80 s: return to the original review, edit the brief and copy the result.
6. 80–90 s: explain that the rules intentionally ask rather than silently assume. This is English symbolic screening, not general language understanding, and hypothetical analysis is not client authorization.

## Independent internal review

A strict simulated judge rated the reference release **89/100** using an unofficial rubric: mandatory workflow 40/40, accuracy 14/20, reliability 14/15, usability 8/10, technical 9/10, submission evidence 4/5. The deductions reflect reproduced scope defects, lack of real participant evaluation, narrow grammar and unverified original proposal/submission. Re-evaluate any newly published release separately; do not award 99+ from test counts.

## Reproduction

```sh
node --test tests.cjs audit-regressions.cjs benchmark.cjs generated-audit.cjs decision-regressions.cjs contact-field-regressions.cjs named-page-regressions.cjs handoff-regressions.cjs launch-approval-regressions.cjs requirement-state-regressions.cjs
node expanded-audit.cjs
STRICT_SEMANTIC_GATE=1 MIN_SEMANTIC_RECALL=0.98 node qa/semantic-review.cjs
node qa/domain-challenge.cjs
```

The 8-case author-labeled cross-domain diagnostic benchmark is supplementary, not an independent holdout. Production smoke, security and release-parity checks are linked in GitHub Actions.

### Follow-up candidate validation

The three high-priority scope defects above were reproduced as failing tests first. The candidate corrects explicit external API restrictions, bounded student/teacher name-storage statements, and same-format exclusive role grants. Six new regression tests passed with their positive/negative controls; the combined local suite reports 1,234 passes, zero failures; the generated 10,000 checks pass; 16/16 curated task sets and 45/45 quotes pass. The supplemental 8 author-labeled domain cases pass as well. These are local results for the candidate code, before final combined CI and deployment. The grammar intentionally does not infer arbitrary user roles or classify every storage expression; the payment-history issue remains open.
