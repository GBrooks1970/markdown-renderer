<!--
  AUDIENCE: Engineers and AI agents maintaining this project.
  PURPOSE:  Single source of truth for outstanding work, risks, and planning.
  LOCATION: docs/backlog.md
-->

# Markdown Renderer — Backlog

**Version:** 5 — `Antigravity_Gemini_4_v1` review findings (`R-01..R-09`) remediated under approved plan `MR-MAINT-01 v1` (PR pending owner merge)
**Last Updated:** 2026-12-16
**Based on:** code review `.review/CODE_REVIEW_Antigravity_Gemini_4_v1_20261213T1505Z/` (`14e863e`, PR #18), PR #19 (`2adc1b6`), and owner-approved plan [`docs/implementation-plans/2026-12-14_mr-maint-01-security-hardening-and-defects.md`](implementation-plans/2026-12-14_mr-maint-01-security-hardening-and-defects.md) (`MR-MAINT-01 v1`, approved 2026-12-16 by Gary Brooks under portfolio umbrella plan `XPS-01 v1`).

This backlog is the project's **source of truth** for item status — handovers narrate, this file
records. Ordering is by priority score (highest first).

> **Project nature.** Unlike the Screenplay *test* projects in this portfolio, `markdown-renderer`
> is a **shipped product**: a static, offline, browser-based Markdown viewer (pick a folder ->
> sidebar tree -> rendered pane). Its "tests" are its own suite (Vitest units/dev-server +
> Playwright functional, security and accessibility E2E), and its gate is `npm run verify`
> (typecheck incl. `checkJs` + Vitest + Playwright) alongside `npm audit --audit-level=moderate`.
> Live demo: <https://gbrooks1970.github.io/markdown-renderer/>.

**Priority Scoring System:**
- **Score = Security Impact (0-10) + Breakage Probability (0-10) + Maintenance Burden (0-10)**
- **HIGH (20-30):** Critical — immediate action required
- **MEDIUM (10-19):** Important — schedule within the current cycle
- **LOW (0-9):** Desirable — schedule when capacity allows

---

## Outstanding Risks

### In Progress (PR Open — Awaiting Owner Merge Authority)

#### MR-MAINT-01 — Security hardening, functional defects, CI/audit gate and documentation reconciliation — 22 HIGH — IN REVIEW

- **Source:** `.review/CODE_REVIEW_Antigravity_Gemini_4_v1_20261213T1505Z/` (findings `R-01..R-09`) and portfolio umbrella plan `XPS-01 v1` (Decisions D1, D2, D6).
- **Plan:** [`docs/implementation-plans/2026-12-14_mr-maint-01-security-hardening-and-defects.md`](implementation-plans/2026-12-14_mr-maint-01-security-hardening-and-defects.md) (approved 2026-12-16 by Gary Brooks; local decisions `D-MR-1..D-MR-4` all `(a)`).
- **Branch:** `maint/mr-maint-01-security-hardening-and-defects` (consolidated PR targeting `main`; owner merge authority required).
- **Implementation summary:**
  - `R-01` (HIGH): Upgraded vendored `DOMPurify` (`3.1.7 -> 3.5.1`, clearing `CVE-2025-15599` & `CVE-2025-26791`), `highlight.js` (`11.10.0 -> 11.12.0`, clearing `CVE-2026-133937`) and `marked` (`14.1.4 -> 18.4.1`, verified drop-in classic-script compatible under `D-MR-1`) with SHA-256 digests and refreshed upstream licences; added explicit `SANITISE_CONFIG`, strict `<meta>` CSP (`img-src 'self' blob:;`, no `'unsafe-inline'`), external/scheme `img[src]` (`data:`/`blob:`/`http:`/`https:`/`//`) and `srcset` stripping (`D-MR-2`), and 4 Playwright security tests (`TC-SEC-01..03` + `file://` CSP smoke).
  - `R-02` (MEDIUM) & `XPS-01` D6: Cleared all 5 dev-only `npm audit` vulnerabilities (`vitest@4.1.12`, `@playwright/test@1.66.0`, `@axe-core/playwright@4.14.1`, `@types/node@24.19.5`), added blocking `npm audit --audit-level=moderate` to CI, and added weekly scheduled `.github/workflows/dependency-audit.yml`.
  - `R-03` (MEDIUM) & `R-07` (LOW): Made `src/paths.js` prototype-safe (`Map`/`Set`), guarded empty descriptors, normalised backslashes and failed closed (`null`) on out-of-root `..` escape; hardened `scripts/dev-server.mjs` with `path.relative()` containment (returning `403 Forbidden` on raw and encoded sibling-prefix traversal) and added image MIME types.
  - `R-04` (MEDIUM): Fixed fallback picker cancellation hang/listener leak, preserved sidebar status on cancelled refresh, and added monotonic `renderSeq` race guard with immediate stale `blob:` URL revocation.
  - `R-05` (MEDIUM): Preserved keyboard focus and `aria-current="page"` on file activation, added `role="status" aria-live="polite"`, `aria-pressed`, and `:focus-visible` outlines, fixed dark `.btn--primary` (`#1f6feb`, 4.63:1) and light/dark `highlight.js` contrast overrides in `styles.css`, and expanded `docs/accessibility-lane.md` + `e2e/accessibility.spec.ts` to 6 states (`S1-S6`, light + dark, zero waivers, `D-MR-3`).
  - `R-06`, `R-08`, `R-09` (MEDIUM/LOW): Enabled JS static typechecking (`tsconfig.checkjs.json`), consolidated gated `build-pages` (`needs: verify`) and `main`-only `deploy-pages` in `.github/workflows/ci.yml` with 40-char SHA-pinned Node 24 Actions and complete legal notices (`LICENSE`, `THIRD_PARTY_NOTICES.md`), retired `.github/workflows/pages.yml` (`D-MR-4`), added `## Development Workflow` to `readme.md` and `docs/templates/implementation-plan.template.md`, and reconciled `docs/design-document.md` (v0.5) and `docs/design-document-folder-navigation.md` (v0.4).
- **Local verification evidence:** `npm audit --audit-level=moderate` = `0` vulnerabilities (exit 0); `npm run typecheck` (`tsc` + `checkJs`) clean; Vitest `36/36` (`spec/paths.spec.ts` 30, `spec/dev-server.spec.ts` 6); Playwright `26/26` (16 functional/regression, 4 security, 6 accessibility `S1-S6` with 0 waivers); all mandatory negative controls proven.
- **Closure condition:** Owner merges the PR after green remote CI (`verify (Node 24)`, `build-pages`, `dependency-audit`) and live GitHub Pages content is verified; backlog item then moves to Resolved / Shipped.

---

### Resolved / Shipped

Kept as a record of what has been delivered — do not delete.

#### Code review v1 findings (R-01..R-06) — RESOLVED 2026-07-20

**Source:** `.review/CODE_REVIEW_CLAUDE_Fable_5_v1_20260718T1110Z/` (first review of this project,
2026-07-18 — no HIGH findings). Triaged into `WORKLIST_markdown-renderer.md`, delivered one item
per `loop-worklist` iteration.

| Item | Finding | Resolution | Commit / PR |
|---|---|---|---|
| TRIAGE-01 | R-01 (MEDIUM): sidebar file rows had no keyboard path | `fileItem()` renders `<li><button type="button">`, matching the original folder-navigation design's spec; native button semantics give Enter/Space activation; Playwright test added | `efb7cc8` / PR #7 |
| TRIAGE-02 | R-02 (MEDIUM): design doc still said Draft/Not Started despite shipping | Status -> Implemented, v0.3 -> v0.4; traceability matrix flipped to Shipped; tech-stack table updated | `1e8b95f` / PR #8 |
| TRIAGE-03 | R-03 (LOW): axe lane could time out on a cold start | `test.describe.configure({ timeout: 60_000, retries: process.env.CI ? 1 : 0 })` scoped to the accessibility describe block | `ca222b0` / PR #10 |
| TRIAGE-04 | R-04 (LOW): no documented cross-engine verification stance | One sentence added to §8 stating WebKit/Firefox rendering is verified manually, not in CI | `83f95b6` / PR #11 |
| TRIAGE-05 | R-05 (LOW): FR-8's security note described the wrong mechanism | Rewrote the note to the real code path (sanitise -> inert `<template>` -> direct DOM property assignment) | `acb8741` / PR #9 |
| TRIAGE-06 | R-06 (LOW): `@types/node` had a major-version gap vs CI's Node 24 | `@types/node` `^22` -> `^24`; `@playwright/test`/`vitest` patch bumps taken | `dd2003b` / PR #12 |

#### MR-09 — Accessibility evidence lane (axe-core) — 8 LOW — RESOLVED 2026-07-14

**Source:** portfolio backlog **P-08** ("Add a focused accessibility evidence lane"), selecting
this project as host. Design note: [`docs/accessibility-lane.md`](accessibility-lane.md).
Delivered `@axe-core/playwright` (dev-only) and `e2e/accessibility.spec.ts` scanning `S1-S4`
against `wcag2a`/`wcag2aa`/`wcag21a`/`wcag21aa` (`best-practice` excluded), fixing S3 light
keyword contrast in `styles.css` with zero waivers. Later expanded to `S1-S6` (light + dark) in
`MR-MAINT-01`. Implementation log:
[`implementation-logs/2026-07-14_mr-09-accessibility-lane.md`](implementation-logs/2026-07-14_mr-09-accessibility-lane.md).

#### Base viewer (FR-1..FR-8, DR-MR-01..07) — SHIPPED

Static offline Markdown viewer: folder picker, vendored `marked` / `DOMPurify` / `highlight.js`,
sanitised render, vanilla classic scripts for `file://`, blob-URL resource resolution (FR-8).
Design: [`docs/design-document.md`](design-document.md). Delivered 2026-06-15; published with CI +
Pages 2026-07-05.

#### Folder navigation (FR-9..FR-11, FR-5 amendment, DR-MR-08..11) — SHIPPED

Refresh (FR-9, picker re-open fallback), folder tree sidebar built by pure `buildTree()` in
`src/paths.js` (FR-10), `<details>`-based drilldown with expansion state surviving
selection/filter/refresh (FR-11), and FR-5 filter amended to a flat list. Design:
[`docs/design-document-folder-navigation.md`](design-document-folder-navigation.md). Delivered
and merged 2026-07-05 (PRs #1 design, #2 implementation).

---

## Risk Summary

| Priority | Count | Status Distribution |
|---|---|---|
| HIGH (20-30) | 1 | `MR-MAINT-01` (implemented & verified locally; PR open awaiting owner merge) |
| MEDIUM (10-19) | 0 | All `Antigravity_Gemini_4_v1` MEDIUM findings (`R-02..R-06`) bundled in `MR-MAINT-01` |
| LOW (0-9) | 0 | All `Antigravity_Gemini_4_v1` LOW findings (`R-07..R-09`) bundled in `MR-MAINT-01` |
| **Total Open / In Review** | **1** | **0 unactioned; 1 in review (`MR-MAINT-01`)** |
| Resolved / Shipped | FR-1..FR-11, MR-09, review v1 (R-01..R-06) | all delivered and live |

---

## Potential Next Steps

Not yet prioritised as risks — optional future work once `MR-MAINT-01` merges and live Pages is verified.

### LOW Priority
1. **Post-merge housekeeping** — verify live `https://gbrooks1970.github.io/markdown-renderer/` serves hardened `index.html`, `vendor/purify.min.js` (`3.5.1`), `LICENSE` and `THIRD_PARTY_NOTICES.md` (and does not serve `src/paths.d.ts`), prune stale merged remote branch `review/markdown-renderer-codex-v1`, update `MR-MAINT-01` plan frontmatter to `implemented` with merge SHA, and adopt `markdown-renderer: readme.md` in portfolio root `tools/ci/lifecycle-adoption.yml` + paired handover v6.
2. **Formal close-project run** — verify every public claim and write a terminal FINAL handover once post-merge housekeeping settles.
3. **Visual-regression baselines** — Playwright screenshot baselines for rendered documents across light and dark themes (parked).

---

## Maintenance Notes

- Update the version number at the top when items change status; mark completion dates on resolved items.
- The gate is `npm audit --audit-level=moderate` and `npm run verify`; keep both green before any merge.
- All changes to `main` go via branch + PR with explicit owner merge authority.
- GitHub Pages deployment is gated inside `.github/workflows/ci.yml` (`verify` -> `build-pages` -> `deploy-pages` on `main`/manual only); verify live Pages **content** after any deploy.
