# BriefReady

[Open the live app](https://briefready-team-lion.fitpeacock64.chatgpt.site) · [Round 2 report](docs/BriefReady_Round2.pdf)

**Team lion · CodeUnited India 2026 · Round 2**

BriefReady turns a client message into an editable project brief, a deliverables checklist and up to five prioritized questions. It preserves the original request so a freelancer can check each finding before quoting.

## Try a review

Paste this message or select **Website** in the example menu.

> Build a modern website with three pages and a contact form. We will provide the logo. No payments. Maybe add a blog if budget allows. Need it ASAP.

Choose **Review request**. Select a finding to highlight its source. Open **Brief**, **Checklist** or **Questions** to edit the draft, then copy the section or the full review.

| Client wording | Treatment |
| --- | --- |
| three pages | Record the count and ask for page names. |
| We will provide the logo | Keep the asset under client responsibilities. |
| No payments | Keep payments out of builder tasks and skip checkout questions. |
| Maybe add a blog if budget allows | Ask about inclusion before asking about publishing. |
| ASAP | Ask for a concrete delivery date. |

## Run locally

Open [dist/index.html](dist/index.html) in a browser, or serve the directory locally with Python 3.

```sh
python -m http.server 8080 --directory dist
```

Visit [localhost:8080](http://localhost:8080). No installation, sign-in or API key is required. To deploy, publish the contents of **dist** together on a static host.

## Tests

Run the regression suite from the repository root with Node.js 20 or later.

```sh
node tests.cjs
```

The suite covers 24 classification examples with source offsets and four dependency and priority checks. These are targeted regression checks. General accuracy on unseen requests remains unmeasured.

## Design and limitations

- [review.js](dist/review.js) splits clauses, finds known terms, inspects qualifiers and stores offsets into the original text. Required features activate follow-up rules. A fixed priority orders questions by decision key.
- [index.html](dist/index.html) handles evidence selection, editing, copying and printing. Draft edits are labeled separately and leave the original findings unchanged.
- The application processes text in tab memory. Copy or print your review before refreshing. The application does not send client messages to a model or backend.
- Round 1 proposed a hybrid model. Round 2 implements the local rules fallback for reproducibility and privacy. Mixed negation, unfamiliar deliverables, complex dates and implied responsibilities may need manual correction.

## Round 3 commitments

1. Detect cross-clause conflicts, show both quotes and provide resolution controls.
2. Record client replies with source-linked amendments and a before/after scope comparison.
3. Rerank eligible questions after each answer and explain blocked topics and marginal decision coverage.

## Disclosure

ChatGPT/Codex assisted with research and planning, generated the implementation and tests, performed browser checks and deployment, and drafted documentation. No external UI packages, training datasets or runtime language models are used.
