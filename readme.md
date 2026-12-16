<!--
  AUDIENCE: Engineers and AI agents encountering this repository for the first time.
  PURPOSE:  Project entry point — purpose, prerequisites, quick-start, development workflow, and links to deeper docs.
  LOCATION: readme.md (project root)
  TEMPLATE: templates/readme.template.md
-->

# Markdown Renderer

**Updated: 2026-12-16**

A general-purpose, self-contained static HTML page that renders local markdown files. Pick a folder, browse its markdown files in a sidebar, and read any of them as formatted, syntax-highlighted HTML in a scrollable pane. It runs entirely client-side with **no build step and no network connection** — open the page in a browser and use it.

The project is **implemented, security-hardened and tested** (design -> implementation -> Vitest/Playwright functional, security and accessibility suites, all green). The design documents remain the authoritative record of requirements and decisions.

**Live demo:** <https://gbrooks1970.github.io/markdown-renderer/> — the page served straight from this repository via GitHub Pages (gated on CI verification passing). To try it, click "Choose folder" and pick any local folder of markdown files (for example a clone of this repository's [`sample-docs/`](sample-docs/) folder).

---

## Development Workflow

  - **What is authoritative now?** Start with the [backlog](docs/backlog.md). For scope,
    requirements and architecture decisions read [`docs/design-document.md`](docs/design-document.md),
    [`docs/design-document-folder-navigation.md`](docs/design-document-folder-navigation.md) and
    [`docs/accessibility-lane.md`](docs/accessibility-lane.md). The
    [implementation plans index](docs/implementation-plans/_index.md) lists current proposals and
    decisions; [implementation logs](docs/implementation-logs/) record completed deliveries.
  - **Does the change need a plan?** Record an exemption and reason for pure investigations,
    planning, factual updates or logs. For substantive changes to behaviour, security boundary,
    dependencies, workflows or scope, write a full proposal from
    [`docs/templates/implementation-plan.template.md`](docs/templates/implementation-plan.template.md),
    index it in `docs/implementation-plans/_index.md`, present it and wait for explicit owner approval.
  - **May work start or continue?** Record the owner's verbatim approval, date, identity, version
    and merge authority in the plan, and commit the approved plan and index before changing code or
    dependencies. Re-check scope and approval on resume or before delegating; if the design changes
    materially, write a new versioned plan and obtain fresh approval.
  - **What proves delivery?** Run `npm audit --audit-level=moderate` (0 vulnerabilities) and
    `npm run verify` (`typecheck` incl. `checkJs`, Vitest unit/dev-server tests, and Playwright
    functional, security and accessibility suites) locally and in GitHub Actions
    [`.github/workflows/ci.yml`](.github/workflows/ci.yml) (`verify (Node 24)` + `build-pages`
    staging check) plus [`.github/workflows/dependency-audit.yml`](.github/workflows/dependency-audit.yml).
    Every change to `main` goes via branch and pull request; the **owner (`Gary Brooks`) authorises
    every merge** explicitly (no autonomous merging).
  - **What remains after merge?** Verify the live GitHub Pages deployment serves the updated
    `index.html`, vendored libraries, `LICENSE` and `THIRD_PARTY_NOTICES.md`, append verified
    outcome evidence to the plan, and record an immutable log under `docs/implementation-logs/`.

---

## Project Structure

### Shared Packages

N/A — this is a standalone single-page tool with no shared packages.

### Stacks

- **markdown-renderer** (`./`) — HTML5 + CSS3 + vanilla JavaScript (ES2020), no framework, no server. Entry point is `index.html` (opened directly in a browser).

Layout of the source tree:

- `index.html`, `styles.css`, `app.js` — the shipped static page (no build).
- `src/paths.js` — pure, prototype-safe path/URL/tree helpers, published on a global so both the page and the unit tests consume the same code (unit-tested in isolation and checked via `checkJs`).
- `vendor/` — locally vendored `marked` (`18.4.1`), `DOMPurify` (`3.5.1`), and `highlight.js` (`11.12.0`) with pinned SHA-256 digests and full upstream licences under `vendor/licenses/`.
- `sample-docs/` — a demo folder to try the viewer.
- `spec/` — Vitest unit and dev-server containment tests; `e2e/` — Playwright functional, security and accessibility browser tests; `scripts/dev-server.mjs` — dependency-free static dev server with strict path containment.

All third-party libraries are **vendored locally** so the page works fully offline. Test tooling is **dev-only** — nothing in the shipped page requires a build.

---

## Installation and Build

### Prerequisites

- **To use the page:** a modern web browser. No Node, no package manager, no build tooling.
  - **Best experience:** Chromium-based (Chrome, Edge, Opera) — uses the File System Access API.
  - **Supported via fallback:** Firefox, Safari — use the `<input webkitdirectory>` folder picker.
