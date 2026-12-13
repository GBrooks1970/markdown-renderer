# Risks and Issues

[<- Back to Index](00_CODE_REVIEW_Antigravity_Gemini_4_v1_20261213T1505Z.md) | [Next: Project Review ->](03_PROJECT_REVIEWS/PROJECT_001_markdown-renderer.md)

**Reviewer:** AI assistant (Antigravity Gemini 4)
**Date:** 2026-12-13T15:05Z

Risks are ordered strictly from highest to lowest priority. Every finding is grounded in direct inspection of `main` (`fb4e419`) and empirical command execution on 2026-12-13.

---

## R-01 (HIGH) - Incomplete Remote-Resource Isolation, CSS Injection via Default DOMPurify Config, Stale Vendored DOMPurify 3.1.7, and Zero XSS Tests

### Risk Description / Explanation

The project's primary security guarantees are mandatory XSS sanitisation (`DR-MR-03`, `NFR-4`) and strict offline/no-remote-fetch isolation (`DR-MR-05`, `FR-8`: "only same-folder `blob:` resources are ever injected", "without ever fetching remote resources"). Four compounding gaps undermine this security boundary:

1. **Stale vendored sanitiser outside `npm audit` visibility:** [purify.min.js](vendor/purify.min.js) (lines 1-2) ships DOMPurify `3.1.7` (current npm latest is `3.5.1`). Version `3.1.7` falls within the affected range of **CVE-2025-15599** (`3.1.3`..`3.2.6`, missing rawtext tag validation such as `</textarea>` in `SAFE_FOR_XML` attribute checks). Direct inspection of [purify.min.js](vendor/purify.min.js) (line 2) confirms `SAFE_FOR_XML` is enabled by default (`Me=!1!==e.SAFE_FOR_XML`) and checks only `/((--!?|])>)|<\/(style|title)/i`. (Note: `CVE-2025-26791`, `< 3.2.4`, also affects `3.1.7` when `SAFE_FOR_TEMPLATES` is enabled, though default config leaves `SAFE_FOR_TEMPLATES` false.) Separately, [highlight.min.js](vendor/highlight.min.js) (line 2) is pinned to `11.10.0` (latest `11.12.0`), affected by grammar ReDoS advisory **CVE-2026-133937**. Because `vendor/` lives outside `package.json`, `npm audit` never inspects any shipped runtime dependency.
2. **Permissive DOMPurify defaults allow remote fetches and global CSS injection:** [app.js](app.js) (line 201) invokes `window.DOMPurify.sanitize(dirty)` with default options. Inspection of [purify.min.js](vendor/purify.min.js) (line 2) confirms DOMPurify's default allow-lists permit `<style>`, `style=""` attributes, `srcset`, `poster`, `<audio>`, `<video>`, `<source>`, `<picture>`, and `<svg><image>`. Meanwhile, `Resolve.apply()` ([app.js](app.js) lines 145-161) inspects only `img.getAttribute("src")` and explicitly allows `blob:` and `data:` `src` values originating in the untrusted markdown (line 148). Any local markdown file containing `<img srcset="https://...">`, `<video poster="https://...">`, `<audio src="https://...">`, `<svg><image href="https://...">`, or `<style>@import url(https://...); body { display: none; }</style>` bypasses `Resolve.apply()` entirely, triggering outbound network requests or injecting global CSS that defaces or hides the viewer UI.
3. **No Content-Security-Policy (CSP):** [index.html](index.html) (lines 1-12) defines no `<meta http-equiv="Content-Security-Policy">` tag to enforce the no-network / no-inline-script contract at the browser level.
4. **Zero automated XSS or remote-resource blocking tests:** Despite [design-document.md](docs/design-document.md) (line 225) listing `NFR-4 | Render Module (sanitise) | TC-SEC-01..03 | Shipped`, neither [paths.spec.ts](spec/paths.spec.ts) nor [renderer.spec.ts](e2e/renderer.spec.ts) tests script stripping, event-handler stripping, `javascript:` link neutralisation, CSS injection blocking, or remote image/media request blocking.

### Evidence Outline

- [purify.min.js](vendor/purify.min.js) (lines 1-2): `DOMPurify 3.1.7`, default `L` includes `"audio"`, `"img"`, `"picture"`, `"source"`, `"style"`, `"video"`, default `I` includes `"poster"`, `"src"`, `"srcset"`, `"style"`, default `v` includes `"svg"`, `"image"`, `"style"`, and `SAFE_FOR_XML` regex `/((--!?|])>)|<\/(style|title)/i`.
- [app.js](app.js) (lines 145-161, 200-208):

```javascript
// app.js (lines 145-150 and 200-205)
      for (const img of fragment.querySelectorAll("img")) {
        const src = img.getAttribute("src") || "";
        if (!src || isExternal(src)) {
          if (src && !/^(blob|data):/i.test(src)) img.removeAttribute("src"); // never fetch remote
          continue;
        }
// ...
      const dirty = window.marked.parse(text);
      const clean = window.DOMPurify.sanitize(dirty);
      const tpl = document.createElement("template");
      tpl.innerHTML = clean;
```

- [index.html](index.html) (lines 3-12): no `<meta http-equiv="Content-Security-Policy">`.
- [design-document.md](docs/design-document.md) (lines 48, 55, 192, 225): promises no remote resource fetches and marks `NFR-4` (`TC-SEC-01..03`) Shipped.
- [readme.md](readme.md) (line 131): "All generated HTML is sanitised before insertion to prevent XSS, and only same-folder `blob:` resources are ever injected."

