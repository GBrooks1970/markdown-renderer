# Walkthrough - MR-MAINT-01: Security Hardening, Functional Defects, CI/Audit Gate and Documentation Reconciliation

## Executive Summary

Executed owner-approved Tranche 1 maintenance plan `MR-MAINT-01 v1` for `markdown-renderer` on branch `maint/mr-maint-01-security-hardening-and-defects` (cut from `main` at `2adc1b6`), remediating all nine findings (`R-01`..`R-09`) from the `Antigravity_Gemini_4_v1` review (`14e863e`, PR #18) while preserving the static, build-free, zero-runtime-network, `file://`-capable runtime contract. All three vendored libraries (`DOMPurify 3.5.1`, `highlight.js 11.12.0`, `marked 18.4.1`) and dev-only dependencies were updated cleanly (`npm audit --audit-level=moderate` = `0` vulnerabilities), runtime security/path/lifecycle/accessibility/dev-server defects were fixed, GitHub Pages deployment was gated inside `.github/workflows/ci.yml` alongside a new weekly `.github/workflows/dependency-audit.yml`, and the full verification gate passed (`36/36` Vitest + `26/26` Playwright incl. `TC-SEC-01..03`, `file://` CSP, and `S1-S6` axe scans at zero waivers).

---

## 1. Changes Implemented

### Planning, Approval & Specifications
- [2026-12-14_mr-maint-01-security-hardening-and-defects.md](file:///F:/_CLAUDE_COWORK/PROJ001/claude-outputs/test-automation-portfolio/markdown-renderer/docs/implementation-plans/2026-12-14_mr-maint-01-security-hardening-and-defects.md) & [_index.md](file:///F:/_CLAUDE_COWORK/PROJ001/claude-outputs/test-automation-portfolio/markdown-renderer/docs/implementation-plans/_index.md) - recorded verbatim owner approval (`Gary Brooks`, `2026-12-16`, `D-MR-1..D-MR-4` `(a)`) in Commit 1 (`9ab3502`), then transitioned to `in-progress` and recorded pre-merge outcome evidence.
- [implementation-plan.template.md](file:///F:/_CLAUDE_COWORK/PROJ001/claude-outputs/test-automation-portfolio/markdown-renderer/docs/templates/implementation-plan.template.md) - copied local portfolio plan template for lifecycle adoption.
- [accessibility-lane.md](file:///F:/_CLAUDE_COWORK/PROJ001/claude-outputs/test-automation-portfolio/markdown-renderer/docs/accessibility-lane.md), [design-document.md](file:///F:/_CLAUDE_COWORK/PROJ001/claude-outputs/test-automation-portfolio/markdown-renderer/docs/design-document.md) (v0.5) & [design-document-folder-navigation.md](file:///F:/_CLAUDE_COWORK/PROJ001/claude-outputs/test-automation-portfolio/markdown-renderer/docs/design-document-folder-navigation.md) (v0.4) - updated specification-first (`0be65d7`) to cover `S5`/`S6`, hardened FR-8/NFR-4, real test-spec traceability and `Status: Implemented`.

### Vendored Runtime Libraries & Legal Notices (`R-01`, `D-MR-1`)
- [purify.min.js](file:///F:/_CLAUDE_COWORK/PROJ001/claude-outputs/test-automation-portfolio/markdown-renderer/vendor/purify.min.js) (`3.5.1`), [highlight.min.js](file:///F:/_CLAUDE_COWORK/PROJ001/claude-outputs/test-automation-portfolio/markdown-renderer/vendor/highlight.min.js) (`11.12.0`), [highlight-github.min.css](file:///F:/_CLAUDE_COWORK/PROJ001/claude-outputs/test-automation-portfolio/markdown-renderer/vendor/highlight-github.min.css), [highlight-github-dark.min.css](file:///F:/_CLAUDE_COWORK/PROJ001/claude-outputs/test-automation-portfolio/markdown-renderer/vendor/highlight-github-dark.min.css), and [marked.min.js](file:///F:/_CLAUDE_COWORK/PROJ001/claude-outputs/test-automation-portfolio/markdown-renderer/vendor/marked.min.js) (`18.4.1`, official `lib/marked.umd.js`, empirically proven drop-in classic-script compatible).
- Refreshed versioned upstream licences under `vendor/licenses/` (`dompurify-3.5.1-LICENSE.txt` with both Apache-2.0 + MPL-2.0, `highlight.js-11.12.0-LICENSE.txt`, `marked-18.4.1-LICENSE.md`), removed superseded licence files, and recorded SHA-256 digests in [vendored-libraries.md](file:///F:/_CLAUDE_COWORK/PROJ001/claude-outputs/test-automation-portfolio/markdown-renderer/vendor/vendored-libraries.md) and [THIRD_PARTY_NOTICES.md](file:///F:/_CLAUDE_COWORK/PROJ001/claude-outputs/test-automation-portfolio/markdown-renderer/THIRD_PARTY_NOTICES.md) (`85ca35f`).

### Runtime Security, Path Safety, Lifecycle, Focus, Contrast & Dev Server (`R-01`, `R-03`..`R-05`, `R-07`, `R-09`)
- [index.html](file:///F:/_CLAUDE_COWORK/PROJ001/claude-outputs/test-automation-portfolio/markdown-renderer/index.html) - added strict `<meta http-equiv="Content-Security-Policy">` (`default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' blob:; font-src 'self'; connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none';`), `role="status" aria-live="polite"` on `#sidebar-status`, `aria-pressed="false"` on `#theme-toggle`, and removed misleading `accept` on `#fallback-input`.
- [styles.css](file:///F:/_CLAUDE_COWORK/PROJ001/claude-outputs/test-automation-portfolio/markdown-renderer/styles.css) - introduced `--btn-primary-bg` (`#0969da` light 5.19:1 / `#1f6feb` dark 4.63:1), restored `:focus-visible` outlines on `#content` and `.tree-dir > summary`, and added theme-scoped `highlight.js` overrides (light `.hljs-built_in`/`.hljs-symbol` `#953800` 6.94:1, `.hljs-name`/`.hljs-quote`/`.hljs-selector-tag`/`.hljs-selector-pseudo` `#116329` 6.94:1; dark `.hljs-section` `#58a6ff` 6.85:1) keeping vendor CSS pristine.
- [paths.js](file:///F:/_CLAUDE_COWORK/PROJ001/claude-outputs/test-automation-portfolio/markdown-renderer/src/paths.js) & [paths.d.ts](file:///F:/_CLAUDE_COWORK/PROJ001/claude-outputs/test-automation-portfolio/markdown-renderer/src/paths.d.ts) - switched `buildTree`/`restoreTreeState` to `Map`/`Set`, skipped empty-segment descriptors, normalised backslashes and failed closed (`null`) on out-of-root `..` traversal in `resolvePath`, exported deterministic `compareNames`, and added strict `checkJs` JSDoc types.
- [app.js](file:///F:/_CLAUDE_COWORK/PROJ001/claude-outputs/test-automation-portfolio/markdown-renderer/app.js) - enforced `SANITISE_CONFIG`, stripped `srcset` and all external/scheme `img[src]` (`D-MR-2`), guarded broken internal `.md` and non-markdown/out-of-root relative links, fixed fallback picker `cancel` and prior-listener cleanup, restored status on cancelled refresh, added monotonic `renderSeq` race guard with immediate orphaned `blob:` revocation, switched `setStatus` to `els.status.hidden`, and preserved keyboard focus + `aria-current="page"` via `syncActiveState()`.
- [dev-server.mjs](file:///F:/_CLAUDE_COWORK/PROJ001/claude-outputs/test-automation-portfolio/markdown-renderer/scripts/dev-server.mjs) - exported `resolveSafePath()` and `createDevServer()` using `path.relative()` containment against raw and percent-encoded paths, added image MIME types, and gated `server.listen()` behind an entrypoint check (`7d2403c`).

### Dependencies, Static Typing & CI/Pages Hardening (`R-02`, `R-08`, `XPS-01` D6)
- [package.json](file:///F:/_CLAUDE_COWORK/PROJ001/claude-outputs/test-automation-portfolio/markdown-renderer/package.json), [package-lock.json](file:///F:/_CLAUDE_COWORK/PROJ001/claude-outputs/test-automation-portfolio/markdown-renderer/package-lock.json), [tsconfig.checkjs.json](file:///F:/_CLAUDE_COWORK/PROJ001/claude-outputs/test-automation-portfolio/markdown-renderer/tsconfig.checkjs.json) & [.gitignore](file:///F:/_CLAUDE_COWORK/PROJ001/claude-outputs/test-automation-portfolio/markdown-renderer/.gitignore) - updated devDependencies to clear all 5 advisories and enabled `checkJs` for `src/paths.js` and `scripts/dev-server.mjs`.
- [ci.yml](file:///F:/_CLAUDE_COWORK/PROJ001/claude-outputs/test-automation-portfolio/markdown-renderer/.github/workflows/ci.yml) & [dependency-audit.yml](file:///F:/_CLAUDE_COWORK/PROJ001/claude-outputs/test-automation-portfolio/markdown-renderer/.github/workflows/dependency-audit.yml) (retired `pages.yml`) - pinned all Actions to verified 40-char Node 24 commit SHAs, added `npm audit --audit-level=moderate` and `timeout-minutes`, consolidated gated `build-pages` (`needs: verify`) and `main`/manual-only `deploy-pages` staging `LICENSE` and `THIRD_PARTY_NOTICES.md`, and added weekly Monday 06:00 UTC audit with vendored freshness summary (`fa254a0`).

### Automated Tests & Documentation Reconciliation (`R-01`, `R-03`..`R-09`)
- [paths.spec.ts](file:///F:/_CLAUDE_COWORK/PROJ001/claude-outputs/test-automation-portfolio/markdown-renderer/spec/paths.spec.ts), [dev-server.spec.ts](file:///F:/_CLAUDE_COWORK/PROJ001/claude-outputs/test-automation-portfolio/markdown-renderer/spec/dev-server.spec.ts), [security.spec.ts](file:///F:/_CLAUDE_COWORK/PROJ001/claude-outputs/test-automation-portfolio/markdown-renderer/e2e/security.spec.ts), [renderer.spec.ts](file:///F:/_CLAUDE_COWORK/PROJ001/claude-outputs/test-automation-portfolio/markdown-renderer/e2e/renderer.spec.ts) & [accessibility.spec.ts](file:///F:/_CLAUDE_COWORK/PROJ001/claude-outputs/test-automation-portfolio/markdown-renderer/e2e/accessibility.spec.ts) (`9e6e5d7`).
- [readme.md](file:///F:/_CLAUDE_COWORK/PROJ001/claude-outputs/test-automation-portfolio/markdown-renderer/readme.md), [backlog.md](file:///F:/_CLAUDE_COWORK/PROJ001/claude-outputs/test-automation-portfolio/markdown-renderer/docs/backlog.md) (v5) & [2026-12-16_mr-maint-01-security-hardening-and-defects.md](file:///F:/_CLAUDE_COWORK/PROJ001/claude-outputs/test-automation-portfolio/markdown-renderer/docs/implementation-logs/2026-12-16_mr-maint-01-security-hardening-and-defects.md).

---

## 2. Verification & Test Evidence

| Command | Quality Gate / Suite | Status | Metrics (Passed/Total) | Duration |
|---|---|---|---|---|
| `npm audit --audit-level=moderate` (pre-fix control) | Pre-fix dev audit negative control | EXPECTED FAIL (exit 1) | 5 vulns (2 moderate, 3 high) | <2s |
| `npm audit --audit-level=moderate` (post-fix) | Moderate+ vulnerability gate | PASS (exit 0) | 0 vulnerabilities | <2s |
| `npm run typecheck` | `tsc -p tsconfig.spec.json && tsc -p tsconfig.checkjs.json` | PASS (exit 0) | 0 errors | ~2s |
| `npm test` | Vitest (`spec/paths.spec.ts` + `spec/dev-server.spec.ts`) | PASS (exit 0) | 36/36 passed (2 files) | 3.28s |
| `npm run test:e2e` | Playwright (`renderer.spec.ts` + `security.spec.ts` + `accessibility.spec.ts`) | PASS (exit 0) | 26/26 passed (3 files, 0 axe waivers) | 28.6s |
| `npm run verify` | Canonical combined gate | PASS (exit 0) | typecheck + 36 unit + 26 E2E | 52s |
| `S5` dark contrast probe (`--btn-primary-bg:#2f81f7`) | Negative control on `#choose-folder` | EXPECTED FAIL (exit 1) | 1 `color-contrast` violation (`3.74:1 < 4.5:1`) | 2.8s |
| Local `_site/` staging dry-run | Pages manifest verification | PASS (exit 0) | 18 runtime + legal files (`paths.d.ts` & `vendored-libraries.md` excluded) | <1s |

### Captured Output Highlights

```text
> npm audit --audit-level=moderate
found 0 vulnerabilities

> npm test
 ✓ spec/paths.spec.ts (30 tests) 16ms
 ✓ spec/dev-server.spec.ts (6 tests) 187ms
 Test Files  2 passed (2)
      Tests  36 passed (36)
   Duration  3.28s

> npm run test:e2e
  26 passed (28.6s)

> S5 contrast probe (temporary --btn-primary-bg: #2f81f7, restored immediately)
  Element has insufficient color contrast of 3.74 (foreground color: #ffffff,
  background color: #2f81f7, font size: 12.0pt (16px), font weight: normal).
  Expected contrast ratio of 4.5:1
  PROBE_EXIT=1
```

---

## 3. Operational State & Invariants

- **Branch:** `maint/mr-maint-01-security-hardening-and-defects` off `origin/main` (`2adc1b6`), targeting `GBrooks1970/markdown-renderer` `main` via 1 consolidated unmerged PR.
- **Runtime invariants preserved:** zero build step, zero runtime npm dependencies, zero runtime network fetches, classic `<script>` loading working on both `http://127.0.0.1` and `file://` under strict `<meta>` CSP, pristine upstream vendored assets.
- **Governance invariants:** plan approved and committed before code (`9ab3502`), en-GB spelling, immutable logs preserved, owner merge authority respected (no autonomous merge), local ignored `auth-separation/` folder untouched, `test-automation-portfolio` root untouched.

---

## 4. Recommended Next Actions

1. **Owner review & merge authority (Recommended):** Review the consolidated `MR-MAINT-01` PR and green GitHub Actions checks (`verify (Node 24)`, `build-pages`, `dependency-audit`), then authorise merge to `main`.
2. **Post-merge live Pages verification:** Confirm `https://gbrooks1970.github.io/markdown-renderer/` serves the updated `index.html` (with CSP), `vendor/purify.min.js` (`3.5.1`), `LICENSE` and `THIRD_PARTY_NOTICES.md`, and returns `404` for `src/paths.d.ts`; update `MR-MAINT-01` plan frontmatter to `implemented` with merge SHA and prune stale merged branch `review/markdown-renderer-codex-v1`.
3. **Portfolio root follow-up (separate root PR):** Write paired handover `session-notes/markdown-renderer_session-notes_v6_<ts>.{md,html}`, rebuild `session-notes/manifest.json`, and adopt `markdown-renderer: readme.md` in `tools/ci/lifecycle-adoption.yml`.
