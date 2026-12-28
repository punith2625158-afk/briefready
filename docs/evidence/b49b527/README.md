# Verified final runtime snapshots and disclosed development replay

Source: [b49b527](https://github.com/punith2625158-afk/briefready/commit/b49b527f0247a489e8c2fd9ad27c7e76310e24ee) (byte-identical tree at merged runtime 0df053c). Screenshot workflow [52235298552](https://github.com/punith2625158-afk/briefready/actions/runs/52235298552), job 161532126989, captured 28 December 2026, 11:25–11:26 IST. Actual Chromium screenshots of fictional example inputs, not mockups or human feedback.

| Image | Viewport, state | SHA-256 |
|---|---|---|
| [desktop.png](desktop.png) | 1280×900, conflicting three/five pages | a77a3a14f9caeb01ab8302504f8cf75233e6cd3fe61737c44de4f2a8b94c4413 |
| [preview.png](preview.png) | 1280×900, preview five-page replacement | 0a53f79bbe09cdbe281fda7c8a38435166d4a04712d125a2b270df40c91e1c40 |
| [mobile.png](mobile.png) | 390×844, mobile review | 0991256f484cfddea54324e8ae78f333a8a8030f27094bb78fca3ba28ed8a7ad |
| [concise.png](concise.png) | 1280×900, concise brief with detail collapsed | 90ce08ed069b610c5a7d56be3efdc9388c547b18d3758a83f8d5dd96d96dec0e |
| [planner.png](planner.png) | 1280×900, fictional 19 rows fails minimum 20 | f8ffb20507a839c413d840b79e7ed8ba756d07c36df50051f565949cbc144153 |

[Replay summary](replay-summary.json): exact candidate, 30 authored + 1,000 generated cases, 2,098/2,098 defined labels, 410/410 expected blockers, no extras, 13,693 exact references, no errors. The compact comparison measures whitespace-separated word counts in both draft projections and exact task-line/question preservation, not elapsed human reading time. The bank was disclosed and used in development.

Reproduce in a clean clone with full repository history (set `BR_ROOT` to its absolute path):

```sh
git -C "$BR_ROOT" checkout b49b527f0247a489e8c2fd9ad27c7e76310e24ee
mkdir -p /tmp/briefready-frozen-replay
cd /tmp/briefready-frozen-replay
for f in bank.json generate-variants.cjs run.cjs; do
  git -C "$BR_ROOT" show "c1d5bb924347caf19652db65d8ffd40a1342870f:qa/cross-industry-05c436c/$f" > "$f"
done
node generate-variants.cjs > generated.json
sed -i 's/05c436c7e46c50cbc4e9192b59a0d28c74604735/b49b527f0247a489e8c2fd9ad27c7e76310e24ee/' run.cjs
BR_REPO="$BR_ROOT" node run.cjs bank.json > authored-results.json
BR_REPO="$BR_ROOT" node run.cjs generated.json > generated-results.json
git -C "$BR_ROOT" show main:docs/evidence/b49b527/compact-replay.cjs > compact-replay.cjs
BR_REPO="$BR_ROOT" node compact-replay.cjs
```

Do not replace the active production branch with this historical checkout. This is a developer replay, not independent human validation.
