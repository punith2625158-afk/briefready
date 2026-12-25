# Round 3 engineering protocol

Status: proposed design and operating policy; not evidence of implemented EASA.
Scope: three Round 3 commitments. Preserve the Round 2 production baseline.

## Ownership and workflow
Each change must identify a problem, baseline evidence, acceptance criteria, design alternatives, implementation, tests, reviewer and rollback procedure. Roles: product owner (scope), architect (interfaces), implementation engineer (code), evaluation owner (frozen benchmarks), reviewer (correctness/security), release owner (deployment). Roles do not imply independent humans have been assigned.

Use round3-engineering for isolated development. Keep main and production unchanged until release qualification. Small commits, reviewable diffs, no unverified success claims. Obtain independent human review where available; record its absence otherwise. Confirm competition eligibility before treating early work as a qualifying submission.

## Architecture contracts
1. Existing extraction -> typed semantic IR with stable identity separate from revision, source span, actor, action, object, polarity, modality, scope, conditions and provenance.
2. Digital twin -> immutable state and decision events, typed dependency edges, evidence ledger, assumption registry.
3. Reasoning -> bounded inference, four-valued evidence state, explicit conditionality, cycle detection, multi-cause blocker propagation and change impact.
4. Clarification -> explicit human decisions, risk-weighted question ordering, affected-output regeneration, reversible history.
5. Verification -> separate invariant checker; reject unsupported confirmation, invalid source spans, stale derived state and invalid transitions.
No external LLM or network dependency in the core. Preserve existing browser privacy and accessibility.

## Work sequence and acceptance
P0 baseline: capture exact main commit, existing test commands and results; freeze evaluation cases before tuning.
P0 semantic IR: test polarity, scope, conditions, identity stability and exact source offsets.
P0 digital twin: test replay, deterministic state, multiple blockers, cycles and revision invalidation.
P0 clarification: test answer -> decision -> affected state -> regenerated brief, undo and audit trail.
P0 integration: preserve existing functionality, keyboard/mobile flows and safe input handling.
P1 counterfactual simulation: isolate hypothetical state from committed state; verify no mutation.
P1 optimization: profile first; justify every dependency.
P2 advanced solvers and neural NLP: only after measured benefit and privacy review.

## Evaluation and release gates
Report precision, recall, F1, coverage, abstention and false confirmation separately by category. Split by scenario family to avoid paraphrase leakage. Label synthetic and independent human cases separately. Record dataset version, code SHA, environment, command, raw results and limitations. Proposed targets: extraction F1 >=98%, contradiction/dependency F1 >=97%, exact evidence spans 100%, zero critical invariant violations, zero critical regressions. These are targets, not current results. Report sample sizes and uncertainty; do not tune on the frozen test set.

Test unit, integration, property, metamorphic, adversarial, state transitions, browser, accessibility and performance. Measure p95 latency on a named reference device. Review CSP, network behavior, dependencies and storage. Manual accessibility and independent usability/security review remain separate evidence gates.

Release only after review, reproducible checks, production asset/commit verification and live smoke tests. Document rollback to prior verified release. If a gate fails, block release or explicitly document a noncritical exception with owner and rationale.

## Evidence ledger template
Change ID | requirement | commit | test command | dataset version | result | reviewer | limitation | release status

## Documentation
Maintain architecture decisions, interface contracts, algorithms and complexity, threat model, benchmark methodology, limitations, judge guide and deployment verification. Distinguish proposed, implemented, tested and independently verified.
