# Project Review: markdown-renderer

[<- Back to Index](../00_CODE_REVIEW_Antigravity_Gemini_4_v1_20261213T1505Z.md) | [Next: Cross-Project Analysis ->](../04_CROSS_PROJECT_ANALYSIS.md)

**Reviewer:** AI assistant (Antigravity Gemini 4)
**Date:** 2026-12-13T15:05Z
**Project:** `markdown-renderer` (shipped static offline product; single-repository review)

---

## Overview

`markdown-renderer` is a static, offline, client-side Markdown viewer (`index.html`, `styles.css`, `app.js`, `src/paths.js`, and locally vendored `marked`, `DOMPurify`, and `highlight.js`). Unlike the Screenplay test-automation repositories in `test-automation-portfolio`, this repository is a **shipped product** (`product: true` in `portfolio-prompts/registry.yml`) whose Vitest and Playwright specs serve as the product's own automated quality gate (`npm run verify`).

---

## Detailed Review (7 Core Dimensions)

- **Architecture and design patterns:**
  - The product adheres cleanly to its no-build, offline, classic-script design (`DR-MR-02`, `DR-MR-04`): [index.html](index.html) (lines 58-62) loads vendored bundles, [paths.js](src/paths.js), and [app.js](app.js) in deterministic order so the page opens both over `file://` and via HTTP/GitHub Pages.
  - Extracting pure path/URL and tree helpers into [paths.js](src/paths.js) (`globalThis.MarkdownRendererPaths`) with a companion declaration file [paths.d.ts](src/paths.d.ts) is an effective zero-build pattern that lets Node-hosted Vitest test the exact runtime script (`DR-MR-07`, `DR-MR-09`).
  - Inside [app.js](app.js) (lines 13-444), logical separation into five IIFE sub-modules (`FolderAccess`, `Enumeration`, `Resolve`, `Render`, `UI`) makes the file readable, but keeping all five private inside one outer IIFE blocks unit testing of `Enumeration`, `Resolve`, and `Render`, and lacks a browser CSP or strict DOMPurify allow-list hardening (`R-01`, `R-06`).

- **Code quality and maintainability:**
  - Code across [app.js](app.js) (444 lines), [paths.js](src/paths.js) (157 lines), [styles.css](styles.css) (242 lines), and [dev-server.mjs](scripts/dev-server.mjs) (55 lines) is concise, idiomatically commented with `FR-*`/`DR-MR-*` traceability, and free of framework boilerplate.
  - Three concrete code defects need remediation: plain `{}` lookup maps in [paths.js](src/paths.js) (lines 94, 128-129) crash `buildTree()` on `Object.prototype` folder names such as `constructor/` or `prototype/` (`R-03`); `pickViaInput()` ([app.js](app.js) lines 25-36) lacks `cancel` cleanup and `Render.render()` (lines 189-213) lacks a concurrency sequence guard (`R-04`); and `renderSidebar()` (line 311) destroys focused `<button>` DOM nodes on every file open, dropping keyboard focus to `<body>` (`R-05`).
  - TypeScript checking ([tsconfig.json](tsconfig.json) lines 14-20) runs with `"checkJs": false` and omits [app.js](app.js) and [dev-server.mjs](scripts/dev-server.mjs); no linter is configured, though [paths.d.ts](src/paths.d.ts) (line 49) still carries a stray `eslint-disable-next-line` comment.

- **Test coverage, deferred work, and approach:**
  - Live `npm run verify` passes cleanly (`tsc` clean; 23/23 Vitest tests in [paths.spec.ts](spec/paths.spec.ts); 16/16 Playwright Chromium tests: 12 functional in [renderer.spec.ts](e2e/renderer.spec.ts) and 4 WCAG 2.0/2.1 A+AA axe-core scans in [accessibility.spec.ts](e2e/accessibility.spec.ts)).
  - **Planned vs implemented coverage assessment:** [design-document.md](docs/design-document.md) (lines 215-225, 540-597) marks `NFR-4` (`TC-SEC-01..03`) and `FR-4` (`TC-UI-01`) Shipped and specifies ~200-file / 1 MB performance benchmarks, none of which have automated tests. Similarly, remote image stripping, missing image fallback text, broken internal links, empty/markdown-less folders, dark-theme switching/contrast, and `fsapi` enumeration remain untested (`R-01`, `R-05`, `R-06`).
  - **Deferred/parked coverage:** Cross-engine Firefox/WebKit verification is explicitly deferred to manual checks (`TRIAGE-04`, [design-document.md](docs/design-document.md) line 603); visual-regression baselines remain an unpromoted idea in [backlog.md](docs/backlog.md) (lines 124-125); ARIA `role="tree"` keyboard navigation and live `FileSystemObserver` watching are documented out-of-scope decisions in [design-document-folder-navigation.md](docs/design-document-folder-navigation.md) (Section 10).

