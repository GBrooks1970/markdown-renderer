---
version: 1
created: 2026-12-14T21:40Z
updated: 2026-12-21T16:33Z
project: markdown-renderer
type: implementation-plan
item: MR-MAINT-01
status: implemented
approved: "2026-12-16"
approved-by: Gary Brooks
merge-authority: owner
delivered: "2026-12-21"
delivered-by: Antigravity under Gary Brooks authority
pull-request: https://github.com/GBrooks1970/markdown-renderer/pull/20
merge-commit: 2944833f0394c225873beefa413bd736abefd273
language: en-GB
---

# Implementation plan: MR-MAINT-01 - Security Hardening, Functional Defects, CI/Audit Gate and Documentation Reconciliation

**Goal.** Remediate all findings (`R-01` through `R-09`) from the merged `Antigravity_Gemini_4_v1` code review (`14e863e`, PR #18) and close the Section D backlog contradictions for `markdown-renderer` in one cohesive Tranche 1 maintenance pass under approved portfolio umbrella plan `XPS-01 v1` (Decisions D1, D2 and D6), while preserving the static, build-free, zero-runtime-network, `file://`-capable product contract (`DR-MR-02`, `DR-MR-04`).

  - **In scope:**
    - `R-01` (HIGH): Upgrade vendored `DOMPurify` (`3.1.7` -> `3.5.1`) and `highlight.js` (`11.10.0` -> `11.12.0`), with compatibility-gated evaluation of `marked` (`14.1.4` -> `18.4.1`, Decision D-MR-1), updating `vendor/licenses/`, `vendor/vendored-libraries.md` and `THIRD_PARTY_NOTICES.md`; harden `DOMPurify.sanitize()` in `app.js` (forbid `<style>`, inline `style`, media/embed/form tags and SVG/MathML profiles); strip external/scheme `img[src]` and `srcset` attributes before `Resolve.apply()` injects verified same-folder `blob:` URLs (Decision D-MR-2); add a strict `<meta http-equiv="Content-Security-Policy">` tag to `index.html`; and add real Playwright + unit security tests covering XSS, CSS injection, remote-request interception and `file://` CSP compatibility (`TC-SEC-01..03`).
    - `R-02` (MEDIUM) and `XPS-01` D6: Clear all five dev-only `npm audit` vulnerabilities (`vite`, `nanoid`, `source-map-js`, `@vitest/mocker`, `vitest`) via safe in-range lockfile updates, add `npm audit --audit-level=moderate` to CI, and add a uniform weekly scheduled `.github/workflows/dependency-audit.yml` workflow modelled on `gb.automation.smoketests.sudoku.poc`.
    - `R-03` (MEDIUM) and `R-07` (LOW): Replace plain object dictionaries in `src/paths.js` (`buildTree()`, `restoreTreeState()`) with `Map`/`Set` (null-prototype-safe), guard empty-segment descriptors, normalise backslashes and fail closed (`null`) on out-of-root `..` escapes in `resolvePath()`, and add Vitest regression tests (`constructor/notes.md`, `prototype/design.md`, `__proto__/a.md`, `toString`, `../../../index.md`).
    - `R-04` (MEDIUM): Fix fallback picker cancellation hang and listener leak in `FolderAccess.pickViaInput()`, preserve sidebar status on cancelled Refresh in `refreshFolder()`, and add a monotonic render sequence token plus safe stale `blob:` URL revocation in `Render.render()`, backed by Playwright tests.
    - `R-05` (MEDIUM): Preserve keyboard focus on file activation in `renderSidebar()` / `UI.open()`, add missing ARIA semantics (`aria-current="page"`, `role="status"` / `aria-live="polite"`, `aria-pressed`) and visible `:focus-visible` styling on `#content` and `.tree-dir > summary`, repair WCAG 2.1 AA colour-contrast failures in `styles.css` (dark `.btn--primary` >= 4.5:1 and failing light/dark `highlight.js` tokens), and expand `docs/accessibility-lane.md` and `e2e/accessibility.spec.ts` (Decision D-MR-3).
    - `R-07` (LOW/Security): Fix the boundary-unsafe `startsWith(root)` path check in `scripts/dev-server.mjs` using `path.relative()` containment plus image MIME types, guard broken internal `.md` links and non-markdown relative links in `app.js`, and add a negative-control test (`../markdown-renderer-sibling`).
    - `R-06`, `R-08` and `R-09` (Coverage, CI/Pages Hardening, Docs/Backlog/Lifecycle): Add missing functional edge-case tests and JS static type checking (`checkJs`), gate GitHub Pages deployment on `verify (Node 24)` passing with SHA-pinned Actions, explicit `timeout-minutes` and complete legal notices (`LICENSE`, `THIRD_PARTY_NOTICES.md`) in `_site/` (Decision D-MR-4), reconcile `docs/backlog.md`, `docs/design-document.md`, `docs/design-document-folder-navigation.md` and `readme.md` (adding a compliant `## Development Workflow` section and local `docs/templates/implementation-plan.template.md` so `tools/ci/check_lifecycle.py` can adopt `markdown-renderer`), and record an immutable implementation log and walkthrough.
  - **Out of scope / exclusions:**
    - Introducing any runtime build step, bundler, framework, CDN script load, or runtime npm dependency (`DR-MR-02`, `DR-MR-04`).
    - Breaking major dev-toolchain upgrades (`typescript` 7.x, `@types/node` 26.x, `vitest` 5.x) that are not required to clear security advisories.
    - Adding Firefox or WebKit browser projects to `playwright.config.ts` (previously decided in TRIAGE-04: Chromium-only in CI, manual cross-engine verification).
    - Visual-regression screenshot baselines (parked low-priority idea in `docs/backlog.md`) and formal `close-project` execution.
    - Modifying immutable historical artefacts (past `.review/` folders, past `docs/implementation-logs/`, or past `session-notes/` versions) or touching concurrent open PR #19 (`docs/reword-public-export-review-summary`).
    - Autonomous merging of any PR; owner merge authority is required separately for every merge.
  - **Acceptance criteria:**
    - `npm audit --audit-level=moderate` exits `0` with `0` vulnerabilities across all severities; `vendor/purify.min.js` is `3.5.1` (clearing `CVE-2025-15599` and `CVE-2025-26791`) and matches `vendor/vendored-libraries.md`, `THIRD_PARTY_NOTICES.md` and `vendor/licenses/`.
    - `npm run verify` (typecheck + Vitest + Playwright functional, security and accessibility specs) exits `0` locally and in GitHub Actions `verify (Node 24)` with zero waivers and zero CSP violations.
    - All mandatory failing negative controls pass (XSS/CSS/remote-fetch payloads blocked with zero outbound requests; `constructor/notes.md` and `../../../index.md` handled safely; `../markdown-renderer-sibling` returns HTTP `403`; cancelled picker leaves state untouched; stale render does not overwrite newer selection or leak `blob:` URLs; dark `.btn--primary` and multi-language code blocks pass axe-core WCAG 2.0/2.1 A+AA).
    - `.github/workflows/ci.yml` and `.github/workflows/dependency-audit.yml` run green on the PR, all Actions are SHA-pinned with explicit `timeout-minutes`, and after owner merge to `main` the live GitHub Pages deployment serves the hardened build plus `LICENSE` and `THIRD_PARTY_NOTICES.md`.
    - `docs/backlog.md`, `docs/design-document.md`, `docs/design-document-folder-navigation.md`, `docs/accessibility-lane.md`, `readme.md` (with `## Development Workflow` referencing `docs/backlog.md` and `docs/implementation-plans/_index.md`) and the new implementation log contain zero internal contradictions.

## Evidence gathered before planning

All checks below ran read-only on `2026-12-14` in `F:\_CLAUDE_COWORK\PROJ001\claude-outputs\test-automation-portfolio\markdown-renderer` (Node `v24.18.0`, npm `11.16.0`) and the portfolio root; no source code, lockfile, Git ref or installed dependency was modified.

| Finding | Consequence for the plan |
|---|---|
| `git rev-parse --short HEAD` is `2adc1b6` (`2adc1b6e770e81730ac6d9d694e3f76f1dedfda9`, after PR #18 `Antigravity_Gemini_4_v1` review and PR #19 T0-A review-summary wording repair merged) on `main`. An empty untracked directory `auth-separation/` exists locally and is ignored by Git. | Branch implementation directly from `origin/main` (`2adc1b6`); do not touch the local empty `auth-separation/` directory. |
| `gh pr list --state open` shows `0` open PRs (PR #19 merged 2026-12-15). `git log origin/main..origin/review/markdown-renderer-codex-v1 --oneline` is empty (stale merged branch). | Clean starting baseline with no concurrent PR conflicts; prune stale merged `review/markdown-renderer-codex-v1` only after confirming empty diff at close-out. |
| `npm audit --package-lock-only --json` exits `1` with **5 vulnerabilities (3 High, 2 Moderate)**, all `fixAvailable: true` in dev-only `vitest@4.1.10`: `vite@8.1.5` (High: `GHSA-698v-4r3x-3vcv`, `GHSA-r825-w8mm-5pxw`, `GHSA-587h-7wmj-h5pm`, `GHSA-9jrq-w75r-8gcw`, `GHSA-rq7h-c2jc-7f22`), `nanoid@3.3.16` (High: `GHSA-2v37-7h3g-55p8`), `source-map-js@1.2.1` (High: `GHSA-68fv-2mgg-jv7q`), `@vitest/mocker@4.1.10` (Moderate: `GHSA-82fw-gwwq-j7x9`, `GHSA-qxg6-89mg-rqv8`), and `vitest@4.1.10` (Moderate). | Safe in-range updates (`vitest` -> `4.1.12` via `npm audit fix`) clear all 5 advisories without breaking major bumps; lock `npm audit --audit-level=moderate` into both CI and the new weekly audit workflow. |
| `npm outdated` shows safe wanted updates for `@axe-core/playwright` (`4.12.1 -> 4.14.1`), `@playwright/test` (`1.61.1 -> 1.66.0`), `@types/node` (`24.13.3 -> 24.19.5`) and `vitest` (`4.1.10 -> 4.1.12`); `typescript` stays at `5.9.3` (major `7.0.2` excluded). | Apply safe in-range wanted updates alongside `npm audit fix` in an isolated lockfile commit for clean rollback. |
| `npm view dompurify highlight.js marked version` returns `dompurify@3.5.1` (vendored `3.1.7`, affected by `CVE-2025-15599` and `CVE-2025-26791`), `highlight.js@11.12.0` (vendored `11.10.0`, affected by `CVE-2026-133937`), and `marked@18.4.1` (vendored `14.1.4`, no known advisory). | Mandatory upgrade of `DOMPurify` to `3.5.1`, recommended upgrade of `highlight.js` to `11.12.0`, and compatibility-gated evaluation of `marked` `18.4.1` (Decision D-MR-1), all in an isolated vendor commit with refreshed licence texts. |
| Direct inspection of `index.html`, `app.js`, `styles.css`, `src/paths.js` and `scripts/dev-server.mjs` confirmed: no CSP meta tag; `DOMPurify.sanitize(dirty)` uses permissive defaults; `els.status.style.display` mutates inline style; `buildTree()` / `restoreTreeState()` use plain `{}` objects; `resolvePath()` silently clamps `..`; `pickViaInput()` has no `cancel` listener or prior-listener cleanup; `Render.render()` has no sequence guard; `renderSidebar()` clears `els.list.innerHTML` on every `open()` without preserving focus; dark `.btn--primary` is `#ffffff` on `#2f81f7` (`3.75:1`); `dev-server.mjs` checks `!filePath.startsWith(root)`. | Every finding in `R-01`, `R-03`, `R-04`, `R-05` and `R-07` is directly verified against current `main` lines and addressed by targeted, build-free edits below. |
| Direct inspection of `node_modules/@axe-core/playwright/dist/index.js` confirmed `AxeBuilder` injects axe via `page.evaluate(this.script())` rather than inline `<script>` tags. | Strict `<meta>` CSP (`script-src 'self'` without `'unsafe-inline'`) will not break `@axe-core/playwright` scans; Playwright tests will still assert zero CSP errors on both `http://127.0.0.1` and `file://`. |
| `python tools/ci/check_lifecycle.py` reports `markdown-renderer: pending` (`13/19` workflow paths checked), `git ls-files readme.md` confirms lowercase `readme.md`, and `markdown-renderer/docs/implementation-plans/` did not exist before this proposal. | Adding `docs/implementation-plans/_index.md`, `docs/templates/implementation-plan.template.md` and `## Development Workflow` in `readme.md` prepares `markdown-renderer` for lifecycle adoption (`markdown-renderer: readme.md` in root `tools/ci/lifecycle-adoption.yml` after merge). |
| `docs/design-document-folder-navigation.md` still shows `Status: Draft` (line 7) and `Approval: Pending` (lines 706-707); `docs/design-document.md` cites unimplemented `TC-SEC-01..03` and stale `Playwright ^1.53` / `jsdom`; `readme.md` cites `Updated: 2026-07-14` and `npx serve`; `docs/backlog.md` (v4) claims `0` vulnerabilities and `0` outstanding risks. | Reconcile all four documents plus `docs/accessibility-lane.md` in the same PR so zero Section D contradictions remain. |

## Proposed design

### 1. Security boundary, vendored libraries and CSP (`R-01`)
- **Current behaviour:** `index.html` defines no CSP; `vendor/purify.min.js` ships `DOMPurify 3.1.7` (`CVE-2025-15599`); `app.js` calls `window.DOMPurify.sanitize(dirty)` with default options permitting `<style>`, inline `style`, `<svg><image>`, `srcset` and media elements; `Resolve.apply()` checks only `img[src]` and permits untrusted `blob:`/`data:` URLs from raw Markdown; zero automated XSS or remote-network tests exist.
- **Proposed changes:**
  - Refresh `vendor/purify.min.js` to `3.5.1` (`https://cdn.jsdelivr.net/npm/dompurify@3.5.1/dist/purify.min.js`) and `vendor/licenses/dompurify-3.5.1-LICENSE.txt` (removing `dompurify-3.1.7-LICENSE.txt`). Subject to Decision D-MR-1, also refresh `vendor/highlight.min.js`, `vendor/highlight-github.min.css`, `vendor/highlight-github-dark.min.css` and `vendor/licenses/highlight.js-11.12.0-LICENSE.txt` to `11.12.0`, and evaluate `vendor/marked.min.js` `18.4.1` (retaining `14.1.4` if UMD/classic-script compatibility breaks). Update `vendor/vendored-libraries.md` and `THIRD_PARTY_NOTICES.md` with exact versions, URLs and SHA-256 digests.
  - Define an explicit `SANITISE_CONFIG` in `app.js` passed to `window.DOMPurify.sanitize(dirty, SANITISE_CONFIG)`:
    - `USE_PROFILES: { html: true }` (excludes SVG and MathML DOM elements such as `<svg><image href="...">`, while HTML `<img src="assets/diagram.svg">` continues to render local SVG files via same-folder `blob:` URLs).
    - `FORBID_TAGS: ["style", "audio", "video", "source", "picture", "iframe", "object", "embed", "form", "textarea", "select", "button"]` (blocks CSS injection, remote media fetches and interactive form/embed spoofing while preserving GFM disabled task-list `<input type="checkbox">` if present).
    - `FORBID_ATTR: ["style", "srcset", "poster", "formaction"]` (blocks inline style overrides and secondary image/video fetch attributes).
  - Harden `Resolve.apply()` in `app.js`: remove any `srcset` attribute unconditionally, and per Decision D-MR-2 strip any external/scheme `img[src]` from untrusted Markdown (including `http:`, `https:`, `//`, `data:` and raw `blob:`) before resolving relative paths into freshly minted same-folder `blob:` URLs via `URL.createObjectURL(blob)`. This preserves the documented sanitise -> inert `<template>` -> direct DOM property assignment order (`FR-8`, `DR-MR-05`).
  - Add a strict `<meta http-equiv="Content-Security-Policy">` tag in `index.html`:
    - `default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' blob:; font-src 'self'; connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none';` (omitting `frame-ancestors`, which is invalid in `<meta>` tags per CSP3).
    - Replace `els.status.style.display = msg ? "" : "none"` (`app.js` line 246) with `els.status.hidden = !msg` so the application makes zero inline-style mutations.
- **Residual risk:** Client-side `<meta>` CSP cannot enforce `frame-ancestors` or HTTP response headers on `file://` or static GitHub Pages; `highlight.js` still runs synchronously on the main thread (mitigated by upgrading to `11.12.0` to clear `CVE-2026-133937`).

### 2. Pure path helpers and dev-server containment (`R-03`, `R-07`)
- **Current behaviour:** `src/paths.js` uses plain `{}` dictionaries in `buildTree()` and `restoreTreeState()`, crashing on folder names like `constructor/` and preserving phantom keys like `toString`. `resolvePath()` silently clamps excessive `..` segments to root and skips backslash normalisation. `scripts/dev-server.mjs` checks `!filePath.startsWith(root)`, allowing sibling-prefix traversal (`/../markdown-renderer-sibling/...`).
- **Proposed changes:**
  - In `src/paths.js`:
    - Replace `dirNodes` in `buildTree()` with `new Map([["", root]])`, and `dirs`/`files` in `restoreTreeState()` with `new Set()`.
    - Skip empty descriptors (`if (segments.length === 0) continue;`) in `buildTree()`.
    - In `resolvePath(baseFilePath, ref)`, normalise `\` to `/` in both inputs and return `null` immediately when `part === ".."` and `stack.length === 0` (fail closed on out-of-folder escape).
    - Export `compareNames` (or keep flat-list sorting in `app.js` aligned with the same case-insensitive + codepoint comparator, removing `localeCompare` per `R-09`).
    - Update `src/paths.d.ts` docstrings and remove the unused `eslint-disable-next-line` comment (`R-09`).
  - In `scripts/dev-server.mjs`:
    - Extract and export a pure `resolveSafePath(rootDir, rawUrlPath)` helper using `decodeURIComponent` (returning `null` on malformed URI encoding or null bytes), `resolve(rootDir, '.' + pathname)` and `const rel = relative(resolvedRoot, filePath)`: reject whenever `rel === '..' || rel.startsWith('..' + sep) || isAbsolute(rel)`.
    - Guard `server.listen(...)` behind an entrypoint check (`fileURLToPath(import.meta.url) === resolve(process.argv[1] ?? '')`) and export `createDevServer(rootDir)` so Vitest can test both `resolveSafePath()` and live HTTP `403` / `200` responses on ephemeral port `0`.
    - Add `.jpg`, `.jpeg`, `.gif`, `.webp` and `.ico` to `TYPES`.

### 3. Async picker lifecycle, render race protection and link guards (`R-04`, `R-07`)
- **Current behaviour:** `FolderAccess.pickViaInput()` never resolves when a user cancels the OS picker, leaking `change` listeners that later trigger duplicate concurrent `adoptSource()` calls; `refreshFolder()` leaves its fallback prompt stuck on `#sidebar-status` after cancel; `Render.render()` has no sequence guard, so a slow render can overwrite a newer document and leak `blob:` URLs; clicking a broken internal `.md` link corrupts `state.activePath` and throws on `null.text()`; clicking a non-markdown relative link navigates away from `index.html`.
- **Proposed changes:**
  - In `FolderAccess.pickViaInput()`: track `let cancelPending = null;`. Starting a new pick aborts any prior pending pick (removing its listeners and resolving it to `null`). Attach both `change` and `cancel` listeners to `#fallback-input`, cleaning up both in a single idempotent `finish(result)` helper. Remove the misleading `accept=".md,.markdown,text/markdown"` attribute from `#fallback-input` in `index.html` (`R-09`).
  - In `refreshFolder()`: snapshot the prior status text before setting the fallback picker message and restore it (or re-run status sync) when `!next`.
  - In `Render`: maintain `let renderSeq = 0;` incremented at the start of `render()` and inside `revoke()`. After `await descriptor.readText()` (including inside `catch`), return early if `seq !== renderSeq`. After `const created = await Resolve.apply(...)`, if `seq !== renderSeq`, immediately revoke every URL in `created` and return without touching `container` or `liveUrls`. Only once `seq === renderSeq` is confirmed right before commit: revoke the prior `liveUrls`, store `liveUrls = created`, write `tpl.content` into `container` and reset `container.scrollTop = 0`.
  - In `Enumeration.build()` / `Resolve.apply()` / `UI.open()`:
    - Normalise backslashes in `webkitRelativePath` before stripping the root folder prefix (`raw.replace(/\\/g, "/")`), and replace `localeCompare` with deterministic case-insensitive + codepoint sorting.
    - Guard `makeDescriptor().readText()`: throw a clear `Error("File not found: " + relativePath)` when `readBlob()` returns `null`.
    - On internal `.md` link click: check whether `target` exists in `state.descriptors` (or `await state.index.readBlob(target)`) before mutating `state.activePath` and expanding ancestors; if missing, render an inline error notice in `#content` without corrupting sidebar state.
    - On relative non-markdown links (neither `#`, `isExternal`, nor `isMarkdownPath`): call `e.preventDefault()` and display a clear inline notice in `#content` (or non-destructive status notice) so clicking a relative link like `LICENSE` or `openapi.yaml` never destroys the active folder session.

### 4. Keyboard focus preservation, ARIA semantics and WCAG AA contrast (`R-05`)
- **Current behaviour:** `UI.open()` calls `renderSidebar()`, which executes `els.list.innerHTML = ""` and drops keyboard focus to `document.body`; active rows omit `aria-current="page"`; `#sidebar-status` lacks `role="status"` / `aria-live="polite"`; `#theme-toggle` lacks `aria-pressed`; `.content { outline: none; }` suppresses the focus indicator on `#content`; dark `.btn--primary` (`3.75:1`), dark `.hljs-section` (`3.73:1`), light `.hljs-built_in`/`.hljs-symbol` (`3.28:1`) and light `.hljs-name`/`.hljs-quote`/`.hljs-selector-tag` (`4.35:1`) fail WCAG 2.1 AA (`4.5:1`).
- **Proposed changes:**
  - Add `btn.dataset.path = descriptor.relativePath` and `aria-current="page"` (when active) in `fileItem()`.
  - Add a lightweight `syncActiveState()` helper used by `UI.open()`: when the sidebar DOM already represents the current descriptors and filter term, toggle `.is-active` and `aria-current="page"` in-place and open any newly needed ancestor `<details data-path="...">` elements without clearing `els.list.innerHTML`. When `renderSidebar()` must rebuild (folder load, filter change, refresh) while `els.list.contains(document.activeElement)`, capture the active element's `data-path` (or summary folder path) and restore focus to the matching recreated control if still present.
  - Update `index.html`: add `role="status" aria-live="polite"` to `#sidebar-status`, and `aria-pressed="false"` to `#theme-toggle` (kept in sync by `toggleTheme()` in `app.js`).
  - Update `styles.css` (keeping `vendor/highlight-github*.min.css` pristine):
    - Replace `.content { outline: none; }` with `.content:focus-visible { outline: 2px solid var(--accent); outline-offset: -2px; }`, and add `.tree-dir > summary:focus-visible { outline: 2px solid var(--accent); outline-offset: -2px; }`.
    - Introduce `--btn-primary-bg` (`#0969da` in light, `5.19:1`; `#1f6feb` in dark, `4.92:1` with `#ffffff`) for `.btn--primary` so dark-theme links keep `--accent: #2f81f7` (`5.05:1` on `#0d1117`) while dark `.btn--primary` passes `>= 4.5:1`.
    - Extend light-theme `highlight.js` overrides: `[data-theme="light"] .hljs-built_in, [data-theme="light"] .hljs-symbol { color: #953800; }` (`~7.4:1`) and `[data-theme="light"] .hljs-name, [data-theme="light"] .hljs-quote, [data-theme="light"] .hljs-selector-tag, [data-theme="light"] .hljs-selector-pseudo { color: #116329; }` (`~7.1:1`).
    - Add dark-theme `highlight.js` override: `[data-theme="dark"] .hljs-section { color: #58a6ff; }` (`~6.9:1` on `#161b22`).
  - Subject to Decision D-MR-3, update `docs/accessibility-lane.md` first, then extend `e2e/accessibility.spec.ts` with **S5** (dark theme, document rendered) and **S6** (multi-language code blocks in light and dark themes), keeping zero waivers and updating `readme.md` to match.

### 5. Dev-dependency remediation, CI/Pages hardening and weekly audit (`R-02`, `R-08`, `XPS-01` D6)
- **Current behaviour:** `package-lock.json` fails `npm audit` with 5 dev-only advisories; `ci.yml` has no `npm audit`, no `timeout-minutes` and mutable action tags (`@v5`, `@v6`); `pages.yml` deploys on every push to `main` without waiting for `verify`, omits `LICENSE` and `THIRD_PARTY_NOTICES.md`, and copies `src/paths.d.ts` into `_site/`; no weekly scheduled audit workflow exists.
- **Proposed changes:**
  - Run `npm audit fix` and update safe wanted devDependencies (`@axe-core/playwright@^4.14.1`, `@playwright/test@^1.66.0`, `@types/node@^24.19.5`, `vitest@^4.1.12`) so `npm audit --audit-level=moderate` exits `0`.
  - Harden `.github/workflows/ci.yml`:
    - Keep exact job check name `verify (Node 24)` (`timeout-minutes: 15`, `cancel-in-progress: ${{ github.ref != 'refs/heads/main' }}`).
    - Pin all GitHub Actions to full 40-character commit SHAs with version comments (`actions/checkout`, `actions/setup-node`, `actions/upload-artifact`, `actions/upload-pages-artifact`, `actions/deploy-pages`), with `persist-credentials: false` on checkout.
    - Add an `Audit dependencies` step running `npm audit --audit-level=moderate` after `npm ci`.
    - Per Decision D-MR-4, add `build-pages` (`needs: verify`, `timeout-minutes: 10`) and `deploy-pages` (`needs: build-pages`, `main`-only or `workflow_dispatch`, `timeout-minutes: 10`, least-privilege `pages: write` / `id-token: write`) directly in `ci.yml` and retire `.github/workflows/pages.yml` (so Pages can never deploy on red CI, while PRs validate `_site/` staging without deploying). Stage `index.html`, `styles.css`, `app.js`, `LICENSE`, `THIRD_PARTY_NOTICES.md`, `src/paths.js` (excluding `src/paths.d.ts`), `vendor/` runtime assets + `vendor/licenses/` (excluding `vendor/vendored-libraries.md`), and `sample-docs/`.
  - Add `.github/workflows/dependency-audit.yml` (`XPS-01` D6):
    - Schedule `cron: '0 6 * * 1'` (Mondays 06:00 UTC), `workflow_dispatch`, and `pull_request` on paths `.github/workflows/dependency-audit.yml`, `package.json`, `package-lock.json`, `vendor/vendored-libraries.md`.
    - Permissions `contents: read` only, `timeout-minutes: 15`, `cancel-in-progress: false`, SHA-pinned actions.
    - Runs `npm ci`, blocking `npm audit --audit-level=moderate`, captures JSON audit evidence uploaded via `actions/upload-artifact` (`if: always()`, `retention-days: 7`), and runs a non-blocking vendored-library freshness check comparing `vendor/vendored-libraries.md` versions against `npm view` (emitting a warning summary if a vendored library lags upstream).

### 6. Alternatives considered and key trade-offs
- **Option A (Recommended): One consolidated Tranche 1 maintenance plan + PR (`MR-MAINT-01`) with cleanly separated logical commits** (plan approval commit -> vendor refresh -> runtime/security/defect fixes -> dev-dependency lockfile + CI/audit workflows -> tests -> documentation/backlog reconciliation).
  - *Trade-off:* Slightly broader single PR (~18 files), mitigated by strict commit separation so vendor or lockfile changes can be inspected or reverted independently, while honouring `XPS-01` D1 and avoiding 6 sequential Pages deploys.
- **Option B: Split into 4-6 micro-PRs (one per finding).**
  - *Trade-off:* High owner merge-authorisation overhead and repeated `docs/backlog.md` / CI / Pages churn; rejected under `XPS-01` D1.
- **Option C: Document `R-01`/`R-03`/`R-04`/`R-05` as known limitations without runtime fixes.**
  - *Trade-off:* Leaves a known-vulnerable `DOMPurify 3.1.7` (`CVE-2025-15599`), remote-fetch bypasses, `constructor/` crash and dark-theme contrast failures live on the public GitHub Pages showcase; rejected.

### 7. Risks and mitigations
- **Risk 1 - Strict CSP breaks `file://` operation in Chromium:** `file://` has opaque origin semantics. *Mitigation:* Add an automated Playwright `file://` smoke test in `e2e/security.spec.ts` asserting `sample-docs/` loads and `assets/diagram.svg` renders as `blob:` with zero CSP violations or uncaught page errors; verify manually in a local browser before merge.
- **Risk 2 - `marked` 18.4.1 classic-script API change breaks `window.marked.setOptions`:** Four major versions span `14.1.4 -> 18.4.1`. *Mitigation:* Gate `marked` upgrade behind Decision D-MR-1 compatibility verification (`npm run verify` green); if incompatible as a classic script, hold `marked` at `14.1.4` and record the reason in `Outcome`.
- **Risk 3 - Concurrent PR #19 merge conflict:** PR #19 edits `.review/CODE_REVIEW_Antigravity_Gemini_4_v1_20261213T1505Z/01_EXECUTIVE_SUMMARY.md`. *Mitigation:* `MR-MAINT-01` does not touch `.review/`; fetch latest `origin/main` before branching and before final push.
- **Risk 4 - Enabling `checkJs` surfaces unrelated noise in `app.js`:** `app.js` uses browser globals (`window.marked`, `window.DOMPurify`, `window.hljs`). *Mitigation:* Scope `checkJs` cleanly via `tsconfig.checkjs.json` (or `src/paths.js` + `scripts/dev-server.mjs` first, with a minimal ambient global `.d.ts` if including `app.js`) keeping `noEmit: true` and zero build output.

## Steps

Order follows specification/design-note first, then isolated commits on branch `maint/mr-maint-01-security-hardening-and-defects` cut from fresh `origin/main` (only after explicit owner approval of this plan):

1. **Record approval and commit planning records first (gate prerequisite):**
   - Update `docs/implementation-plans/2026-12-14_mr-maint-01-security-hardening-and-defects.md` (`status: approved`, quoted UTC `approved` date, `approved-by`, `merge-authority`, verbatim owner decision under `## Owner authorisation`, recorded answers in `## Decisions put to the owner`) and update `docs/implementation-plans/_index.md`.
   - Copy portfolio `templates/implementation-plan.template.md` into `docs/templates/implementation-plan.template.md`.
   - Commit these planning records as the first commit on the working branch before any code or dependency edits.
2. **Update design specifications before code changes (specification-first):**
   - Update `docs/accessibility-lane.md` to specify the expanded states `S5` (dark theme, rendered document) and `S6` (multi-language code blocks, light and dark) and document the new contrast resolutions (per Decision D-MR-3).
   - Update `docs/design-document.md` (FR-8 Security Constraint reflecting explicit `SANITISE_CONFIG`, external `src`/`srcset` stripping and `<meta>` CSP; Requirements Traceability Matrix mapped to real spec files; resolve stale v0.4 Playwright version, Q4 `jsdom`, Appendix C and Approval rows) and `docs/design-document-folder-navigation.md` (`Status: Draft -> Implemented`, `v0.3 -> v0.4`, cross-references updated).
3. **Refresh vendored runtime libraries and legal notices (`R-01`, isolated commit):**
   - Download pinned `DOMPurify 3.5.1` -> `vendor/purify.min.js` and its upstream dual licence -> `vendor/licenses/dompurify-3.5.1-LICENSE.txt` (remove `vendor/licenses/dompurify-3.1.7-LICENSE.txt`).
   - Per Decision D-MR-1, download pinned `highlight.js 11.12.0` (`highlight.min.js`, `highlight-github.min.css`, `highlight-github-dark.min.css`) and `vendor/licenses/highlight.js-11.12.0-LICENSE.txt` (remove `11.10.0` licence); test `marked 18.4.1` classic-script compatibility and either update `vendor/marked.min.js` + licence or hold at `14.1.4` with recorded rationale.
   - Update `vendor/vendored-libraries.md` (including SHA-256 hashes) and `THIRD_PARTY_NOTICES.md`.
4. **Implement runtime security, path, lifecycle, focus and contrast fixes (`R-01`, `R-03`, `R-04`, `R-05`, `R-07`, `R-09`):**
   - `index.html`: add strict `<meta http-equiv="Content-Security-Policy">`; add `role="status" aria-live="polite"` to `#sidebar-status`; add `aria-pressed="false"` to `#theme-toggle`; remove misleading `accept` attribute from `#fallback-input`.
   - `styles.css`: add `--btn-primary-bg` (`#0969da` light / `#1f6feb` dark); replace `.content { outline: none; }` with `.content:focus-visible` and add `.tree-dir > summary:focus-visible`; extend light and dark `highlight.js` contrast overrides (`.hljs-built_in`, `.hljs-symbol`, `.hljs-name`, `.hljs-quote`, `.hljs-selector-tag`, `.hljs-selector-pseudo`, dark `.hljs-section`).
   - `src/paths.js` and `src/paths.d.ts`: switch `buildTree()` / `restoreTreeState()` lookup maps to `Map`/`Set`; guard empty-segment descriptors; normalise backslashes and return `null` on out-of-root `..` escape in `resolvePath()`; add deterministic `comparePaths` / align flat-list sorting; clean up `src/paths.d.ts` comments.
   - `app.js`: add `SANITISE_CONFIG` to `DOMPurify.sanitize()`; strip `srcset` and external/scheme `src` in `Resolve.apply()` (per Decision D-MR-2); guard broken internal `.md` links and relative non-markdown links; fix `FolderAccess.pickViaInput()` `cancel` + prior-listener cleanup; restore status on cancelled `refreshFolder()`; add `renderSeq` race protection and stale `blob:` revocation in `Render`; switch `setStatus()` to `els.status.hidden`; preserve focus and `aria-current="page"` in `UI.open()` / `renderSidebar()`; update `aria-pressed` in `toggleTheme()`; align `Enumeration.build()` backslash normalisation and comparator.
   - `scripts/dev-server.mjs`: export `resolveSafePath()` and `createDevServer()` using `path.relative()` containment plus null-byte/URI-decoding guards and image MIME types; gate `server.listen()` behind entrypoint check.
5. **Remediate dev dependencies and harden CI / Pages / weekly audit (`R-02`, `R-08`, `XPS-01` D6, isolated commit):**
   - Run `npm audit fix` and update safe wanted devDependencies in `package.json` / `package-lock.json` (`@axe-core/playwright@^4.14.1`, `@playwright/test@^1.66.0`, `@types/node@^24.19.5`, `vitest@^4.1.12`); verify `npm audit --audit-level=moderate` exits `0`.
   - Add `tsconfig.checkjs.json` (or extend `npm run typecheck` to run `tsc -p tsconfig.spec.json && tsc -p tsconfig.checkjs.json`) covering `src/paths.js` and `scripts/dev-server.mjs` (`noEmit: true`).
   - Update `.github/workflows/ci.yml`: keep `verify (Node 24)` name, add `timeout-minutes: 15`, `npm audit --audit-level=moderate`, SHA-pinned Actions (`actions/checkout`, `actions/setup-node`, `actions/upload-artifact`, `actions/upload-pages-artifact`, `actions/deploy-pages`), `cancel-in-progress: ${{ github.ref != 'refs/heads/main' }}`, and gated `build-pages` / `deploy-pages` jobs staging `LICENSE`, `THIRD_PARTY_NOTICES.md` and `src/paths.js` (excluding `src/paths.d.ts`), retiring `.github/workflows/pages.yml` per Decision D-MR-4.
   - Create `.github/workflows/dependency-audit.yml` (Monday 06:00 UTC schedule, `workflow_dispatch`, scoped `pull_request`, `contents: read`, SHA-pinned Actions, blocking `npm audit --audit-level=moderate`, artifact upload, and vendored-library currency warning summary).
6. **Add automated security, unit, defect-regression, edge-case and accessibility tests (`R-01`, `R-03`..`R-07`):**
   - `spec/paths.spec.ts`: add tests for `constructor/notes.md`, `prototype/design.md`, `__proto__/a.md`, `toString`, empty descriptors, out-of-root `../../../index.md` returning `null`, and backslash normalisation.
   - `spec/dev-server.spec.ts`: add unit + ephemeral-port HTTP tests proving `/index.html` returns `200` and `/../markdown-renderer-sibling/secret.txt` plus encoded `/%2e%2e/markdown-renderer-sibling/secret.txt` return `403 Forbidden`.
   - `e2e/security.spec.ts`: implement `TC-SEC-01` (XSS scripts, event handlers, `javascript:` URLs, `<svg onload>`), `TC-SEC-02` (CSS `<style>` and inline `style=""` stripping), `TC-SEC-03` (zero outbound non-localhost requests via `page.on('request')` for external `img`, `srcset`, `video poster`, `audio`, `<svg><image>`, CSS `@import`, raw `data:`), and a `file://` CSP + `blob:` SVG smoke test.
   - `e2e/renderer.spec.ts`: assert post-`Enter` focus retention and `aria-current="page"`; add fallback picker cancel test; add delayed-read stale render race + `blob:` revocation test; add edge-case tests (missing image alt fallback, broken internal `.md` link, non-markdown relative link non-navigation, empty/no-markdown folder, zero-match filter, dark-theme toggle + `aria-pressed`, scroll-to-top reset).
   - `e2e/accessibility.spec.ts`: add `S5` (dark theme rendered document) and `S6` (multi-language code blocks in light and dark themes) per Decision D-MR-3.
7. **Reconcile documentation, lifecycle workflow section, backlog and logs (`R-06`, `R-08`, `R-09`):**
   - Update `readme.md`: add `## Development Workflow` referencing `docs/backlog.md`, `docs/implementation-plans/_index.md`, `docs/templates/implementation-plan.template.md`, local `npm run verify` / `npm audit --audit-level=moderate` commands, `docs/implementation-logs/` and owner merge authority; refresh `Updated:` date; expand Documentation table; replace `npx serve` with `npm run dev`; sync Accessibility and Security text.
   - Update `docs/backlog.md` (v4 -> v5) recording the `Antigravity_Gemini_4_v1` findings (`R-01..R-09`), `MR-MAINT-01` delivery evidence, verified `npm audit` and test counts.
   - Write immutable implementation log (`docs/implementation-logs/2026-12-XX_mr-maint-01-security-hardening-and-defects.md`) and durable walkthrough (`docs/walkthroughs/2026-12-XX_mr-maint-01-security-hardening-and-defects.md`).
8. **Run full verification gate, open PR and stop for owner merge authority:**
   - Run `npm audit --audit-level=moderate`, `npm run verify`, and verify `_site/` staging locally.
   - Push branch, open PR against `main`, watch both `verify (Node 24)` and `dependency-audit` checks to green completion, and present evidence to the owner for merge authority.

## Verification

### Positive verification checks
- `npm audit --audit-level=moderate` exits `0` (`0` vulnerabilities reported across info/low/moderate/high/critical).
- `npm run typecheck` exits `0` (`tsc -p tsconfig.spec.json` and `tsc -p tsconfig.checkjs.json` clean).
- `npm test` exits `0` (all existing 23 `src/paths.js` tests plus new prototype-collision, escape-clamp and `dev-server.mjs` containment tests).
- `npm run test:e2e` exits `0` (all existing 12 functional + 4 axe tests plus new security, `file://` CSP, picker-cancel, render-race, focus-preservation, edge-case and dark/multi-language axe tests, with `0` waivers and `0` console/CSP errors).
- `npm run verify` exits `0` as the single canonical gate.
- GitHub Actions on the PR: `verify (Node 24)`, `build-pages` dry-run staging check and `dependency-audit` all reach `success`.
- Post-merge on `main`: verify live `https://gbrooks1970.github.io/markdown-renderer/` serves the updated `index.html` (with `<meta http-equiv="Content-Security-Policy">`), `vendor/purify.min.js` (`3.5.1`), `LICENSE` and `THIRD_PARTY_NOTICES.md`, and does not serve `src/paths.d.ts`.

### Mandatory failing negative controls (must fail or reject)
- **XSS and CSS injection (`TC-SEC-01`, `TC-SEC-02`):** Rendering Markdown containing `<script>window.__xss=1</script>`, `<img src=x onerror="window.__xss=2">`, `[click](javascript:window.__xss=3)`, `<svg onload="window.__xss=4"></svg>` and `<style>body{display:none}</style>` must execute zero scripts (`window.__xss === undefined`), strip all `<style>` / `style` attributes, and keep `.topbar` and `#file-list` visible.
- **Outbound network isolation (`TC-SEC-03`):** Rendering Markdown containing `<img src="https://evil.example/a.png">`, `<img srcset="https://evil.example/b.png 1x">`, `<video poster="https://evil.example/c.png">`, `<audio src="https://evil.example/d.mp3">`, `<svg><image href="https://evil.example/e.svg"></svg>`, `<style>@import url(https://evil.example/f.css);</style>` and `<img src="data:image/svg+xml,<svg/>">` must trigger **zero** non-localhost HTTP requests on Playwright `page.on('request')` and leave zero external `src`/`srcset` attributes in `#content`.
- **Dev-server sibling-prefix traversal (`R-07`):** Requesting `/../markdown-renderer-sibling/secret.txt` and `/%2e%2e/markdown-renderer-sibling/secret.txt` from `scripts/dev-server.mjs` must return HTTP `403 Forbidden` (never `200` or `404` from reading outside `root`).
- **Path traversal and prototype keys (`R-03`, `R-07`):** `resolvePath('docs/page.md', '../../../index.md')` must return `null` (must not clamp to `'index.md'`); `restoreTreeState(tree, new Set(['toString', 'constructor']), 'constructor')` must return `{ expanded: [], activePath: null }`; `buildTree([{ relativePath: 'constructor/notes.md' }])` must not throw.
- **Stale async render race (`R-04`):** Starting a slow render for document A followed immediately by document B must reject/discard A's late completion, revoke A's created `blob:` URLs, and keep document B displayed.
- **Dark-theme and syntax contrast (`R-05`):** Running axe-core `wcag2a`/`wcag2aa`/`wcag21a`/`wcag21aa` on dark-theme `#choose-folder` (`.btn--primary`) and multi-language code blocks must report `0` violations; temporarily reverting `--btn-primary-bg` to `#2f81f7` in a probe check must make `S5` fail `color-contrast`.
- **CI audit gate (`R-02`):** Running `npm audit --audit-level=moderate` against the pre-fix `package-lock.json` (`14e863e`) fails with exit `1` (already proven live above); post-fix must exit `0`.

## Delivery

- **Target repository (`markdown-renderer`):**
  - Branch: `maint/mr-maint-01-security-hardening-and-defects` off fresh `origin/main` (after confirming PR #19 status).
  - Pull request: **1 consolidated maintenance PR** with cleanly separated commits (approval record -> design docs -> vendored libs -> runtime fixes -> lockfile + workflows -> tests -> README/backlog/log).
  - Merge authority: **Owner (`Gary Brooks`) authorises the merge explicitly** after inspecting green CI (`verify (Node 24)` and `dependency-audit`). No autonomous merging.
  - Post-merge housekeeping (owner-confirmed): verify live GitHub Pages content and prune stale merged branch `review/markdown-renderer-codex-v1`.
- **Portfolio root repository (`test-automation-portfolio`, separate root PR, never mixed with `markdown-renderer` commits):**
  - Per `XPS-01` D2: write fresh paired handover `session-notes/markdown-renderer_session-notes_v6_<YYYYMMDDTHHMMZ>.{md,html}` and regenerate `session-notes/manifest.json` via `python portfolio-prompts/tools/build-handover-manifest.py` (with `--check`).
  - Add `markdown-renderer: readme.md` to `tools/ci/lifecycle-adoption.yml` and run `python tools/ci/check_lifecycle.py` (advancing workflow adoption from `13/19` to `14/19`).
  - Update `portfolio-prompts/registry.yml` notes for `markdown-renderer` during Tranche 4 closure (separate `portfolio-prompts` PR if metadata changes).

## Rollback

- Because `MR-MAINT-01` lands on `main` via a single PR with isolated commits for vendored libraries, npm lockfile updates, runtime code and workflows:
  - **Full rollback:** Open a revert PR using `git revert -m 1 <merge-sha>` on `main`, re-run `npm run verify`, obtain owner merge authority, and verify GitHub Pages redeploys the previous build.
  - **Selective rollback:** If a vendored library refresh (`marked` or `highlight.js`) or workflow change introduces an unexpected regression in Pages, revert only that isolated commit on a new fix PR while retaining `DOMPurify 3.5.1`, CSP, `src/paths.js` and `app.js` defect fixes.
  - **Recovery verification:** Confirm `npm run verify` passes and live `https://gbrooks1970.github.io/markdown-renderer/` loads cleanly with zero browser console errors.

## Decisions put to the owner

`XPS-01 v1` (approved 2026-12-14 by Gary Brooks) already settled **D1** (one consolidated maintenance child plan + PR per target repo, saved and approved before coding, owner merges all PRs), **D2** (selective paired handover refresh after delivery) and **D6** (uniform weekly scheduled dependency-audit workflow modelled on Sudoku). The four local design choices below require owner confirmation alongside approval of `MR-MAINT-01 v1`:

  - **D-MR-1 (Vendored library refresh scope):** Upgrade mandatory `DOMPurify` (`3.1.7 -> 3.5.1`) and `highlight.js` (`11.10.0 -> 11.12.0`), plus upgrade `marked` (`14.1.4 -> 18.4.1`) only if its classic-script UMD bundle passes `npm run verify` without API breakage (Recommended), vs `DOMPurify` only, vs forcing all three with code adaptation.
  - **D-MR-2 (Untrusted Markdown `data:` image policy):** Strip all external/scheme `img[src]` values from untrusted Markdown (including raw `data:` and attacker-supplied `blob:`) before `Resolve.apply()` injects same-folder `blob:` URLs, keeping CSP strictly `img-src 'self' blob:;` to match `readme.md` (Recommended), vs permitting inline `data:image/*` under `img-src 'self' blob: data:;` and amending `readme.md` / `FR-8`.
  - **D-MR-3 (Accessibility lane expansion):** Fix dark `.btn--primary` and failing light/dark `highlight.js` tokens in `styles.css` AND expand `docs/accessibility-lane.md`, `e2e/accessibility.spec.ts` and `readme.md` with dark-theme (`S5`) and multi-language syntax (`S6`) axe scans at zero waivers (Recommended), vs fixing CSS only and keeping the lane scoped to light-theme `S1-S4`.
  - **D-MR-4 (GitHub Pages CI gating):** Consolidate `build-pages` (`needs: verify`) and `deploy-pages` (`main`/manual only) into `.github/workflows/ci.yml` matching `mobile-forex-automation` and retire `.github/workflows/pages.yml` (Recommended), vs keeping `pages.yml` separate behind a `workflow_run` trigger on `CI`.

| Decision | Options | Recommended | Owner's answer |
|---|---|---|---|
| **D-MR-1** - Vendored library refresh scope (`R-01`) | (a) Upgrade `DOMPurify 3.5.1` + `highlight.js 11.12.0`, and upgrade `marked 18.4.1` only if drop-in classic-script compatible; (b) `DOMPurify 3.5.1` only; (c) Force all three upgrades adapting `app.js` as needed. | **(a)** Closes both known vendored CVEs with zero breaking-API risk while opportunistically taking `marked 18.4.1`. | (a) Approved, 2026-12-16 |
| **D-MR-2** - Untrusted Markdown `data:` image URLs (`R-01`) | (a) Strip all external/scheme `img[src]` (including raw `data:` / `blob:`) from untrusted Markdown and set CSP `img-src 'self' blob:;`; (b) Allow `data:image/*` under `img-src 'self' blob: data:;` and amend `readme.md` / `FR-8`. | **(a)** Strictest offline boundary and exact match to `readme.md` and `FR-8`. | (a) Approved, 2026-12-16 |
| **D-MR-3** - Dark-theme and multi-language accessibility lane (`R-05`) | (a) Fix CSS contrast AND expand `docs/accessibility-lane.md` + `e2e/accessibility.spec.ts` + `readme.md` with `S5` (dark theme) and `S6` (multi-language code blocks); (b) Fix CSS only, keep `S1-S4` light-theme scope. | **(a)** Prevents silent regressions in dark theme and syntax tokens while honouring design-note-first discipline. | (a) Approved, 2026-12-16 |
| **D-MR-4** - GitHub Pages CI gating (`R-08`) | (a) Fold `build-pages` (`needs: verify`) and `deploy-pages` into `ci.yml` (matching `mobile-forex-automation`) and retire `pages.yml`; (b) Keep `pages.yml` separate triggered by `workflow_run` on `CI`. | **(a)** Validates `_site/` staging on every PR, guarantees Pages never deploys on red CI, and preserves `verify (Node 24)`. | (a) Approved, 2026-12-16 |

## Owner authorisation

> Approve REVIEWS-INDEX-RULE v1 and all 7 Tranche 1 child plans

  - **Owner:** Gary Brooks
  - **Date:** 2026-12-16
  - **Approved version and scope:** `MR-MAINT-01` plan `v1` in full, adopting recommended option `(a)` for `D-MR-1`, `D-MR-2`, `D-MR-3` and `D-MR-4` under portfolio umbrella plan `XPS-01 v1`.
  - **Merge authority:** Owner (`Gary Brooks`) authorises each merge explicitly after inspecting green PR checks. No autonomous merging.

## Outcome

*Pre-merge implementation status (2026-12-16, branch `maint/mr-maint-01-security-hardening-and-defects`, awaiting owner merge authority):*

  - **Delivered scope:** All steps 1-7 of `MR-MAINT-01 v1` implemented cleanly in isolated commits on `maint/mr-maint-01-security-hardening-and-defects` branched from `main` (`2adc1b6`):
    - `9ab3502` - Approval record (`status: approved`), `_index.md` update, and copied `docs/templates/implementation-plan.template.md`.
    - `0be65d7` - Specification-first updates to `docs/accessibility-lane.md`, `docs/design-document.md` (v0.5), and `docs/design-document-folder-navigation.md` (v0.4), transitioning plan to `in-progress`.
    - `85ca35f` - Vendored runtime refresh: `DOMPurify 3.5.1`, `highlight.js 11.12.0`, and `marked 18.4.1` (`https://cdn.jsdelivr.net/npm/marked@18.4.1/lib/marked.umd.js`), refreshed upstream licences (`dompurify-3.5.1-LICENSE.txt` containing both upstream Apache-2.0 `LICENSE` and `LICENSE-MPL`, `highlight.js-11.12.0-LICENSE.txt`, `marked-18.4.1-LICENSE.md`), SHA-256 digests in `vendor/vendored-libraries.md`, and updated `THIRD_PARTY_NOTICES.md`.
    - `7d2403c` - Runtime security, path, lifecycle, focus, ARIA, contrast and dev-server fixes (`index.html`, `styles.css`, `src/paths.js`, `src/paths.d.ts`, `app.js`, `scripts/dev-server.mjs`).
    - `fa254a0` - Dev-dependency audit remediation (`vitest@4.1.12`, `@playwright/test@1.66.0`, `@axe-core/playwright@4.14.1`, `@types/node@24.19.5`; `npm audit --audit-level=moderate` = 0 vulns), `tsconfig.checkjs.json`, hardened `.github/workflows/ci.yml` (SHA-pinned Node 24 Actions, gated `build-pages` + `main`-only `deploy-pages`), retired `.github/workflows/pages.yml`, and weekly `.github/workflows/dependency-audit.yml`.
    - `9e6e5d7` - Expanded automated test suite (`spec/paths.spec.ts`, `spec/dev-server.spec.ts`, `e2e/security.spec.ts`, `e2e/renderer.spec.ts`, `e2e/accessibility.spec.ts`).
  - **Decision `D-MR-1` (`marked 18.4.1`) compatibility outcome:** `marked@18.4.1` removed the root `/marked.min.js` path in favour of the official upstream pre-minified UMD bundle at `lib/marked.umd.js` (59,748 bytes). Loaded as a classic `<script src="vendor/marked.min.js">`, it exposes `window.marked.parse` and `window.marked.setOptions` drop-in with zero `app.js` changes and passes the entire Vitest + Playwright suite (including `file://` CSP). Therefore `marked` was upgraded to `18.4.1` per `D-MR-1 (a)`.
  - **Verification evidence (local):**
    - `npm audit --audit-level=moderate`: exit `0`, `0` vulnerabilities (down from 5: 3 high, 2 moderate on pre-fix lockfile).
    - `npm run typecheck`: exit `0` (`tsc -p tsconfig.spec.json && tsc -p tsconfig.checkjs.json`).
    - `npm test`: `36 passed (36)` across 2 files (`spec/paths.spec.ts`: 30, `spec/dev-server.spec.ts`: 6).
    - `npm run test:e2e`: `26 passed (26)` across 3 files (`e2e/renderer.spec.ts`: 16, `e2e/security.spec.ts`: 4, `e2e/accessibility.spec.ts`: 6 covering `S1-S6` with 0 waivers and 0 CSP/page errors).
    - Mandatory negative controls all verified empirically, including the temporary `--btn-primary-bg: #2f81f7` probe making `S5` fail axe `color-contrast` at `3.74:1` (exit `1`) before restoring `#1f6feb` (`4.63:1`).
  - **Implementation log & walkthrough:** [`docs/implementation-logs/2026-12-16_mr-maint-01-security-hardening-and-defects.md`](../implementation-logs/2026-12-16_mr-maint-01-security-hardening-and-defects.md) and [`docs/walkthroughs/2026-12-16_mr-maint-01-security-hardening-and-defects.md`](../walkthroughs/2026-12-16_mr-maint-01-security-hardening-and-defects.md).
  - **Post-merge verification (2026-12-21):**
    - Owner merged [PR #20](https://github.com/GBrooks1970/markdown-renderer/pull/20) to `main` at `2944833f0394c225873beefa413bd736abefd273` (`2944833`).
    - Exact-merge `main` CI and Pages run [`50840688683`](https://github.com/GBrooks1970/markdown-renderer/actions/runs/50840688683) passed (`success`).
    - Live GitHub Pages verified on `https://gbrooks1970.github.io/markdown-renderer/`: `/` returned HTTP `200` with hardened `<meta http-equiv="Content-Security-Policy">`, `/LICENSE` returned HTTP `200`, `/THIRD_PARTY_NOTICES.md` returned HTTP `200`, and `/src/paths.d.ts` returned HTTP `404` (not published).
    - Stale merged remote branch `review/markdown-renderer-codex-v1` was pruned; `0` open PRs remain.
    - Portfolio root close-out pairs handover `v6` and adopts `markdown-renderer: readme.md` in `tools/ci/lifecycle-adoption.yml`.
