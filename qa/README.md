# What was tested

The same 48 synthetic requests were run against the previous public release and this candidate. Each row in [scenarios.json](scenarios.json) contains a group, input text and checks. A case passes only when every listed check passes and every returned quote is an exact substring at its reported offset.

| Group | Previous release | Updated release |
|---|---:|---:|
| Mixed scope | 3/8 | 8/8 |
| Decisions already supplied | 1/8 | 8/8 |
| Qualifiers and exclusions | 4/8 | 8/8 |
| Dates and budgets | 4/8 | 8/8 |
| Other projects | 2/8 | 8/8 |
| Input safety | 7/8 | 8/8 |
| **All cases** | **21/48** | **48/48** |
| Individual expectations | 138/180 | 180/180 |
| Valid quote offsets | 138/138 | 140/140 |

[Before](scenarios-before.json) · [After](scenarios-after.json) · [Previous engine](https://github.com/punith2625158-afk/briefready/blob/00c4daf7a0077fd44eeee4462e60c0d447a15242/dist/review.js)

The fixtures were defined before fixing the previous release, then used during development. They include expectations for new capabilities. They are a regression suite. They do not measure full semantic accuracy, false-positive rates on arbitrary text or independent user satisfaction. Exact offsets prove that the text exists, not that its interpretation is correct.

## How to read each check

| Prefix | Expected outcome |
|---|---|
| `+` | A required finding and a matching task |
| `-` | A confirmed exclusion |
| `?` | An unclear finding |
| `=` | A constraint or explicit decision |
| `@` | An assigned responsibility |
| `!` | A missing decision |
| `~` | Absence of the specified gap, task, fact or confirmed finding |

For contact fields, the suffix after a colon selects the individual field. Different fields can have different statuses in the same request.

## Reproduce both runs

From the repository root, use Node.js 20 or later. The first evaluation intentionally exits with code 1 for the baseline failures. The current evaluation should exit with code 0.

```sh
git show 00c4daf7a0077fd44eeee4462e60c0d447a15242:dist/review.js > previous-review.cjs
node scenario-audit.cjs previous-review.cjs
node scenario-audit.cjs
```

The JSON report includes SHA-256 file identifiers for fixture and engine comparison. The separate [draft and checklist tests](../handoff-regressions.cjs) cover extra expectations discovered while reviewing the site, including when to ask about visitor actions and how to distinguish 11 pages from a single page. Those assertions are outside the 180 checks in the comparison. The [full test commands](../README.md#reproduce-the-tests) include the handoff suite covering holds, draft editing, copy formatting, shortlists and dense input.

## Additional coverage

- **1,123 Node test entries** passed on the candidate. Tests include generated variants and the original 28 checks grouped under one file entry.
- **10,000 runs** with 9,400 distinct input strings, over 25 base scenarios. [Result](expanded-case-results.json)
- **1,000,000 runs** over 50 synthetic base scenarios. Each has 20,000 combinations of prefix, case, whitespace and separators. Checks include selected behavior, quote offsets, task support and duplicate tasks or questions. Some inputs repeat. [Result](million-case-results.json)
- **Browser checks** on the managed preview included the keyboard demo, empty input, source selection, hold and resume, editing, copy and restore. The 360-pixel browser frame covered example selection, checklist and question layout, ranking explanations and the five-question copy. The desktop check used a 1,363-pixel browser window. No hardware-device or cross-browser certification is claimed.

These sets overlap. Do not add their counts together or interpret them as unique client projects.
