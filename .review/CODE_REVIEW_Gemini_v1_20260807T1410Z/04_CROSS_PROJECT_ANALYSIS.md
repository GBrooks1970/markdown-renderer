# Cross-Cutting Analysis (In-Repo)

[<- Project Reviews](03_PROJECT_REVIEWS/PROJECT_001_markdown-renderer.md) | [Back to Index](00_CODE_REVIEW_Gemini_v1_20260807T1410Z.md) | [Next: Recommendations ->](05_RECOMMENDATIONS.md)

---

## Overview

As a single-repository project, this section evaluates cross-cutting architecture and integration across the internal layers of `markdown-renderer`: application logic ([app.js](app.js)), path algorithms ([src/paths.js](src/paths.js)), test suites ([spec/](spec/), [e2e/](e2e/)), CI workflows ([.github/workflows/](.github/workflows/)), and documentation ([docs/](docs/)).

---

## 1. Tool-Agnostic Tests
- Vitest unit tests in [spec/paths.spec.ts](spec/paths.spec.ts) test pure functions on `globalThis.MarkdownRendererPaths` with zero reliance on runner-specific DOM features.
- E2E Playwright tests in [e2e/renderer.spec.ts](e2e/renderer.spec.ts) interact with standard browser DOM APIs (`<input>`, `<button>`, `<details>`), allowing easy adaptation to alternative E2E runners if required.
- Test assertions focus on functional behavior and accessibility rather than framework-specific internals.

## 2. Code-Agnostic Tests
- The E2E suite treats `index.html` as a black-box web application served over HTTP via `npm run dev`.
- E2E interactions mimic real user actions: folder picking via file input, clicking sidebar items, filter searching, and theme toggling.
- Unit tests validate POSIX path resolution contract specifications independently of UI state.

## 3. Single Source of Truth
- [docs/backlog.md](docs/backlog.md) is the single source of truth for project status, risk resolution, and backlog tracking.
- Architectural decisions are recorded as immutable `DR-MR-*` records in [docs/design-document.md](docs/design-document.md) and [docs/design-document-folder-navigation.md](docs/design-document-folder-navigation.md).
- Tree navigation logic has a single implementation in [src/paths.js](src/paths.js) shared between runtime execution and unit tests.

## 4. API Contract Compliance
- N/A - `markdown-renderer` is an offline static client application with no REST/OpenAPI backend APIs.

## 5. Screenplay Parity
- N/A - `markdown-renderer` is a shipped static web product rather than a Screenplay test automation project.

## 6. Batch / Script Design Quality
- [scripts/dev-server.mjs](scripts/dev-server.mjs) provides a clean, dependency-free Node HTTP static server for local testing.
- Uses native Node `http`, `fs`, and `path` modules without requiring external server dependencies like `express` or `serve`.
- Handles proper URL decoding and standard MIME type header mapping.

## 7. Documentation Alignment
- Excellent alignment across [readme.md](readme.md), [docs/backlog.md](docs/backlog.md), and design specifications.
- Backlog explicitly records resolution of previous code review findings (R-01 through R-06).
- [docs/accessibility-lane.md](docs/accessibility-lane.md) details exact WCAG rules, scanned page states, and waiver policies.

## 8. Logging & Diagnostic Alignment
- Playwright E2E configuration ([playwright.config.ts](playwright.config.ts) (lines 19-24)) captures traces on first retry and screenshots on failure.
- In CI, Playwright HTML test reports are automatically archived as artifacts on job failure ([.github/workflows/ci.yml](.github/workflows/ci.yml) (lines 46-52)).
- Runtime errors during file reading or rendering present user-friendly inline UI notices ([app.js](app.js) (lines 218-223)).

## 9. Test Coverage Metrics
- Vitest unit suite: 23 unit tests covering 100% of functions in `src/paths.js`.
- Playwright E2E suite: 16 E2E tests covering rendering, folder tree navigation, search filtering, link interception, relative image blob resolution, theme toggling, and refresh lifecycle.
- Playwright Accessibility lane: 4 representative states scanned against 4 WCAG rule tags with 0 violations.

---

[<- Project Reviews](03_PROJECT_REVIEWS/PROJECT_001_markdown-renderer.md) | [Back to Index](00_CODE_REVIEW_Gemini_v1_20260807T1410Z.md) | [Next: Recommendations ->](05_RECOMMENDATIONS.md)