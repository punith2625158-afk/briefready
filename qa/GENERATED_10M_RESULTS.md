# Generated 10-million-case audit results

- **Tested release:** `fbd319e456de5178d53be733b47a4862b0333f17` ([commit](https://github.com/punith2625158-afk/briefready/commit/fbd319e456de5178d53be733b47a4862b0333f17)).
- **Workflow:** [52107686050 — Pinned ten-million generated audit](https://github.com/punith2625158-afk/briefready/actions/runs/52107686050), 20/20 successful jobs.
- **Audit pin/run trigger:** `2cb381821c01a500e6823c41db0bdb369ede9858`.
- **Actual result:** exactly **10,000,000 attempted, 10,000,000 passed, 0 failed**; no missing summaries, incomplete shards, timeouts or cancellations.
- Every parsed result matched the release SHA and its configured non-overlapping index range. All 20 passing-source SHA-256 digests are distinct.
- Sum of measured per-shard execution durations: **3,723.233 seconds** (about 62.1 cumulative runner-minutes, not wall-clock time). Longest measured shard: **312.364 seconds**. Setup, waiting and checkout are not included.

| Module | Attempted | Passed | Failed | Successful shards |
| --- | ---: | ---: | ---: | ---: |
| Classifier | 4,000,000 | 4,000,000 | 0 | 4/4 |
| Client workflow ledger | 2,000,000 | 2,000,000 | 0 | 8/8 |
| Scope graph, readiness and lifecycle | 2,000,000 | 2,000,000 | 0 | 4/4 |
| Draft and export | 2,000,000 | 2,000,000 | 0 | 4/4 |
| **Total** | **10,000,000** | **10,000,000** | **0** | **20/20** |

## All shard summaries

All entries below have `status=complete`, no first failure, `attempted=requested=passed`, and `failed=0`. The linked logs include the full machine-readable per-family counts and exact source digests.

| Module | Start index | Attempted / passed | Failed | Families observed | Elapsed (s) | Passing-source SHA-256 | Log |
| --- | ---: | ---: | ---: | ---: | ---: | --- | --- |
| classifier | 0 | 1,000,000 / 1,000,000 | 0 | 50 | 185.934 | `a18c3e6f78c8511828c76b0990e25899e649c09e30e47bca891a990b6ab2c163` | [job](https://github.com/punith2625158-afk/briefready/actions/runs/52107686050/job/161123166062) |
| classifier | 1,000,000 | 1,000,000 / 1,000,000 | 0 | 50 | 114.552 | `3d598b0cf065cf842110d022327ea6ac8c8da68964d8eb7251e73e19502fc965` | [job](https://github.com/punith2625158-afk/briefready/actions/runs/52107686050/job/161123166188) |
| classifier | 2,000,000 | 1,000,000 / 1,000,000 | 0 | 50 | 85.796 | `b940539444c83ea5fb2a16b56ddc38608fe65672406d2e572c17c4fdedb35942` | [job](https://github.com/punith2625158-afk/briefready/actions/runs/52107686050/job/161123166168) |
| classifier | 3,000,000 | 1,000,000 / 1,000,000 | 0 | 50 | 140.621 | `16b763acaddd09579beb4648711989afdbbdbcd8013898201ea8c2091e9ca898` | [job](https://github.com/punith2625158-afk/briefready/actions/runs/52107686050/job/161123165900) |
| workflow | 0 | 250,000 / 250,000 | 0 | 32 | 147.614 | `af59a5ce3144d710bc70a0b7e0fa4685ae382a574f318e6904615ffdf0f60d6c` | [job](https://github.com/punith2625158-afk/briefready/actions/runs/52107686050/job/161123165980) |
| workflow | 250,000 | 250,000 / 250,000 | 0 | 32 | 310.929 | `c6c0423998ca7167f859016e26a06f789ca74562b4f366b5e3415da0314de7cd` | [job](https://github.com/punith2625158-afk/briefready/actions/runs/52107686050/job/161123165648) |
| workflow | 500,000 | 250,000 / 250,000 | 0 | 32 | 152.879 | `e14493de66351d136f0d3617870f39f469912d210e6015e9621d4d23a17cbb87` | [job](https://github.com/punith2625158-afk/briefready/actions/runs/52107686050/job/161123166107) |
| workflow | 750,000 | 250,000 / 250,000 | 0 | 32 | 238.253 | `b8055afcdd5b06ea8fc4799bc571e733210275d2c7f4450aae4e01233e4bd651` | [job](https://github.com/punith2625158-afk/briefready/actions/runs/52107686050/job/161123165827) |
| workflow | 1,000,000 | 250,000 / 250,000 | 0 | 32 | 312.364 | `ab5a401787bffe20d20c6472a5ca7fabbac700d8a3aa250c6b9f1fc9ae3b4612` | [job](https://github.com/punith2625158-afk/briefready/actions/runs/52107686050/job/161123165982) |
| workflow | 1,250,000 | 250,000 / 250,000 | 0 | 32 | 146.376 | `7e09b87dfe77695b4ec2acca13459c895049183dd21a19321ce5a3af248c9e5f` | [job](https://github.com/punith2625158-afk/briefready/actions/runs/52107686050/job/161123165863) |
| workflow | 1,500,000 | 250,000 / 250,000 | 0 | 32 | 149.555 | `02a5f2fc04c14e44e3690a0d139c69867d3d8899363de5b6e8e18040a3ca4fd0` | [job](https://github.com/punith2625158-afk/briefready/actions/runs/52107686050/job/161123166027) |
| workflow | 1,750,000 | 250,000 / 250,000 | 0 | 32 | 216.816 | `9585f6864190f72f910710d40738685e463eae38b51f648301151a15ba485b9b` | [job](https://github.com/punith2625158-afk/briefready/actions/runs/52107686050/job/161123166135) |
| scope | 0 | 500,000 / 500,000 | 0 | 8 | 96.600 | `e9a85268acf25985cad9473a48bd5df049e6a19662f053b58cb0853394a40b41` | [job](https://github.com/punith2625158-afk/briefready/actions/runs/52107686050/job/161123165878) |
| scope | 500,000 | 500,000 / 500,000 | 0 | 8 | 173.222 | `f71f8c9c698613a92e3d0149cc0ef853d272a53018ee36766cb99648f6d4186e` | [job](https://github.com/punith2625158-afk/briefready/actions/runs/52107686050/job/161123166221) |
| scope | 1,000,000 | 500,000 / 500,000 | 0 | 8 | 95.929 | `356d388e42321ee30555a4b7f1b0377899141af5eba579db8401fdf0bfd0320e` | [job](https://github.com/punith2625158-afk/briefready/actions/runs/52107686050/job/161123165890) |
| scope | 1,500,000 | 500,000 / 500,000 | 0 | 8 | 161.977 | `6808e6f9d9611e3438df87fd786e50b1f94b6a1f764ef4a67cb9d5359f61751e` | [job](https://github.com/punith2625158-afk/briefready/actions/runs/52107686050/job/161123165942) |
| draft | 0 | 500,000 / 500,000 | 0 | 8 | 264.009 | `07ee6bd78024639d646b48c501f598a58db19311096d2a3e6ce0cb795ba541e5` | [job](https://github.com/punith2625158-afk/briefready/actions/runs/52107686050/job/161123166218) |
| draft | 500,000 | 500,000 / 500,000 | 0 | 8 | 204.400 | `51a448e4f691fa2eb0bac2f39f119d49bbaa4314b02b02c6743d6bd6136f9bf9` | [job](https://github.com/punith2625158-afk/briefready/actions/runs/52107686050/job/161123166173) |
| draft | 1,000,000 | 500,000 / 500,000 | 0 | 8 | 263.058 | `7a9d6ef9885eb010b70cb592ae18498e67beeb9b3839c062dc789189c8e605cb` | [job](https://github.com/punith2625158-afk/briefready/actions/runs/52107686050/job/161123167795) |
| draft | 1,500,000 | 500,000 / 500,000 | 0 | 8 | 262.349 | `1c2e55719f9aa638afa92700649caf2e5dd5df81c9c3664a9cd27870c7eb2da5` | [job](https://github.com/punith2625158-afk/briefready/actions/runs/52107686050/job/161123167825) |

## Properties and evidence limits

- Classifier: 50 existing annotated synthetic families with varied explicit monetary facts, four currencies, whitespace and case. Check annotation expectations, exact UTF-16 evidence, unique task/question identifiers, required backing and recognition of the generated monetary fact.
- Workflow: eight domain/reply families × four accepted/rejected/undo/round-trip/stale-preview paths (32 family-mode combinations); immutable original, provenance, effective request and version verified.
- Scope/readiness/lifecycle: eight domain families; explicit tested prerequisites, duplicate edge checks, readiness summary counts, exact lifecycle evidence.
- Draft/export: eight families; edited Brief, Checklist and Questions; source preserved, manual edits marked unconfirmed, synthetic email redacted.

The generated sources are unique by construction via their disjoint per-module monetary index ranges. This is **not** ten million independently written or human-annotated project briefs. These are bounded synthetic property/regression cases with multiple assertions per case, not counts of assertions, browser sessions or production requests. The 50 classifier families re-use disclosed fixtures, and the other modules have eight base slots each (with some domain overlap). The audit does not establish universal semantic accuracy, physical-device accessibility, independent security or human usability certification. The existing live release CI and real Chromium/WebKit browser checks are separate evidence; no production load was generated.

Reproduction instructions and configured limits: [GENERATED_10M_AUDIT.md](./GENERATED_10M_AUDIT.md), [harness](./generated-10m-audit.cjs). A later release must be qualified separately.
