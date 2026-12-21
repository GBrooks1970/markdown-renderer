---
version: 1
created: 2026-12-21T15:45Z
updated: 2026-12-21T16:51Z
local-edition-created: 2026-12-21T16:09Z
project: markdown-renderer
type: implementation-plan
item: LIFECYCLE-P7-B4
status: implemented
approved: "2026-12-21"
approved-by: project owner
merge-authority: owner
delivered: "2026-12-21"
delivered-by: Codex under owner authority
pull-request: https://github.com/GBrooks1970/markdown-renderer/pull/21
merge-commit: 1cb7695478b1f7e933e23b5da1a0c7c512a731b9
language: en-GB
---

# Markdown Renderer workflow · LIFECYCLE-P7-B4 v1

**Goal.** An engineer or agent using this checkout alone can find the
current decision, seek approval and verify delivery. This local edition
records the approved design for this project. The owner retains the original
decision privately.

## Evidence gathered before planning

Read-only inspection and planning are routine exemptions. Main at
`2944833` was the reference for this review. The [design](../design-document.md),
[folder navigation](../design-document-folder-navigation.md) and
[accessibility guidance](../accessibility-lane.md) remain authoritative.
Maintenance #20 merged before this local edition. Its main checks passed.
Deployment `8731830472` matched all 18 published files and rendered a
synthetic local Markdown fixture.

## Proposed design

Keep `readme.md` lowercase and extend its existing workflow. Keep the
original decision in the owner's private record and publish only the
project-specific role, scope, date and version. Clarify the same boundary
in `docs/templates/implementation-plan.template.md`. Add the missing
iteration and stop conditions. Reuse the index, preserve the original
maintenance row and leave the application, dependencies, tests and CI
unchanged.

## Steps

1. Check the current decision, local contract, [backlog](../backlog.md)
   and open work. Commit this scoped decision and [index](_index.md)
   before editing guidance.
2. Apply the project-specific changes above. Keep one workflow section.
   Preserve earlier rows and decisions. Use project-relative paths with
   exact case and no dependency on an adjacent repository.
3. Verify the final tree and open a scoped draft. Repeat acceptance on
   the integrated revision before recording delivery in this plan and index.

## Verification

Use Node 24, `npm ci`, `npm audit --audit-level=moderate`,
`npx playwright install --with-deps chromium` and `npm run verify`.
Verify staging and the deployed site on integrated main, including the
licence, notices and a harmless folder fixture. Keep the required log
under `docs/implementation-logs/` after integration.

In disposable copies check every new local link, case and heading.
Remove the workflow heading and break the index link separately.
Both checks must fail, then pass after restoration. Exercise a proposal,
approval, a replacement and a broken reverse link. Simulate missing,
withdrawn and superseded authority at start, resume, each iteration and
delegation. Require all 12 holds and the four approved controls. Record
which results were simulated.

## Delivery and rollback

Use `codex/lifecycle-p7-b4`. The owner decides each merge and any
material scope change. Withdraw the draft if verification fails. After
integration preserve the evidence, propose a reviewed correction or revert,
repeat the affected checks and hold dependent registration until recovery.

## Decisions put to the owner

  - **Scope.** Adopt the local workflow without changing project status.
  - **Design.** Preserve the tracked filename and the single existing
    workflow. A second entry point would risk inconsistent instructions.
  - **Publication.** Submit a project-only draft with role-based approval.
    Keep original decision wording private.

## Owner authorisation

> The project owner approved LIFECYCLE-P7-B4 v1 on 21 December 2026,
> including the design above, verification and draft publication.
> The owner retains each merge decision.

## Outcome

### Integrated on 21 December 2026

The project owner authorised [#21](https://github.com/GBrooks1970/markdown-renderer/pull/21) separately. It merged at 16:45:12 UTC.
[Main `1cb7695`](https://github.com/GBrooks1970/markdown-renderer/commit/1cb7695478b1f7e933e23b5da1a0c7c512a731b9) has the same tree as the reviewed
`5af5346`. Only the project owner can authorise another merge.

  - Approval commit `af3d996` preceded the guidance. [PR checks](https://github.com/GBrooks1970/markdown-renderer/actions/runs/50842857437)
    passed. [Main CI and Pages](https://github.com/GBrooks1970/markdown-renderer/actions/runs/50849630271) passed.
    Deployment `8732969197` served the merge. All 18 public files matched
    byte for byte. Chromium rendered the heading and strong text from a
    synthetic local Markdown file in the [published demo](https://gbrooks1970.github.io/markdown-renderer/).
  - Node 24.22.3, a locked install and the moderate audit returned no
    vulnerabilities. Type checking, 36 Vitest tests and 26 Chromium tests
    passed. The separate audit workflow did not apply to these paths.
    See the [implementation log](../implementation-logs/2026-12-21_lifecycle-p7-b4.md).
  - The merged export passed 17 local link and anchor checks. Broken
    headings, index paths and reciprocal revision links failed as expected
    and passed after restoration. Simulated authority checks held 12 cases
    and permitted four. No production agent was exercised.