### Impact Analysis

- Opening an untrusted local Markdown file (for example, a cloned third-party repository README) can silently phone home to remote servers via `srcset`, media tags, SVG `<image>`, or CSS `url()`/`@import`, leaking viewer metadata and violating the documented offline privacy model.
- A markdown file containing `<style>` or inline `style` attributes can hide navigation controls, spoof error notices, or break layout across the entire viewer shell.
- Running a known-vulnerable DOMPurify `3.1.7` without automated XSS regression tests or a browser CSP leaves the sole runtime defence unverified and unpatched against parser-differential bypasses.

### Refactor Recommendation and Strategy

1. **Refresh vendored runtime libraries** in `vendor/` (prioritising DOMPurify `3.1.7` -> `3.5.1+`, plus `highlight.js` `11.10.0` -> `11.12.0+` and `marked` `14.1.4` -> `18.x` after compatibility testing), updating `vendor/licenses/`, [vendored-libraries.md](vendor/vendored-libraries.md), and [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
2. **Harden `DOMPurify.sanitize()` configuration** in [app.js](app.js) (line 201): pass explicit restrictive options such as `FORBID_TAGS: ['style', 'audio', 'video', 'source', 'picture', 'iframe', 'object', 'embed', 'form']` and `FORBID_ATTR: ['style', 'srcset', 'poster']` (or a strict `USE_PROFILES: { html: true }` with those forbids) so raw markdown cannot inject CSS or alternate media fetch vectors; also strip `srcset` in `Resolve.apply()` and decide explicitly whether inline `data:` images from markdown should remain allowed (and document it if so).
3. **Add a strict CSP `<meta>` tag** to [index.html](index.html): `default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' blob: data:; font-src 'self'; connect-src 'none'; base-uri 'none'; form-action 'none';` (verify `file://` and GitHub Pages compatibility in Playwright and manual checks).
4. **Add automated Playwright security tests** (implementing `TC-SEC-01..03`): verify `<script>`, `onerror`, `javascript:` links, `<style>` UI injection, and external `<img src>` / `<img srcset>` trigger zero script execution and zero outbound HTTP requests (asserting via Playwright `page.on('request')`).

---

## R-02 (MEDIUM) - Five Live `npm audit` Vulnerabilities (3 High, 2 Moderate) Contradicting `docs/backlog.md`, Plus No CI Audit Gate

### Risk Description / Explanation

[backlog.md](docs/backlog.md) (lines 36, 64, 107-110) records zero outstanding risks and explicitly states "`npm audit` 0 vulnerabilities". Running `npm audit` against the current `main` checkout (`fb4e419`) exits with code `1` and reports **5 vulnerabilities (3 High, 2 Moderate)** across the dev-only `vitest@4.1.10` dependency tree. Furthermore, [ci.yml](.github/workflows/ci.yml) runs neither `npm audit` nor any scheduled weekly dependency audit, so advisories accumulate silently while the repository is resting.

### Evidence Outline

- [backlog.md](docs/backlog.md) (lines 36, 64): "**None outstanding.**" and "`` `npm audit` 0 vulnerabilities. ``"
- [package.json](package.json) (lines 23-29) and [package-lock.json](package-lock.json): `vitest@4.1.10` pulls `vite@8.1.5`, `@vitest/mocker@4.1.10`, and via `postcss@8.5.25`, `nanoid@3.3.16` and `source-map-js@1.2.1`.
- Empirical `npm audit` output (2026-12-13, exit code `1`):
  - `vite` (`8.0.0 - 8.1.5`, High): `GHSA-698v-4r3x-3vcv`, `GHSA-r825-w8mm-5pxw`, `GHSA-587h-7wmj-h5pm`, `GHSA-9jrq-w75r-8gcw`, `GHSA-rq7h-c2jc-7f22`.
  - `nanoid` (`<3.3.18`, High): `GHSA-2v37-7h3g-55p8`.
  - `source-map-js` (`1.0.0 - 1.2.1`, High): `GHSA-68fv-2mgg-jv7q`.
  - `@vitest/mocker` (`<=4.1.11`, Moderate): `GHSA-82fw-gwwq-j7x9`, `GHSA-qxg6-89mg-rqv8`.
  - `vitest` (`2.1.0-beta.1 - 4.1.10`, Moderate): transitive on `@vitest/mocker`.
- [ci.yml](.github/workflows/ci.yml) (lines 11-52): no `schedule` trigger and no `npm audit` step.

### Impact Analysis

- Runtime impact on end users is **none** because all five packages are dev-only test tooling excluded from GitHub Pages (`pages.yml`).
- Developer workstation and CI runner exposure remains real (notably Windows `launch-editor` command-execution advisories in `vite` and path-traversal/mock-injection advisories in `@vitest/mocker`).
- The contradiction between `docs/backlog.md` ("0 vulnerabilities") and live `npm audit` output undermines portfolio credibility for hiring managers and reviewers who run `npm audit` on clone.

### Refactor Recommendation and Strategy

1. Run `npm audit fix` (and evaluate updating `vitest` to `4.1.12` or `5.x`, `@playwright/test` to `1.66.0`, `@axe-core/playwright` to `4.14.1`, and `@types/node` to `24.19.5`), verify `npm audit` returns 0 vulnerabilities and `npm run verify` stays green, and commit the refreshed lockfile.
2. Add a non-blocking or gated `npm audit --audit-level=moderate` step to [ci.yml](.github/workflows/ci.yml) and a lightweight weekly `schedule` workflow (as already adopted in other portfolio projects) so new advisories surface proactively rather than waiting for manual review cycles.
3. Reconcile [backlog.md](docs/backlog.md) once cleared (or record as open maintenance work until patched).

---

## R-03 (MEDIUM) - Prototype-Property Collision Crashes `buildTree()` and Corrupts `restoreTreeState()`

### Risk Description / Explanation

[paths.js](src/paths.js) uses ordinary object literals `{ "": root }`, `{}`, and `{}` as string-keyed lookup maps for folder and file paths in `buildTree()` and `restoreTreeState()`. Because plain objects inherit from `Object.prototype`, any user folder or file whose relative path matches a prototype property name -- such as `constructor`, `prototype`, `toString`, `valueOf`, `hasOwnProperty`, or `__proto__` -- collides with the inherited property.

### Evidence Outline

- [paths.js](src/paths.js) (lines 93-116, 127-149):

```javascript
// src/paths.js (lines 93-109)
    var root = { kind: "dir", name: "", path: "", children: [] };
    var dirNodes = { "": root }; // path -> node, memoised
    for (var i = 0; i < descriptors.length; i++) {
      var d = descriptors[i];
      var segments = normaliseRelativePath(d.relativePath).split("/").filter(Boolean);
      var node = root;
      var path = "";
      for (var j = 0; j < segments.length - 1; j++) {
        path = path ? path + "/" + segments[j] : segments[j];
        var dir = dirNodes[path];
        if (!dir) {
          dir = { kind: "dir", name: segments[j], path: path, children: [] };
          dirNodes[path] = dir;
          node.children.push(dir);
        }
        node = dir;
      }
```

- Verified live in Node on 2026-12-13:
  - `MarkdownRendererPaths.buildTree([{ relativePath: 'constructor/notes.md' }])` threw `TypeError: Cannot read properties of undefined (reading 'push')` (because `dirNodes["constructor"]` returned `Object`, which has no `.children`).
  - `MarkdownRendererPaths.restoreTreeState(buildTree([{ relativePath: 'a.md' }]), new Set(['toString']), 'constructor')` returned `{"expanded":["toString"],"activePath":"constructor"}` even though neither path exists in the tree.
- Additionally, in [paths.js](src/paths.js) (lines 97, 110-115), an empty or `./`-only `relativePath` produces an empty `segments` array, assigning `name: undefined` and causing `compareNodes()` (line 72) to throw `TypeError` on `a.name.toLowerCase()`.

### Impact Analysis

- Opening any real-world technical repository containing top-level folders such as `prototype/` or `constructor/` (common in JavaScript, TypeScript, and architecture-documentation repositories) completely crashes sidebar rendering in `adoptSource()` ([app.js](app.js) line 361) with an unhandled exception, leaving the sidebar stuck on `"Reading folder..."`.
- `restoreTreeState()` can preserve non-existent paths matching `Object.prototype` keys.

### Refactor Recommendation and Strategy

1. Replace plain object lookup maps in [paths.js](src/paths.js) with `Object.create(null)` (or `new Map()` / `new Set()`, already standard in ES2015 and compatible with the ES2020 baseline in [design-document.md](docs/design-document.md) line 285):
   - `var dirNodes = Object.create(null); dirNodes[""] = root;`
   - `var dirs = Object.create(null); var files = Object.create(null);`
2. Guard `if (segments.length === 0) continue;` in `buildTree()` (line 97).
3. Add regression unit tests in [paths.spec.ts](spec/paths.spec.ts) covering `constructor/notes.md`, `prototype/design.md`, `__proto__/a.md`, `toString`, and empty-segment descriptors.

---

## R-04 (MEDIUM) - Fallback Picker Cancellation Hangs / Leaks Listeners and Async Renders Race on Rapid Navigation

### Risk Description / Explanation

Two asynchronous lifecycle defects in [app.js](app.js) can corrupt UI state or leak browser resources:

1. **Fallback picker cancellation never resolves and leaks `change` listeners:** `FolderAccess.pickViaInput()` ([app.js](app.js) lines 25-36) creates a `Promise` that only resolves on the `<input>` `change` event. When a user cancels the OS file dialog, browsers do not fire `change` (modern browsers fire `cancel`). Consequently:
   - The Promise hangs permanently and `onChange` stays attached to `#fallback-input`.
   - On the next successful folder pick or refresh, **both** the leaked listener and the new listener fire, invoking `adoptSource()` twice concurrently. If the leaked call came from `chooseFolder()` (`restoreFrom = null`) and the later call is `refreshFolder()` (`restoreFrom = state`), the leaked call can race and wipe out the user's expanded tree and active file.
   - In `refreshFolder()` ([app.js](app.js) lines 413-417), `setStatus("This browser's picker takes a one-time snapshot...")` runs *before* awaiting `selectFolder()`. Even if cancellation resolved `null`, line 417 (`if (!next) return;`) never restores or clears that status text, contradicting FR-9's acceptance criterion ("cancelling it leaves the existing listing untouched").
2. **Stale async render race and `blob:` URL leak:** `Render.render()` ([app.js](app.js) lines 189-213) awaits `descriptor.readText()` and `Resolve.apply()` (which performs per-image async `index.readBlob()` reads) without a monotonic request counter. If a user clicks file A (slow/image-heavy) and then quickly clicks file B (fast), B can render first and store `liveUrls = urlsB`; when A's `Resolve.apply()` finishes later, A overwrites `liveUrls = urlsA` (leaking `urlsB` unrevoked) and replaces `container.innerHTML` with file A while the sidebar highlights file B. Likewise, a late read failure from A can overwrite B with an error notice.

### Evidence Outline

- [app.js](app.js) (lines 25-36):

```javascript
// app.js (lines 25-36)
    async function pickViaInput() {
      const input = document.getElementById("fallback-input");
      return new Promise((resolve) => {
        input.value = "";
        const onChange = () => {
          input.removeEventListener("change", onChange);
          resolve(input.files && input.files.length ? input.files : null);
        };
        input.addEventListener("change", onChange);
        input.click();
      });
    }
```

- [app.js](app.js) (lines 189-213): `revoke()` runs at start of `render()`, `liveUrls = await Resolve.apply(...)` overwrites `liveUrls` unconditionally, and `container.innerHTML = ""` runs without checking whether a newer render started.
- [app.js](app.js) (lines 413-417): `setStatus(...)` mutates the sidebar before `selectFolder()` and is not reverted when `!next`.

### Impact Analysis

- Firefox, Safari, and `file://` users who click Refresh or Choose Folder and press Cancel suffer silent listener accumulation, duplicate folder loads on the next pick, and a permanently stuck status banner on Refresh.
- Rapid file switching on folders with multiple local images can display the wrong document for the active sidebar entry and leak `blob:` object URLs for the lifetime of the tab.

### Refactor Recommendation and Strategy

1. **Fix `pickViaInput()` cleanup and cancel handling:** Attach both `change` and `cancel` listeners (removing both inside a shared `finish(result)` callback), and keep a module-level active-picker cleanup hook so if a second pick is started on a browser that does not emit `cancel`, the previous pending listener/Promise is cleanly aborted and resolved to `null` before registering the new one.
2. **Restore status on refresh cancel:** In `refreshFolder()`, capture the prior status message (or call `renderSidebar()` / `setStatus("")` when `!next`) so cancelling refresh truly leaves the UI unchanged.
3. **Add a render sequence token in `Render`:** Increment `let renderSeq = 0; const seq = ++renderSeq;` at the start of `render()`. After each `await`, check `if (seq !== renderSeq)`: if stale, immediately revoke any `created` object URLs from that stale call and return without touching `container` or `liveUrls`; only revoke the previous `liveUrls` and commit `container.appendChild(tpl.content)` once the current render is ready to commit.
4. **Add Playwright tests** in [renderer.spec.ts](e2e/renderer.spec.ts) verifying picker cancel leaves sidebar/status intact and rapid file clicks always settle on the last clicked document.

---

## R-05 (MEDIUM) - Keyboard Focus Loss on File Activation and Untested Dark-Theme / Highlight.js WCAG AA Contrast Failures

### Risk Description / Explanation

Although TRIAGE-01 (PR #7) replaced clickable `<li>` rows with `<button type="button">` elements and MR-09 fixed one light-theme syntax-highlight contrast violation, keyboard usability and colour contrast still have verified defects:

1. **Keyboard focus resets to `<body>` when activating a file:** Clicking or pressing `Enter` on a sidebar file row invokes `UI.open()` ([app.js](app.js) lines 334-344), which calls `renderSidebar()` (line 339). `renderSidebar()` executes `els.list.innerHTML = ""` (line 311), destroying the currently focused `<button>` and recreating the entire tree from scratch (also re-running `Paths.buildTree()` on every click). The browser drops focus to `document.body`. [renderer.spec.ts](e2e/renderer.spec.ts) (lines 63-73) only asserts `toBeFocused()` *before* `Enter`, never after.
2. **Missing semantic states and suppressed display-pane focus ring:**
   - Active file buttons set `.is-active` visually ([app.js](app.js) line 260) but never set `aria-current="page"`, so screen-reader users cannot identify the active document in the list.
   - `#sidebar-status` ([index.html](index.html) line 40) lacks `role="status"` / `aria-live="polite"`, so loading, filter empty-state, refresh fallback, and folder error updates are silent to assistive technology.
   - `#theme-toggle` ([index.html](index.html) line 18) lacks `aria-pressed` to communicate dark/light state.
   - `.content { outline: none; }` ([styles.css](styles.css) line 179) removes the visible focus indicator on `<article id="content" tabindex="0">` ([index.html](index.html) line 45), hiding keyboard focus when a user tabs into the reading pane to scroll.
3. **Verified WCAG 2.1 AA contrast failures outside the light-theme S3 sample:** Mathematical contrast verification of [styles.css](styles.css) and `vendor/highlight-github*.min.css` confirms:
   - **Dark theme `.btn--primary`** (`#ffffff` on `#2f81f7`, [styles.css](styles.css) lines 25-26, 73): **3.75:1** (fails WCAG AA 4.5:1 for normal text).
   - **Dark theme `.hljs-section`** (`#1f6feb` on `--code-bg: #161b22`, [highlight-github-dark.min.css](vendor/highlight-github-dark.min.css) line 10 + [styles.css](styles.css) lines 28, 208, 215): **3.73:1** (fails AA 4.5:1).
   - **Light theme `.hljs-built_in` / `.hljs-symbol`** (`#e36209` on `#f6f8fa`, [highlight-github.min.css](vendor/highlight-github.min.css) line 10): **3.28:1** (fails AA 4.5:1).
   - **Light theme `.hljs-name` / `.hljs-quote` / `.hljs-selector-tag`** (`#22863a` on `#f6f8fa`, [highlight-github.min.css](vendor/highlight-github.min.css) line 10): **4.35:1** (fails AA 4.5:1).
   These light-theme failures were missed by S3 because [sample-docs/index.md](sample-docs/index.md) (lines 15-20) contains only a 4-line JS snippet that emits none of those highlight token classes.

### Evidence Outline

- [app.js](app.js) (lines 258-261, 309-344): `els.list.innerHTML = ""` on every `open()`, no `aria-current`, no focus restoration.
- [renderer.spec.ts](e2e/renderer.spec.ts) (lines 66-72): asserts `toBeFocused()` only prior to `keyboard.press('Enter')`.
- [styles.css](styles.css) (lines 25-26, 73, 179, 215-224): `--accent: #2f81f7` with `--accent-contrast: #ffffff` (3.75:1); `.content { outline: none; }`; MR-09 override covers only `.hljs-doctag`/`.hljs-keyword`/etc.
- [index.html](index.html) (lines 18, 40, 45): missing `aria-pressed`, `aria-live`, and visible focus style on `#content`.

### Impact Analysis

- Keyboard-only users browsing a folder lose their position in the sidebar on every file open and must Tab repeatedly from the page header to reach the next file; when tabbing to `#content` to scroll, focus is invisible.
- Users enabling dark mode or viewing HTML/CSS/Python/Shell code blocks in light mode encounter text below WCAG 2.1 AA minimum contrast.

### Refactor Recommendation and Strategy

1. **Preserve focus and avoid unnecessary DOM teardown in `UI.open()`:** Update `.is-active` and `aria-current="page"` in-place on existing buttons (and toggle `details.open = true` for ancestor folders on internal link reveal) instead of wiping `els.list.innerHTML` when `state.descriptors` and the filter term have not changed -- or restore focus to the matching `.file-list__item` button if the previous `document.activeElement` was inside `#file-list`.
2. **Add missing ARIA semantics and focus styling:** Set `aria-current="page"` on the active file button, `role="status"` and `aria-live="polite"` on `#sidebar-status`, `aria-pressed` (updated in `toggleTheme()`) on `#theme-toggle`, and replace `.content { outline: none; }` with `.content:focus-visible { outline: 2px solid var(--accent); outline-offset: -2px; }` (and a matching `:focus-visible` rule on `.tree-dir > summary`).
3. **Fix contrast tokens in [styles.css](styles.css):** Darken dark-theme `.btn--primary` background (for example `#1f6feb`, 4.92:1 with `#ffffff`, or use dark ink on `#2f81f7`), and extend the highlight.js CSS overrides for the remaining failing light-theme tokens (`.hljs-built_in`, `.hljs-symbol`, `.hljs-name`, `.hljs-quote`, `.hljs-selector-tag`) and dark-theme `.hljs-section`.
4. **Strengthen tests:** Assert post-`Enter` focus retention in [renderer.spec.ts](e2e/renderer.spec.ts), and consider adding dark-theme and richer code-block fixtures to [accessibility.spec.ts](e2e/accessibility.spec.ts) (updating [accessibility-lane.md](docs/accessibility-lane.md) first if expanding the public claim).

---

## R-06 (MEDIUM) - Automated Test Coverage Gaps and Monolithic Untestable `app.js` / Unchecked JS

### Risk Description / Explanation

While existing tests are clean and fast (23 Vitest, 16 Playwright), coverage is uneven relative to the requirements marked Shipped in [design-document.md](docs/design-document.md) and [design-document-folder-navigation.md](docs/design-document-folder-navigation.md):

1. **Untested shipped behaviours:** Zero automated tests cover:
   - XSS sanitisation (`NFR-4`, `TC-SEC-01..03` claimed Shipped at [design-document.md](docs/design-document.md) line 225).
   - Remote image blocking (`FR-8`, [app.js](app.js) line 148) and missing-image alt-text fallback ([app.js](app.js) line 159).
   - Broken/unresolved internal `.md` link error handling ([app.js](app.js) lines 169-172, 194-197).
   - Empty folder or folder containing no markdown files (`NFR-3`, [app.js](app.js) line 314).
   - Filter returning zero matches ([app.js](app.js) line 321).
   - Light/dark theme toggle ([app.js](app.js) lines 422-427).
   - Independent scrolling (`FR-4`, `TC-UI-01` claimed Shipped at [design-document.md](docs/design-document.md) line 220) and scroll-to-top reset (`FR-3`, [app.js](app.js) line 212).
   - `File System Access API` (`fsapi`) directory walk and `readBlob` path (`app.js` lines 72-104) -- untestable via native picker, and currently not even unit-tested with a fake `FileSystemDirectoryHandle`.
2. **Untestable monolithic IIFE:** All 444 lines of [app.js](app.js) live inside one private IIFE with no exported hooks, forcing all `Enumeration`, `Resolve`, and `Render` coverage up to the slower Playwright layer (where `fsapi` mocks and fine-grained error injections are harder).
3. **Runtime JS excluded from TypeScript checking:** [tsconfig.json](tsconfig.json) (lines 14-15, 20) sets `"checkJs": false` and `"include": ["src", "spec", "e2e"]`. Neither [app.js](app.js) nor [dev-server.mjs](scripts/dev-server.mjs) is checked, and drift between [paths.js](src/paths.js) and [paths.d.ts](src/paths.d.ts) is not caught by `npm run typecheck`.

### Evidence Outline

- [app.js](app.js) (lines 13-444): single IIFE encapsulating `FolderAccess`, `Enumeration`, `Resolve`, `Render`, and `UI`.
- [tsconfig.json](tsconfig.json) (lines 14-20): `"allowJs": true, "checkJs": false`, `"include": ["src", "spec", "e2e"]`.
- [paths.spec.ts](spec/paths.spec.ts) (lines 1-167): 23 unit tests covering `src/paths.js` only.
- [renderer.spec.ts](e2e/renderer.spec.ts) (lines 20-178): 12 happy-path/refresh tests; no security, theme, empty-folder, remote-image, broken-link, or scroll assertions.

### Impact Analysis

- Regressions in the highest-risk runtime areas (XSS sanitisation, remote fetch blocking, `fsapi` permission/walk handling, error states, and theme switching) can pass `npm run verify` and deploy straight to GitHub Pages undetected.
- Manual refactoring of [paths.js](src/paths.js) or [app.js](app.js) lacks static type-checking protection.

### Refactor Recommendation and Strategy

1. Add focused Playwright tests in [renderer.spec.ts](e2e/renderer.spec.ts) (or a dedicated `e2e/security.spec.ts` / `e2e/edge-cases.spec.ts`) covering XSS neutralisation, remote image/network blocking, missing image fallback, broken internal link handling, empty/no-markdown folders, filter no-match state, theme toggle, and scroll reset.
2. Consider extracting `Enumeration.build` (or a pure `walkFsApi` helper) behind a classic-script global (mirroring `src/paths.js`) so the `fsapi` directory walk, unreadable-subdirectory catch, and permission/refresh branches can be unit-tested in Vitest using in-memory fake handles.
3. Enable JSDoc-checked `checkJs` (or a separate `tsconfig.checkjs.json` script) over `src/paths.js`, `app.js`, and `scripts/dev-server.mjs` to catch type drift between `src/paths.js` and `src/paths.d.ts` without introducing a runtime build step.

---

## R-07 (LOW) - Dev-Server Prefix-Match Traversal Flaw and Out-of-Folder Path / Link Edge Cases

### Risk Description / Explanation

Three localised path and link-handling flaws sit in the dev server, path resolver, and link interceptor:

1. **Sibling-prefix path-traversal bypass in [dev-server.mjs](scripts/dev-server.mjs) (lines 38-43):** The guard `if (!filePath.startsWith(root))` omits a trailing path separator (`path.sep`). A request for `/../markdown-renderer-other/file.txt` resolves to a sibling directory whose path starts with `root`, bypassing the `403 Forbidden` check. Exposure is LOW because the server binds strictly to `127.0.0.1` for local development/tests (line 53). Also, `TYPES` (lines 20-30) lacks common image MIME types (`.jpg`, `.jpeg`, `.gif`, `.webp`, `.ico`).
2. **Silent clamping of out-of-folder `..` references in [paths.js](src/paths.js) (lines 38-46):** `resolvePath('docs/page.md', '../../../index.md')` pops an empty stack silently and returns `'index.md'` instead of returning `null` for an out-of-root escape (contrary to [design-document.md](docs/design-document.md) line 423: `// null if outside folder / missing`). `resolvePath()` also omits backslash normalisation (unlike `buildTree()`), and `Enumeration.build()` ([app.js](app.js) line 112) only strips the root folder prefix on `/` (not `\`).
3. **Unhandled non-markdown relative links, state corruption on broken `.md` links, and non-functional `#anchor` links ([app.js](app.js) lines 163-174):**
   - Relative links to non-markdown files (for example `[spec](openapi.yaml)` or `[diagram](assets/diagram.svg)`) are neither external nor `.md`, so `Resolve.apply()` leaves them untouched; clicking them navigates the browser window away from `index.html` to a 404 page and destroys the user's open folder session.
   - Clicking a broken internal `.md` link invokes `UI.open()` before checking whether the target exists in `state.index`, overwriting `state.activePath` with a non-existent path, expanding phantom ancestor directories, and throwing `TypeError` inside `makeDescriptor().readText()` ([app.js](app.js) line 67) when `readBlob()` returns `null`.
   - In-page `#heading` links (`if (href.startsWith("#")) continue;`, line 165) cannot jump to Markdown headings because `marked` v14 does not emit `id` attributes on headings ([marked.min.js](vendor/marked.min.js) line 6).

### Evidence Outline

- [dev-server.mjs](scripts/dev-server.mjs) (lines 38-43):

```javascript
// scripts/dev-server.mjs (lines 38-43)
    // Resolve safely inside root (block path traversal).
    const filePath = normalize(join(root, pathname));
    if (!filePath.startsWith(root)) {
      res.writeHead(403).end('Forbidden');
      return;
    }
```

- [paths.js](src/paths.js) (lines 38-46): `if (part === "..") stack.pop();` never detects stack underflow; verified in Node: `resolvePath('docs/page.md', '../../../index.md') === 'index.md'`.
- [app.js](app.js) (lines 67, 112, 124, 163-174, 334-344).

### Impact Analysis

- In local dev, the path-traversal check gives a false sense of security against sibling directories sharing the `markdown-renderer` prefix.
- In normal browsing of real documentation repositories, clicking a relative non-markdown link (such as `LICENSE`, `package.json`, or a `.yaml`/`.pdf` link) unexpectedly navigates away from the viewer and loses the picked folder; clicking a broken `.md` link leaves `state.activePath` corrupted; and TOC `#anchor` links in READMEs do nothing.

### Refactor Recommendation and Strategy

1. In [dev-server.mjs](scripts/dev-server.mjs), check path containment using `relative(root, filePath)` (`const rel = relative(root, filePath); if (rel.startsWith('..') || isAbsolute(rel))`) and add `.jpg`/`.jpeg`/`.gif`/`.webp`/`.ico` to `TYPES`.
2. In [paths.js](src/paths.js) `resolvePath()`, normalise backslashes and return `null` when `part === ".."` encounters `stack.length === 0`, updating [paths.spec.ts](spec/paths.spec.ts) with an out-of-root escape test.
3. In [app.js](app.js) `Resolve.apply()`, intercept non-markdown relative links to prevent destructive page navigation (displaying a clear inline notice or opening a `blob:` preview where safe), check target existence before mutating `state.activePath` on internal `.md` links, and optionally assign deterministic slug `id` attributes to rendered headings so in-page `#anchor` links work.

---

## R-08 (LOW) - CI and Pages Workflow Hardening Gaps and Unpruned Remote Branch

### Risk Description / Explanation

Both GitHub Actions workflows are concise and clean, and `main` CI is currently green (last verified run `31266635969` on 2026-08-08), but four operational hygiene gaps exist:

1. **Pages deploys are decoupled from CI and run on doc/review-only commits:** [pages.yml](.github/workflows/pages.yml) (lines 8-11) runs on every `push` to `main` with no `paths:` filter and no dependency on `ci.yml`'s `verify` job. GitHub run history confirms PR #16 and PR #17 (review-doc-only merges) each triggered full Pages builds and deploys, and a failing push to `main` would deploy concurrently with a red CI check.
2. **Deployment staging boundary slightly uneven:** [pages.yml](.github/workflows/pages.yml) (lines 28-30) copies `index.html`, `styles.css`, `app.js`, `src/`, `vendor/`, and `sample-docs/` into `_site/`. That unnecessarily publishes `src/paths.d.ts` and `vendor/vendored-libraries.md` to the live site while omitting root `LICENSE` and `THIRD_PARTY_NOTICES.md` (though `vendor/licenses/` is included via `vendor/`).
3. **Workflow supply-chain and timeout defaults:** [ci.yml](.github/workflows/ci.yml) (lines 26-52) and [pages.yml](.github/workflows/pages.yml) (lines 21-49) pin actions by mutable major tags (`@v5`, `@v6`) rather than immutable commit SHAs, set no `timeout-minutes` on any job (inheriting the 360-minute default), and reinstall Playwright Chromium uncached on every run ([ci.yml](.github/workflows/ci.yml) line 41).
4. **Stale merged branch:** Remote branch `origin/review/markdown-renderer-codex-v1` (and local `review/markdown-renderer-codex-v1`) has zero unique commits over `origin/main` (left behind after PR #14 merged), despite [backlog.md](docs/backlog.md) (line 65) recording stale branch pruning as completed housekeeping.

### Evidence Outline

- [pages.yml](.github/workflows/pages.yml) (lines 8-11, 21-49): `on: push: branches: [main]` with no `paths:` filter, no `needs: verify`, no `timeout-minutes`, floating `@v5` tags.
- [ci.yml](.github/workflows/ci.yml) (lines 26-52): no `timeout-minutes`, floating `@v5`/`@v6` tags, no Playwright browser cache, no `npm audit`.
- `gh run list --limit 6` (2026-12-13): Pages ran on PR #16 and PR #17 (review docs only).
- `git log origin/main..origin/review/markdown-renderer-codex-v1 --oneline`: empty output.

### Impact Analysis

- Unnecessary GitHub Actions minutes on doc-only merges, risk of deploying a broken build if `main` protection is ever bypassed, slower CI feedback from uncached browser downloads, and prolonged runner hangs if a browser test stalls without a job timeout.

### Refactor Recommendation and Strategy

1. Add `timeout-minutes: 15` to `ci.yml`'s `verify` job and `timeout-minutes: 10` to `pages.yml`'s `build`/`deploy` jobs.
2. Gate GitHub Pages deployment either by combining Pages deploy as a `main`-only job `needs: verify` in `ci.yml` or triggering `pages.yml` via `workflow_run` on successful `CI`, and add a `paths:` filter covering runtime assets (`index.html`, `styles.css`, `app.js`, `src/paths.js`, `vendor/**`, `sample-docs/**`, `.github/workflows/pages.yml`).
3. Stage `LICENSE` and `THIRD_PARTY_NOTICES.md` (and exclude `src/paths.d.ts` if desired) in `_site/` so root legal notices accompany the published bundle.
4. Pin GitHub Actions to full commit SHAs (with version comments) and delete the merged `review/markdown-renderer-codex-v1` branch locally and on `origin`.

---

## R-09 (LOW) - Cross-Document Currency Drift and Minor Code/Markup Inconsistencies

### Risk Description / Explanation

While TRIAGE-02 and TRIAGE-05 significantly improved [design-document.md](docs/design-document.md), several concrete documentation contradictions and minor code/markup inconsistencies remain across the repository:

1. **[design-document-folder-navigation.md](docs/design-document-folder-navigation.md) missed by TRIAGE-02:** Line 7 still says `**Status:** Draft` and lines 706-707 list Approval `Pending`, contradicting both its own Document History (line 698: "Phases 4-5 implemented ... traceability -> Implemented") and [backlog.md](docs/backlog.md) (lines 93-99: Shipped). Lines 8 and 664 still cite `design-document.md v0.3` (now `v0.4`), and line 666 cites handover `v2` (latest is `v5`).
2. **Residual staleness inside [design-document.md](docs/design-document.md):**
   - Line 764 (Document History v0.4) states `Playwright ^1.53`, contradicting line 288 (`^1.61`) and [package.json](package.json) line 25 (`^1.61.1`).
   - Line 707 (Resolved Questions Q4) still says `Vitest (unit/integration, jsdom)` despite lines 287 and 601 correcting it to `node env, no jsdom`.
   - Line 735 (Appendix C) still says `(Future) Implementation log, code review`, despite two logs in `docs/implementation-logs/` and prior reviews in `.review/`.
   - Lines 217-225 cite test case IDs (`TC-SEL-01..03`, `TC-SEC-01..03`, etc.) that do not appear anywhere in `spec/` or `e2e/`.
   - Lines 772-773 still show `Signature: Pending` from `2026-06-15`.
3. **[readme.md](readme.md) currency and offline consistency:**
   - Line 10 still shows `**Updated: 2026-07-14**` (predating PRs #7-#17).
   - The Documentation table (lines 137-141) omits `docs/backlog.md`, `docs/design-document-folder-navigation.md`, `THIRD_PARTY_NOTICES.md`, `vendor/vendored-libraries.md`, and `docs/implementation-logs/`.
   - Line 165 recommends `npx serve` as a localhost server despite the repository shipping its own offline, zero-dependency `npm run dev` (documented at line 60).
4. **Minor code and artefact inconsistencies:**
   - [app.js](app.js) (line 126) sorts `markdown` with locale-dependent `a.relativePath.localeCompare(b.relativePath)` (governing the flat filter list order), whereas [paths.js](src/paths.js) (lines 68-76) explicitly avoids `localeCompare` in favour of case-insensitive codepoint tiebreaking for cross-locale determinism.
   - [index.html](index.html) (line 56) sets `accept=".md,.markdown,text/markdown"` on the `webkitdirectory` `<input>`, which is misleading because FR-8 relies on non-markdown image files (`.svg`, `.png`) being returned in the same `FileList` (only harmless today because desktop browsers ignore `accept` for directory inputs).
   - [paths.d.ts](src/paths.d.ts) (line 49) includes `// eslint-disable-next-line no-var`, although ESLint is neither installed nor configured.
   - Historical review folder `.review/CODE_REVIEW_Gemini_v1_20260807T1410Z/` contains an index file misnamed `00_CODE_REVIEW_CLAUDE_v1_20260807T1410Z.md` (artefact hygiene note; immutable history need not be rewritten unless desired).

### Evidence Outline

- [design-document-folder-navigation.md](docs/design-document-folder-navigation.md) (lines 7-8, 664-666, 698, 706-707).
- [design-document.md](docs/design-document.md) (lines 217-225, 288, 601, 707, 735, 764, 772-773).
- [readme.md](readme.md) (lines 10, 60, 137-141, 165).
- [app.js](app.js) (line 126), [paths.js](src/paths.js) (lines 68-76), [index.html](index.html) (lines 55-56), [paths.d.ts](src/paths.d.ts) (line 49).

### Impact Analysis

- Contradictory version numbers, `Draft` status on a shipped design document, and references to unimplemented `TC-*` IDs create friction for reviewers auditing documentation discipline against [backlog.md](docs/backlog.md).
- Recommending `npx serve` contradicts the repo's offline/no-third-party-tool message.

### Refactor Recommendation and Strategy

1. Flip [design-document-folder-navigation.md](docs/design-document-folder-navigation.md) `Status` to `Implemented`, update cross-references (`design-document.md v0.4`, latest handover), and reconcile the remaining lines in [design-document.md](docs/design-document.md) (v0.4 Playwright version, Q4 note, Appendix C, real spec file paths in the traceability matrix).
2. Refresh [readme.md](readme.md) date, expand its Documentation table to include `docs/backlog.md`, `docs/design-document-folder-navigation.md`, and `THIRD_PARTY_NOTICES.md`, and change `npx serve` (line 165) to `npm run dev`.
3. Align flat-list sorting in [app.js](app.js) (line 126) with `src/paths.js`'s locale-independent comparator, remove the misleading `accept` attribute from `#fallback-input` in [index.html](index.html) (line 56), and drop the unused `eslint-disable-next-line` comment in [paths.d.ts](src/paths.d.ts) (line 49).

---

[<- Previous: Executive Summary](01_EXECUTIVE_SUMMARY.md) | [Back to Index](00_CODE_REVIEW_Antigravity_Gemini_4_v1_20261213T1505Z.md) | [Next: Project Review ->](03_PROJECT_REVIEWS/PROJECT_001_markdown-renderer.md)
