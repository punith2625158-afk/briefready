# Round 3 UX audit: Hold and Resume focus

## Finding

Holding a confirmed requirement rebuilt the Findings panel and focused its heading. A keyboard user lost their position just when the replacement **Resume** action appeared. Resuming repeated the jump. The fix restores focus to the replacement control for the same finding. It scrolls only as needed and leaves normal review generation and error handling unchanged.

## Controlled comparison

- Baseline app: `279927c4f199e2c09bf1d828b07673a8b847b5ba`.
- Test-only red commit: `0f0d0311392ba80a7e1b934d4346000b24c77c9e`; [GitHub Actions](https://github.com/punith2625158-afk/briefready/actions/runs/52104078277).
- Fixed app and same test: `047de80b24a302f2962149da84c1e75974f7b810`; [GitHub Actions](https://github.com/punith2625158-afk/briefready/actions/runs/52104092278).
- Results: the red browser assertion `expect(resume).to_be_focused()` reported the Resume control as inactive. The exact candidate passed both viewport browser regressions, Round 3 end-to-end, convergence, the browser benchmark and the security regression workflow.
- Reproduce from the repo root: `python -m pip install -r requirements-test.txt`, `python -m playwright install chromium`, then `python audit-browser.py`. The suite serves the app locally and exercises the actual request input, Findings and status controls.
- Scenario at 360px and 1280px: review a website request, Hold Website, verify focus on Resume Website, press Enter, then verify focus on Hold Website and the restored status. The same test also checks rollback after a failed regeneration.

## Finding: duplicated expanded details before the next action

The launch-blocker example showed the headline, question and both detailed panels pre-expanded. The scope-issue and blocked-deliverable details now start collapsed. The headline blocker, readiness counts, severity labels and next-action controls remain visible. Full details are one click or one Enter keypress away. The regression opens both sections, verifies the exact linked source quote by selecting it in the original request, and then continues the existing end-to-end case.

[Disclosure verification](https://github.com/punith2625158-afk/briefready/actions/runs/52104373333) on `d6b7581b69faa2c5e214a88e97a63ade739eed5c`:

| Viewport/browser | Visible words, collapsed / expanded | First-action strip height, collapsed / expanded |
| --- | ---: | ---: |
| 360 px, Chromium and WebKit | 272 / 446 | 2,634 / 3,824 px |
| 1,280 px, Chromium | 272 / 446 | 1,914 / 2,790 px |
| 1,280 px, WebKit | 272 / 446 | 1,913 / 2,789 px |

The expanded comparison restores the former default-open state in the same rendered DOM. At 360 px that reduces initial visible words by 39% and first-action strip height by 31%. These are measurements of one fixture, not the whole page, a time-to-task result, or a human usability study.

## Evidence limits

These are automated Chromium and WebKit checks at phone-sized and desktop viewports, not tests on two physical devices or with assistive technology. A separate JavaScript harness confirmed the exact handler transition (heading → heading on baseline, Resume → Hold on the fix) and unchanged rollback on failure. This PR makes no production deployment, privacy-policy, or usability-score claim.
