# Team Lion · BriefReady · Round 2

[Open the website](https://briefready-team-lion.fitpeacock64.chatgpt.site/) · [Source](https://github.com/punith2625158-afk/briefready) · [Updated report](BriefReady_Round2.pdf)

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
2. **Cross-clause conflict review.** Link conflicting quantities, dates and dependencies to both quotes. Pause the affected work until resolved. Test a deadline that precedes delivery of required content.
3. **Readiness by deliverable.** Show who owns inputs and what will count as acceptance for each task. Reorder follow-up questions as replies arrive. Test on previously unseen briefs and report remaining errors.

## Team and disclosure

Purushothaman R · Team Lion · VIT Vellore. ChatGPT/Codex assisted with design, code, tests, deployment and report preparation. There is no runtime language model. No external user study or independent security audit has been conducted.
