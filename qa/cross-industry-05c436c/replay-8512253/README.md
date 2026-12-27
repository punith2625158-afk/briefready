# Development replay — candidate 8512253

This is a **development regression replay**, not a new independent benchmark. Known findings from the frozen 30-case and 1,000 generated banks informed repairs. The original banks and labels remain unchanged, and their baseline is preserved in the parent directory.

Runtime evaluated: exact GitHub source `85122530b566a58c6e1988705d4318a96f7b7f99`, candidate PR #77. The four engine files were retrieved at that exact SHA and evaluated in an isolated V8 JavaScript environment; the original baseline used Node v24.24.0. The same classification/evidence checking logic and frozen inputs were used. This is not a runtime or latency comparison. The original Node runner can reproduce the replay by setting its pinned commit to the candidate SHA without altering the banks.

| Measure | Baseline 05c436c | Candidate 8512253 |
|---|---:|---:|
| Authored classification labels correct | 90/98 | 92/98 |
| Authored required TP / FP / FN | 65 / 2 / 1 | 65 / 0 / 1 |
| Authored expected blocker labels found | 6/10 | 6/10 |
| Authored exact evidence refs | 444/444 | 442/442 |
| Generated classification labels correct | 1790/2000 | 1840/2000 |
| Generated required TP / FP / FN | 1350 / 110 / 0 | 1350 / 110 / 0 |
| Generated expected blocker labels found | 260/400 | 290/400 |
| Generated exact evidence refs | 12816/12816 | 13036/13036 |

1,030 briefs/variants evaluated, zero execution errors. No previously passing targeted state became incorrect and no previously detected expected blocker became missed. The two authored false confirmations for excluded map and tentative reviews are corrected. Fifty generated state outcomes improved (undecided vs excluded wording); thirty previously missed budget blockers detected. Unchanged unexpected blocker-label counts: authored 2, generated 50. Remaining known blockers in approval/dependency grammar and authored release gates are not concealed.

The files include raw authored state/evidence observations, per-family generated compact observations using the same schema as baseline, and full before/after deltas. These correlated tests do not demonstrate population accuracy, external human use, official judging marks, production qualification, or absence of unknown defects.
