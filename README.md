# BriefReady · Team Lion

**Turn a vague client message into a brief you can verify.** CodeUnited India 2026 · Round 2.

[Open the live app](https://briefready-team-lion.fitpeacock64.chatgpt.site/) · [Round 2 report (PDF)](docs/BriefReady_Round2.pdf) · [Judge walkthrough and submission details](docs/JUDGE_GUIDE.md) · [CI runs](https://github.com/punith2625158-afk/briefready/actions)

## See what makes it different

1. Click **Try a 30-second example**, or paste: `Add a contact form. Record name. Never collect phone numbers.`
2. In **Findings**, check that name is required and phone collection is excluded. Click either finding to highlight its exact wording.
3. Open **Questions**: BriefReady asks where submissions go, not which field to collect. Open **Checklist**, change a line, then **Copy all**. The paste includes the edited draft and unchanged original.

The app runs without login or an API key. Open `dist/index.html` or serve `dist/` with a static server. Copy your work before refreshing.

## What ships

HTML, CSS and plain JavaScript. The browser-side rules classify evidence by source offsets, reconcile recognized field conflicts, distinguish collection from permission to send email, and use confirmed scope to rank clarification questions. Brief, checklist and questions remain editable; findings still quote the original. Copy has a manual fallback, and printing clears its temporary text buffer afterward. The app does not send project text to a server or retain it in browser storage.

The classifier uses a limited set of English patterns. It can miss unusual wording, implicit requirements and complex conflicts. Human review remains necessary. No runtime language model, independent penetration-test certification, or broad accuracy estimate is claimed. AI tools assisted with implementation, testing and documentation.

## Reproduce the checks

```sh
node --test tests.cjs audit-regressions.cjs benchmark.cjs generated-audit.cjs decision-regressions.cjs contact-field-regressions.cjs
node expanded-audit.cjs
node million-audit.cjs
python -m pip install -r requirements-test.txt
python -m playwright install chromium
python audit-browser.py
```

The million-run suite is 50 synthetic scenarios expanded with text-format variants. It is not a million independently authored cases or a security test. See the [judge guide](docs/JUDGE_GUIDE.md) for measured results and scope.