- **To run the tests:** Node 24+ (CI baseline) and `npm` (dev-only; the page itself needs neither).

### Initial Setup

There is no build for the page itself:

```bash
# Clone, then open the page:
#   double-click  markdown-renderer/index.html
# or serve it on localhost (recommended — the File System Access API needs a secure context):
cd markdown-renderer
npm run dev          # static dev server on http://127.0.0.1:4180

# For the tests only:
npm ci
npx playwright install chromium
```

---

## Quick Start

### markdown-renderer

```text
1. Open index.html in a browser (or serve it on localhost with `npm run dev`).
2. Click "Choose folder" and select a folder containing markdown files.
3. The sidebar shows the folder layout as a tree of every .md / .markdown file
   found; click a folder to expand or collapse it.
4. Click a file (or focus it and press Enter) to render it in the scrollable display pane.
5. Use the filter box to narrow the list (a flat list of matches while filtering).
6. Click the refresh button (next to the folder path) to re-read the folder —
   on Chromium this is seamless; on Firefox/Safari the picker re-opens (the
   fallback's folder snapshot cannot be re-read).
```

---

## Testing

Test tooling matches the portfolio convention — **Vitest** for unit/server tests and **Playwright** for browser end-to-end, security and accessibility tests — and is dev-only.

```bash
npm audit --audit-level=moderate   # zero moderate+ advisories (also enforced in CI & weekly audit)
npm run typecheck                  # tsc against specs (tsconfig.spec.json) + JS checkJs (tsconfig.checkjs.json)
npm test                           # Vitest unit + dev-server containment tests (spec/)
npm run test:e2e                   # Playwright E2E, security and accessibility tests (e2e/)
npm run verify                     # typecheck + unit + e2e (the full local & CI gate)
```

- **Unit & dev-server (`spec/`)** — 36 Vitest tests covering pure helpers in `src/paths.js` (path/URL resolution, fail-closed out-of-root `..` handling, backslash normalisation, prototype-key safety for `constructor`/`prototype`/`__proto__`/`toString`, `buildTree` ordering, `ancestorsOf`, `restoreTreeState`) and `scripts/dev-server.mjs` containment (`200`, `404`, and `403 Forbidden` on raw and encoded sibling-prefix traversal).
- **Functional E2E (`e2e/renderer.spec.ts`)** — 16 Playwright tests against `sample-docs/` and synthetic fixtures: folder tree, drilldown, keyboard focus and `aria-current="page"` preservation, filtering with tree restore, rendering with code highlighting and tables, same-folder `blob:` images, internal `.md` links, broken/non-markdown/out-of-root link guards, external links, refresh (new file, vanished doc, cancelled fallback picker), async render-race protection with stale `blob:` revocation, dark-theme toggle (`aria-pressed`), and scroll-to-top reset.
- **Security (`e2e/security.spec.ts`)** — 4 Playwright tests proving `TC-SEC-01` (XSS scripts, event handlers, `javascript:` links, SVG/iframe/form blocking), `TC-SEC-02` (`<style>` and inline `style=""` stripping), `TC-SEC-03` (zero outbound network requests and stripping external/scheme `img[src]` including `data:`/`blob:` and `srcset`), and the `file://` offline contract under the strict `<meta>` CSP.

### Accessibility

