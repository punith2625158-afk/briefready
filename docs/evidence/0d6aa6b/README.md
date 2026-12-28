# Round 3 final runtime — capture and release evidence

Runtime: [0d6aa6b513adf35a5011be386d6451b58d6ad6b6](https://github.com/punith2625158-afk/briefready/commit/0d6aa6b513adf35a5011be386d6451b58d6ad6b6). Local Chromium 158.0.8127.0 captured all five fictional example states afresh at 17:58 IST on 28 December 2026; all five images were byte-identical to the earlier 90815eb capture (within the competition window), with zero page exceptions and no horizontal overflow at tested viewport sizes. These are actual captures, not mockups or independent human usability evidence.

| Image | Viewport and state | SHA-256 |
| --- | --- | --- |
| [desktop.png](desktop.png) | 1280×900 — Conflicting three/five page scope | 708096d48e86165a34d18e1fbe0fcc90dd6837119d7fe8cc5dbc5d5c503be445 |
| [preview.png](preview.png) | 1280×900 — Proposed five-page replacement | bddd016df40195bbb133a2e76b51fa5e5b364c5e0e5c525fb4e1fbd98790996c |
| [mobile.png](mobile.png) | 390×844 — Mobile scope review | 80bb617d074e629d440603d073cbfe67e0962cd1ded9ca4e906073053b2788b4 |
| [concise.png](concise.png) | 1280×900 — Concise brief with detailed evidence collapsed | a83ad407a484279ea2e7119047a1d812e2c368bb9a6e96d2befd5a80907c24d4 |
| [planner.png](planner.png) | 1280×900 — Fictional 19 rows fails minimum 20 | 023209401be6d464b36a204070a4a6dce3d026d0ab174512f9e7db227360fc73 |

Reproduce from this exact checked-out runtime with Python Playwright and an installed Chromium binary. Run the checked-in capture script from the repository; it serves the static source on localhost and asserts the demonstrated states.

```sh
CHROMIUM_PATH=/path/to/chromium python docs/evidence/0d6aa6b/capture.py
```

Release gates: [full logic and browser workflow](https://github.com/punith2625158-afk/briefready/actions/runs/52294436150), [security](https://github.com/punith2625158-afk/briefready/actions/runs/52294436130), [planner](https://github.com/punith2625158-afk/briefready/actions/runs/52294436084), [production bytes](https://github.com/punith2625158-afk/briefready/actions/runs/52294436165), [public browser](https://github.com/punith2625158-afk/briefready/actions/runs/52294436183). All five passed; 2,143/2,143 Node test entries, zero failures, cancellations and skips. Earlier disclosed replay and word-count evidence remains pinned to b49b527, not reinterpreted as independent accuracy.

Chronology: the historical 90815eb window audit is preserved in its evidence directory. The repair runtime 0d6aa6b was merged 28 Dec 2026 at 17:54:53 IST, with both author and committer timestamps within the event window.
