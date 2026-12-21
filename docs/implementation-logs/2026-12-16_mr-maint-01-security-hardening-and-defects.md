# MR-MAINT-01 Security Hardening, Functional Defects, CI/Audit Gate and Documentation Reconciliation - 2026-12-16

## Session summary

Implemented the owner-approved Tranche 1 maintenance plan `MR-MAINT-01 v1`
([`docs/implementation-plans/2026-12-14_mr-maint-01-security-hardening-and-defects.md`](../implementation-plans/2026-12-14_mr-maint-01-security-hardening-and-defects.md)),
remediating all nine findings (`R-01` through `R-09`) from the `Antigravity_Gemini_4_v1` code
review (`14e863e`, PR #18) and portfolio umbrella plan `XPS-01 v1` (Decisions D1, D2 and D6) while
preserving the static, build-free, zero-runtime-network, `file://`-capable product contract
(`DR-MR-02`, `DR-MR-04`). All changes landed in cleanly separated logical commits on branch
`maint/mr-maint-01-security-hardening-and-defects` targeting `main`, awaiting explicit owner merge
authority.

---

## Objectives

1. Record owner approval (`Gary Brooks`, 2026-12-16, Decisions `D-MR-1..D-MR-4` option `(a)`) and
   copy `docs/templates/implementation-plan.template.md` as Commit 1 before any code/dependency edits.
2. Update design specifications (`docs/accessibility-lane.md`, `docs/design-document.md` v0.5,
   `docs/design-document-folder-navigation.md` v0.4) before implementation (specification-first).
3. Refresh vendored runtime libraries (`DOMPurify 3.5.1`, `highlight.js 11.12.0`, `marked 18.4.1`)
   with SHA-256 digests and complete upstream licences.
4. Harden runtime security (`SANITISE_CONFIG`, `<meta>` CSP, external/scheme `img[src]` and
   `srcset` stripping, zero inline style mutations), fix prototype-pollution path bugs and
   out-of-root `..` clamping, fix picker cancellation and async render race / `blob:` leaks,
   preserve keyboard focus and `aria-current="page"`, repair dark `.btn--primary` and light/dark
   `highlight.js` contrast, and fix `scripts/dev-server.mjs` sibling-prefix path traversal.
5. Clear all 5 dev-only `npm audit` vulnerabilities, enable `checkJs` static typing, fold gated
   Pages build/deploy into `.github/workflows/ci.yml` with SHA-pinned Node 24 Actions (retiring
   `pages.yml`), and add weekly `.github/workflows/dependency-audit.yml`.
6. Prove every fix and mandatory failing negative control with Vitest and Playwright tests (`36`
   unit/dev-server tests + `26` Playwright functional, security and `S1-S6` accessibility tests).
7. Reconcile `readme.md` (adding `## Development Workflow`), `docs/backlog.md` (v5), and record
   this immutable implementation log and durable walkthrough.

---

## Changes by commit

| Commit | Area | Summary |
|---|---|---|
| `9ab3502` | Planning & approval | Recorded verbatim owner approval in `MR-MAINT-01 v1` plan, filled `D-MR-1..4` answers, updated `docs/implementation-plans/_index.md`, copied `docs/templates/implementation-plan.template.md`. |
| `0be65d7` | Specifications | Transitioned plan/index to `in-progress`; expanded `docs/accessibility-lane.md` to `S1-S6` (light + dark); updated `docs/design-document.md` to v0.5 (hardened FR-8/NFR-4, real spec traceability, Q4/Appendix C/Approval) and `docs/design-document-folder-navigation.md` to v0.4 (`Status: Implemented`). |
| `85ca35f` | Vendored runtime | Upgraded `vendor/purify.min.js` (`3.5.1`), `vendor/highlight.min.js` + themes (`11.12.0`), and `vendor/marked.min.js` (`18.4.1`, official `lib/marked.umd.js`); refreshed upstream licences under `vendor/licenses/`, added SHA-256 table to `vendor/vendored-libraries.md` and updated `THIRD_PARTY_NOTICES.md`. |
| `7d2403c` | Runtime & dev-server | Added strict `<meta>` CSP, `role="status" aria-live="polite"`, `aria-pressed` and removed misleading `accept` in `index.html`; fixed dark `.btn--primary` (`--btn-primary-bg: #1f6feb`), `:focus-visible` outlines and light/dark `highlight.js` contrast overrides in `styles.css`; switched `src/paths.js` to `Map`/`Set`, fail-closed `resolvePath()`, backslash normalisation and `compareNames`; added `SANITISE_CONFIG`, `D-MR-2` `img[src]`/`srcset` stripping, link guards, picker `cancel` cleanup, monotonic `renderSeq` + stale `blob:` revocation, `els.status.hidden`, and in-place `syncActiveState()` focus preservation in `app.js`; replaced `startsWith(root)` with `path.relative()` containment and exported `resolveSafePath`/`createDevServer` in `scripts/dev-server.mjs`. |
| `fa254a0` | Deps, `checkJs` & CI | Updated safe devDependencies (`vitest@4.1.12`, `@playwright/test@1.66.0`, `@axe-core/playwright@4.14.1`, `@types/node@24.19.5`) clearing all 5 `npm audit` advisories; added `tsconfig.checkjs.json`; hardened `.github/workflows/ci.yml` with SHA-pinned Node 24 Actions, `npm audit --audit-level=moderate`, gated `build-pages` (staging `LICENSE`, `THIRD_PARTY_NOTICES.md`, `src/paths.js`, excluding `src/paths.d.ts` & `vendored-libraries.md`) and `main`/manual-only `deploy-pages`; retired `.github/workflows/pages.yml`; added weekly `.github/workflows/dependency-audit.yml`; ignored `.results/` and `_site/` in `.gitignore`. |
| `9e6e5d7` | Automated tests | Extended `spec/paths.spec.ts` (23 -> 30 tests), added `spec/dev-server.spec.ts` (6 tests), added `e2e/security.spec.ts` (`TC-SEC-01..03` + `file://` CSP smoke, 4 tests), extended `e2e/renderer.spec.ts` (12 -> 16 tests covering focus, cancel, render race/blob revocation and edge cases), and extended `e2e/accessibility.spec.ts` (`S1-S6`, 4 -> 6 tests, zero waivers). |
| Documentation commit | Docs & logs | Reconciled `readme.md` (with `## Development Workflow`), `docs/backlog.md` (v5), plan pre-merge Outcome, this implementation log, and durable walkthrough. |

---

## Validation

| Check | Result | Status |
|---|---|---|
| Pre-fix `npm audit --audit-level=moderate` (negative control) | Exit `1` - 5 vulnerabilities (2 moderate, 3 high) in `vitest`/`vite`/`nanoid`/`source-map-js`/`@vitest/mocker` | PROVEN FAIL |
| Post-fix `npm audit --audit-level=moderate` | Exit `0` - `found 0 vulnerabilities` across all severities | PASS |
| `npm run typecheck` (`tsconfig.spec.json` + `tsconfig.checkjs.json`) | Exit `0` - zero TypeScript or `checkJs` errors | PASS |
| `npm test` (Vitest `v4.1.12`) | `36 passed (36)` in 3.28s (`spec/paths.spec.ts` 30, `spec/dev-server.spec.ts` 6) | PASS |
| `npm run test:e2e` (Playwright `1.66.0`, Chromium) | `26 passed (26)` in 28.6s (`renderer.spec.ts` 16, `security.spec.ts` 4, `accessibility.spec.ts` 6 `S1-S6`, 0 waivers, 0 CSP/page errors) | PASS |
| `S5` dark-theme contrast probe (negative control) | Reverting `--btn-primary-bg` to `#2f81f7` failed `S5` with exit `1` (`color-contrast` serious on `#choose-folder`, `3.74:1 < 4.5:1`); restored to `#1f6feb` (`4.63:1`) | PROVEN FAIL |
| Local `_site/` staging dry-run | 18 runtime + legal files staged (`index.html` with CSP, `LICENSE`, `THIRD_PARTY_NOTICES.md`, `src/paths.js`, `vendor/` assets + licences, `sample-docs/`); `src/paths.d.ts` and `vendor/vendored-libraries.md` excluded | PASS |
| `tools/ci/check_lifecycle.py` checks (read-only Python validation) | Plan frontmatter (`in-progress`), `_index.md`, and `readme.md` `## Development Workflow` all pass | PASS |

---

## Technical decisions

| Decision | Outcome & Rationale | Alternatives rejected |
|---|---|---|
| **D-MR-1** (`marked 18.4.1` compatibility) | Upgraded all three vendored libraries (`DOMPurify 3.5.1`, `highlight.js 11.12.0`, `marked 18.4.1`). `marked@18.4.1` dropped root `/marked.min.js` in favour of its official upstream pre-minified UMD bundle at `lib/marked.umd.js` (59,748 bytes); verified drop-in classic-script compatible (`window.marked.parse` & `setOptions`) with zero `app.js` changes and full suite green. | Holding `marked` at `14.1.4` (unnecessary once drop-in compatibility was empirically proven); using jsDelivr's dynamically minified `marked.umd.min.js` (non-upstream build with dynamic-SRI warning). |
| **D-MR-2** (`data:` / `blob:` image policy) | Stripped all external and scheme `img[src]` values from untrusted Markdown (`http:`, `https:`, `//`, `data:`, attacker-supplied `blob:`) plus `srcset` before `Resolve.apply()` injects verified same-folder `blob:` URLs via DOM property, matching `<meta>` CSP `img-src 'self' blob:;`. | Allowing `data:image/*` in CSP (widens offline boundary and diverges from FR-8). |
| **D-MR-3** (Accessibility lane `S5` + `S6`) | Repaired dark `.btn--primary` (`#1f6feb`, 4.63:1) and light/dark `highlight.js` token contrast in `styles.css` (keeping vendor CSS pristine) and expanded `docs/accessibility-lane.md` and `e2e/accessibility.spec.ts` to `S1-S6` at zero waivers. | CSS-only fix without automated dark/multi-language regression gates. |
| **D-MR-4** (GitHub Pages CI gating) | Folded `build-pages` (`needs: verify`) and `deploy-pages` (`main`/manual only) into `.github/workflows/ci.yml` with verified 40-char Node 24 Action SHAs and retired `.github/workflows/pages.yml`. | Keeping separate `pages.yml` on `workflow_run` (extra workflow indirection and no PR staging proof). |
| Raw `req.url` parsing in `scripts/dev-server.mjs` | Parsed `req.url` directly in `resolveSafePath()` before path resolution instead of relying on WHATWG `new URL()`, because `new URL('/../sibling/secret.txt', base)` silently normalises leading `..` into `/sibling/secret.txt` (masking traversal as `404` instead of rejecting with `403`). | Using `new URL().pathname` before containment checks. |

---

## Lessons learned

- **WHATWG `URL` normalises leading `..`:** Testing raw HTTP `GET /../markdown-renderer-sibling/secret.txt` caught the subtlety that `new URL()` collapses leading dot-segments before user code sees them; parsing `req.url` directly and verifying with `path.relative()` ensures both raw and `%2e%2e`-encoded traversals fail closed with HTTP `403 Forbidden`.
- **`DOMPurify 3.5.1` split dual licences upstream:** Unlike `3.1.7`, DOMPurify `3.5.1` distributes Apache-2.0 (`LICENSE`) and MPL-2.0 (`LICENSE-MPL`) in separate files; bundling both complete upstream texts into `vendor/licenses/dompurify-3.5.1-LICENSE.txt` preserves exact dual-licence provenance.
- **Strict `<meta>` CSP without `'unsafe-inline'` works on both `http://127.0.0.1` and `file://`:** Replacing `els.status.style.display` with `els.status.hidden` removed the last runtime inline style mutation, and `@axe-core/playwright` (`page.evaluate`) + same-folder `blob:` SVG rendering both operate with zero CSP violations.

---

*Session logged: 2026-12-16. Author: Antigravity (subagent executing `MR-MAINT-01 v1`), directed by Gary Brooks.*
