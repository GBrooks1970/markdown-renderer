# Risks and Issues

[<- Executive Summary](01_EXECUTIVE_SUMMARY.md) | [Back to Index](00_CODE_REVIEW_Gemini_v1_20260807T1410Z.md) | [Next: Project Reviews ->](03_PROJECT_REVIEWS/PROJECT_001_markdown-renderer.md)

---

## Overview

This section lists prioritized findings identified during the code review of `markdown-renderer`. Each risk includes an explanation, evidence outline, impact analysis, and remediation strategy.

---

## Risk Findings

### 1. Single-Browser CI Automation Strategy for Fallback Path (MEDIUM)

- **Risk Description:** The Playwright test configuration ([playwright.config.ts](playwright.config.ts) (lines 32-37)) and GitHub Actions workflow ([.github/workflows/ci.yml](.github/workflows/ci.yml) (lines 40-42)) configure and execute end-to-end tests exclusively using Desktop Chrome (`chromium`). While `playwright.config.ts` notes that the native `showDirectoryPicker` API cannot be automated and tests drive the `<input webkitdirectory>` fallback path, non-Chromium browser engines (Firefox, WebKit/Safari) are not executed in CI.
- **Evidence Outline:**
  - [playwright.config.ts](playwright.config.ts) (lines 32-37):
    ```typescript
    projects: [
      {
        name: 'chromium',
        use: { ...devices['Desktop Chrome'] },
      },
    ],
    ```
  - [.github/workflows/ci.yml](.github/workflows/ci.yml) (lines 40-42):
    ```yaml
    - name: Install Playwright browsers
      run: npx playwright install --with-deps chromium
    ```
- **Impact Analysis:** Styling discrepancies in `<details>/<summary>` sidebar disclosure widgets, CSS custom property inheritance under dark theme, or `<input webkitdirectory>` event quirks on Firefox and Safari could regress without automated detection in CI.
- **Refactor Recommendation & Strategy:** Add Firefox and WebKit projects to `playwright.config.ts` or introduce a targeted matrix job in `.github/workflows/ci.yml` to run cross-browser fallback tests.

---

### 2. Isolation Gap in Unit Testing Core Application Modules (LOW)

- **Risk Description:** Unit test coverage in [spec/paths.spec.ts](spec/paths.spec.ts) (lines 1-168) tests only `src/paths.js`. Core application functions in [app.js](app.js) (lines 62-216) — such as `Enumeration.build`, `Resolve.apply`, `Render.render`, and `Render.revoke` — are tested exclusively through end-to-end Playwright tests.
- **Evidence Outline:**
  - [vitest.config.ts](vitest.config.ts) (line 6):
    ```typescript
    include: ['spec/**/*.spec.ts'],
    ```
  - [spec/paths.spec.ts](spec/paths.spec.ts) (lines 1-168): Contains 23 unit tests covering `paths.js` functions, but no unit tests for `app.js` module logic.
- **Impact Analysis:** Any regression in resource link resolution or sanitisation handling requires running a full Playwright browser suite to catch, slowing developer feedback during unit refactoring.
- **Refactor Recommendation & Strategy:** Refactor `Resolve` and `Render` logic into modular pure functions or create JSDOM-backed Vitest unit tests in `spec/` to verify DOM parsing and blob resolution in isolation.

---

### 3. Missing Guard Rails for Missing Vendored Library Scripts (LOW)

- **Risk Description:** [index.html](index.html) (lines 58-62) loads `marked.min.js`, `purify.min.js`, `highlight.min.js`, `src/paths.js`, and `app.js` via classic script tags. If any vendored dependency is missing or unreadable, `app.js` fails with an uncaught runtime error (`window.marked is undefined`) when a user selects a folder, rather than displaying an explicit error state.
- **Evidence Outline:**
  - [index.html](index.html) (lines 58-62):
    ```html
    <script src="vendor/marked.min.js"></script>
    <script src="vendor/purify.min.js"></script>
    <script src="vendor/highlight.min.js"></script>
    <script src="src/paths.js"></script>
    <script src="app.js"></script>
    ```
  - [app.js](app.js) (lines 200-201):
    ```javascript
    const dirty = window.marked.parse(text);
    const clean = window.DOMPurify.sanitize(dirty);
    ```
- **Impact Analysis:** Missing or corrupted vendor assets lead to uncaught script exceptions without user feedback in the UI display pane.
- **Refactor Recommendation & Strategy:** Add defensive library presence checks during application initialization in `app.js` to render a clear UI notification if required global libraries fail to load.

---

### 4. Absence of Automated Visual Regression Screenshots (LOW)

- **Risk Description:** While rendering fidelity and syntax highlighting are core features of the product, the E2E suite ([e2e/renderer.spec.ts](e2e/renderer.spec.ts)) relies entirely on DOM content assertions rather than visual screenshot comparisons (`toHaveScreenshot()`).
- **Evidence Outline:**
  - [docs/backlog.md](docs/backlog.md) (lines 119-120): Lists visual-regression baselines as an open potential item.
  - [e2e/renderer.spec.ts](e2e/renderer.spec.ts): Asserts text content and HTML tags, but contains no screenshot snapshot assertions.
- **Impact Analysis:** Visual regressions such as CSS layout shifts, code block overflow issues, or theme color contrast breaks can pass automated functional tests unnoticed.
- **Refactor Recommendation & Strategy:** Add Playwright visual regression tests (`toHaveScreenshot()`) for key UI states (light/dark themes, rendered markdown document, sidebar folder tree).

---

### 5. Static Dev Server MIME Type Mapping Gaps (LOW)

- **Risk Description:** The custom Node static server ([scripts/dev-server.mjs](scripts/dev-server.mjs) (lines 20-30)) specifies MIME types for common web formats (`.html`, `.css`, `.js`, `.md`, `.png`, `.jpg`, `.svg`), but omits newer web formats such as `.webp`, `.avif`, or `.woff2`.
- **Evidence Outline:**
  - [scripts/dev-server.mjs](scripts/dev-server.mjs) (lines 20-30):
    ```javascript
    const MIME_TYPES = {
      '.html': 'text/html; charset=utf-8',
      '.css': 'text/css; charset=utf-8',
      '.js': 'application/javascript; charset=utf-8',
      '.md': 'text/markdown; charset=utf-8',
      '.png': 'image/png',
      '.jpg': 'image/jpeg',
      '.jpeg': 'image/jpeg',
      '.gif': 'image/gif',
      '.svg': 'image/svg+xml',
    };
    ```
- **Impact Analysis:** Any sample markdown documents referencing `.webp` or `.avif` images served via the local dev server will receive fallback `application/octet-stream` headers.
- **Refactor Recommendation & Strategy:** Expand the `MIME_TYPES` dictionary in `scripts/dev-server.mjs` to include `.webp`, `.avif`, `.json`, and font extensions.

---

[<- Executive Summary](01_EXECUTIVE_SUMMARY.md) | [Back to Index](00_CODE_REVIEW_Gemini_v1_20260807T1410Z.md) | [Next: Project Reviews ->](03_PROJECT_REVIEWS/PROJECT_001_markdown-renderer.md)