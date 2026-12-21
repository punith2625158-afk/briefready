# Round 2 scope interpretation update — 22 December 2026

The evaluation compares the earlier v25 engine with the updated engine using the same 30 frozen synthetic requests. The cases are targeted regressions, not a representative accuracy study.

| Test | Earlier engine | Updated engine |
|---|---:|---:|
| Targeted requests meeting all expectations | 4/30 | 30/30 |
| Individual targeted expectations | 49/87 | 87/87 |
| Original curated scenarios | — | 48/48 (180/180 checks) |
| Additional synthetic follow-up scenarios | — | 12/12 (42/42 checks) |

All 244 emitted evidence citations across these three updated scenario sets matched their source spans. See the JSON result files for engine/fixture hashes and individual outcomes.

## Meaningful changes

- Preserve explicitly scoped exceptions and phased quantities, rather than flattening them into contradictory or unconditional requirements.
- Distinguish content responsibilities, references and exclusions from implementation deliverables.
- Extract additional explicit capabilities (including file uploads and language support) and distinct user actions outside the built-in vocabulary.
- Retain multiple vague phrases as separate clarification questions and support independent holds on generic actions.
- Add a phased recruitment example for reproducible judge exploration.

## Reproduce

```sh
node scope-audit.cjs
node novel-audit.cjs
node scenario-audit.cjs
node --test *regressions.cjs tests.cjs benchmark.cjs generated-audit.cjs
```

Existing security, dependency and requirement-state controls are retained. The conflict and dependency checks delivered in Round 2 are foundations for the broader Round 3 commitments: client reply review, richer cross-requirement reconciliation, and acceptance/owner-driven per-deliverable readiness. The rule-based engine remains limited on implicit meaning, paraphrases and complex conditional scope. No independent human evaluation or score is claimed.

The merged release ran 1,234 Node test-runner tests with zero failures (including requirement-state tests).
