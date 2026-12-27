# Cross-industry targeted audit — frozen release 05c436c

**Historical, isolated evidence; not a certification or new production release.** The engine evaluated was exactly `05c436c7e46c50cbc4e9192b59a0d28c74604735`. No engine modifications or live traffic were made in this audit.

## Protocol

- Authored bank: 30 fresh synthetic client briefs across ten industries, with 98 targeted states and ten expected blocker labels. Inputs and expectations were frozen on disk before the first analysis invocation. No previous 18- or 10-case banks were reused. SHA-256 of bank.json: `77bff87c2fab43d043e906487c382f03bb2ac75fc43efb94e48db51090e12d0b`.
- Generated matrix: separate 1,000 distinct source strings from 10 project contexts × 5 features/currency settings × 4 semantic conditions × 5 families. The generator and expectations were frozen before matrix analysis (after the authored bank). SHA-256 of generated variants.json: `0070f56f654cd6e31702b1abc2264c060df91d04956ff7b0fb8b85583a039100`; generator SHA-256: `3a3fab8d0ebbd1c94820004598055716d3e0c678afcf20fe808bec68c72fbc5b`. These are correlated generated variants, not 1,000 independent human scenarios or a representative held-out population.
- Labels: R = confirmed/required (task present or Required fact); O = unresolved/unconfirmed (Unclear fact, no Required); X = Excluded; ? = absent under this taxonomy. For unresolved explicit execution blockers, the test expects the task not to become executable, even where the user's desire to perform it is clear. This intentionally strict interpretation differs from an implementation that separates required scope from execution readiness. No annotations were changed after viewing outputs.
- Required-label precision/recall count only predeclared labels. No metric establishes the precision of all output findings. Additional reported blocking topics are retained, but not automatically considered false positives; some represent legitimate extra decision-level blockers. Cases B04 (a constraint mentions export but commission may be ambiguous) and B12 (whether dependency text counts as explicit commission) highlight annotation and taxonomy limitations. B16 does not score brochure separately from the Design category.
- Exact evidence test recursively inspects returned objects having a string quote and integer at, verifies source.slice(at, at + quote.length) === quote, and reports observed reference counts. Repeated quotes across distinct objects count separately. It measures exact text grounding, not whether all facts have evidence or whether the interpretations are semantically justified.
- No independent external human labels, user study, baseline comparison or judge score are claimed. A trivial keyword baseline would unfairly compare against a matrix designed around named features and constraints, not provide a meaningful user value comparison.

## Results (actual execution)

| Bank | Cases | Targeted labels correct | Required TP/FP/FN | Targeted required precision/recall | Expected blockers found | Exact source refs verified | Execution errors |
|---|---:|---:|---|---|---:|---:|---:|
| Fresh authored | 30 | 90/98 (91.84%) | 65/2/1 | 97.01% / 98.48% | 6/10 | 444/444 | 0 |
| Generated matrix | 1,000 | 1,790/2,000 (89.50%) | 1,350/110/0 | 92.47% / 100% | 260/400 | 12,816/12,816 | 0 |

Additional blocker labels: 2 authored, 50 generated. All recorded including failures. Scope, conflict, approval, budget and dependency families each executed 200 cases. Family targeted state results: 350/400, 400/400, 350/400, 200/200, 490/600 respectively. Missed expected blocker labels: scope 0, conflict 0, approval 50, budget 30, dependency 60. Budget state counts refer to the base deliverable, not numerical reasoning itself; the blocker results are essential.

## Concrete weaknesses, not tuned in this audit

- B05: "The map is not part of this project" erroneously confirms Map; B07: "Product reviews are tentative" erroneously confirms Reviews.
- B03/B21 named approval prior to launch is missed; B09 checkout approval before implementation is missed.
- B06 competing launch dates over-hold Website and fail the expected Launch blocker label; B12 dependency cycle emits blockers, but tested state facts are absent.
- B22 and B28 tentative SMS reminders/automated reports respectively do not yield the expected Unclear labels; B27 exclusion of a prerequisite becomes Unclear.
- Generated: all 50 "has not decided about [feature]" cases classify exclusion instead of uncertainty. All 50 named "must approve [feature] before work begins" cases wrongly remain confirmed without the expected blocker. 30/50 exact-versus-min incompatible budgets lack the expected Budget blocker (e.g. exact ₹1000 vs minimum ₹1250). All 50 excluded-prerequisite cases change Excluded to Unclear; 20/50 cycle variants including login / file uploads miss the expected holds. These are correlated grammar-family findings, not independent occurrence estimates.

Full authored rows and questions are in result.json. Five generated observation files preserve every observed state, task list, blocked label, expected blocker miss, extra blocker, quote count and invalid ref list. Row fields are `[id, [[label,expected,actual],...], tasks, blocked, missingBlocks, extraBlocks, quotes, invalid, error]`. Regenerate full raw output with the commands below, including all fact quote observations.

## Reproduction

From a clone containing the pinned commit and this audit branch, run:

```sh
git checkout audit/round3-cross-industry-05c436c
cd qa/cross-industry-05c436c
sha256sum bank.json generate-variants.cjs
node generate-variants.cjs > /tmp/br-variants.json
sha256sum /tmp/br-variants.json
BR_REPO=../.. node run.cjs bank.json > /tmp/br-authored-results.json
BR_REPO=../.. node run.cjs /tmp/br-variants.json > /tmp/br-generated-results.json
```

The runner uses git show to load exact pinned engine sources rather than mutable working files. The original run used Node.js v24.24.0. The isolated evidence files are outside main; do not mistake the audit-branch commit for the runtime SHA. If findings are corrected in development, these cases become regression fixtures and must not be counted as an independent fresh validation of that repair.
