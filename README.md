# BriefReady

**CodeUnited India 2026 · Team Lion · Purushothaman R (solo finalist)**

[Open the public product](https://briefready-team-lion.vercel.app/) · [Final product report](docs/BriefReady_Round3.pdf) · [Round 3 implementation and test evidence](docs/ROUND3_RELEASE.md) · [Latest module audit](docs/ROUND3_MODULE_AUDIT.md) · [Round 2 report (archived)](docs/BriefReady_Round2.pdf)

BriefReady turns a pasted English client request into an editable, evidence-linked handoff. It helps freelancers identify unsupported commitments before they quote or begin work. It runs on the browser without an account, server-side analysis, model API or key.

## Documentation map

| Audience | Start here | Purpose |
| --- | --- | --- |
| Judges | [Round 3 product report](docs/BriefReady_Round3.pdf) | Version-pinned product narrative and competition deliverables |
| Judges and reviewers | [Round 3 release evidence](docs/ROUND3_RELEASE.md) | Implementation evidence, known limitations and roadmap |
| QA and maintainers | [Module audit](docs/ROUND3_MODULE_AUDIT.md) | Subsequent fixes, test evidence and release qualification |
| Judges and reviewers | [Verification index](docs/ROUND3_VERIFICATION_INDEX.md) | Version-pinned evidence, test commands and qualification limits |
| Judges and QA | [Adversarial release qualification](docs/ADVERSARIAL_RELEASE.md) | Reproduced defects, client handoff and recovery acceptance gates |
| Engineers | [Elite defect register](docs/ROUND3_ELITE_DEFECT_REGISTER.md) | Adversarial findings and defect tracking |
| Historical reviewers | [Round 2 report](docs/BriefReady_Round2.pdf) | Archived commitments and earlier submission |

### Reading the evidence

- **Product report:** a historical, version-pinned snapshot, not proof of the latest deployment.
- **Release and module audits:** consult the recorded commit, test scope and outcome before attributing results to a release.
- **Defect register:** distinguish suspected weaknesses from reproduced defects and verified fixes.
- **Live product:** use the public Vercel link above for hands-on evaluation; compare its deployed revision with GitHub before claiming release parity.

## Try the complete journey

1. Paste `Build a three-page website. Build a five-page website. Add a contact form.` and select **Review request**. Both page-count clauses appear under **Start here**. The website is held; the independently requested contact form stays in the checklist.
2. Choose **Resolve page count**. Enter `Make it five pages.`, select **Replace previous page count**, and select **Preview changes**. Inspect the before/after facts, changed checklist and original evidence.
3. Accept. The website enters the checklist with five pages. The original request remains unchanged. Select the new Pages finding to inspect its separate reply source.
4. Select **Answer next question**. Enter `Include Home, About, Services, Pricing and Contact pages.` Preview and accept. A later increase to seven pages asks for the two missing names.
5. Choose **Undo last accepted reply** to reopen that decision; undo again to restore the original page conflict. The history distinguishes accepted, rejected and undone messages.
6. Edit, copy, print, export redacted text with a fingerprint, or save an editable review file. Reload clears tab memory by design. Restore an editable JSON file only when you choose to do so.

### Second demo: resolve a late prerequisite without assuming approval

Select **Try release blocker demo**, or paste:

> Build a three-page website. Launch date must be January 4, 2027. Launch requires approved page copy from Priya. Priya will deliver approved page copy January 8, 2027.

Inspect both source dates and the held launch, then record the client’s reviewed reply changing three pages to five. Preview the actual before/after checklist. Use **Replace one source clause** to move the launch to January 10 and add the acceptance wording that each page must have a unique title. The timing conflict is resolved; the copy approval is still required. The ledger retains original wording, accepted/rejected/undone replies and exact source offsets.

**Implementation readiness** reports five evidence-backed checks per detected deliverable: explicit scope, acceptance wording, testability, delivery accountability and prerequisites. Input provider is distinct from delivery owner; recorded acceptance evidence remains bound to the specific deliverable, project-wide blocking issues and blocked deliverable checks are reported separately. Coverage is not a probability of success, actual test execution or authenticated approval.


## Implemented features

- Pasted English request, deterministic structured review, exact source evidence, confirmed/excluded/unclear/constraint/owner findings and missing-decision questions.
- Editable project brief, deliverables checklist and client questions; copy a section, selected question shortlist or complete review; print and text export. **Preview client handoff** prepares a current-findings message without private reply history or archived drafts.
- Source-backed manual Hold/Resume, explicit prerequisite graph, cycle detection, quantity/date and scoped role/format/storage conflicts, plus non-destructive hypothetical scope comparison.
- Reviewed client replies with current/proposed checklist, explicit append/page-count/clause replacement, accept/reject/undo, immutable original, separate source evidence, and duplicate/stale preview refusal.
- Risk-first adaptive question sorting, marginal open-decision coverage per estimated effort and recalculation after an answer.
- Per-deliverable acceptance readiness, named input responsibility distinct from delivery accountability, measurable criteria, separate project-wide blockers and transparent check coverage.
- Explicit editable JSON save/validated restore, unsaved-work warning and best-effort redacted export with SHA-256 fingerprint.
- Responsive layout, source navigation via keyboard, clipboard failure fallback, local-only processing, bounded input and generated drafts, and restrictive security headers.

## Run locally

Requires Python 3 (static server) and a current browser. No runtime dependencies.

```sh
git clone https://github.com/punith2625158-afk/briefready.git
cd briefready
cp docs/BriefReady_Round*.pdf dist/
python -m http.server 8080 --directory dist
```

Open http://localhost:8080. For the production build (includes both PDF reports):

```sh
node -e "require('node:child_process').execSync(require('./vercel.json').buildCommand,{stdio:'inherit'})"
```

Use Node.js 22+ for regression tests, Python 3.12+ for the browser tests:

```sh
node --test *regressions.cjs tests.cjs benchmark.cjs generated-audit.cjs
node expanded-audit.cjs
STRICT_SEMANTIC_GATE=1 MIN_SEMANTIC_RECALL=.98 node qa/semantic-review.cjs
node qa/domain-challenge.cjs
node scenario-audit.cjs
node scope-audit.cjs
node novel-audit.cjs
node qa/round3-ordering.cjs
node qa/round3-disclosed-replay.cjs
python -m pip install -r requirements-test.txt
python -m playwright install --with-deps chromium webkit
python audit-browser.py
python qa/round3_browser.py
python qa/convergence-browser.py
```

Browser tests start their own local server. To run the new end-to-end test on the public alias, set `BRIEFREADY_TEST_URL=https://briefready-team-lion.vercel.app`. A fresh context has no stored client data or authenticated session.

## Architecture

```mermaid
flowchart LR
 O[Immutable original] --> E[Revision ledger]
 R[Client reply preview / accept] --> E
 E --> V[Effective source + exact offset map]
 V --> N[Rules and scope resolver]
 N --> G[Conflicts + explicit dependency graph]
 G --> Q[Adaptive questions + readiness]
 G --> D[Single report and editable drafts]
 Q --> D
 D --> X[Text / redacted / print / explicit JSON save]
```

- `dist/review.js`: bounded deterministic NLP rules; exact source spans, polarity, scoped quantities and permissions, cross-clause evidence, explicit graph with cycle and blocker propagation.
- `dist/scope-intelligence.js` + `dist/integrated-review.js`: evidence-backed cross-clause scope, permissions, quantities, temporal blockers and explicit dependency reconciliation; combines the existing analyzer with acceptance assessment.
- `dist/readiness.js`: per-deliverable coverage, testable criteria and evidence-linked prerequisite/input-owner responsibilities.
- `dist/workflow.js`: immutable original, separately sourced reply operations, preview/diff, validated replay, accepted/rejected/undone ledger, adaptive ordering and per-deliverable input/acceptance evidence.
- `dist/requirement-state.js`: source-backed lifecycle projection and counterfactual state/value comparison.
- `dist/drafts.js`: consistent brief/checklist/questions; manual edits marked; exports include source provenance.
- `dist/app.js`, `dist/index.html`, `dist/app.css`: responsive interface, source navigation, keyboard controls, holds, reply editor and explicit file import/export.
- `vercel.json`: static build and strict browser security headers; CSP disallows outbound application connections.

## Boundaries

The rule engine supports English requests, not arbitrary natural-language inference. It may miss implicit intent, unfamiliar terminology, mixed exceptions, cross-project context and ambiguous dates. Review every result with your client. Critical questions precede lower-risk questions; effort scores are transparent heuristics and not predicted human time. A linked but unrecognized answer can be recorded in history without silently closing the unresolved decision. The reviewer must explicitly verify client replies; the app cannot authenticate approvals. No task-level cryptographic signatures or server persistence are claimed. The application limits combined input to 8,000 UTF-16 code units and reply history to 24 events. A review that would exceed safe generated-draft bounds is refused before publication or acceptance; shorten a dense request. Use an explicit editable file for longer-lived work. Manual edits are drafts, not new confirmed evidence. Redaction is best-effort; inspect before sharing.

The [final product PDF](docs/BriefReady_Round3.pdf) is pinned to verified runtime [`29ddee0`](https://github.com/punith2625158-afk/briefready/commit/29ddee00758786928c3ff14f7d403a3013616d05), before documentation packaging. The earlier runtime `2315345` report remains [archived at its original repository snapshot](https://github.com/punith2625158-afk/briefready/blob/05c436c7e46c50cbc4e9192b59a0d28c74604735/docs/BriefReady_Round3.pdf). See the [verification index](docs/ROUND3_VERIFICATION_INDEX.md) for version-specific test results, release gates and known limitations.

See [Round 3 evidence, known limits and roadmap](docs/ROUND3_RELEASE.md). Round 2 records remain available in `docs/` and in Git history. The primary deployment is Vercel; the old Sites demo is not the final product.

**Assistance disclosure:** Purushothaman is the solo registered participant and product owner. ChatGPT/Codex provided substantial assistance with design, code, automated tests, deployment and documentation. No independent human usability study, penetration test or ranking guarantee is claimed.

Latest adversarial audit and defect register: [Round 3 elite defect register](docs/ROUND3_ELITE_DEFECT_REGISTER.md).
