# BriefReady

**Resolve ambiguous client requests before agreeing to scope.**  
CodeUnited India 2026, Round 3 · Team Lion · Purushothaman R (solo finalist)

[**Open the product**](https://briefready-team-lion.vercel.app/) · [**Product report (PDF)**](docs/BriefReady_Round3.pdf) · [**Release evidence & submission checklist**](docs/ROUND3_CURRENT.md)

BriefReady is a browser-based, privacy-first requirements review tool for freelancers and small software teams. Paste an English client request; it separates confirmed scope from unresolved decisions, cites exact wording, identifies conflicts and dependencies, and produces an editable handoff. It requires no account, model key, backend or database.

## Evaluate in three minutes

1. Open the website. Paste `Build a three-page website. Build a five-page website. Add a contact form.` and select **Review request**.
2. In **Start here**, inspect the conflicting page counts and their exact evidence. Notice that Website is held; Contact form remains actionable.
3. Select **Resolve page count**. Enter `Make it five pages.`, choose **Replace previous page count**, and select **Preview changes**. Review the before/after changes, then accept.
4. Answer the next eligible question with `Include Home, About, Services, Pricing and Contact pages.` Preview and accept. The preserved original and client reply are separately traceable. Use **Undo last accepted reply** to reverse the change.
5. Edit the concise brief, checklist or questions. Expand **Detailed analysis and evidence** to inspect or copy the full supporting analysis. **Copy all** shares the concise drafts with original source and reply history; print/download includes detailed analysis. Save an editable JSON review and restore it after reload. Use **Preview client handoff** to copy a current-findings message without private reply history; review before sharing. Full exports may contain rejected and undone replies; inspect before sharing.

For full source-linked findings, expand **All findings and missing decisions**; the initial review shows only the next important decision. For a second walkthrough, select **Dashboard: conflicting limits and owners** from **Try an example**. Copy the question about 20 rows minimum and 10 maximum. Replace the maximum with 30 in a client reply, preview the change and accept it. The next question asks who owns delivery. [Run the ten scripted scenarios](qa/decision-survey.md) to compare the behavior against the earlier release.

## Try a blocked checkout

Paste this request into the review.

> Add checkout. Checkout requires login, but login must not be included. The dashboard must display at least 50 rows and at most 20 rows. Add a contact form.

Checkout is on hold, Login is excluded and the dashboard limits conflict. The contact form remains in scope. Open **Add client reply**, choose **Replace several sentences together** and select the login dependency and dashboard limits. Enter this reply.

> Use guest checkout instead of login. Dashboard should show at most 50 rows.

Preview the exact sentences that will be retired. Accepting restores checkout without adding Login. Undo restores both original issues. Each replacement covers the entire selected sentence, including any other details in it. Select 2 to 12 sentences from the current request or accepted replies. Keep any still-applicable conditions in the new wording.

## What Round 3 delivered

| Original Round 2 commitment (report p. 4) | Final product behavior |
| --- | --- |
| [Client replies and approval](docs/ROUND3_CURRENT.md#three-commitments) | Interactive Client Clarification & Requirement Resolution Engine: preview, accept, reject and undo client replies; explicit revision and separate exact evidence. |
| [Cross-requirement conflict review](docs/ROUND3_CURRENT.md#three-commitments) | Requirement Dependency & Scope Conflict Intelligence: contradictions, approval prerequisites, dependency cycles, blocked work and change impact without modifying confirmed scope. |
| [Readiness by deliverable](docs/ROUND3_CURRENT.md#three-commitments) | Explainable Brief Readiness & Acceptance Validation System: five checks per deliverable, scope, evidence, testability, accountability and prerequisites. |

Also implemented: editable brief/checklist/questions; exact source navigation; risk-first questions; keyboard/mobile layouts; print, text copy, reversible holds, explicit save/restore; optional estimate comparison from user-entered values; best-effort redacted export. Approval is a reviewed record, not authenticated authorization.

## Commercial value and review boundaries

| Client wording | Risk before review | What to inspect in BriefReady |
| --- | --- | --- |
| Three-page website; later five-page website | Unagreed extra scope | Conflicting counts and reviewed replacement |
| Login depends on security review; notifications depend on login | Starting blocked work | Explicit dependency chain and prioritized question |
| Dashboard acceptance: at least 20 rows; at most 10 rows | Incompatible delivery expectations | Conflicting acceptance evidence and readiness hold |
| Dashboard acceptance: looks professional | Subjective acceptance dispute | Open testability check and measurable clarification |

These are illustrative review scenarios, not measured financial savings. The tool does not guarantee that every ambiguity is detected. Confirm scope, price, authorization and delivered work with the client.

**Try delivery verification:** paste `Build a dashboard. Dashboard owner: Alice. Dashboard acceptance: display at least 20 rows.` Open **Readiness, risks and acceptance tests**, select Dashboard in the readiness panel, then expand **Acceptance test planner**. Record 19 with a supporting observation; the threshold is not met. Change it to 20 and record again; it meets the threshold. Save an editable review, reload and restore it. A reviewed change of the criterion to 30 removes the old observation from the current review. Malformed measurement values, blank supporting observations and duplicate records are refused on import without losing the existing workspace. This is a proposed check and user-recorded result, not independent test execution or approval. [Verified planner workflow](docs/ROUND3_CURRENT.md#acceptance-test-planner).

## Run locally

The product uses plain HTML/CSS/JavaScript. Python 3 is sufficient to serve it.

```sh
git clone https://github.com/punith2625158-afk/briefready.git
cd briefready
cp docs/BriefReady_Round*.pdf dist/
python -m http.server 8080 --directory dist
```

Open http://localhost:8080. The production deployment uses the same static source and copies the two PDFs into `dist/` using the command defined in `vercel.json`.

## Test and verify

Use Node.js 22+ and Python 3.12+. Core and browser tests are independent of a model API or account.

```sh
node --test *regressions.cjs tests.cjs benchmark.cjs generated-audit.cjs
node expanded-audit.cjs
STRICT_SEMANTIC_GATE=1 MIN_SEMANTIC_RECALL=.98 node qa/semantic-review.cjs
node qa/domain-challenge.cjs
node qa/decision-survey.cjs
node qa/round3-disclosed-replay.cjs
python -m pip install -r requirements-test.txt
python -m playwright install --with-deps chromium webkit
python audit-browser.py
python qa/round3_browser.py
python qa/convergence-browser.py
python qa/acceptance-planner-browser.py
```

Browser tests start a local server. To target the public alias for the Round 3 or planner journey, set `BRIEFREADY_TEST_URL=https://briefready-team-lion.vercel.app` before running `python qa/round3_browser.py` or `python qa/acceptance-planner-browser.py`. See [the current release snapshot](docs/ROUND3_CURRENT.md) for exact tested commits, run logs, benchmark limitations, and live verification. Historical test totals are not additive.

## Architecture

BriefReady runs entirely in the browser. The original client message remains unchanged; only explicitly reviewed decisions affect the working brief.

**Analysis and review flow**

1. **Capture** — paste the original request; retain exact source evidence.
2. **Extract** — classify confirmed, uncertain and excluded scope using bounded deterministic rules.
3. **Check** — compare constraints, identify contradictions and trace blocked prerequisites.
4. **Review** — prioritize clarification questions, assess readiness and generate editable drafts and acceptance checks.
5. **Share** — copy, print or explicitly save the reviewed output.

**Revision loop:** A client reply is previewed and validated first. Accepting the revision returns to step 2 using the updated working request; undo restores the previous reviewed state. The original request is preserved. Acceptance observations are user-recorded, not independently verified.

**Module responsibilities**

| Module | Responsibility |
| --- | --- |
| `dist/review.js` | Bounded English rules, exact source spans and scoped facts |
| `dist/scope-intelligence.js` | Cross-clause conflicts, explicit dependencies and propagation |
| `dist/integrated-review.js`, `dist/readiness.js`, `dist/requirement-state.js` | Reconciled report, five readiness checks, lifecycle and scope comparison |
| `dist/acceptance-planner.js` | Evidence-linked proposed checks, bounded exact decimal comparisons and boundary examples |
| `dist/workflow.js`, `dist/drafts.js` | Immutable original, reviewed reply ledger, preview/replay, editable handoff and exports |
| `dist/index.html`, `dist/app.js`, `dist/app.css`, `vercel.json` | Interface, local file controls, static deployment and security headers |

## Boundaries and privacy

Review every result with the client. Deterministic English rules do not infer arbitrary intent. Readiness coverage is neither correctness nor completion, and no approval is authenticated. The app accepts 8,000 UTF-16 units of combined request text and 24 history events; an oversized or limited analysis is refused or shown as incomplete, rather than a reassuring percentage. User edits are drafts, not source evidence. User-recorded acceptance observations are not independently verified; any effective-request change invalidates them conservatively. Standard JSON files are readable and may include private observations and archived history. Redaction is best-effort. Check the client handoff before sending it.

**Save with a password** creates a separate encrypted `.brlocked` backup locally over HTTPS or localhost. Use the same restore picker and password to reopen it. Keep a separate copy of the password. There is no password recovery. Other downloads and clipboard contents remain readable.

The scope rules compare named load-time bounds in seconds and milliseconds separately from response time. Nested exceptions, implicit requirements and unfamiliar phrasing still need review. A privacy warning about chat retention asks for an approved handling policy. It does not determine compliance.

## Documentation

- [Advanced product intelligence](docs/ADVANCED_PRODUCT_INTELLIGENCE.md) — eight capabilities, reproduced examples, scoped regression evidence and limitations.
- [Adversarial release qualification](docs/ADVERSARIAL_RELEASE.md) — reproduced risks, recovery and current-scope sharing acceptance gates.
- [Current release, test evidence, roadmap and submission checklist](docs/ROUND3_CURRENT.md) — authoritative, version-pinned.
- [Final product PDF](docs/BriefReady_Round3.pdf) — judge-facing report.
- [Round 2 report](docs/BriefReady_Round2.pdf) — archived commitments.
- [Historical release evidence](docs/ROUND3_RELEASE.md), [module audit](docs/ROUND3_MODULE_AUDIT.md), [adversarial defect history](docs/ROUND3_ELITE_DEFECT_REGISTER.md), [verification index](docs/ROUND3_VERIFICATION_INDEX.md) — prior evidence and engineering detail; use their stated commits, not as today's results.

**Assistance disclosure:** Purushothaman R is the solo registered team member and product owner. ChatGPT/Codex substantially assisted design, implementation, automated tests, deployment and documentation. Human usability research, independent penetration testing and formal accessibility certification have not been conducted. No official score or ranking is claimed.
