# Architecture Assessment

[<- Back to Index](00_CODE_REVIEW_Antigravity_Gemini_4_v1_20261213T1505Z.md) | [Next: Migration Plans ->](07_MIGRATION_PLANS.md)

**Reviewer:** AI assistant (Antigravity Gemini 4)
**Date:** 2026-12-13T15:05Z

---

## 1. Test Pyramid

- **Current shape (23 unit / 0 integration / 16 E2E):** The base of the pyramid ([paths.spec.ts](spec/paths.spec.ts)) is fast (777ms) and completely isolated from DOM and filesystem I/O, while the top layer ([renderer.spec.ts](e2e/renderer.spec.ts) + [accessibility.spec.ts](e2e/accessibility.spec.ts), 18.1s) drives real Chromium against `scripts/dev-server.mjs`.
- **Missing middle and security slices:** Because all five modules inside [app.js](app.js) (`FolderAccess`, `Enumeration`, `Resolve`, `Render`, `UI`) are private inside one IIFE, there is **no** unit/component layer covering `Enumeration` (especially `fsapi` recursive walk and permission paths), `Render` (DOMPurify sanitisation rules), or `Resolve` (remote URL stripping, non-markdown links, blob URL revocation).
- **Inverted coverage risk for high-value logic:** Security-critical sanitisation (`NFR-4`) and concurrency guards (`R-04`) currently have zero coverage at any tier, while happy-path rendering is verified only at the full-browser E2E tier (`R-01`, `R-06`).
- **Recommendation:** Keep [paths.spec.ts](spec/paths.spec.ts) pure in Node, add browser-level security/edge-case E2E specs for real DOM/network verification, and optionally expose `Enumeration` and `Resolve` helpers for fast unit/integration tests against fake directory handles.

---

## 2. SOLID Principles

- **Single Responsibility Principle (SRP) - Good with one pressure point:**
  - [paths.js](src/paths.js) cleanly owns pure path/URL classification, resolution, tree construction, and refresh-state reconciliation with zero DOM or I/O dependencies.
  - Inside [app.js](app.js), `FolderAccess`, `Enumeration`, `Resolve`, and `Render` each hold a single responsibility, whereas `UI` ([app.js](app.js) lines 228-443) combines DOM caching, tree rendering, filter mode, document opening, folder adoption, permission re-requesting, and theme switching. Notably, `refreshFolder()` (lines 398-420) reaches into `File System Access API` permission methods (`queryPermission`/`requestPermission`) that belong inside `FolderAccess` (matching [design-document-folder-navigation.md](docs/design-document-folder-navigation.md) Section 5.3).
- **Open/Closed Principle (OCP) - Moderate:**
  - `Enumeration.build()` ([app.js](app.js) lines 87-128) branches directly on `source.kind === "fsapi"` vs fallback `else`, and `refreshFolder()` (line 402) branches on `next.kind === "fsapi"` again. For two browser APIs this is pragmatic, though delegating `refresh(source)` and `enumerate(source)` behind a single backend strategy object would eliminate duplicated `kind` checks.
- **Liskov Substitution Principle (LSP) - Mostly sound, one nuance:**
  - Both backends return descriptors matching `{ relativePath, name, readText(), readBlob() }` and an `index` exposing `{ readBlob(path), descriptor(path) }`, allowing `Render`, `Resolve`, and `UI` to treat both interchangeably. However, `index.descriptor(path)` ([app.js](app.js) line 124) constructs a descriptor whose `readText()` throws `TypeError` when `readBlob()` returns `null`, violating the assumption that every navigated descriptor represents an existing readable file (`R-07`).
- **Interface Segregation Principle (ISP) - Strong:**
  - [paths.d.ts](src/paths.d.ts) (lines 4-6) defines `TreeDescriptor` as the minimal `{ relativePath: string }` interface so `buildTree()` never depends on file-reading methods or browser `File` objects.
- **Dependency Inversion Principle (DIP) - Partial:**
  - `Resolve.apply()` ([app.js](app.js) lines 142-176) and `Render.render()` (lines 189-213) accept `ctx.index` and `ctx.onNavigate` callbacks cleanly, whereas `Render.render()` reads `window.marked`, `window.DOMPurify`, and `window.hljs` directly as hard globals, and `FolderAccess.pickViaInput()` queries `#fallback-input` directly from `document`.

---

## 3. KISS (Keep It Simple, Stupid)

- **Alignment:** High overall. Zero build step, zero runtime bundler, zero framework, native `<details>/<summary>` tree disclosure (`DR-MR-10`), CSS custom-property theming, and a 55-line built-in Node dev server ([dev-server.mjs](scripts/dev-server.mjs)) keep the system transparent and fast to onboard.
- **Where simplicity cut too far:**
  - Using plain `{}` objects for arbitrary user folder paths in [paths.js](src/paths.js) (lines 94, 128-129) caused the `Object.prototype` crash (`R-03`).
  - Rebuilding the entire sidebar via `els.list.innerHTML = ""` on every file click ([app.js](app.js) line 311) was simple to write but destroys keyboard focus (`R-05`).
  - Relying on DOMPurify's zero-argument default call without a CSP left CSS injection and alternate remote-fetch vectors open (`R-01`).

---

## 4. YAGNI (You Aren't Gonna Need It)

