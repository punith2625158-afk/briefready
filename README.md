# BriefReady

**[Try BriefReady](https://briefready-team-lion.fitpeacock64.chatgpt.site/)** · [Build report](docs/BriefReady_Round2.pdf) · [One-minute review](docs/JUDGE_GUIDE.md) · [Test cases](qa/scenarios.json)

Team Lion · CodeUnited India 2026 · Round 2

Freelancers can check a client message before agreeing to a scope of work. BriefReady separates required work from exclusions, unclear phrases and missing decisions. Every quoted finding links back to the exact text in the original message.

## Try a tricky request

> Build a simple appointment page. Collect name and email. Send reminders, but never send email.

Select **Try a 30-second example** or paste the text and press **Review request**. The first question asks which channel is allowed for reminders. The client asked to collect an address and explicitly ruled out outbound email.

1. Select **Outbound email · Excluded** to highlight the exact phrase.
2. Click **Hold** beside **Reminders**. The task moves to **Unclear** and leaves the generated checklist. The first question now checks whether reminders belong in scope. **Resume** reverses the decision.
3. Edit **Brief**, **Checklist** or **Questions**. Changes persist while you switch sections. Copy one section, the top five questions when there are more than five, or the whole review. Print and plain-text export include the unchanged request.

## Run the project

Open `dist/index.html` in a browser or serve the folder locally.

```sh
python -m http.server 8080 --directory dist
```

Visit [localhost:8080](http://localhost:8080). No account, runtime packages, backend, API key or build step is needed. The five application files under `dist/` can be published together on a static host.

## How a finding becomes a task

| File | Responsibility |
|---|---|
| [review.js](dist/review.js) | Separate clauses, mask URLs and email addresses during matching, verify quotes against UTF-16 offsets, check polarity and uncertainty, and rank open decisions. |
| [drafts.js](dist/drafts.js) | Build a brief, task list, questions and export text from the same records. Mark manual edits separately. |
| [app.js](dist/app.js) | Coordinate evidence selection, holds, draft state, clipboard fallback, text download and print. |
| [index.html](dist/index.html) and [app.css](dist/app.css) | Provide labeled controls, keyboard navigation, mobile layout and print styling. |

Only required items become generated checkboxes. Confirmed exclusions, responsibilities and constraints are separate. A held item keeps its quote and is temporarily removed from active work. Holds operate on a category or individual contact field. They rebuild all three drafts, with a confirmation before discarding manual edits. Free-text edits affect just one draft. The original message and findings stay unchanged. Edited exports include a verification label.

## Reproduce the tests

Use Node.js 20 or later. The Python browser suite needs the packages listed in [requirements-test.txt](requirements-test.txt).

```sh
node --test security-regressions.cjs tests.cjs audit-regressions.cjs benchmark.cjs generated-audit.cjs decision-regressions.cjs contact-field-regressions.cjs handoff-regressions.cjs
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

```text
Client request -> clause analysis -> evidence-backed findings
                                  -> conflicts and open decisions
                                  -> required-only tasks
                                  -> editable brief / checklist / questions
```

The original request is the source of truth. Evidence offsets must reproduce the exact quoted substring. Unclear or excluded requirements must not silently become tasks. Approval-dependent features remain unclear until the client resolves the prerequisite. Oversized or excessively dense requests fail closed. Suspicious markup, instruction overrides and selected invisible control characters are quarantined for review; legitimate multilingual input may also trigger this safeguard.

## Release verification

| Check | Evidence |
|---|---|
| Full repository validation | [GitHub Actions](https://github.com/punith2625158-afk/briefready/actions) |
| Security and deterministic stress tests | [security-regressions.cjs](security-regressions.cjs) |
| Production browser smoke | [Successful live run](https://github.com/punith2625158-afk/briefready/actions/runs/50810153659) |
| Deployment integrity and HTTP headers | [Release gate](.github/workflows/live-verification.yml) |

The seeded stress test covers 5,000 generated mixed requests, each evaluated twice for deterministic output, exact evidence, task uniqueness and other structural invariants. It is not a measure of human-rated semantic accuracy.

Production browser checks cover 320, 360 and 1280 pixel viewports. Automated keyboard checks do not establish WCAG conformance or replace manual screen-reader testing.

**Known release limitations (21 December 2026):** the live JavaScript and CSS matched the repository, but HTML differed and five expected HTTP security headers were missing. The existing host must be configured to supply those headers. The repository includes a Vercel configuration for compatible hosting, but that configuration does not control the existing host. Do not treat a passing browser smoke test as proof of full production security.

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
