# Cross-Project Analysis

[<- Back to Index](00_CODE_REVIEW_Antigravity_Gemini_4_v1_20261213T1505Z.md) | [Next: Recommendations ->](05_RECOMMENDATIONS.md)

**Reviewer:** AI assistant (Antigravity Gemini 4)
**Date:** 2026-12-13T15:05Z

Per the single-repository customisation rules in `templates/code-review.template.md`, this section performs a cross-cutting analysis **within** `markdown-renderer` (application code vs pure helper library vs Vitest/Playwright suites vs CI/Pages workflows vs vendored assets vs documentation). Template areas that genuinely do not apply to a standalone static offline product are marked `N/A` with a concise justification.

---

## 1. Tool-Agnostic Tests

- **Pure unit layer is runner-agnostic:** [paths.js](src/paths.js) has zero imports, zero DOM usage, and zero Vitest coupling; [paths.spec.ts](spec/paths.spec.ts) uses only standard `describe`/`it`/`expect`/`beforeAll` assertions and could be ported to Node's built-in `node:test` or Jest with minimal mechanical changes.
- **Browser tests are idiomatic Playwright:** [renderer.spec.ts](e2e/renderer.spec.ts) and [fixture.ts](e2e/fixture.ts) rely directly on Playwright's `page.addInitScript`, `waitForEvent('filechooser')`, and `chooser.setFiles(dir)` to bypass the non-automatable native `showDirectoryPicker` dialog.
- **Accessibility assertions are cleanly decoupled from page mechanics:** [accessibility.spec.ts](e2e/accessibility.spec.ts) reuses `openFolder()` from [fixture.ts](e2e/fixture.ts) and encapsulates `AxeBuilder` inside one helper (`expectNoAxeViolations`, lines 21-28), keeping state-setup logic shared with functional tests.
- **Single-engine execution trade-off:** [playwright.config.ts](playwright.config.ts) (lines 32-37) configures Chromium only; WebKit/Firefox cross-engine compatibility is verified manually (`DR-MR-01`, [design-document.md](docs/design-document.md) line 603).

---

## 2. Code-Agnostic Tests

- **Functional E2E tests operate at the black-box UI boundary:** [renderer.spec.ts](e2e/renderer.spec.ts) interacts exclusively through rendered DOM semantics (`getByRole`, visible text, `<details>` attributes, `blob:` `src` attributes, `#content h1`), meaning the underlying implementation of [app.js](app.js) could be refactored or replaced without rewriting E2E specs.
- **Minor CSS-class coupling in E2E selectors:** Tests rely on implementation classes `.file-list__item`, `.is-active`, `.tree-dir`, and `#folder-path` ([renderer.spec.ts](e2e/renderer.spec.ts) lines 30-173) rather than semantic ARIA roles (`role="button"`, `aria-current="page"`); adding `aria-current="page"` (`R-05`) would let tests assert user-observable accessibility state instead of `.is-active`.
- **Unit tests target the explicit public contract:** [paths.spec.ts](spec/paths.spec.ts) binds to `globalThis.MarkdownRendererPaths` typed via [paths.d.ts](src/paths.d.ts) rather than private helper internals (`compareNodes`, `sortChildren`, `normaliseRelativePath`).

---

## 3. Single Source of Truth

- **Strong runtime/test sharing for `src/paths.js`:** Both [index.html](index.html) (line 61) and [paths.spec.ts](spec/paths.spec.ts) (line 10) execute the exact same classic script file [paths.js](src/paths.js), avoiding duplicate path/tree implementations.
- **Shared E2E setup helper:** Extracting `openFolder()` and `sampleDir` into [fixture.ts](e2e/fixture.ts) guarantees that [renderer.spec.ts](e2e/renderer.spec.ts) and [accessibility.spec.ts](e2e/accessibility.spec.ts) reach UI states identically.
- **Split truth for requirements, test IDs, and project health:**
  - [backlog.md](docs/backlog.md) (v4) claims "`npm audit` 0 vulnerabilities" and zero open risks, contradicting live `npm audit` (5 advisories, `R-02`).
  - [design-document.md](docs/design-document.md) (lines 215-225) and [design-document-folder-navigation.md](docs/design-document-folder-navigation.md) (lines 168-174) cite abstract `TC-*` identifiers (including `TC-SEC-01..03`) that do not exist in any spec file (`R-01`, `R-09`).
  - Flat-list sorting in [app.js](app.js) (line 126, `localeCompare`) diverges from tree sorting in [paths.js](src/paths.js) (lines 70-76, locale-independent codepoint tiebreak).

