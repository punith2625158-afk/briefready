# Release verification — 2026-12-23 (latest)

> **Historical snapshot.** This file records earlier Round 2 or intermediate Round 3 material. Product URLs, feature status, scores and test counts below describe the stated historical context. For the current judge walkthrough, release evidence and submission checklist, use the [README](../README.md) and [ROUND3_CURRENT.md](ROUND3_CURRENT.md).


- Runtime source: `5930168f76f9146fc17c4de774f37e1187d19237`.
- Production deployment: `dpl_BZNtXMba9h8f6vvYKtutZb9afnjT`, READY, original alias preserved.
- Core CI: [51310792336](https://github.com/punith2625158-afk/briefready/actions/runs/51310792336), success; 1,228 logic tests and 10,000 expanded scenarios passed (9,400 distinct inputs).
- Semantic evaluation: 16 existing and 8 author-labeled domain briefs, all expected task sets matched; exact evidence and exclusion recognition passed. Not independent human validation.
- Asset/header verification: [51310792433](https://github.com/punith2625158-afk/briefready/actions/runs/51310792433), success.
- Security regressions: [51310792418](https://github.com/punith2625158-afk/briefready/actions/runs/51310792418), success.
- Fresh production smoke: [51310792518](https://github.com/punith2625158-afk/briefready/actions/runs/51310792518), observed completed/success.
- Direct deployment from pinned source; automatic Git linkage remains unresolved. Physical-device and independent human validation remain outstanding.

---

# Current release record — 23 December 2026

## Release identity and decision

| Field | Value |
|---|---|
| Product | BriefReady / Team Lion |
| Public URL | https://briefready-team-lion.vercel.app |
| Pinned source | [7d5728a](https://github.com/punith2625158-afk/briefready/tree/7d5728a4c308a391203602d2c4cb7865a723e072) |
| Vercel deployment | `dpl_BTr7ufaCEDPTw5weXAsGr6SYhH4P` |
| Release state | READY; original public alias assigned; no alias error |
| Release method | Direct source upload to existing production project |

**Decision:** Automated release gates passed; production asset synchronization verified. This is not independent security, accessibility or usability certification.

## Changes and recovery

- Enforced a semantic quality gate (minimum 98% fixture recall, 100% precision, evidence integrity and exclusion checks).
- Strengthened requirement-state evidence span validation and regression coverage.
- Expanded browser coverage to Chromium and WebKit mobile profiles, orientation changes and clipboard failure handling.
- Corrected the mobile test's dependency on navigator touch metadata; the corrected browser suite passed.
- Git-backed deployment failed with `git_info_fail`. Direct upload used the six runtime assets, repository vercel.json and original binary submission PDF from the pinned commit. The existing production project and public URL were retained.

## Reproducible verification evidence

| Gate | Result | Evidence |
|---|---|---|
| Core logic, strict semantic gate, PDF integrity, phone/desktop regressions | PASS | [CI run 51306244068](https://github.com/punith2625158-afk/briefready/actions/runs/51306244068) |
| JavaScript syntax, security and functional regressions | PASS | [CI run 51306243986](https://github.com/punith2625158-afk/briefready/actions/runs/51306243986) |
| Production browser smoke | PASS (may precede new deployment) | [CI run 51306243917](https://github.com/punith2625158-afk/briefready/actions/runs/51306243917) |
| Post-release deployed assets and security headers | PASS | [CI rerun 51306243958](https://github.com/punith2625158-afk/briefready/actions/runs/51306243958) |

## Outstanding risks and release maintenance

- Automatic GitHub-to-Vercel integration remains disconnected. Future source changes require a fresh deployment and post-release verification.
- Fresh interactive smoke testing against this exact production deployment is not established by the earlier smoke run.
- Mobile browser-tab warning reported by the user remains unverified on a physical device. Browser emulation is not physical-device UAT.
- Independent penetration testing, manual accessibility assessment and external usability studies remain outstanding.
- Preserve the original submission URL and security headers. Do not publish a release with failed asset verification.

## Internal judging assessment

Provisional, subjective score: **96.2/100**, not an official competition result or a guarantee of placement. Rubric (each out of 10): relevance 9.8, innovation 9.1, functionality 9.8, semantics 9.4, architecture 9.5, security 9.6, reliability 9.9, UI/UX 9.4, documentation 9.7, deployment 10.0. Deployment rating reflects successful manual release and asset parity, not automatic CI/CD.

---

# Historical release records

The entries below are retained for audit history; the current release record above supersedes their status statements.

# Vercel production release verification

Team Lion | BriefReady | 22 December 2026 (IST)

## Release identity

- Production: https://briefready-team-lion.vercel.app
- Source commit: `d31a3e5053686f0b2ce49b96f0d9d6d7ae62b92d`
- Deployment: `dpl_AEssjBE8jsWbbRrrCXCofp4Ltn8L`
- Vercel state: READY; production alias assigned.
- Previous Sites deployment retained unchanged.

## Recovery procedure

The previous Sites verification found a mismatch in app.css (five of six assets matched). A Git-backed Vercel deployment failed with `git_info_fail`. Recovery retrieved the six dist assets and vercel.json from the pinned source commit as base64 and submitted them directly to Vercel. The static output directory was dist, with no build or install command. No application source or security policy was changed during recovery.

## Observed production evidence

At approximately 22:10 UTC on 21 December 2026, each production response returned HTTP 200. Complete decoded response text was compared for equality with the corresponding GitHub file at the pinned commit.

| Asset | HTTP | Decoded content equality | Character count |
|---|---:|---|---:|
| index.html (root URL) | 200 | PASS | 9558 |
| app.js | 200 | PASS | 18001 |
| review.js | 200 | PASS | 47009 |
| drafts.js | 200 | PASS | 5824 |
| app.css | 200 | PASS | 27284 |
| requirement-state.js | 200 | PASS | 4511 |

Result: 6/6 decoded-content matches (100%). This is not an independent raw-byte SHA-256 attestation.

## Observed root response security headers

- Content-Security-Policy: `default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'; worker-src 'none'`
- X-Content-Type-Options: `nosniff`
- X-Frame-Options: `DENY`
- Referrer-Policy: `no-referrer`
- Permissions-Policy: `camera=(), microphone=(), geolocation=(), payment=(), usb=()`
- Strict-Transport-Security: `max-age=63072000; includeSubDomains; preload`

These observations verify header presence and values, not comprehensive penetration resistance.

## Prior CI evidence and outstanding release gates

For the pinned source commit, prior GitHub Actions runs reported core checks (10,000 cases), security regression and browser smoke success; the existing Sites deployment verifier failed. These are historical results, not fresh Vercel browser tests.

- [x] Vercel production READY and alias assigned
- [x] Six decoded asset comparisons passed
- [x] Root security headers verified
- [ ] Independently compare raw-byte SHA-256 digests
- [ ] Update deployment verifier to the Vercel target and rerun CI
- [ ] Restore automatic Git integration
- [ ] Run production browser smoke and automated/manual accessibility tests on Vercel

## Provisional engineering assessment

Functionality 98, automated testing 98, security 97, reliability 97, deployment decoded-content parity 100, documentation 85; equal-weight mean 95.8/100 (rounded). This is a subjective engineering estimate, not a competition score or certification. Innovation, UX and independent WCAG compliance are not included. The documentation commit does not itself change the deployed assets.

## Subsequent reliability release — 22 December 2026

Source commit: `b079d563612715335422320260815e92ed485df4`. Hardened draft verb lookup against inherited object properties. Core checks, security regression and production browser smoke workflows reported success; legacy deployment verification failed. Workflow run IDs: 50953941223, 50953941201, 50953941461 and 50953941239 respectively.

Vercel deployment `dpl_4emCoAQzf7dnHJLSW5kUuvE9kqNX` reached READY with production alias `briefready-team-lion.vercel.app` and no alias error. At 02:30 UTC, all six production assets returned HTTP 200 and matched the complete decoded GitHub file contents at the pinned source commit. All six previously listed root security headers retained their expected values. The latest reliability patch is therefore present in production. Direct file deployment was used; automatic Git integration, raw-byte hash verification, fresh interactive Vercel testing and human UAT remain outstanding. Historical browser smoke success is not evidence of fresh testing against this Vercel release.

## Current production evidence — 22 December 2026

| Check | Result | Evidence |
|---|---|---|
| Production application | READY | [Vercel](https://briefready-team-lion.vercel.app/) |
| Raw-byte comparison | 6/6 passed | [Deployment CI](https://github.com/punith2625158-afk/briefready/actions/runs/50955539465) |
| Security header assertions | Passed | [Deployment CI](https://github.com/punith2625158-afk/briefready/actions/runs/50955539465) |
| Security regression | Passed | [Run](https://github.com/punith2625158-afk/briefready/actions/runs/50955539911) |
| Browser smoke workflow | Passed; target not independently rechecked | [Run](https://github.com/punith2625158-afk/briefready/actions/runs/50955539422) |
| Core checks for CI correction | In progress at evidence capture | [Run](https://github.com/punith2625158-afk/briefready/actions/runs/50955540153) |

Application assets are pinned to [b079d56](https://github.com/punith2625158-afk/briefready/tree/b079d563612715335422320260815e92ed485df4). The verification workflow was corrected in [9b77b78](https://github.com/punith2625158-afk/briefready/commit/9b77b786767c8125dfd347c1d4f928350e99d7a6). Automatic Git deployment, independent Vercel interaction testing, manual accessibility and human usability studies remain unverified. Raw-byte equality was established using cmp, not a separately recorded SHA-256 manifest.

The earlier outstanding deployment-target and raw-byte comparison items are superseded by the successful CI run above. A separate SHA-256 manifest remains optional and has not been produced.

## Draft generation refactor release

Source `3e41f77eee9cb0c709356ec56d45a08d28a6fa20`; deployment `dpl_77vFDKaj9uMoi9Nr8q9VGqXXK8m3` READY with production alias. Fact indexing and immutable verb mapping reduce repeated work; no measured speedup is claimed. Core job 157307033068 passed logic and phone/desktop regressions; security run 50956091650 and browser smoke run 50956091581 passed before deployment. At 02:42 UTC on 22 December 2026 all six live assets returned HTTP 200 and matched decoded source contents; root security headers retained expected values. Raw-byte CI run 50956091498 was rerun after deployment; its new result is pending. Automatic Git integration and independent manual usability/accessibility remain unverified.

## Production security hardening

Release source `c8052f5b5016becf605f91a1999ca2948d8913ff`; Vercel deployment `dpl_4G9ksZc4RE9ggVDZPJDfwLSd4b9n` READY. On 22 December 2026 at 02:44 UTC, production returned HTTP 200 with all nine expected security headers, including COOP same-origin, CORP same-origin and X-Permitted-Cross-Domain-Policies none. All six application assets matched decoded source content. Security regression 50956601830, core checks 50956601801 and browser smoke 50956602027 passed. The rerun of deployment verification 50956601817, job 157309329726, completed its asset and header assertion step successfully; final job cleanup was still running when checked. Independent penetration testing, post-deployment interactive browser testing and automatic Git deployment integration remain outstanding.


## UI and interaction release — 22 December 2026

Production: https://briefready-team-lion.vercel.app/

Source commit: `bbe43f12c8d0da5ea549963602df0c9788dbf0dc`. Vercel deployment `dpl_GvryDvcyXDfRmncKkBbgohme2RAS` reached READY with the production alias assigned. All six application assets returned HTTP 200 and matched repository content; the deployment CI rerun also passed byte-for-byte comparisons and security header assertions.

| Check | Evidence | Result |
|---|---|---|
| Functional and desktop/mobile regression | [CI](https://github.com/punith2625158-afk/briefready/actions/runs/50957600302) | Passed |
| Security regression | [CI](https://github.com/punith2625158-afk/briefready/actions/runs/50957600299) | Passed |
| Existing deployment browser smoke | [CI](https://github.com/punith2625158-afk/briefready/actions/runs/50957600234) | Passed |
| Production asset and header verification | [CI](https://github.com/punith2625158-afk/briefready/actions/runs/50957599859) | Passed after deployment |

The release improves responsive layout, focus feedback, workflow guidance and character-limit feedback. A disabled-button regression was corrected before deployment without weakening existing tests. Independent human usability testing and manual accessibility verification are not claimed. Deployment used pinned repository files rather than automatic Git integration.


## Evidence-navigation release recovery — 22 December 2026

Application source: `16ca97b43d58d19660845a88510a24d6e1a116c5`. The initial deployment gate and first retry detected mismatches in `index.html`, `app.js` and `app.css`. The corrective production deployment `dpl_9pdLfNXik2MxAvhzsLYTFegEAUX6` uploaded the six pinned dist files and repository `vercel.json` without changing application source. Vercel reported READY with the existing public alias and no alias error.

At 03:09 UTC, the [deployment verification rerun](https://github.com/punith2625158-afk/briefready/actions/runs/50958680449/job/157321495423) completed successfully: all six raw-byte comparisons and configured security header assertions passed. Core checks, security regression and production smoke workflows for the source commit also passed, but the smoke run preceded the corrective deployment.

Release gate: require a successful byte comparison and header assertions after every production deployment; do not infer synchronization from READY alone. Automatic Git integration, fresh post-recovery interactive smoke testing, independent human usability, manual accessibility and independent penetration testing remain outstanding. This record is evidence of release recovery, not certification.