The E2E suite includes an accessibility lane (`e2e/accessibility.spec.ts`) that runs
[axe-core](https://github.com/dequelabs/axe-core) via `@axe-core/playwright` (dev-only) on **six
representative states** across both light and dark themes: the initial page (`S1`, light), the
populated tree drilled into a folder (`S2`, light), a rendered document (`S3`, light), the filter's
flat match list (`S4`, light), a rendered document in dark theme (`S5`, dark), and multi-language
code blocks in both light and dark themes (`S6`). Each state is checked against the axe rules
tagged **`wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`** (WCAG 2.0/2.1 levels A and AA); axe
`best-practice` rules are deliberately excluded, and **zero per-rule waivers** are in force. This
claims only that those six states pass those rule sets — it is not a general WCAG conformance
statement. The lane runs inside `npm run verify` (and therefore in CI); on failure the violations
are attached as JSON to the Playwright report. Scope, policy and the findings record live in
[`docs/accessibility-lane.md`](docs/accessibility-lane.md).

```bash
npx playwright test e2e/accessibility.spec.ts    # the accessibility lane alone
```

---

## Architecture Overview

A single page hosts a two-pane layout (sidebar + display pane) driven by small vanilla-JS modules:

- **Folder Access Module** — obtains a directory via the File System Access API, with a `webkitdirectory` fallback that handles picker cancellation cleanly; refresh re-walks the retained handle or re-opens the fallback picker.
- **Enumeration Module** — recursively collects and deterministically sorts markdown file descriptors.
- **Render Module** — parses markdown (`marked`), sanitises with an explicit `SANITISE_CONFIG` (`DOMPurify`, HTML profile only; forbids `<style>`, media/embed/form tags and inline `style`/`srcset`/`poster`/`formaction`), highlights code (`highlight.js`), and guards against async render races with a monotonic sequence token that revokes orphaned `blob:` URLs.
- **Resource Resolution Module** — strips `srcset` and all external/scheme `img[src]` values (including `http:`, `https:`, `//`, `data:` and raw `blob:`) before resolving same-folder relative images into freshly minted `blob:` URLs on an inert `<template>`; intercepts internal `.md` links (checking existence first), guards non-markdown/out-of-root relative links without navigating away, and opens external links in a new tab.
- **Sidebar tree & focus management** — `src/paths.js` builds a prototype-safe (`Map`/`Set`) tree rendered as native `<details>/<summary>` folder nodes; active-row updates preserve keyboard focus and `aria-current="page"`.

Defence-in-depth is reinforced in `index.html` via a strict `<meta http-equiv="Content-Security-Policy">` (`default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' blob:; font-src 'self'; connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none';`) with zero inline-style mutations at runtime.

---

## Documentation

| Document | Location | Purpose |
|---|---|---|
| Design Document | [`docs/design-document.md`](docs/design-document.md) | Base design (v0.5), requirements (`FR-1..FR-8`, `NFR-1..NFR-5`), decisions (`DR-MR-01..07`), security boundary and traceability |
| Folder Navigation & Refresh Design | [`docs/design-document-folder-navigation.md`](docs/design-document-folder-navigation.md) | Folder tree, drilldown and refresh design (v0.4, `FR-9..FR-11`, `DR-MR-08..11`) |
| Accessibility Lane | [`docs/accessibility-lane.md`](docs/accessibility-lane.md) | Exact scope of the axe-core lane (`S1-S6`, light + dark), rule tags, exclusions, zero-waiver policy and findings record |
| Backlog | [`docs/backlog.md`](docs/backlog.md) | Single source of truth for risks, remediation status and next steps |
| Implementation Plans | [`docs/implementation-plans/_index.md`](docs/implementation-plans/_index.md) | Index of approved and historical maintenance plans |
| Implementation Logs | [`docs/implementation-logs/`](docs/implementation-logs/) | Immutable per-task delivery records |
| Vendored Libraries | [`vendor/vendored-libraries.md`](vendor/vendored-libraries.md) | Pinned runtime versions, upstream URLs, licences and SHA-256 digests |
| Third-Party Notices | [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md) | Repository-level licence boundary for vendored runtime assets |
| Project README | [`readme.md`](readme.md) | This entry point |

---

## Common Gotchas

### Typing a folder path does nothing / there is no path text box that reads disk

**Cause:** Browsers forbid a static page from reading an arbitrary filesystem path supplied as text (security sandbox).
**Solution:** Use the "Choose folder" picker. The path text box is a read-only display of the picked folder plus a quick filter, not a path entry field. A true typed path would require a local server (out of scope).

### Folder selection / sidebar does not appear on Firefox or Safari

**Cause:** The File System Access API is Chromium-only.
**Solution:** The page automatically falls back to the `<input webkitdirectory>` picker on those browsers; folder browsing still works.

### Markdown renders as raw text or libraries fail to load

**Cause:** Vendored library files missing or moved.
**Solution:** Ensure `vendor/marked.min.js`, `vendor/purify.min.js`, and `vendor/highlight.min.js` are present (vendored, not CDN, by design).

### File System Access API not available when opened via `file://`

**Cause:** The API needs a secure context.
**Solution:** Serve the page from `localhost` using `npm run dev` (`http://127.0.0.1:4180`), or rely on the `file://` fallback picker.

---

## Licence

[Apache License 2.0](LICENSE) — (c) 2026 Gary Brooks.

This licence covers the original Markdown Renderer code and documentation. The runtime distribution
also contains pinned copies of Marked, DOMPurify, and highlight.js under their respective upstream
terms. See [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) and the complete, versioned texts under
[`vendor/licenses/`](vendor/licenses/).

---

## Contributing

- Follow [`## Development Workflow`](#development-workflow): propose substantive changes in `docs/implementation-plans/` and obtain explicit owner approval before implementation.
- Record any structural change as a `DR-MR-*` decision and reflect it in `docs/design-document.md`.
- Keep the page static: no build step, no runtime network, libraries vendored with SHA-256 hashes and upstream licences.
- Sanitise all rendered HTML with `SANITISE_CONFIG` — never insert parsed markdown without `DOMPurify`, and never bypass the `<meta>` CSP.
