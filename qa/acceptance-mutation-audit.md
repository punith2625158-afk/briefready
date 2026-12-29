# Acceptance planner mutation audit

29 December 2026. Baseline GitHub commit `e1463568de9690fa48f79ad8e657b1c890d3d481`. This audit covers only `dist/acceptance-planner.js` with command-runner StrykerJS 9.4.0 on Node 24.24.0 using the two acceptance-planner regression scripts.

| Run | Generated | Killed | Survived | Timed out | Errors | Mutation score |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Baseline | 478 | 328 | 150 | 0 | 0 | 68.62% |
| Final | 513 | 469 | 44 | 0 | 0 | 91.42% |

The source changed between runs, so the mutant populations are not identical. Scores describe this module and test command, and cannot be interpreted as product accuracy or overall test coverage. Surviving mutants may be equivalent, redundant or represent remaining test weaknesses. No surviving mutants were excluded to raise the score.

Seven authored threshold and trigger regressions failed on the baseline and now pass. Signed or leading-decimal comparisons outside the supported numeric grammar require clarification. Strict upper bounds of zero cannot be met by non-negative observations. A numeric condition that triggers rejection or account locking in the supported phrases requires separate verification of the resulting behavior. Tests also exercise every supported comparator at its exact boundary, whole-number count restrictions, fractional elapsed-time boundaries, exact evidence offsets, browser registration, and acceptance observation import and archive constraints.

The deterministic local suite (basic-brief-regressions.cjs, tests.cjs, benchmark.cjs, generated-audit.cjs and both acceptance-planner regression scripts) passed 1,213 test entries. The new browser checks verify that unsupported conditions show the clarification explanation and cannot record a numerical observation.

## Reproduce

In a disposable checkout, run:

```sh
npm install --no-save --ignore-scripts @stryker-mutator/core@9.4.0
npx --no-install stryker run qa/stryker-acceptance.config.mjs
```

Stryker writes reports/mutation/acceptance.json locally. The audit tool is optional and adds no production dependency. Mutation runs use isolated temporary copies. Existing GitHub CI runs the strengthened deterministic regressions without installing Stryker.