---

## 4. API Contract Compliance

N/A - `markdown-renderer` is an entirely offline client-side static HTML/CSS/JS product with no network, REST, GraphQL, or OpenAPI endpoints (`docs/design-document.md` Section 5.5). Its only formal interface contract is the internal TypeScript declaration [paths.d.ts](src/paths.d.ts) for `window.MarkdownRendererPaths`, which is not currently type-checked against [paths.js](src/paths.js) because [tsconfig.json](tsconfig.json) (line 15) sets `"checkJs": false` (`R-06`).

---

## 5. Screenplay Parity

N/A - Per `portfolio-prompts/registry.yml`, `markdown-renderer` is registered as a shipped product (`product: true`), not a portfolio Screenplay test-automation repository; its Vitest and Playwright specs serve as the product's own unit, E2E, and accessibility verification suite rather than a Screenplay actor/task/question harness.

---

## 6. Batch File Design

There are no `.ps1`/`.bat` parity runner scripts in this single-stack repository; orchestration lives in [package.json](package.json) scripts, [dev-server.mjs](scripts/dev-server.mjs), and `.github/workflows/`:

- **Clean single-gate script chaining:** [package.json](package.json) (lines 7-14) defines `dev`, `typecheck`, `test`, `test:watch`, `test:e2e`, and `verify` (`npm run typecheck && npm run test && npm run test:e2e`). Both local runs and [ci.yml](.github/workflows/ci.yml) (line 44) call the exact same `npm run verify` gate.
- **Zero-dependency static dev server:** [dev-server.mjs](scripts/dev-server.mjs) (lines 1-55) uses only Node built-ins, honours `MR_PORT` (default `4180`), binds safely to `127.0.0.1`, and is auto-started by [playwright.config.ts](playwright.config.ts) (lines 25-31). However, its path-traversal check at lines 39-40 (`!filePath.startsWith(root)`) misses the trailing separator boundary (`R-07`), and [readme.md](readme.md) (line 165) inconsistently suggests `npx serve` instead of `npm run dev`.
- **Deployment staging script duplication risk:** [pages.yml](.github/workflows/pages.yml) (lines 28-30) hard-codes `cp index.html styles.css app.js _site/` and `cp -r src vendor sample-docs _site/`, publishing `src/paths.d.ts` and `vendor/vendored-libraries.md` while omitting `LICENSE` and `THIRD_PARTY_NOTICES.md` (`R-08`).

---

## 7. Documentation Alignment

- **Strong decision and licence records:** `DR-MR-01`..`DR-MR-11`, [accessibility-lane.md](docs/accessibility-lane.md), [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md), [vendored-libraries.md](vendor/vendored-libraries.md), and the two logs in `docs/implementation-logs/` form a clear, auditable engineering trail.
- **Backlog vs live repository contradictions:** [backlog.md](docs/backlog.md) (lines 36, 64, 107-110) reports zero outstanding risks and zero `npm audit` vulnerabilities, whereas live `npm audit` reports 5 advisories (`R-02`), vendored DOMPurify `3.1.7` carries `CVE-2025-15599` (`R-01`), and verified bugs exist in `src/paths.js`, `app.js`, and `styles.css` (`R-03`, `R-04`, `R-05`).
- **Stale status and internal drift in design docs:** [design-document-folder-navigation.md](docs/design-document-folder-navigation.md) (line 7) remains `Status: Draft` despite shipping (`R-09`). [design-document.md](docs/design-document.md) retains minor stale entries (v0.4 history Playwright `^1.53` vs tech stack `^1.61`, Q4 `jsdom`, Appendix C `(Future)`, `Pending` signatures, and unbacked `TC-SEC-01..03` Shipped status).
- **README navigation and freshness:** [readme.md](readme.md) shows `Updated: 2026-07-14` (line 10), omits `docs/backlog.md`, `docs/design-document-folder-navigation.md`, and `THIRD_PARTY_NOTICES.md` from its Documentation table (lines 137-141), and recommends `npx serve` (line 165) instead of `npm run dev`.
- **Historical artefact hygiene:** `.review/CODE_REVIEW_Gemini_v1_20260807T1410Z/00_CODE_REVIEW_CLAUDE_v1_20260807T1410Z.md` has a mismatched agent prefix in its index filename, and merged branch `origin/review/markdown-renderer-codex-v1` remains unpruned (`R-08`, `R-09`).

