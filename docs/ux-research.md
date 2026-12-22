# Research-backed UX design

## Sources
- Nielsen, Ten Usability Heuristics: https://www.nngroup.com/articles/ten-usability-heuristics/
- Amershi et al., CHI 2019, Guidelines for Human-AI Interaction: https://www.microsoft.com/en-us/research/publication/guidelines-for-human-ai-interaction/ (applied by analogy to a deterministic rule-based assistant, not a claim of AI capability).
- W3C WCAG 2.2: https://www.w3.org/TR/WCAG22/
- W3C reflow: https://www.w3.org/WAI/WCAG22/Understanding/reflow
- NN/g complex applications: https://www.nngroup.com/articles/usability-heuristics-complex-applications/

## Implementation
Commits 89d6d6338ced9f2319d44811ecd34cd2aa1205cd and 232009309527f311b3c08e6c2c8066f3ee49f31c add contextual input and review guidance, explicit local-rule capability disclosure, save-before-close reminders, narrow-screen reflow and short-viewport sticky positioning safeguards. Existing security and business logic are unchanged.

## Acceptance criteria (targets, not measured results)
- At 320 CSS px, no unintended horizontal page scrolling; all controls remain operable.
- At 200% zoom, guidance and controls remain readable; keyboard focus is not obscured.
- Five first-time participants complete request-to-export without assistance; record completion rate, time, errors and comments. Target at least 4/5 successful completions.
- Participants correctly distinguish example output from actual output and understand the local rule-based engine.
- Verify screen reader announcement of input instructions and status changes; test keyboard-only review and export.
- Run core, security, browser and live deployment checks before release acceptance.

## Limitations
Source-level implementation only at time of writing; no new rendered browser inspection, participant study or WCAG conformance certification. Do not present target metrics as measured outcomes.
