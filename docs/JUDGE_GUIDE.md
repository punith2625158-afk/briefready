# BriefReady · Team Lion · Round 2

## Submission links

| Item | Link |
|---|---|
| Working project | [BriefReady](https://briefready-team-lion.fitpeacock64.chatgpt.site/) |
| Source code | [GitHub](https://github.com/punith2625158-afk/briefready) |
| Updated report | [BriefReady PDF](https://briefready-team-lion.fitpeacock64.chatgpt.site/BriefReady_Round2.pdf) |

## A one-minute judging script

Paste `Add a contact form. Record name. Never collect phone numbers.` and click **Review request**. Check these outcomes:

| What to inspect | What the app should show |
|---|---|
| Source and confirmed scope | Contact form is required; clicking the name finding highlights **Record name** in the unchanged original. |
| Exclusion | Phone collection is excluded, not treated as a conflict with name, and not listed as a build task. |
| Open decision | **Questions** asks where submissions should go. |
| Edit and copy | In **Checklist**, add “Verify the form with the client.” Click **Copy all** and paste into a scratch pad. Your edit and the original request should both appear. If clipboard permission is blocked, use the manual copy dialog. |

Try `Collect email addresses. Never collect email addresses.` for a real same-field conflict. It remains unresolved and does not become a confirmed task. To see ambiguous wording, try an unfamiliar request that includes “modern” or “ASAP.”

## Completed features and implementation

The app accepts a pasted request, generates a structured brief, separates evidence-backed findings from ambiguity and missing decisions, links evidence to exact source characters, builds a deliverables checklist, and prioritizes questions. Users can add, remove or change lines across the editable brief, checklist and questions, then copy the edited version. Modern browsers load the interface as static HTML, CSS and JavaScript; a deterministic classifier runs in the tab. No login, server-side storage, model API or key is required. The app does not transmit client requests. If you refresh the page, your edits are not saved.

The Round 1 plan included a model-assisted evidence gate. Round 2 ships the deterministic path first so the flow stays reproducible and does not send client text to a provider. Broader semantic or model-assisted evaluation remains unverified.

## Verification and known limits

- Before the fix, **980,000 of 1,000,000** generated runs passed. The 20,000 failures all came from one scenario that confused required name collection with excluded phone collection.
- After the fix, **1,000,000 of 1,000,000** passed over 50 synthetic base scenarios. These are generated case, spacing and context variants, not independently authored briefs. The [runner](../million-audit.cjs) and [raw counts](../qa/million-case-results.json) are included.
- The [10,000-case suite](../qa/expanded-case-results.json) passed, and the standard Node suite reported **1,107 passing test entries**. A separate reviewer wrote six fresh briefs, testing 16 expectations. Fourteen matched on the first candidate; focused regressions now cover both mismatches, as well as an email address being mistaken for a feature. This is not a broad accuracy estimate.
- Chromium at 360 and 1280 px exercised input and generation, exact evidence selection, editable sections and clipboard, manual copy fallback, print-buffer cleanup, reload and the earlier regression scenarios. The source review found no application network calls for pasted text. The Content Security Policy restricts app scripts and styles to same-origin sources and disallows outgoing fetch connections.

The browser checks cover the app workflow, not every combination, browser or assistive technology. The defensive review is not a penetration test or security certification. AI tools assisted with engineering, tests and documentation; no model runs in the product.

## Exactly three Round 3 improvements

1. **Resolve clarifications interactively.** Record client answers as separate evidence and show the proposed checklist changes for approval.
2. **Detect cross-clause scope conflicts.** Compare dependencies, quantities and deadlines, then surface both source quotes and pause affected tasks.
3. **Explain brief readiness.** Show missing owners and acceptance checks per deliverable, and benchmark the results against unseen requests.
