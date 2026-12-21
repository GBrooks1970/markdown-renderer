---
version: 1
created: 2026-12-21T16:51Z
project: markdown-renderer
type: implementation-log
language: en-GB
---

# Markdown Renderer workflow adoption — 2026-12-21

## Session Summary

The owner approved LIFECYCLE-P7-B4 v1 and separately authorised [#21](https://github.com/GBrooks1970/markdown-renderer/pull/21).
The reviewed tree at `5af5346` reached [main `1cb7695`](https://github.com/GBrooks1970/markdown-renderer/commit/1cb7695478b1f7e933e23b5da1a0c7c512a731b9)
unchanged. The site served all 18 files from that revision and rendered a local sample.

## Objectives

1. Complete. Make approval, resumption and verification discoverable locally.
2. Complete. Preserve the existing implementation and dependency gates.
3. Complete. Check the merge and record actual evidence.

## Test Results

The comparison covers the [reviewed head](https://github.com/GBrooks1970/markdown-renderer/actions/runs/50842857437)
and [integrated revision](https://github.com/GBrooks1970/markdown-renderer/actions/runs/50849630271).

| Stack | Suite | Before | After | Status |
|---|---|---|---|---|
| npm | Moderate audit | 0 findings | 0 findings | Pass |
| TypeScript | Specs and JavaScript | Passed | Passed | Pass |
| Vitest | Unit | 36/36 | 36/36 | Pass |
| Chromium | Playwright | 26/26 | 26/26 | Pass |
| Pages | Live deployment | Skipped on PR | 18/18 files and local sample | Pass |

Node 24.22.3 and npm 11.19.1 ran `npm ci` in 2.070 s,
`npm audit --audit-level=moderate` in 1.119 s, the Chromium installation
in 1.784 s and `npm run verify` in 10.443 s. The latter includes Vitest
(272 ms) and Playwright (6.0 s). The standalone scheduled audit did not run.

```text
found 0 vulnerabilities
Tests  36 passed (36)
26 passed (6.0s)
```

Deployment `8732969197` succeeded at 16:46:34 UTC. A byte comparison
against Git and a Chromium check of the [live demo](https://gbrooks1970.github.io/markdown-renderer/)
took 6.465 s. Selecting a synthetic folder with the fallback picker rendered
the expected heading and strong text. No user documents were used.

## Changes Implemented

### Record the decision before guidance

Commit `af3d996` added the scoped [plan](../implementation-plans/2026-12-21_lifecycle-p7-b4-workflow.md)
and its [index entry](../implementation-plans/_index.md). The public summary
identifies the approving role. Exact approval wording remains private.

### Preserve a single workflow

Commit `5af5346` updated [readme.md](../../readme.md) and the
[plan template](../templates/implementation-plan.template.md). The four
questions lead from the governing records to evidence of delivery.
Application code, workflow files and dependencies were unchanged.

## Technical Decisions

| Decision | Rationale | Alternatives rejected |
|---|---|---|
| Keep the tracked lowercase filename | The published repository uses case-sensitive paths. | A second README |

## Documentation Updates

  - [readme.md](../../readme.md) and the plan template now explain when to stop or resume.
  - The plan and index record the owner decision and the integrated outcome.
  - This dated record follows the [local log template](../templates/implementation-log.template.md)
    supplied with the delivery records.

## Lessons Learned

  - A successful build alone cannot establish which revision reached Pages.
  - Test the links in a standalone checkout so adjacent folders cannot hide a missing path.

## Recommendations / Next Steps

  - [ ] Project owner, next review. Check the delivery record against the
    linked run before deciding on its merge. No new [backlog](../backlog.md)
    item was opened for this documentation work.

---

*Session logged: 2026-12-21. Author: Codex.*
