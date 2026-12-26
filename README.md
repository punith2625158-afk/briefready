# BriefReady

**CodeUnited India 2026 · Team Lion · Purushothaman R (solo finalist)**

[Open the public product](https://briefready-team-lion.vercel.app/) · [Final product report](docs/BriefReady_Round3.pdf) · [Round 3 implementation and test evidence](docs/ROUND3_RELEASE.md) · [Round 2 report (archived)](docs/BriefReady_Round2.pdf)

BriefReady turns a pasted English client request into an editable, evidence-linked handoff. It helps freelancers identify unsupported commitments before they quote or begin work. It runs on the browser without an account, server-side analysis, model API or key.

## Try the complete journey

1. Paste `Build a three-page website. Build a five-page website. Add a contact form.` and select **Review request**. Both page-count clauses appear under **Start here**. The website is held; the independently requested contact form stays in the checklist.
2. Open **Add client reply**. Enter `Make it five pages.`, select **Replace previous page count**, and select **Preview changes**. Inspect the before/after facts, changed checklist and original evidence.
3. Accept. The website enters the checklist with five pages. The original request remains unchanged. Select the new Pages finding to inspect its separate reply source.
4. Choose an open decision such as **Who will provide the text, images and other content?** Enter `We will supply the copy and images.` and preview/accept. Open questions recalculate.
5. Choose **Undo last accepted reply** to reopen that decision; undo again to restore the original page conflict. The history distinguishes accepted, rejected and undone messages.
6. Edit, copy, print, export redacted text with a fingerprint, or save an editable review file. Reload clears tab memory by design. Restore an editable JSON file only when you choose to do so.

For delivery readiness, add explicit statements such as `Website input owner: marketing team. Website acceptance: contact page loads.` These attach to the named deliverable and do not create unrelated tasks.

## Run locally

Requires Python 3 (static server) and a current browser. No runtime dependencies.

```sh
git clone https://github.com/punith2625158-afk/briefready.git
cd briefready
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
python -m pip install -r requirements-test.txt
python -m playwright install --with-deps chromium webkit
python audit-browser.py
python qa/round3_browser.py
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
- `dist/workflow.js`: immutable original, separately sourced reply operations, preview/diff, validated replay, accepted/rejected/undone ledger, adaptive ordering and per-deliverable input/acceptance evidence.
- `dist/requirement-state.js`: source-backed lifecycle projection and counterfactual state/value comparison.
- `dist/drafts.js`: consistent brief/checklist/questions; manual edits marked; exports include source provenance.
- `dist/app.js`, `dist/index.html`, `dist/app.css`: responsive interface, source navigation, keyboard controls, holds, reply editor and explicit file import/export.
- `vercel.json`: static build and strict browser security headers; CSP disallows outbound application connections.

## Boundaries

The rule engine supports English requests, not arbitrary natural-language inference. It may miss implicit intent, unfamiliar terminology, mixed exceptions, cross-project context and ambiguous dates. Review every result with your client. Critical questions precede lower-risk questions; effort scores are transparent heuristics and not predicted human time. A linked answer that is not semantically recognized may be recorded by the reviewer for low-risk decisions; it never establishes formal client approval. No task-level cryptographic signatures or server persistence are claimed. The application limits combined input to 8,000 UTF-16 code units and reply history to 24 events. Use an explicit editable file for longer-lived work. Manual edits are drafts, not new confirmed evidence. Redaction is best-effort; inspect before sharing.

See [Round 3 evidence, known limits and roadmap](docs/ROUND3_RELEASE.md). Round 2 records remain available in `docs/` and in Git history. The primary deployment is Vercel; the old Sites demo is not the final product.

**Assistance disclosure:** Purushothaman is the solo registered participant and product owner. ChatGPT/Codex provided substantial assistance with design, code, automated tests, deployment and documentation. No independent human usability study, penetration test or ranking guarantee is claimed.
