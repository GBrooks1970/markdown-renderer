# Project Review: markdown-renderer

[<- Risks and Issues](../02_RISKS_AND_ISSUES.md) | [Back to Index](../00_CODE_REVIEW_Gemini_v1_20260807T1410Z.md) | [Next: Cross-Project Analysis ->](../04_CROSS_PROJECT_ANALYSIS.md)

---

## Project Overview

- **Project:** `markdown-renderer`
- **Role in Portfolio:** Shipped browser product (offline static Markdown viewer)
- **Stack:** HTML5, CSS3, Vanilla JavaScript (ES2020), Vitest, Playwright
- **Gate:** `npm run verify` (`npm run typecheck && npm run test && npm run test:e2e`)

---

## Architectural & Design Pattern Assessment

- **Single-Page Application without Framework Overhead:** Built entirely using client-side vanilla JavaScript and classic scripts ([index.html](index.html) (lines 58-62)), eliminating build tools, transpilations, and runtime framework dependencies.
- **Modularity via IIFE Namespaces:** Encapsulates responsibilities cleanly in [app.js](app.js) (lines 13-444) under distinct modules: `FolderAccess`, `Enumeration`, `Resolve`, `Render`, and `UI`.
- **Pure Functional Core Isolation:** Isolates algorithmic logic (path normalization, tree construction, state reconciliation) into [src/paths.js](src/paths.js) (lines 15-157), allowing 100% pure unit testing in Vitest without DOM or I/O mocks.
- **Security-First Render Pipeline:** Implements safe Markdown rendering using Marked for parsing, DOMPurify for HTML sanitisation, inert `<template>` fragment construction, and local `blob:` Object URL remapping for relative resources ([app.js](app.js) (lines 183-215)).

---

## Code Quality & Maintainability

- **High Readability and Standards Compliance:** Uses standard ES2020 syntax formatted consistently, maintaining en-GB documentation throughout.
- **Robust Resource Lifecycle Management:** Implements deterministic Object URL revocation in `Render.revoke()` ([app.js](app.js) (line 187)) to avoid browser memory leaks during extended document viewing sessions.
- **Semantic HTML5 Controls:** Utilises native `<details>` and `<summary>` for collapsable directory trees and `<button type="button">` elements for file listings, ensuring native focus and keyboard interaction.
- **Zero Runtime Dependencies:** Dependencies (Marked, DOMPurify, highlight.js) are vendored locally in [vendor/](vendor/), ensuring the app functions completely offline without external network reliance.

---

## Test Strategy & Suite Health

- **Balanced Test Pyramid:** Unit tests ([spec/paths.spec.ts](spec/paths.spec.ts)) verify algorithmic path and tree functions fast in Vitest (23 tests), while E2E tests ([e2e/renderer.spec.ts](e2e/renderer.spec.ts)) drive real browser workflows in Playwright (16 tests).
- **Automated Accessibility Testing:** Includes a dedicated axe-core accessibility lane ([e2e/accessibility.spec.ts](e2e/accessibility.spec.ts)) covering 4 key UI states against WCAG 2.0/2.1 A and AA rules with zero waivers.
- **Realistic Fallback Verification:** E2E tests validate the `<input webkitdirectory>` fallback picker path, ensuring test suite repeatability across automated CI environments.
- **Coverage Limitation:** Code in `app.js` lacks isolated unit test coverage, relying entirely on Playwright end-to-end tests for validation.

---

## Documentation & Backlog Traceability

- **Authoritative Backlog:** [docs/backlog.md](docs/backlog.md) (lines 1-137) serves as a clear source of truth, documenting all completed feature requirements (FR-1..FR-11), accessibility enhancements (MR-09), and previous review remediations (R-01..R-06).
- **Comprehensive Design Documentation:** Architectural choices and rationale are detailed in [docs/design-document.md](docs/design-document.md) and [docs/design-document-folder-navigation.md](docs/design-document-folder-navigation.md).
- **Clear Readme Entry Point:** [readme.md](readme.md) (lines 1-185) provides clear quick-start steps, system requirements, Gotchas troubleshooting notes, and architecture diagrams.

---

## Key Strengths and Weaknesses

### Strengths
1. **Zero-Build Architecture:** Shipped application requires no compilation, transpilations, or npm runtime dependencies.
2. **Security Sandbox Integrity:** Comprehensive XSS prevention and local blob URL isolation.
3. **Automated Accessibility Lane:** Complete WCAG 2.0/2.1 A/AA compliance verification via axe-core.
4. **Documentation Alignment:** 100% alignment between backlog claims, design specs, and implemented code.

### Weaknesses
1. **Chromium-Only CI Automation:** Playwright CI suite tests Chromium exclusively, leaving Firefox/Safari unverified in CI.
2. **Untested Unit Scope for `app.js`:** Rendering and link resolution in `app.js` are not covered by isolated unit tests.
3. **Lack of Visual Snapshot Testing:** Screenshot regression testing is not implemented.

---

[<- Risks and Issues](../02_RISKS_AND_ISSUES.md) | [Back to Index](../00_CODE_REVIEW_Gemini_v1_20260807T1410Z.md) | [Next: Cross-Project Analysis ->](../04_CROSS_PROJECT_ANALYSIS.md)