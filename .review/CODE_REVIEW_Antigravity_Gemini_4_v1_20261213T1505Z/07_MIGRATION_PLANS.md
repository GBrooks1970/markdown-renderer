# Migration Plans

[<- Back to Index](00_CODE_REVIEW_Antigravity_Gemini_4_v1_20261213T1505Z.md) | [Next: Annex ->](ANNEX/DEPENDENCY_SECURITY_LICENCE_AND_METRICS.md)

**Reviewer:** AI assistant (Antigravity Gemini 4)
**Date:** 2026-12-13T15:05Z

Each plan is tailored to `markdown-renderer` as a single-repository, zero-build offline static product, preserving its core runtime contract (`DR-MR-02`, `DR-MR-04`).

---

## 1. Single Source of Truth for Features (Requirements, Security Spec, and Test Traceability)

Currently, requirement status and test traceability are split across [backlog.md](docs/backlog.md), [design-document.md](docs/design-document.md), [design-document-folder-navigation.md](docs/design-document-folder-navigation.md), [accessibility-lane.md](docs/accessibility-lane.md), and [readme.md](readme.md), with fictional `TC-*` identifiers (including unimplemented `TC-SEC-01..03`) and stale `Draft` status on the folder-navigation design. Consolidate truth without adding heavy tooling:

- **Reconcile `docs/backlog.md` as the single status ledger:** Record triaged findings from this review (starting with `R-01` security hardening and `R-02` `npm audit` remediation) before updating the backlog back to zero outstanding, ensuring no claim such as "`npm audit` 0 vulnerabilities" outlives its verification run.
- **Replace abstract `TC-*` placeholders with concrete spec references:** In both [design-document.md](docs/design-document.md) (lines 215-225) and [design-document-folder-navigation.md](docs/design-document-folder-navigation.md) (lines 168-174), map each `FR-*` / `NFR-*` row directly to the actual spec file and test title (for example `spec/paths.spec.ts` or `e2e/renderer.spec.ts`) and mark any unautomated requirement explicitly as `Manual` or `Unautomated` rather than `Shipped`.
- **Implement the missing security and edge-case specs:** Add an `e2e/security.spec.ts` (or a dedicated `describe` block in `e2e/renderer.spec.ts`) fulfilling `NFR-4` (`TC-SEC-01..03`: script/event-handler sanitisation, CSS injection blocking, zero outbound network fetches via `page.on('request')`) so the traceability matrix is backed by executable tests.
- **Align the folder-navigation design document with shipped state:** Flip [design-document-folder-navigation.md](docs/design-document-folder-navigation.md) (line 7) from `Draft` to `Implemented`, update its base-doc reference from `v0.3` to `v0.4`, and close the residual stale lines in [design-document.md](docs/design-document.md) (v0.4 history Playwright range, Q4 `jsdom`, Appendix C).
- **Consolidate the documentation index in `readme.md`:** Expand the Documentation table in [readme.md](readme.md) (lines 137-141) to link `docs/backlog.md`, `docs/design-document-folder-navigation.md`, `THIRD_PARTY_NOTICES.md`, and `vendor/vendored-libraries.md`, and replace `npx serve` (line 165) with `npm run dev`.
- **Unify `src/paths.js` and `src/paths.d.ts` validation:** Add a lightweight `checkJs` TypeScript check (no build output, `noEmit: true`) covering `src/paths.js`, `app.js`, and `scripts/dev-server.mjs` so the declaration contract and runtime implementation cannot drift silently.

---

## 2. Docker Compose for Local Development

N/A - `markdown-renderer` is a zero-build, zero-server static HTML/CSS/vanilla-JS product designed to open directly in any modern browser (or over its 55-line zero-dependency Node dev server [dev-server.mjs](scripts/dev-server.mjs)) with no databases, containers, or external services (`DR-MR-02`, `DR-MR-04`). Introducing Docker Compose for local development would violate KISS/YAGNI and directly undermine the project's core value proposition.

- **Single future caveat (optional visual regression only):** If the parked visual-regression baseline idea in [backlog.md](docs/backlog.md) (lines 124-125) is later promoted, a one-off `docker run` using the pinned official Playwright Linux image (`mcr.microsoft.com/playwright`) could optionally be documented for updating Linux font-rendered screenshot baselines locally from Windows/macOS, without ever adding Docker as a runtime or `npm run verify` prerequisite.

---

## 3. GitHub Actions / Workflow Hardening Plan

Current CI ([ci.yml](.github/workflows/ci.yml)) and Pages ([pages.yml](.github/workflows/pages.yml)) workflows are clean and passing, but they leave advisories undetected, deploy Pages on docs-only pushes without waiting for `verify`, omit timeouts, and use mutable action tags. Harden them incrementally across five small PR-sized steps:

- **Step 1 - Add dependency security auditing and a weekly schedule:** Add `npm audit --audit-level=moderate` as a step in [ci.yml](.github/workflows/ci.yml) (once `R-02` is patched to 0 vulnerabilities) plus a weekly `schedule` cron trigger (e.g. Mondays UTC) so new dev-dependency advisories fail noisily instead of sitting unseen on a resting repo.
- **Step 2 - Gate GitHub Pages deployment on `verify` and runtime paths:** Either fold the `pages` build/deploy jobs into [ci.yml](.github/workflows/ci.yml) on `push` to `main` with `needs: verify` (preserving the exact `verify (Node 24)` check name), or trigger [pages.yml](.github/workflows/pages.yml) via `workflow_run` on successful `CI` completion, and restrict automatic redeploys with a `paths:` filter (`index.html`, `styles.css`, `app.js`, `src/paths.js`, `vendor/**`, `sample-docs/**`, `.github/workflows/pages.yml`) while keeping `workflow_dispatch` for manual redeploys.
- **Step 3 - Tighten the `_site/` staging manifest:** In [pages.yml](.github/workflows/pages.yml) (lines 28-30), stage `LICENSE` and `THIRD_PARTY_NOTICES.md` alongside the runtime files and copy `src/paths.js` explicitly instead of all of `src/` (avoiding publishing TypeScript declaration file `src/paths.d.ts` to end users).
- **Step 4 - Add explicit job timeouts and Playwright browser caching:** Set `timeout-minutes: 15` on `verify` and `timeout-minutes: 10` on Pages `build`/`deploy`; cache `~/.cache/ms-playwright` keyed on `package-lock.json` (falling back cleanly to `npx playwright install --with-deps chromium` on cache miss) to trim CI run duration and network downloads.
- **Step 5 - Pin GitHub Actions to commit SHAs:** Replace mutable major tags (`actions/checkout@v5`, `actions/setup-node@v5`, `actions/upload-artifact@v6`, `actions/upload-pages-artifact@v5`, `actions/deploy-pages@v5`) with pinned 40-character commit SHAs annotated with their semantic version comments.
- **Step 6 - Add a lightweight vendored-library currency check (scheduled only):** Add a non-blocking scheduled job or script comparing `vendor/vendored-libraries.md` versions against `npm view marked dompurify highlight.js version` so stale vendored runtime libraries like DOMPurify `3.1.7` (`R-01`) never drift unnoticed for months.

---

[<- Previous: Architecture Assessment](06_ARCHITECTURE_ASSESSMENT.md) | [Back to Index](00_CODE_REVIEW_Antigravity_Gemini_4_v1_20261213T1505Z.md) | [Next: Annex ->](ANNEX/DEPENDENCY_SECURITY_LICENCE_AND_METRICS.md)
