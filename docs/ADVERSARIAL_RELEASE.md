# Adversarial release qualification

This follow-up starts from verified main `a1770cf89c50bcfec0ed20e26fdf1f59eff2e80b` and incorporates the existing download-recovery draft PR #95. It preserves the three committed Round 3 improvements, local deterministic execution, the original evidence ledger, editable full exports and public report. The PDF remains a version-pinned historical report, not a claim about this newer release.

## Product risks reproduced and addressed

| Priority | Reproduction on baseline | Root cause and customer impact | Acceptance gate |
| --- | --- | --- | --- |
| P1 | Build a dashboard. Dashboard acceptance: display at least 200 rows. Dashboard acceptance: display fewer than 200 rows. | Readiness compared only closed bounds and exact unit spelling; incompatible acceptance conditions passed. | Detect incompatible open/closed endpoints, link both original phrases, prioritize a decision; exact replacement clears the conflict; undo restores it. Compatible bounds, distinct metrics, units and contexts must not falsely conflict. |
| P1 | Build a dashboard. Dashboard owner: Alice or Bob. | Labeled owner parser treated alternatives and pending assignments as confirmed, contradicting readiness. | Alternative/pending owner is Unclear, owner check stays open, client question remains; preserve explicit shared ownership. |
| P1 | Build an app. Payment integration depends on security review. Security review is pending. | Task-to-task dependency graph had no recognition for specific external review/availability prerequisites, so affected work remained in checklist. | Hold the affected task and downstream tasks, show exact gate evidence and critical question; only an exact affirmative status for the matching prerequisite can clear the gate. Pending, failed, unrelated or questioned status must not authorize it. |
| P1 | Export with URL creation or download anchor activation throwing. | Several export paths did not share exception-safe cleanup; an exception could leave a download anchor/object URL or unclear status. | All download paths clean up after failures, never fall back to unredacted data, retain current drafts/history and support retry. Download initiation is not proof of file persistence. |
| P1 | Begin asynchronously restoring file A, edit the workspace or select file B before A finishes. | No stale-read guard; an earlier file could prompt after newer work or supersede a later selection. | Older reads are ignored; if content changes while a file is reading, restore stops with a durable error; the latest selected valid file can still be restored after confirmation. |
| P2 | Prepare a client message after rejecting an earlier proposal and editing internal drafts. | Full export contains audit history by design; building a current-scope client message from several sections manually increases effort and disclosure risk. | Find Preview client handoff under Start here; open and copy in two actions. Text separates requested scope, exclusions, unresolved decisions and constraints; no unaccepted replies, archived drafts or raw original history. Explicitly warn when manual edits are excluded. Clipboard failure selects text for manual copy; Escape closes and returns focus. |

The new handoff is generated from the current classifier findings, not a verified contract. The user should inspect it for sensitive details; it is not an anonymizer. Manual edits remain available by copying individual sections and are never overridden by the handoff. Full export intentionally retains private history for auditing.

## Repeatable qualification

```sh
node --test adversarial-release-regressions.cjs
node --test *regressions.cjs tests.cjs benchmark.cjs generated-audit.cjs
node expanded-audit.cjs
STRICT_SEMANTIC_GATE=1 MIN_SEMANTIC_RECALL=0.98 node qa/semantic-review.cjs
node qa/domain-challenge.cjs
node qa/round3-disclosed-replay.cjs
node qa/decision-survey.cjs
python -m pip install -r requirements-test.txt
python -m playwright install --with-deps chromium webkit
python qa/round3_browser.py
```

The new browser journey runs on Chromium/WebKit at 360 and 1280 pixels and is included in both PR CI and the public production journey. It checks client copy/keyboard/fallback, private material exclusion, four simulated download faults, retry, and delayed competing file reads. Consult the release commit's CI logs for executed results; a written test is not a passed test. Generated fuzz cases, disclosed replay scenarios and synthetic role tasks are not independent customer responses.

## Remaining limitations and acceptance

English lexical/structural reasoning is bounded: arbitrary paraphrases and external prerequisites beyond the supported patterns are not interpreted reliably. For example, a required verified phone number versus a prohibition on collecting phone numbers needs explicit review; date-bound release wording (`must not go live before ...`) is not fully reasoned about in every phrasing. No authenticated client approval, legal or commercial validation, actual delivery checks, or guarantee of successful local downloads is implied. Even when both browser engines pass regression, independent human usability and accessibility testing remain necessary for full confidence. Do not submit sensitive client data to a judge demo.

Next usability validation: give independent users an unseen brief with a conflicting acceptance condition and a rejected historical reply. Measure successful source-linked correction, ability to distinguish approval from detection, whether handoff content excludes private material, and whether users can save and restore without coaching. Record observed task outcomes and time (including failures); target at least 90% unaided success and zero accidental sensitive-history inclusion. These are acceptance targets, not measured scores.
