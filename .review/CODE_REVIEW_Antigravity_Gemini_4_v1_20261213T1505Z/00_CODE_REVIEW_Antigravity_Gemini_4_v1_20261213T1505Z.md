# Code Review: markdown-renderer

**Reviewer:** AI assistant (Antigravity Gemini 4)
**Date:** 2026-12-13T15:05Z
**Repository:** `markdown-renderer` (`GBrooks1970/markdown-renderer`, branch `main` at `fb4e419`)
**Scope:** Full codebase, test suite, CI/Pages workflows, vendored runtime libraries, dependency audit, licence compliance, and documentation alignment against `docs/backlog.md` (v4)

---

## Table of Contents

1. [Executive Summary](01_EXECUTIVE_SUMMARY.md) - High-level verdict on design quality, code quality, strengths, pedagogical value, live validation results, and backlog reconciliation.
2. [Risks and Issues](02_RISKS_AND_ISSUES.md) - Nine evidence-backed findings ordered from HIGH to LOW (R-01 to R-09) with file/line references, impact analysis, and concrete remediation strategies.
3. [Project Reviews](03_PROJECT_REVIEWS/PROJECT_001_markdown-renderer.md) - Single-repository deep review of `markdown-renderer` covering architecture, runtime lifecycle, test isolation, data/browser-API assumptions, CI/Pages deployment, and documentation.
4. [Cross-Project Analysis](04_CROSS_PROJECT_ANALYSIS.md) - Cross-cutting repository analysis across the nine template dimensions (source vs test suite vs CI/Pages vs docs vs vendored assets), using explicit `N/A` rationale where portfolio Screenplay/API dimensions do not apply.
5. [Recommendations](05_RECOMMENDATIONS.md) - Prioritised refactors, immediate next steps, and longer-term product and testing enhancements.
6. [Architecture Assessment](06_ARCHITECTURE_ASSESSMENT.md) - Structured assessment against the Test Pyramid, SOLID, KISS, YAGNI, REST + OpenAPI, ISTQB test design strategies, and pedagogical comments.
7. [Migration Plans](07_MIGRATION_PLANS.md) - Actionable plans for Single Source of Truth (requirements and test traceability), Docker Compose (with `N/A` rationale for the zero-build product), and GitHub Actions / Pages CI/CD hardening.
8. [Annex: Dependency, Security, Licence, and Metrics Evidence](ANNEX/DEPENDENCY_SECURITY_LICENCE_AND_METRICS.md) - Empirical outputs from `npm run verify`, `npm audit`, `npm outdated`, vendored library version checks, licence inventory, WCAG contrast measurements, quantitative metrics, and recorded questions for triage.

---

## Structure Summary

This review follows the portfolio single-repository code-review contract (`templates/code-review.template.md`). Because `markdown-renderer` is registered as a **shipped static offline product** (`product: true`) rather than a Screenplay test harness, its Vitest unit suite and Playwright browser suite are evaluated as the product's own quality gate rather than against Screenplay conventions.

- Sections `01` through `02` establish the overall verdict and prioritise every technical, security, reliability, accessibility, CI, and documentation finding.
- Section `03` provides the single-project deep dive (`PROJECT_001_markdown-renderer.md`).
- Sections `04` through `07` synthesise cross-cutting themes, actionable recommendations, architectural conformance, and incremental hardening plans.
- The `ANNEX/` file captures reproducible command outputs, dependency tables, contrast calculations, and questions recorded during unattended execution.

---

## Key Findings