- **Strong discipline:** The project explicitly resisted speculative complexity -- rejecting a server-backed typed path (`DR-MR-01`), rejecting custom ARIA `role="tree"` arrow-key plumbing before a real requirement existed (`DR-MR-10`), rejecting experimental `FileSystemObserver` live watching (`design-document-folder-navigation.md` Section 10 Alt 3), and keeping Playwright scoped to Chromium (`TRIAGE-04`).
- **Minor YAGNI / leftover noise:** `accept=".md,.markdown,text/markdown"` on `#fallback-input` ([index.html](index.html) line 56), `// eslint-disable-next-line no-var` in [paths.d.ts](src/paths.d.ts) (line 49) without ESLint, and abstract `TC-*` test case IDs in the design documents that were never wired into specs (`R-09`).

---

## 5. REST + OpenAPI

N/A - `markdown-renderer` is an offline, browser-local static viewer with no HTTP API, REST endpoints, GraphQL schema, or OpenAPI specification (`docs/design-document.md` Section 5.5). Its static dev server ([dev-server.mjs](scripts/dev-server.mjs)) serves local repository files exclusively for development and Playwright runs.

---

## 6. ISTQB Strategies

Evaluating the test suite against standard ISTQB black-box and structural techniques:

- **Equivalence Partitioning (EP):**
  - *Well applied in unit tests:* [paths.spec.ts](spec/paths.spec.ts) cleanly partitions `.md`/`.markdown` vs non-markdown (`.png`, `.txt`, no extension, `.md.bak`), external scheme/protocol-relative URLs vs relative paths, and root-level vs nested descriptors.
  - *Missing partitions:* Malicious HTML/XSS vs benign Markdown (`NFR-4`), remote vs missing vs valid local images (`FR-8`), non-markdown relative links vs broken `.md` links vs valid `.md` links, and empty / markdown-free folders vs populated folders (`NFR-3`).
- **Boundary Value Analysis (BVA):**
  - *Well applied:* Empty descriptor list `[]`, root-level file with 0 ancestors, `""` and `#only-anchor` returning `null`, and folder/file same-name collisions (`docs/` + `docs.md`).
  - *Missing boundaries:* Excess `..` traversal past folder root (`../../../index.md`, currently clamping instead of returning `null` -- `R-07`), `Object.prototype` boundary names (`constructor`, `toString`, `__proto__` -- `R-03`), empty-segment relative paths (`""`, `"./"`), zero-match filter queries, and ~200-file / 1 MB document performance boundaries cited in [design-document.md](docs/design-document.md) (lines 199, 595-596).
- **Decision Table Testing:**
  - The interaction matrix of `{backend: fsapi | fallback}` x `{action: choose | refresh}` x `{permission: granted | lapsed | denied}` x `{picker: selected | cancelled}` x `{activeFile: exists | deleted}` is partially tested (fallback selected + active exists/deleted are covered in [renderer.spec.ts](e2e/renderer.spec.ts) lines 125-177), while fallback-cancelled (`R-04`) and all `fsapi` decision rows lack automated tests.
  - Similarly, `Resolve.apply()`'s decision table over `{element: img | a | media/style}` x `{href/src: external | data/blob | relative-md-exists | relative-md-missing | relative-non-md | #anchor}` has untested high-risk cells (`R-01`, `R-07`).
- **State Transition Testing:**
  - *Covered transitions:* Initial (refresh disabled) -> folder chosen (tree collapsed) -> folder expanded -> filter active (flat list) -> filter cleared (tree restored with expansion) -> internal link to collapsed folder (auto-expanded) -> refresh (state preserved or vanished-file notice shown).
  - *Uncovered transitions:* Light theme -> Dark theme -> Light theme; rapid file A -> file B concurrent render transition (`R-04`); active-row keyboard focus before -> after `Enter` (`R-05`); refresh -> cancel -> keep prior status intact (`R-04`).
- **Use Case Testing:**
  - The core reader journey (pick folder -> browse tree -> open document -> view relative diagram -> follow internal link -> refresh after edits) is thoroughly demonstrated in [renderer.spec.ts](e2e/renderer.spec.ts), though error-recovery use cases (unreadable folder, empty folder, broken link, remote tracker blocked) are missing.

---

## 7. Pedagogical Comments

- **Strong "why" commentary across source and tests:** File headers in [app.js](app.js), [paths.js](src/paths.js), [dev-server.mjs](scripts/dev-server.mjs), [playwright.config.ts](playwright.config.ts), [fixture.ts](e2e/fixture.ts), [paths.spec.ts](spec/paths.spec.ts), [renderer.spec.ts](e2e/renderer.spec.ts), and [accessibility.spec.ts](e2e/accessibility.spec.ts) explain architectural rationale (`file://`-safe classic script, inert `<template>`, why E2E drives `webkitdirectory`, why `styles.css` overrides `.hljs-keyword` instead of mutating vendor CSS).
- **Helpful inline requirement back-references:** Comments routinely link code directly to `FR-3`, `FR-9`, `FR-10`, `FR-11`, `DR-MR-08`, `DR-MR-11`, and `MR-09`, making design-to-code traceability easy for mid-level learners to follow.
- **Small accuracy gaps to clean up:** [app.js](app.js) line 148 comments `// never fetch remote` on a line that only guards `<img>` `src` (not `srcset`, media tags, or `<style>` -- `R-01`), and [paths.d.ts](src/paths.d.ts) line 49 leaves an orphaned `eslint-disable-next-line` comment (`R-09`).

---

[<- Previous: Recommendations](05_RECOMMENDATIONS.md) | [Back to Index](00_CODE_REVIEW_Antigravity_Gemini_4_v1_20261213T1505Z.md) | [Next: Migration Plans ->](07_MIGRATION_PLANS.md)
