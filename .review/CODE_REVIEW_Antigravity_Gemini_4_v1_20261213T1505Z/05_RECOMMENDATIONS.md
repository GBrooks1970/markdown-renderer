# Recommendations

[<- Back to Index](00_CODE_REVIEW_Antigravity_Gemini_4_v1_20261213T1505Z.md) | [Next: Architecture Assessment ->](06_ARCHITECTURE_ASSESSMENT.md)

**Reviewer:** AI assistant (Antigravity Gemini 4)
**Date:** 2026-12-13T15:05Z

---

## Recommended Refactors

- **Harden the sanitisation and offline-isolation boundary (`R-01`):** Upgrade `vendor/purify.min.js` from `3.1.7` to `3.5.1+` (clearing `CVE-2025-15599`) alongside `vendor/highlight.min.js` (`11.12.0+`, clearing `CVE-2026-133937`) and matching `vendor/licenses/` files; pass an explicit restrictive DOMPurify config (`FORBID_TAGS: ['style', 'audio', 'video', 'source', 'picture', 'iframe', 'object', 'embed', 'form']`, `FORBID_ATTR: ['style', 'srcset', 'poster']`) at [app.js](app.js) (line 201); and add a strict Content-Security-Policy `<meta>` tag in [index.html](index.html).
- **Replace plain object dictionaries with null-prototype maps in `src/paths.js` (`R-03`, `R-07`):** Switch `dirNodes`, `dirs`, and `files` ([paths.js](src/paths.js) lines 94, 128-129) to `Object.create(null)` (or `Map`/`Set`), guard empty `segments`, and make `resolvePath()` return `null` on out-of-folder `..` stack underflow while normalising `\` separators.
- **Fix async lifecycle races and fallback picker cancellation in `app.js` (`R-04`):** Add `cancel` event handling and prior-listener teardown to `pickViaInput()` ([app.js](app.js) lines 25-36), restore sidebar status if refresh is cancelled (line 417), and add a monotonic `renderSeq` guard in `Render.render()` (lines 189-213) so stale renders revoke their own created `blob:` URLs and never overwrite newer documents.
- **Preserve keyboard focus on file open and repair WCAG AA contrast (`R-05`):** Update `.is-active` and `aria-current="page"` in-place (or restore focus to the active button) instead of clearing `els.list.innerHTML` on every file click ([app.js](app.js) lines 309-344); add `role="status"` / `aria-live="polite"` to `#sidebar-status`, `aria-pressed` to `#theme-toggle`, and visible `:focus-visible` styling on `#content` and `.tree-dir > summary`; darken dark-theme `.btn--primary` and extend highlight.js contrast overrides in [styles.css](styles.css) for `.hljs-built_in`, `.hljs-symbol`, `.hljs-name`, `.hljs-selector-tag`, and dark `.hljs-section`.
- **Harden `scripts/dev-server.mjs` and non-markdown link handling (`R-07`):** Replace `!filePath.startsWith(root)` ([dev-server.mjs](scripts/dev-server.mjs) line 40) with a `path.relative(root, filePath)` containment check, intercept non-markdown relative links in `Resolve.apply()` ([app.js](app.js) lines 163-174) so clicking them never navigates away from the viewer, and verify internal `.md` target existence before mutating `state.activePath`.

---

## Next Steps

- **Clear the 5 `npm audit` advisories immediately (`R-02`):** Run `npm audit fix` (and bump devDependencies cleanly), verify `npm audit` reports 0 vulnerabilities and `npm run verify` passes 100%, and add an `npm audit` check plus a weekly scheduled audit workflow to `.github/workflows/`.
- **Add the missing security and edge-case tests (`R-01`, `R-03`, `R-04`, `R-05`, `R-06`):** Implement automated Playwright specs for XSS payload stripping, zero outbound network fetches on remote `img`/`srcset`/`style` payloads (`TC-SEC-01..03`), missing-image fallback, broken internal links, empty/no-markdown folders, theme toggle, picker cancel, and post-`Enter` keyboard focus retention; add Vitest regression tests in [paths.spec.ts](spec/paths.spec.ts) for `constructor/`/`prototype/`/`toString` and `..` escape paths.
- **Tighten CI and Pages deployment workflows (`R-08`):** Gate GitHub Pages deployment on `verify` passing with a runtime-asset `paths:` filter, add `timeout-minutes` to all jobs, stage `LICENSE` and `THIRD_PARTY_NOTICES.md` in `_site/`, pin GitHub Actions to commit SHAs, and prune the merged `review/markdown-renderer-codex-v1` branch.
- **Reconcile documentation against live state (`R-09`):** Update [backlog.md](docs/backlog.md) to reflect the triage outcomes of this review (rather than leaving it claiming zero issues before fixes land), flip [design-document-folder-navigation.md](docs/design-document-folder-navigation.md) from `Draft` to `Implemented`, fix residual drift in [design-document.md](docs/design-document.md), and refresh [readme.md](readme.md) (date, Documentation table, and `npm run dev` instead of `npx serve`).
- **Decide lifecycle status before `close-project`:** Resolve R-01..R-05 in a focused remediation tranche before executing the formal `close-project` run noted in [backlog.md](docs/backlog.md) (lines 120-122).

---

## Future Project Ideas

- **Unit-testable core extraction (still build-free):** Expose pure/injectable seams for `Enumeration.build` and `Resolve.apply` on a global helper (matching [paths.js](src/paths.js)) so the `File System Access API` walk, unreadable-directory handling, and permission re-request branches can be unit-tested in Vitest with lightweight fake handles without requiring native OS picker automation.
- **Dark-theme and rich-syntax accessibility expansion:** Extend [accessibility-lane.md](docs/accessibility-lane.md) and [accessibility.spec.ts](e2e/accessibility.spec.ts) with a dark-theme state and a multi-language code-block fixture (HTML/CSS/Python/Bash/JS) so syntax-highlighting contrast regressions are caught across all token groups.
- **Visual-regression baselines on Linux CI:** Deliver the parked visual-regression idea from [backlog.md](docs/backlog.md) (lines 124-125) using Playwright `toHaveScreenshot()` baselines for light/dark themes and responsive narrow (`<= 720px`) layouts.
- **In-page heading anchors and TOC navigation:** Add a small deterministic heading-slug post-pass inside `Render.render()` (preserving `DOMPurify` sanitisation order) so Markdown `#section` links and `guide.md#section` cross-document anchors scroll cleanly inside `#content`.
- **Automated vendored-asset provenance check:** Add a small Node script (`npm run check:vendor`) verifying SHA-256 hashes and versions of `vendor/*` against [vendored-libraries.md](vendor/vendored-libraries.md) and checking whether newer security releases exist on npm during scheduled CI runs.

---

[<- Previous: Cross-Project Analysis](04_CROSS_PROJECT_ANALYSIS.md) | [Back to Index](00_CODE_REVIEW_Antigravity_Gemini_4_v1_20261213T1505Z.md) | [Next: Architecture Assessment ->](06_ARCHITECTURE_ASSESSMENT.md)
