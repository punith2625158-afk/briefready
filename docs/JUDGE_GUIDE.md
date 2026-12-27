# BriefReady · Round 3 judge and usability guide

> **Historical snapshot.** This file records earlier Round 2 or intermediate Round 3 material. Product URLs, feature status, scores and test counts below describe the stated historical context. For the current judge walkthrough, release evidence and submission checklist, use the [README](../README.md) and [ROUND3_CURRENT.md](ROUND3_CURRENT.md).


[Live product](https://briefready-team-lion.vercel.app/) · [Round 3 release evidence](ROUND3_RELEASE.md) · [Latest module audit](ROUND3_MODULE_AUDIT.md) · [Accessibility](ACCESSIBILITY.md)

## Evaluate the current product first

BriefReady helps a freelancer turn a vague client message into a reviewable scope without silently accepting contradictory work. No account is required. The following is an evaluation protocol, not a newly executed test.

| Step | Action | Expected observable outcome |
|---|---|---|
| 1 | Paste `Build a three-page website. Build a five-page website. Add a contact form.` and select Review request. | Page count conflict is visible; independent contact form remains in scope. |
| 2 | Resolve page count with `Make it five pages.` and select Replace previous page count, then Preview changes. | Proposed changes are visible before acceptance. |
| 3 | Accept and inspect Pages evidence. | Five pages become active; original wording remains unchanged and reply has separate provenance. |
| 4 | Undo last accepted reply. | Original conflict returns without losing the original request. |
| 5 | Copy or save the review. | Editable handoff is available; unresolved decisions remain distinguishable from confirmed work. |

Allow 90 seconds for the complete replay; record actual time rather than claiming a measured completion time. Verify the deployed revision against the release evidence before scoring.

## Independent usability acceptance protocol

Recruit at least five first-time target users, including freelancers or agency staff. Give each a realistic anonymized request, without coaching. Record device, browser, release SHA, elapsed time, completion, assistance, errors and observed confusion. Do not collect confidential client text.

| Task | Proposed acceptance gate |
|---|---|
| Explain the product's purpose | At least 4 of 5 users correctly explain it without prompting |
| Generate and distinguish confirmed versus unresolved scope | At least 4 of 5 complete without assistance |
| Resolve a conflict, preview, accept and undo | At least 4 of 5 complete without assistance |
| Locate source evidence and export an editable handoff | At least 4 of 5 complete without assistance |
| Repeat with mobile and keyboard-only interaction | No critical task blocker; document device and accessibility findings |

Report actual numerator and denominator, median task time, failures and severity. Five participants provide formative feedback, not population-level proof. Automated browser checks do not substitute for human usability or assistive-technology evaluation. Status: independent human study not yet conducted.

## Roadmap acceptance gates

| Horizon | Outcome | Proposed measurable gate |
|---|---|---|
| 30 days | Validate target-user workflow and scope accuracy | Five or more independent sessions; publish anonymized task outcomes and separately annotated unseen requests with false-commit and false-hold counts |
| 60 days | Improve accessibility and language coverage | Resolve critical accessibility findings; evaluate new phrasing against a frozen annotated set and report regressions separately |
| 90 days | Evaluate optional secure collaboration | Document consent, threat model, deletion and offline fallback; ship only after privacy and security review |

These are planned targets, not implemented features. Preserve local-only processing by default and the three Round 3 commitments. See the release evidence for known limitations and historical measurements.

---

## Archived Round 2 walkthroughs and historical evidence


[Open the live app](https://briefready-team-lion.vercel.app/) · [Verified release and source](VERIFIED_SUBMISSION.md) · [Round 2 PDF](BriefReady_Round2.pdf)

**BriefReady keeps a vague client message from becoming an overpromised project.** It shows which work is confirmed, which work is ruled out or on hold, and which questions still need answers. Findings link to the original words. You can edit and copy the handoff without changing that evidence.

## 60-second evaluation

| Time | Action | What to verify |
|---|---|---|
| 0–10 s | Open the live app and paste the request below. | No account or setup required. |
| 10–25 s | Review the checklist and requirement states. | Checkout is blocked; login is excluded. |
| 25–40 s | Select the approval finding. | The exact source clause is highlighted. |
| 40–60 s | Open Questions and copy the handoff. | Missing decisions remain visible; original evidence is retained. |

**Success criterion:** The app must not silently convert blocked or excluded scope into executable work. This is a reproducible demonstration, not a claim of universal accuracy.

## Judge replay: one request, three decisions

Open the live app, paste this request and select **Review request**:

> Build a website. Add checkout. Checkout only after legal approval. Create a weekly PDF report. Send the report to finance every Monday at 9 am. No login.

1. **Check what stayed out of scope.** Open **Checklist**. The website and report are active; checkout is on hold, and login is excluded. Open **Findings**, expand **Requirement states** and verify Payments is BLOCKED. Select the approval finding to highlight “Checkout only after legal approval”.
2. **Check what the app did not guess.** Open **Questions**. “Which data source should the report use?” is still open, even though the recipient and schedule are already stated. The constraints preserve “finance” and “every Monday at 9 am”.
3. **Edit and hand off.** In **Checklist**, add a line such as `[ ] Confirm report timezone` and select **Copy all**. The export keeps the unchanged request and marks the new line **To be confirmed**. The edit does not become client-authorized work.

The replay was checked against the analyzer and export code for the linked release. [Live browser checks](https://github.com/punith2625158-afk/briefready/actions/runs/50903554617) separately passed at 320, 360 and 1280 px. These are tested examples, not an accuracy guarantee for every brief.

[Engineering reference](ENGINEERING.md) provides architecture, module contracts, security trade-offs, performance measurements and operations.

## Historical Vercel evidence — commit b079d56

| Check | Result | Evidence |
|---|---|---|
| Production application | READY | [Vercel](https://briefready-team-lion.vercel.app/) |
| Raw-byte comparison | 6/6 passed | [Deployment CI](https://github.com/punith2625158-afk/briefready/actions/runs/50955539465) |
| Security header assertions | Passed | [Deployment CI](https://github.com/punith2625158-afk/briefready/actions/runs/50955539465) |
| Security regression | Passed | [Run](https://github.com/punith2625158-afk/briefready/actions/runs/50955539911) |
| Browser smoke workflow | Passed; target not independently rechecked | [Run](https://github.com/punith2625158-afk/briefready/actions/runs/50955539422) |
| Core checks for CI correction | In progress at evidence capture | [Run](https://github.com/punith2625158-afk/briefready/actions/runs/50955540153) |

Historical application assets were pinned to [b079d56](https://github.com/punith2625158-afk/briefready/tree/b079d563612715335422320260815e92ed485df4). The verification workflow was corrected in [9b77b78](https://github.com/punith2625158-afk/briefready/commit/9b77b786767c8125dfd347c1d4f928350e99d7a6). Automatic Git deployment, independent Vercel interaction testing, manual accessibility and human usability studies remain unverified. Raw-byte equality was established using cmp, not a separately recorded SHA-256 manifest.

## Historical benchmark evidence

| Check | Verified result |
|---|---:|
| Node test entries | 1,237/1,237 |
| Targeted regression requests | 30/30 (earlier 4/30) |
| Original curated requests | 48/48 |
| Follow-up requests | 12/12 |
| Exact source spans | 244/244 |
| Previous verified release workflows | 4/4 |

[Targeted benchmark and limitations](../qa/SCOPE_UPGRADE.md) · [Deployment asset and security header verification](https://github.com/punith2625158-afk/briefready/actions/runs/50903554659). Counts reflect overlapping synthetic cases and tests. The approval-question patch was replayed locally against all 90 scenario requests.

## A one-minute check

| Action | Expected result |
|---|---|
| Choose **Try a 30-second example**. | The appointment page, contact fields and reminders are required. Outbound email is excluded. The word “simple” is unclear. |
| Select the email exclusion. | The source highlights “never send email”. The permission to collect an address is separate from sending messages. |
| In **Start here**, select **Open client questions**. | Confirmed scope stays visible separately from the reminder delivery decision. Opening Questions takes you to the specific question about the permitted channel. Expand **Why these questions?** for the reasoning. |
| Read **Scope safety summary**. | It quantifies exclusions, unresolved items and exact source-linked findings. This is the core distinction: uncertainty is shown rather than silently promoted into work. |
| Go to **Findings** and hold Reminders. | The active checklist loses that task. The decision about including reminders comes before channel selection. Resume restores the task. |
| Edit **Checklist** and select **Copy all**. | The copied text includes the original request, the edit marked for confirmation, the remaining sections and the exclusion. |

## The judge test: can it refuse scope?

The product is not scored by how much text it generates. Its useful behavior is what it **refuses to promote into confirmed work**. In the 30-second example, outbound email is excluded, reminder delivery is unresolved, and every displayed finding is tied to the original request. The **Scope safety summary** makes those guardrails visible without claiming semantic accuracy or an AI confidence score.

A useful comparison is a generic generated brief that may sound polished versus BriefReady's auditable handoff: exact source evidence, explicit exclusions, unresolved decisions, and required-only tasks. This is a product behavior claim, not a benchmark claim.

## Try phased recruitment scope

Choose **Recruitment: phased release** in Examples. The request specifies five total pages, three for launch, resume uploads, an admin-only login exception and client-provided copy. The generated checklist contains website and resume upload work. Pages and the login exception remain decisions, the provided copy is a responsibility, and file types and size limits are missing. Open Brief to inspect the critical decisions.

## Check a vague request

Paste **Build a modern website quickly.** The only checkbox should be **Build the website**. “Modern” and “quickly” need clarification. The questions ask for a date, what visitors can do, how many pages are needed, a design reference, who provides content and what counts as approval. Copy the first five to start a conversation, or copy the whole list to include approval.

Try **Build a website. Visitors should be able to compare our plans.** The second sentence is now quoted as a visitor goal. The generic visitor question goes away.

## Try a second client

> Build a modern website with three pages and a contact form. We will provide the logo. No payments. Maybe add a blog if budget allows. Need it ASAP.

Two active tasks remain. The client owns the logo, payments are excluded and the blog is conditional. The first question asks for an exact date. The next checks whether the blog would count toward the three pages. **Copy top 5** copies a short list while **Copy all** retains every open question.

## Try a brief outside the demo

> Build a quote request page for solar installation. The installer must approve quotes before they reach the customer. Do not accept payments.

The checklist includes the quote request page, the installer approval appears as a sourced constraint, and payments remain excluded. The rules recognize explicit named-page requests in command or “is required” form, and active or passive approval statements, but complex paraphrases still need a human review.

[Release evidence and requirement checklist](../qa/ROUND2_EVIDENCE.md).

## Judge test: cross-clause dependency reasoning

Paste **Build a website. Add checkout. Checkout only after legal approval.** The website stays confirmed, but checkout is removed from executable scope. BriefReady displays a **Blocked dependency graph** linking Payments to the exact approval clause, asks who must approve it, and exports the prerequisite with its source position. This is deliberately different from merely summarizing each sentence independently.

## Try conflicting launch dates

Paste **Build a website. Launch date must be May 6. Launch date must be May 23.** Start here asks which launch date applies and links both claims to their exact wording. The website remains confirmed; the date does not. A separate delivery deadline is not treated as a conflicting launch date.

## What changed from Round 1

Round 1 described a possible model-assisted verification step and a deterministic fallback. The deployed product uses the local rules path to keep requests on the device and make results reproducible. HTML, CSS and JavaScript replace the proposed full-stack framework. Questions have fixed priorities, visible reasons and dependency checks. The app has no external inference, account or persistent client history.

[See the source and measured results](../qa/README.md). The reviewer can set work aside but cannot turn a missing item into a client-confirmed fact. Editing a draft leaves the findings and other drafts intact. Check the wording manually before sending.

## The three Round 3 commitments

1. **Client replies with approval.** Save an answer as separate evidence, show a before-and-after checklist, and apply the change only after review. Test “three pages” changing to “five” without overwriting the request.
2. **Exception-aware cross-clause conflict review.** Extend existing conflict and dependency checks to actor-specific restrictions, overlapping conditions and unit-normalized quantities. Pause affected work until resolved. Test conflicting unrestricted export policy and an audit-week-only reviewer exception.
3. **Readiness by deliverable.** Show who owns inputs and what will count as acceptance for each task. Reorder follow-up questions as replies arrive. Test on previously unseen briefs and report remaining errors.

## Team and disclosure

Purushothaman R · Team Lion · VIT Vellore. ChatGPT/Codex assisted with design, code, tests, deployment and report preparation. There is no runtime language model. No external user study or independent security audit has been conducted.

## Demonstrating explicit change impact

Use this request: "Add payments. Add booking. Add notifications. No payments. Booking depends on payments. Notifications depends on booking."

The regression suite verifies that unresolved prerequisites block dependent work, and that the impact graph traces Payments → Booking → Notifications using exact source excerpts. Open Requirement change impact to inspect downstream paths. Clarification questions preserve severity and use downstream reachability as a tie-breaker. Impact counts describe potential review scope, not a prediction of effort or automatic authorization. These features require the corresponding production release; check release verification before demonstrating them.

## Live challenge: change a client's mind (60–90 seconds)

1. Enter: `Add payments. Add booking. Add notifications. No payments. Booking depends on payments. Notifications depend on booking.`
2. Generate the brief. Inspect the contradictory payment requirement, clarification questions and explicit dependency paths.
3. Open **Simulate a scope change**. Remove the sentence `No payments.` and compare.
4. Inspect downstream review recommendations, including the path from Payments through Booking to Notifications. The original request must remain unchanged.
5. Ask the judge to change a dependency or introduce a new constraint and compare again.

The differentiator is evidence-linked, deterministic decision support, not generative text. Hypothetical findings are recommendations, not approvals. This walkthrough targets the latest source implementation; confirm the deployed revision and browser regression results before presenting it as verified live functionality.
