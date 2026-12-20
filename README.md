# BriefReady · Team lion

[Open the review workspace](https://briefready-team-lion.fitpeacock64.chatgpt.site)

CodeUnited India 2026 • Round 2. Open dist/index.html directly or serve dist with any static server. No installs, login or API keys. Run node tests.cjs with Node 20+.

Paste one English client message or select an example. Review findings, select evidence and edit the three draft sections. Copy them separately or together, or print to PDF. Edits stay separate from source evidence. Copy before refreshing.

## Implementation

HTML, CSS and plain JavaScript. review.js splits clauses, matches a limited English vocabulary and records exact source offsets. It flags common qualifiers, exclusions and conflicting counts. Required features activate follow-up rules. Questions are deduplicated by decision key and ranked by fixed priority. The first five are editable and the rest appear under Findings. The page renders client text as text nodes. No client text leaves the tab through application requests.

## Boundaries and disclosure

Round 1 proposed a hybrid model. This build uses the planned local rules fallback for reproducibility and privacy. It can miss implied meaning, unfamiliar deliverables, mixed negation, repeated terms, names, complex dates and previously answered questions. Verify every output. No language model runs in the app. ChatGPT/Codex assisted with planning, implementation, documentation and tests. No external UI packages or datasets.

## Round 3 commitments

1. Clarification resolution: record client answers with separate evidence and preview checklist changes for approval.
2. Cross-clause scope conflict graph: compare quantities, timing and exclusions, show both quotes and pause affected tasks.
3. Explainable readiness and acceptance checks: identify missing owners, success conditions and blockers per deliverable; evaluate on unseen cases.

### Safety and regression checks
- Contact fields do not imply permission to send email. An excluded email channel stays out of the checklist; unspecified reminder channels are asked about, not invented.
- Client text is analyzed locally, without client-text API calls or local/session storage. Clear removes generated text and evidence from the interface. Ask for consent before using real client text in any shared demo.
- Run the existing and new logic checks: `node --test tests.cjs audit-regressions.cjs`.
- Browser regression: install Python Playwright and its Chromium with `playwright install chromium` (or set `CHROMIUM_PATH`); run `python audit-browser.py` from this directory.
- Verified locally at 360px and 1280px; test the actual deployment and PDF/repo links signed out before entering them in the organizer form.
- The rule-based classifier is intentionally conservative and cannot interpret every client request. Always review tentative classifications and the editable final brief before sharing.

### Judge demo and repeat checks
Choose **Clinic: email restriction** in the example selector, then click **Review request**. The preview distinguishes data collection from permission to send email. Click a finding to highlight its evidence; edit the resulting checklist and copy it. All examples are synthetic.

GitHub Actions runs the logic tests and narrow/desktop Chromium tests on each push and pull request once this source tree is committed to a repository. CI requires no model API key. [See GitHub Actions for this repository](https://github.com/punith2625158-afk/briefready/actions). Public app, source repository and the updated PDF are separate submission links.

## Round 2 release candidate
Run `node --test tests.cjs audit-regressions.cjs benchmark.cjs`; 111 checks cover the original suite, targeted regressions, formatting variants and boundaries. The benchmark is 12 human-reviewed synthetic scenarios, not a population accuracy claim. The release has no runtime dependencies. See `docs/BriefReady_Round2.pdf` for implementation and limitations.

### Judge launch and generated audit
Click **Try a 30-second example** to generate a working brief immediately. It asks before replacing an existing request or edited draft.

Run `node --test generated-audit.cjs` for 1,000 generated cases (20 scoped scenarios × 5 context prefixes × 10 text presentations). Assertions cover evidence offsets, exclusion and ambiguity handling, task consistency, and relevant missing decisions. These are deterministic regression cases, not 1,000 independently labeled requests, a security audit, or a population accuracy estimate.

Run `node expanded-audit.cjs` to replay the 10,000-case investigation. The classifier now distinguishes positive booking availability from exclusions, identifies form fields and destinations separately, and requires usable dashboard metric and source evidence. The 10,000 executions vary 25 synthetic base scenarios; they are not a population accuracy measure. The app still runs locally and uses no hosted AI for client briefs.