- **R-01 (HIGH) - Security boundary gaps, unmonitored stale DOMPurify 3.1.7, and zero XSS tests:** [purify.min.js](vendor/purify.min.js) (lines 1-2) is pinned to DOMPurify `3.1.7` (latest `3.5.1`), affected by `CVE-2025-15599` (missing rawtext validation in `SAFE_FOR_XML`, enabled by default) and invisible to `npm audit`. Unrestricted default `DOMPurify.sanitize()` ([app.js](app.js) line 201) permits `<style>`, `style=""`, `srcset`, `poster`, `<audio>`, `<video>`, `<source>`, and `<svg><image>` while [app.js](app.js) (lines 145-161) only strips remote `src` on `<img>`, allowing untrusted markdown to trigger outbound network fetches or inject UI-defacing CSS. [index.html](index.html) (lines 1-12) defines no Content-Security-Policy, and zero automated XSS tests exist despite [design-document.md](docs/design-document.md) (line 225) marking `NFR-4` (`TC-SEC-01..03`) Shipped.
- **R-02 (MEDIUM) - Live `npm audit` fails with 5 vulnerabilities (3 High, 2 Moderate), contradicting `docs/backlog.md`:** [backlog.md](docs/backlog.md) (lines 36, 64, 107-110) records zero outstanding risks and "`npm audit` 0 vulnerabilities". Live `npm audit` exits `1` with 5 dev-only advisories under `vitest@4.1.10` (`vite`, `nanoid`, `source-map-js`, `@vitest/mocker`, `vitest`), all fixable via `npm audit fix`. [ci.yml](.github/workflows/ci.yml) runs no audit step or scheduled check.
- **R-03 (MEDIUM) - Prototype-property collision crashes `buildTree()` and corrupts `restoreTreeState()`:** Plain `{}` lookup maps in [paths.js](src/paths.js) (lines 94, 102-109, 128-143) inherit `Object.prototype`. Verified live in Node: `buildTree([{ relativePath: 'constructor/notes.md' }])` throws `TypeError: Cannot read properties of undefined (reading 'push')`, crashing folder loading for real-world folder names such as `constructor/` or `prototype/`, and `restoreTreeState()` falsely treats `toString` and `constructor` as present.
- **R-04 (MEDIUM) - Fallback picker cancellation hangs and leaks listeners; async render race can clobber the active document:** `pickViaInput()` ([app.js](app.js) lines 25-36) lacks a `cancel` listener, causing cancelled fallback picks to hang forever, leak `change` handlers (triggering duplicate competing `adoptSource()` runs on later picks), and leave `refreshFolder()`'s status message stuck ([app.js](app.js) lines 414-417). `Render.render()` ([app.js](app.js) lines 189-213) has no sequence guard, so rapid navigation can overwrite the active document with a stale render and leak `blob:` URLs.
- **R-05 (MEDIUM) - Keyboard focus drops to `<body>` on file activation and dark-theme / highlight.js contrast fails WCAG AA:** `UI.open()` calls `renderSidebar()` ([app.js](app.js) lines 309-344), wiping `els.list.innerHTML` and destroying the focused `<button>`, resetting keyboard focus to `document.body`. Computed WCAG contrast ratios prove dark-theme `.btn--primary` (`#ffffff` on `#2f81f7`, [styles.css](styles.css) lines 25-26, 73) is `3.75:1` (< 4.5:1 AA) and unpatched light-theme highlight.js tokens `.hljs-built_in` (`3.28:1`) and `.hljs-name` (`4.35:1`) also fail AA.

---

## Navigation Guide

- **Portfolio reviewers and technical leads:** Start with [01_EXECUTIVE_SUMMARY.md](01_EXECUTIVE_SUMMARY.md), then inspect the top risks in [02_RISKS_AND_ISSUES.md](02_RISKS_AND_ISSUES.md) and the empirical audit tables in [ANNEX/DEPENDENCY_SECURITY_LICENCE_AND_METRICS.md](ANNEX/DEPENDENCY_SECURITY_LICENCE_AND_METRICS.md).
- **Engineers preparing a triage worklist:** Read [02_RISKS_AND_ISSUES.md](02_RISKS_AND_ISSUES.md) alongside [05_RECOMMENDATIONS.md](05_RECOMMENDATIONS.md) and the recorded triage questions in [ANNEX/DEPENDENCY_SECURITY_LICENCE_AND_METRICS.md](ANNEX/DEPENDENCY_SECURITY_LICENCE_AND_METRICS.md).
- **QA and test-architecture reviewers:** Focus on [03_PROJECT_REVIEWS/PROJECT_001_markdown-renderer.md](03_PROJECT_REVIEWS/PROJECT_001_markdown-renderer.md), [04_CROSS_PROJECT_ANALYSIS.md](04_CROSS_PROJECT_ANALYSIS.md), and [06_ARCHITECTURE_ASSESSMENT.md](06_ARCHITECTURE_ASSESSMENT.md).
- **Cross-references:** Security and sanitisation findings (`R-01`) connect directly to Test Coverage Gaps (`R-06`), the Test Pyramid analysis (`06_ARCHITECTURE_ASSESSMENT.md`), and the dependency inventory (`ANNEX/DEPENDENCY_SECURITY_LICENCE_AND_METRICS.md`). CI and Pages workflow issues (`R-02`, `R-08`) connect to the hardening plan in `07_MIGRATION_PLANS.md`.

---

[Next: Executive Summary ->](01_EXECUTIVE_SUMMARY.md)
