# From conflicting requirements to a client question

## Try the review in one minute

1. In **Try an example**, select **Dashboard: conflicting limits and owners**. Choose **Review request**.
2. Select either highlighted quote. The original sentence is selected in the request. Press Escape to return.
3. Use **Copy this question** to copy the first question alone. It asks whether the dashboard should show at least 20 rows, at most 10 rows or a different target. The generated shortcut disappears if you edit the questions.
4. Choose **Record a client reply**. Select the sentence with “at most 10 rows” to replace. Enter “Dashboard acceptance: display at most 30 rows.” Choose **Preview changes**.
5. Check the change from incompatible limits to a range of 20–30 rows. Accept the reply. The next question asks who owns dashboard delivery. Choose **Undo last accepted reply** to restore the original conflict.

Use **Jump to findings** to filter the source evidence. **Back to summary** returns to the next decision. Review copied wording before sharing. Full exports can include the original request and reply history.

## What changed in the scripted review

Ten AI-generated role scenarios exercise recurring decisions. Each task checks the stated condition and verifies each finding against the exact request text. Five passed on [the previous release](https://github.com/punith2625158-afk/briefready/tree/ca1cbf582ec0b1abfb41ca222e251192f9267a63) and ten passed on the candidate. The cases deliberately include known issues. Three use related dashboard fixtures. No people were surveyed. These results measure regression coverage only and cannot establish satisfaction, time saved or a competition score.

| Perspective | Task | Previous release | Candidate |
| --- | --- | --- | --- |
| Freelancer | Prioritize incompatible budget limits | Pass | Pass |
| Founder | Ask about disputed responsibility without copying names | Miss | Pass |
| Architect | Resolve CSV permission overlap before adding export | Pass | Pass |
| Project manager | Flag a launch before required content while keeping site work | Pass | Pass |
| Business analyst | Separate dashboard limits from missing website acceptance criteria | Miss | Pass |
| Designer | Keep a brochure and a poster under different owners | Miss | Pass |
| QA engineer | Show both incompatible limits in the first question and checklist | Miss | Pass |
| Agency owner | Keep the form in scope and payments excluded | Pass | Pass |
| Nontechnical client | Ask about the allowed reminder channel | Pass | Pass |
| Judge | Correct a limit, surface the owner decision and undo | Miss | Pass |

## Reproduce

From the repository root with Node 22, run the same [task fixtures](decision-survey.cjs) against both versions. The baseline exits with a nonzero status for the five missed tasks. The test uses a temporary copy of the earlier runtime.

```sh
baseline=$(mktemp -d)
git archive ca1cbf582ec0b1abfb41ca222e251192f9267a63 dist | tar -x -C "$baseline"
node qa/decision-survey.cjs "$baseline"
node qa/decision-survey.cjs
node --test decision-guidance-regressions.cjs
```

The [browser journey](round3_browser.py) also checks source selection, keyboard navigation, clipboard payload, manual edits, preview, acceptance and undo in Chromium and WebKit. The clipboard check intercepts the browser write call to inspect its text. It does not test operating-system clipboard permissions.

## Boundaries

The comparison uses one explicit numeric limit per clause, matching wording and units. Different units, conditional statements and alternatives need manual review. Ownership checks use labeled assignments with simple names. A compatible range still needs client approval. Coverage describes evidence in the request and does not show that a product passed acceptance tests.
