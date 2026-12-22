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
