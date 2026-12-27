# Pinned 10,000,000-case offline property audit

This optional branch-only workflow never runs against production or on the default branch. A commit named `Run pinned ten-million audit at <sha>` adding/updating `qa/10m-pin.json` is the sole trigger; its exact 40-character SHA is independently checked out and verified. Public Ubuntu Actions runners only; matrix max 8 concurrent, 30 minute timeout per shard, no fail-fast across jobs (but stop at first failed case within each shard). No paid runner or runtime network request.

## Counts and coverage

- 4,000,000 classifier cases: 50 existing million-audit annotated scenario families covering exclusions, ambiguity, data sources, booking, payment, channels, ownership and routing. Each generated source has a different explicit budget amount (not a case ID), one of four currencies and case/whitespace permutations. Every case checks original annotations, exact UTF-16 source spans, uniqueness of tasks/questions and required fact backing.
- 2,000,000 workflow ledger cases: eight domain/reply pairs across append acceptance, rejection, undo, serialize/replay, stale preview checks. Every case verifies original immutability, event/version and effective text, provenance and underlying classifier invariants. This is not exhaustive testing of every replacement mode.
- 2,000,000 scope/readiness/lifecycle cases: eight families, explicit prerequisite edges where defined, no duplicate graph edges, summary/state count reconciliation and exact lifecycle evidence. These are structural properties, not human-certified decisions.
- 2,000,000 drafts/export cases: eight families, edits distributed across Brief, Checklist and Questions. Verify the unchanged request, latest edited content with proper unconfirmed labels, and synthetic email redaction.

All four modules additionally assert the generated monetary amount is actually recognized as source evidence, not an arbitrary untested suffix. Every generated source is unique **by construction** because the final explicit budget value equals an injective integer offset + index, with disjoint numeric ranges per module; format and meaningful family vary. This does not make ten million independent real-world client briefs. There are 50+8+8+8 base family slots (some domain overlap). The indexed source range, first counterexample and SHA-256 digest of passing input sequences are reported per shard. Each row is one completed test case containing several assertions and possibly multiple engine calls, not a count of assertions or browser visits.

## Reproduce

Use Node 22. Clone this audit branch as the harness and the exact recorded release SHA as a separate target. From the common parent directory, run, for example:

```sh
PIN=$(git -C target rev-parse HEAD)
node harness/qa/generated-10m-audit.cjs target classifier 0 1000000 "$PIN"
node harness/qa/generated-10m-audit.cjs target workflow 0 250000 "$PIN"
```

See the workflow matrix for all ranges. The harness emits progress every 50,000 cases and one final summary per shard. A missing final summary, timeout, cancellation or first failed case is **not** a completed shard. Report actual attempted and passed counts separately. The GitHub logs are retained by the repository; do not add the generated corpus to main.

## UI and security limits

The linked release's existing Chromium/WebKit desktop and mobile viewport journeys, security regression workflow, and disclosed semantic benchmark are separate evidence. Do not label this generated offline audit a million browser tests, penetration tests, unique human-reviewed briefs, or proof of real-world accuracy. No production load is generated.
