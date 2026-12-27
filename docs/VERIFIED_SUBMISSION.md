# BriefReady · Team Lion · Round 2 verification

> **Historical snapshot.** This file records earlier Round 2 or intermediate Round 3 material. Product URLs, feature status, scores and test counts below describe the stated historical context. For the current judge walkthrough, release evidence and submission checklist, use the [README](../README.md) and [ROUND3_CURRENT.md](ROUND3_CURRENT.md).


## Public release observations — December 22, 2026, 15:20 UTC

| Public deployment | Exact matched GitHub source | Verification |
| --- | --- | --- |
| [Sites primary](https://briefready-team-lion.fitpeacock64.chatgpt.site/) | [216da824](https://github.com/punith2625158-afk/briefready/tree/216da82400b15a4b624314e25c905328eaacae1b) | Six application assets and PDF matched. |
| [Vercel alternate](https://briefready-team-lion.vercel.app/) | [8e25c9d](https://github.com/punith2625158-afk/briefready/tree/8e25c9debde7a06aa59298691957ba1c6753c95b) | Six application assets and PDF matched. |

At this observation the two hosts served distinct software releases. Both PDFs opened anonymously and matched SHA-256 `106cd96c1857c4995f11c55e0dae5bb22b509b4c3b81e16600f55b306258b800`. These checks are historical observations, not evidence that either host runs the latest main. Recheck all submission links immediately before submitting.

## Historical Sites v33 snapshot — December 22, 2026

**Verified at that release.** [Open the judge app](https://briefready-team-lion.fitpeacock64.chatgpt.site/) · [Round 2 PDF](https://briefready-team-lion.fitpeacock64.chatgpt.site/BriefReady_Round2.pdf) · [Exact tested source](https://github.com/punith2625158-afk/briefready/tree/d875b064ca7a2036839b0082f6d51501eaccb38b)

This sheet describes release `d875b06`, not the moving `main` branch. At release, the six application files and the PDF matched the pin byte-for-byte on both Sites and the [Vercel backup](https://briefready-team-lion.vercel.app/). The PDF includes earlier benchmark results; those historical counts are not the results for this release.

| Release check | Result |
| --- | --- |
| [Core verification](https://github.com/punith2625158-afk/briefready/actions/runs/50964138608) | 1,204 automated test entries passed; 10,000 generated checks passed across 9,400 distinct inputs. Generated inputs are not independent client studies. |
| [Security regressions](https://github.com/punith2625158-afk/briefready/actions/runs/50964138780) | Passed; this is regression evidence, not a security certification. |
| [Production browser smoke](https://github.com/punith2625158-afk/briefready/actions/runs/50964138777) | Passed at 320, 360 and 1280 px on Vercel. |
| [Deployment verification](https://github.com/punith2625158-afk/briefready/actions/runs/50964138773) | Vercel runtime assets and public PDF matched the pinned release. |

## One-minute judge replay

Paste **“Add booking. Add notifications. Notifications depend on booking. No booking.”** and select **Review request**. Confirm that notifications are not ready for the checklist. Open the dependency finding to inspect the exact clause. Then open **Questions**, add a line to the editable handoff and use **Copy all**. Check that the copied draft reflects your edit and still contains the unchanged request.

## Acceptance checklist

1. Paste a vague client request.
2. Generate a structured draft brief.
3. Distinguish confirmed requirements from unclear wording.
4. Identify decisions the client still needs to make.
5. Trace findings to exact original quotations.
6. Generate a deliverables checklist.
7. Generate questions for the client.
8. Edit the generated content without changing the original evidence.
9. Copy the edited result.

The analyzer uses deterministic English rules in the browser, with no runtime LLM. It can miss paraphrased or implicit requirements; verify findings before committing to work. Copy or export work before leaving; new requests are not saved automatically. This sheet is not a judging score or submission receipt.

## Independent execution of repository tests — 22 December 2026

A fresh isolated Linux cloud checkout of [commit 8eacaa1](https://github.com/punith2625158-afk/briefready/tree/8eacaa1cde578547fccb1297b8d6ee2a97a12510) was tested separately from the pinned production release above. The following results are from actual command execution, not inferred from test definitions.

| Check | Observed result |
| --- | --- |
| Node regression suite | 1,254 passed, 0 failed, 0 skipped |
| Regression suite duration | 5.04 seconds (one run; not a performance benchmark) |
| Strict semantic gate | Exit code 0 |
| Exact active task sets | 16/16 |
| Exact evidence quotations | 45/45 |
| Unambiguous exclusions recognized | 8/8 |
| Task precision / recall / F1 | 17/17 / 17/17 / 1.0 |

### Reproduce

Use Node.js 20 or newer and a clean checkout:

```sh
git clone https://github.com/punith2625158-afk/briefready.git
cd briefready
git checkout 8eacaa1cde578547fccb1297b8d6ee2a97a12510
STRICT_SEMANTIC_GATE=1 node qa/semantic-review.cjs
node --test *regressions.cjs tests.cjs benchmark.cjs generated-audit.cjs
```

### Interpretation and limitations

The first semantic run failed the strict gate: 15/16 exact task sets, 17 true positives, zero false positives, one false negative and 8/9 recognized exclusions. Inspection showed that two annotations treated contradictory scope as unambiguous. The benchmark annotations were corrected to reflect the documented fail-closed policy: contradictory booking and email-reminder requests must not generate executable tasks. No analyzer code changed. The final results therefore demonstrate regression consistency, not an improvement in semantic generalization. These 16 cases are curated synthetic fixtures, not an independent holdout or a human study.

The strict gate fails on unexpected executable tasks, missing unambiguous exclusions, missing evidence or invalid quotation offsets. Recall misses are reported but do not independently fail this gate. A passing gate does not establish comprehensive accuracy.

### Release and submission decision

- Use the pinned production links at the top of this document for judging.
- Treat repository test results and production verification as separate evidence; this checkout was not freshly deployed or interactively tested.
- Before submission, manually replay the nine acceptance interactions on the primary public URL, repeat on the backup, and confirm that the report opens.
- Remaining assurance gaps: independent human usability, manual assistive-technology testing, independent penetration testing, and unseen semantic evaluation.
- Submission receipt and official judging outcome remain unconfirmed.

## Fresh browser and deployment audit — 22 December 2026, 13:17 UTC

- Chromium via Playwright 1.56.0: browser regression suite passed at 360 and 1280 px after correcting the keyboard-focus test to use Tab and Shift+Tab (commit `e3efc0a`).
- axe-core 4.10.3: eight scans across local and Vercel initial/review states at 360 and 1280 px; zero reported WCAG-tagged violations. Each desktop initial screen has one incomplete color-contrast check on `#raw`, requiring manual review. Test-only CSP bypass enabled audit injection; production policy was unchanged.
- Vercel returned HTTP 200 with CSP, HSTS, frame denial and MIME-sniffing protection. All six deployed application files matched checkout `8eacaa1` byte-for-byte at audit time.
- This is not WCAG certification. Screen-reader testing, manual contrast review, deployment automation and rollback exercises remain unverified.


## Innovation production release — 22 December 2026

Production: https://briefready-team-lion.vercel.app/

Release source: `8e25c9debde7a06aa59298691957ba1c6753c95b`. Vercel deployment: `dpl_Drv5xfJ4nR6YDVALdTBTCaFU6tsj`.

Fresh HTTPS downloads of all six application assets and the submission PDF matched the release source byte-for-byte. Chromium tests against the public URL at widths 320, 360 and 1280 verified readiness rendering, hypothetical payment scope comparison, unchanged original source, email/password redaction and independent SHA-256 recomputation. No page errors were observed in those scenarios. Permanent regression tests are in `audit-browser.py`.

Limitations: redaction is pattern-based; hashes require an independently trusted reference and do not authenticate authorship. Simulation compares detected states, not cost estimates. Independent penetration testing, manual screen-reader testing and fresh automated accessibility checks remain outstanding. The separate Sites deployment was not updated in this release.


## Production release recovery — 22 December 2026

Primary URL: https://briefready-team-lion.vercel.app/
Verified application snapshot: d84508fe161b6500a48c7e9b76b9c9f22325de85.
Known-good Vercel deployment: dpl_G3AjRtbtvvYqxMPNsBPHaSH7o9Gi.
All six application assets and submission PDF matched the snapshot byte-for-byte; 1,297 regression tests passed. Live graph diagnostics and secure export passed at 320, 360 and 1280px. Automated accessibility scans found zero violations with one incomplete check per viewport.

Recovery procedure (documented, not exercised against production):
1. Confirm the full primary URL fails from independent clients; inspect the current deployment and CI results.
2. In the existing Vercel project, select the known-good deployment above and use Instant Rollback if available. Do not create a replacement project or change the submission URL.
3. Verify HTTP 200, compare all seven published assets with the pinned GitHub snapshot, verify security headers and replay the browser smoke workflow.
4. Record the incident and restored deployment ID. Review automatic domain assignment before resuming releases.

The Sites backup is not equivalent: app.css, app.js and review.js differed at the last comparison. Do not advertise it as the latest release until verified. Monitoring workflow aa572ed10ce50f96813f4720ba07a905872cbe03 passed on push; scheduled execution remains unverified. Documentation-only commits do not require a new application deployment when all published bytes remain identical.


## Latest verified release — 22 December 2026

Application snapshot: `76a0b8c77852011b297230f80983e636d3da4689`. Production deployment: `dpl_7n45k1tQDv2RPHQFH8fj687q3V7e`. All seven published assets matched byte-for-byte. 1,315 Node tests passed; full browser regression passed at 360 and 1280px after updating assertions to use named regions. Live axe scans of the capacity ambiguity result at 320, 360, 709 and 1280px returned zero violations and zero incomplete checks. These are scenario-specific automated checks, not a WCAG conformance certification.

Strict semantic fixture gate: 16/16 exact task sets, 17 TP, zero FP/FN, 45/45 evidence quotes and 8/8 exclusions. Fixtures are development regression cases, not independent holdout data. Performance audit: 90 inputs, 900 measurements, p50 0.161 ms, p95 0.311 ms, max 4.888 ms on Node 22.24.0/Linux/Xeon, excluding browser rendering. Six additional boundary probes (long clauses, repeated clauses, Unicode, markup) preserved evidence offsets and returned empty facts on limited requests; slowest observed probe 37.609 ms. Production headers verified CSP, HSTS, nosniff, permissions policy and no-referrer. No independent penetration test, human UAT or manual screen-reader certification. Git integration and backup Sites synchronization remain outstanding. Use the primary Vercel URL only for judging.


## December 22 final release evidence (8b4f221)

Production: https://briefready-team-lion.vercel.app/ — deployment `dpl_8dWdBprcnH956mPCDYv1CGiKmr8S`. All six runtime assets and submission PDF matched the repository byte-for-byte. The latest release adds normalized interval constraints, explicit resource permissions, scoped export rules, retry and notification policies, multilingual evidence, a semantic graph and evidence-linked transitive dependency explanations. No runtime LLM or external inference service is used.

| Verification | Result |
|---|---|
| Full automated suite | 1325 passed, 0 failed |
| Curated semantic fixture | 16/16 exact task sets; TP 17, FP 0, FN 0 |
| Evidence and exclusions | 45/45 exact quotes; 8/8 exclusions |
| Live responsive scenario | 320, 360, 709, 1280 px; no horizontal overflow |
| axe-core live scenario | 0 violations, 0 incomplete at each tested width |
| Engine performance | 90 inputs, 900 samples; p50 0.230 ms, p95 0.454 ms, max 55.636 ms; Node 22.24.0 Linux Xeon |

Reproduce: `node --test *regressions.cjs tests.cjs benchmark.cjs generated-audit.cjs`, `STRICT_SEMANTIC_GATE=1 node qa/semantic-review.cjs`, `node qa/performance-audit.cjs`.

Limitations: curated and developer-authored cases are not an independent holdout; rule coverage is bounded, not unrestricted language comprehension. Automated accessibility checks do not certify WCAG conformance. Independent human UAT, manual screen-reader testing and third-party penetration testing are not completed. The primary Vercel deployment is verified; backup Sites parity and automatic Git deployment are not established. The historical PDF is unchanged. No official rank or judging score is claimed.
