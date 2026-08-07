# Recommendations

[<- Cross-Project Analysis](04_CROSS_PROJECT_ANALYSIS.md) | [Back to Index](00_CODE_REVIEW_CLAUDE_v1_20260807T1410Z.md) | [Next: Architecture Assessment ->](06_ARCHITECTURE_ASSESSMENT.md)

---

## Recommended Refactors (Priority Order)

1. **Enable Multi-Browser E2E Execution in CI:** Update [playwright.config.ts](playwright.config.ts) and [.github/workflows/ci.yml](.github/workflows/ci.yml) to execute Playwright tests against Firefox and WebKit in addition to Chromium.
2. **Expand Unit Tests to Cover `app.js` Rendering Logic:** Refactor `Resolve` and `Render` modules in [app.js](app.js) to allow isolated JSDOM unit testing with Vitest.
3. **Add Defensive Library Verification on Page Init:** Implement explicit global check in `app.js` to handle missing vendored library files gracefully with an inline UI error message.
4. **Introduce Visual Regression Baselines:** Implement `toHaveScreenshot()` assertions in [e2e/renderer.spec.ts](e2e/renderer.spec.ts) for rendered Markdown documents and theme variations.
5. **Expand Dev Server MIME Type Mapping:** Update `MIME_TYPES` in [scripts/dev-server.mjs](scripts/dev-server.mjs) to include `.webp`, `.avif`, `.json`, and `.woff2`.

---

## Immediate Next Steps

1. **Verify WebKit and Firefox Rendering in CI:** Ensure `<input webkitdirectory>` fallback behaves consistently across browser engines automatically.
2. **Maintain Security Pinned Dependencies:** Conduct regular lockfile audits (`npm audit`) for devDependencies like `@playwright/test` and `vitest`.
3. **Perform Final Close-Project Review:** Execute final backlog close checklist as outlined in [docs/backlog.md](docs/backlog.md) potential next steps.

---

## Long-Term Enhancements

1. **Offline PWA Support:** Add a Web Application Manifest and Service Worker for full Progressive Web App (PWA) offline installation.
2. **Custom CSS Theme Extensions:** Allow users to supply custom CSS themes for Markdown rendering pane customization.
3. **Export / Print Stylesheet Optimization:** Add `@media print` styles for clean PDF export of rendered Markdown documents.

---

[<- Cross-Project Analysis](04_CROSS_PROJECT_ANALYSIS.md) | [Back to Index](00_CODE_REVIEW_CLAUDE_v1_20260807T1410Z.md) | [Next: Architecture Assessment ->](06_ARCHITECTURE_ASSESSMENT.md)