- **Runtime lifecycle, test isolation, waits, and suite stability:**
  - Test isolation is strong: Playwright runs `fullyParallel: true` ([playwright.config.ts](playwright.config.ts) line 18); each test gets a fresh browser context; [fixture.ts](e2e/fixture.ts) (lines 17-31) injects `window.showDirectoryPicker = undefined` via `addInitScript` before `page.goto('/')` and verifies `/fallback picker/` before proceeding; and mutating refresh tests ([renderer.spec.ts](e2e/renderer.spec.ts) lines 128-176) copy `sample-docs/` into isolated `mkdtempSync` directories cleaned up in `try/finally`.
  - Waits and synchronisation follow Playwright best practices with zero `waitForTimeout` calls: `Promise.all([page.waitForEvent('filechooser'), click()])` avoids filechooser races, every assertion uses web-first auto-retrying `expect(...)`, and [accessibility.spec.ts](e2e/accessibility.spec.ts) (line 34) isolates its slower cold-start headroom (`timeout: 60_000`, `retries: process.env.CI ? 1 : 0`) via `test.describe.configure()`.
  - Runtime (application) lifecycle has two unguarded edges noted in `R-04`: object URLs created during a slow `Resolve.apply()` can race and leak if a second document opens first, and cancelling the fallback `<input>` never removes its `change` listener.

- **Data setup, browser API, and resource assumptions:**
  - There are no backend APIs, credentials, or auth tokens. Static fixture data lives in `sample-docs/` (`index.md`, `guide.md`, `notes/changelog.md`, `assets/diagram.svg`), exercising root files, one nested folder, one non-markdown directory (`assets/`), internal relative links, external links, a code block, a table, and a relative SVG image.
  - Because the File System Access API (`showDirectoryPicker`) presents a native OS dialog that Playwright cannot automate, E2E tests deliberately exercise the `webkitdirectory` fallback path ([fixture.ts](e2e/fixture.ts) lines 18-20). While both backends share the `Enumeration` -> `buildTree` -> `Render` -> `Resolve` pipeline, the `fsapi`-specific branches (`walkFsApi`, nested `getDirectoryHandle`/`getFileHandle`, and `queryPermission`/`requestPermission` in [app.js](app.js) lines 72-104, 402-412) have zero automated coverage.
  - A subtle assumption mismatch exists between the two backends: `webkitRelativePath` prefix stripping ([app.js](app.js) line 112) splits only on `/`, and `resolvePath()` ([paths.js](src/paths.js) line 38) splits only on `/`, whereas `buildTree()` explicitly normalises `\` separators.

- **CI/CD, deployment, dependency security, and local reproducibility:**
  - [ci.yml](.github/workflows/ci.yml) runs `npm ci`, `npx playwright install --with-deps chromium`, and `npm run verify` on Node 24, uploading `playwright-report/` on failure (`retention-days: 14`) with minimal `contents: read` permissions and `concurrency` cancellation. Local reproducibility is high (`npm ci && npx playwright install chromium && npm run verify`), though `ci.yml` lacks `npm audit`, `timeout-minutes`, SHA-pinned actions, and Playwright browser caching (`R-02`, `R-08`).
  - [pages.yml](.github/workflows/pages.yml) deploys `_site/` on every push to `main` without a `paths:` filter and without depending on `ci.yml` passing (`R-08`).
  - Live `npm audit` fails with 5 vulnerabilities (3 High, 2 Moderate) in devDependencies (`R-02`), and vendored `vendor/purify.min.js` (`3.1.7`) has `CVE-2025-15599` outside `npm audit` scope (`R-01`). Root Apache-2.0 [LICENSE](LICENSE), [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md), and `vendor/licenses/` are complete and verified.

- **Documentation quality, strengths, and weaknesses:**
  - **Strengths:** Honest capability documentation (`DR-MR-01`..`DR-MR-11`), disciplined pre-implementation accessibility scope note ([accessibility-lane.md](docs/accessibility-lane.md)), clear licence boundary ([THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)), and thorough implementation logs under `docs/implementation-logs/`.
  - **Weaknesses:** [backlog.md](docs/backlog.md) (v4) claims zero outstanding risks and "`npm audit` 0 vulnerabilities", contradicting live `npm audit` (`R-02`) and open runtime/security defects (`R-01`, `R-03`, `R-04`, `R-05`). [design-document-folder-navigation.md](docs/design-document-folder-navigation.md) remains marked `Status: Draft` despite shipping, and [design-document.md](docs/design-document.md) / [readme.md](readme.md) retain minor version/traceability/offline-command drift (`R-09`).

---

[<- Previous: Risks and Issues](../02_RISKS_AND_ISSUES.md) | [Back to Index](../00_CODE_REVIEW_Antigravity_Gemini_4_v1_20261213T1505Z.md) | [Next: Cross-Project Analysis ->](../04_CROSS_PROJECT_ANALYSIS.md)