---

## 8. Logging Alignment

- **Consistent user-facing notices for handled UI errors:** [app.js](app.js) routes read errors and vanished-file notices through a single `notice(message, isError)` helper (lines 218-223) using `.textContent` (safe from HTML injection) and routes sidebar messages through `setStatus(msg)` (line 246).
- **Silent swallowing in two low-level catches:** `walkFsApi()` ([app.js](app.js) line 81) and `readBlob()` (line 102) catch errors silently (`catch (_) {}`); while skipping unreadable subdirectories is documented (`design-document.md` line 374), the design's claim that "unreadable entries are skipped and counted" is not implemented (no count or warning is logged).
- **Single `console.error` site and clean test diagnostics:** Only `adoptSource()` ([app.js](app.js) line 355) calls `console.error(err)`. In Playwright, [playwright.config.ts](playwright.config.ts) (lines 19-24) captures `screenshot: 'only-on-failure'`, `trace: 'on-first-retry'`, and an HTML report uploaded on CI failure, and [accessibility.spec.ts](e2e/accessibility.spec.ts) (lines 23-26) attaches `axe-violations` JSON unconditionally to every scan.

---

## 9. Test Coverage Metrics

Quantitative inventory from the 2026-12-13 `npm run verify` run (all passing, 39s total):

- **Unit tests (`spec/paths.spec.ts`):** 23/23 passing (777ms) across 6 exported functions in [paths.js](src/paths.js): `isMarkdownPath` (2), `isExternal` (2), `resolvePath` (7), `buildTree` (7), `ancestorsOf` (2), `restoreTreeState` (3). **0 unit tests** exist for [app.js](app.js) (444 lines) or [dev-server.mjs](scripts/dev-server.mjs) (55 lines).
- **Functional E2E tests (`e2e/renderer.spec.ts`):** 12/12 passing in Chromium covering initial refresh-disabled state, tree rendering/ordering/empty-dir omission, drilldown, Markdown rendering (heading/code/table), pre-activation keyboard focus + Enter, filtering + tree restore, relative blob image resolution, internal link navigation + collapsed-tree reveal, external link `target`/`rel`, and fallback refresh (new file added + vanished active file).
- **Accessibility E2E tests (`e2e/accessibility.spec.ts`):** 4/4 passing in Chromium light theme (`wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`, 0 waivers) across S1-S4.
- **Key coverage gaps:** 0 tests for XSS sanitisation (`NFR-4` / `TC-SEC-01..03`), 0 tests for remote image/media/CSS fetch blocking (`FR-8`), 0 tests for missing image fallback or broken internal links, 0 tests for empty/no-markdown folders or filter zero-matches, 0 tests for dark theme or post-Enter focus retention, 0 tests for `fsapi` enumeration/permission paths, and no code-coverage tool (`@vitest/coverage-v8`) configured.

---

[<- Previous: Project Review](03_PROJECT_REVIEWS/PROJECT_001_markdown-renderer.md) | [Back to Index](00_CODE_REVIEW_Antigravity_Gemini_4_v1_20261213T1505Z.md) | [Next: Recommendations ->](05_RECOMMENDATIONS.md)
