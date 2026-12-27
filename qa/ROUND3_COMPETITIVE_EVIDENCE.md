# Round 3 competitive evidence (M18)

Release assessed: [fbd319e](https://github.com/punith2625158-afk/briefready/commit/fbd319e456de5178d53be733b47a4862b0333f17). **M18 remains PARTIAL.** Comparison is based on public official documentation, not a head-to-head test, vendor account, access to internal implementation or an assertion that another product lacks an undocumented capability.

## Capability comparison

**D** = documented capability; **U** = the specific capability was not verified from reviewed documentation (not a claim of absence). BriefReady results are verified only within the pinned tested scope.

| Capability | BriefReady | Atlassian Jira/Confluence + Rovo | Jama Connect + Advisor | ReqView |
| --- | --- | --- | --- | --- |
| Requirements extraction and source grounding | Exact source-span links from pasted request | D: AI-generated PRDs/work items from linked content and highlighted text; U exact character spans | D: PDF-to-structured requirements; U exact pasted-request spans | D: structured import and manual editing; U automatic source-linked extraction |
| Uncertainty | Explicit unclear/missing findings | U: same confirmed/unclear classifier | D: AI quality analysis and ambiguity refinement | U: automatic ambiguity/negation classification |
| Dependencies and contradictions | Detected dependencies/conflicts and blocked work | D: work-item blocking links; U equivalent automatic contradiction analysis | D: traceable relationships and change-impact review; U same client-clause conflict semantics | D: configurable links and impact review; U same automatic conflict semantics |
| Iterative reply provenance | Separate original and accepted/rejected/undone client reply ledger | D: review/edit generated items; U exact clause-specific reply ledger | D: review history and audit-tracked refinements; U same clause-specific reply ledger | D: proposed changes, comments and version history; U same clause-specific reply ledger |
| Local privacy | Browser-local processing and user-owned files | D: cloud AI workflow; not documented as browser-local only | D: centralized application with deployment options; not verified as browser-local only | D: local-drive-only option (local file storage is not unique to BriefReady) |
| Editable handoff | JSON and text, copy and redacted export | D: editable work items and supported export formats subject to organization controls | D: Word/Excel/PDF export | D: editable DOCX/CSV export |

### Official sources

- Atlassian: [Rovo in Confluence](https://www.atlassian.com/software/confluence/create-and-edit-with-rovo), [create work items](https://support.atlassian.com/jira-software-cloud/docs/create-work-items-with-rovo/), [work item relationships](https://support.atlassian.com/jira-software-cloud/docs/add-files-images-and-other-content-to-describe-an-issue/), [export controls](https://support.atlassian.com/security-and-access-policies/docs/prevent-data-export/).
- Jama: [Connect Advisor](https://www.jamasoftware.com/datasheet/jama-connect-advisor/), [traceability](https://help.jamasoftware.com/ah/en/getting-to-know-jama-connect-features/traceability-from-requirements-to-test.html), [audit-tracked refinement](https://support.jamasoftware.com/hc/en-us/articles/48928071520141-Version-9-31), [document export](https://help.jamasoftware.com/ah/en/manage-content/exporting-data-to-a-document.html).
- ReqView: [traceability links](https://www.reqview.com/doc/requirements-traceability-links/), [change management](https://www.reqview.com/doc/change-management/), [local storage FAQ](https://www.reqview.com/doc/faqs/), [DOCX export](https://www.reqview.com/doc/export-docx/), [CSV export](https://www.reqview.com/doc/export-csv/).

## Internal baseline (not a product comparison)

The [pinned release CI](https://github.com/punith2625158-afk/briefready/actions/runs/52107620824) reports the following fixed/adaptive ordering results on its finite authored evaluation:

| Ordering | Covered decisions | Estimated effort units | Turns | Unmapped |
| --- | ---: | ---: | ---: | ---: |
| Fixed | 47/53 | 63 | 46 | 1 |
| Adaptive | 48/53 | 68 | 47 | 1 |

Adaptive wins in one evaluated scenario, ties in 11, loses in none. The extra covered decision costs five additional effort units and one turn. This is a coverage/effort trade-off, not evidence of better efficiency, general accuracy, or superiority to the named products. The [10-million-case property audit](./GENERATED_10M_RESULTS.md) is separate from this authored decision-ranking evaluation.

## Reproducible next benchmark

Pre-register 20 fresh synthetic client requests and blind-label atomic requirements, exclusions, unclear points and exact supporting spans. Compare BriefReady with a manual PRD-template baseline, limiting both to three clarification turns. Measure supported requirement precision/recall, unsupported confirmations, missing decisions, retained revision evidence and elapsed human effort. Call it a **template baseline**, not a Jira/Rovo/Jama product comparison. Testing those products themselves requires equivalent access and protocols.

No external account, paid service, competitor product execution, or numerical head-to-head result was used.
