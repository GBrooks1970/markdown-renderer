# Annex: Dependency, Security, Licence, and Metrics Evidence

[<- Back to Index](../00_CODE_REVIEW_Antigravity_Gemini_4_v1_20261213T1505Z.md)

**Reviewer:** AI assistant (Antigravity Gemini 4)
**Date:** 2026-12-13T15:05Z
**Repository State:** `main` at `fb4e419` (clean working tree; Node `v24.18.0`, npm `11.16.0`)

---

## 1. Local Validation Commands Executed

| Command | Exit Code | Duration | Summary |
|---|---:|---:|---|
| `npm run verify` | 0 | 39s | `tsc -p tsconfig.spec.json` clean; Vitest 1 file / 23/23 tests passed (777ms); Playwright Chromium 16/16 passed (18.1s: 4 axe-core + 12 functional). |
| `npm audit` | 1 | <3s | 5 vulnerabilities (3 High, 2 Moderate) in dev-only `vitest@4.1.10` dependency tree; fixable via `npm audit fix`. |
| `npm outdated` | 1 | <3s | All 5 direct devDependencies have newer versions available. |
| `npm ls nanoid source-map-js vite @vitest/mocker` | 0 | <2s | Confirmed all 5 vulnerable packages are transitive/direct under dev-only `vitest@4.1.10`. |
| `npm view marked dompurify highlight.js version` | 0 | <3s | Latest npm versions: `marked@18.4.1`, `dompurify@3.5.1`, `highlight.js@11.12.0`. |
| `gh run list --limit 6` | 0 | <2s | Latest `main` CI (`31266635969`) and Pages (`31266635971`) both `success` (2026-08-08T16:18:42Z); confirmed Pages ran on doc-only PRs #16 and #17. |
| Secrets regex scan over tracked non-vendor/non-review files | 0 | <1s | 0 matches for tokens, private keys, or hardcoded secrets. |

---

## 2. `npm audit` Vulnerability Breakdown (2026-12-13)

All five advisories live in devDependencies (not deployed by [pages.yml](.github/workflows/pages.yml)) and directly contradict [backlog.md](docs/backlog.md) (line 64: "`npm audit` 0 vulnerabilities").

| Package | Installed | Vulnerable Range | Severity | Advisories | Dependency Path |
|---|---|---|---|---|---|
| `vite` | `8.1.5` | `8.0.0 - 8.1.5` | High | `GHSA-698v-4r3x-3vcv`, `GHSA-r825-w8mm-5pxw`, `GHSA-587h-7wmj-h5pm`, `GHSA-9jrq-w75r-8gcw`, `GHSA-rq7h-c2jc-7f22` | `vitest@4.1.10 -> vite@8.1.5` |
| `nanoid` | `3.3.16` | `<3.3.18` | High | `GHSA-2v37-7h3g-55p8` | `vitest@4.1.10 -> vite@8.1.5 -> postcss@8.5.25 -> nanoid@3.3.16` |
| `source-map-js` | `1.2.1` | `1.0.0 - 1.2.1` | High | `GHSA-68fv-2mgg-jv7q` | `vitest@4.1.10 -> vite@8.1.5 -> postcss@8.5.25 -> source-map-js@1.2.1` |
| `@vitest/mocker` | `4.1.10` | `<=4.1.11` | Moderate | `GHSA-82fw-gwwq-j7x9`, `GHSA-qxg6-89mg-rqv8` | `vitest@4.1.10 -> @vitest/mocker@4.1.10` |
| `vitest` | `4.1.10` | `2.1.0-beta.1 - 4.1.10` | Moderate | Depends on vulnerable `@vitest/mocker` | Direct `devDependency` ([package.json](package.json) line 28) |

---

## 3. Direct Dev-Dependency Currency (`npm outdated`)

| Package | Current | Wanted | Latest | Source Line |
|---|---:|---:|---:|---|
| `@axe-core/playwright` | `4.12.1` | `4.14.1` | `4.14.1` | [package.json](package.json) (line 24) |
| `@playwright/test` | `1.61.1` | `1.66.0` | `1.66.0` | [package.json](package.json) (line 25) |
| `@types/node` | `24.13.3` | `24.19.5` | `26.6.12` | [package.json](package.json) (line 26) |
| `typescript` | `5.9.3` | `5.9.3` | `7.0.2` | [package.json](package.json) (line 27) |
| `vitest` | `4.1.10` | `4.1.12` | `5.1.2` | [package.json](package.json) (line 28) |

---

## 4. Vendored Runtime Libraries (Outside `npm audit` Visibility)

| File | Library | Vendored Version | Latest npm | Known Advisories Checked | Notes |
|---|---|---:|---:|---|---|
| [marked.min.js](vendor/marked.min.js) (line 2) | `marked` | `14.1.4` | `18.4.1` | None identified for `14.1.4` | 4 major versions behind; v14 omits heading `id` attributes by default. |
| [purify.min.js](vendor/purify.min.js) (lines 1-2) | `DOMPurify` | `3.1.7` | `3.5.1` | **CVE-2025-15599** (`3.1.3`..`3.2.6`, `SAFE_FOR_XML` rawtext validation; `SAFE_FOR_XML` is enabled by default in line 2). **CVE-2025-26791** (`< 3.2.4`, applies when `SAFE_FOR_TEMPLATES` is enabled; not enabled by default). | Highest-priority vendor upgrade (`R-01`). |
| [highlight.min.js](vendor/highlight.min.js) (line 2) | `highlight.js` | `11.10.0` | `11.12.0` | **CVE-2026-133937** (grammar ReDoS in specific language grammars) | Synchronous main-thread execution on untrusted fenced code blocks. |
| [highlight-github.min.css](vendor/highlight-github.min.css) / [highlight-github-dark.min.css](vendor/highlight-github-dark.min.css) | `highlight.js` themes | `11.10.0` | `11.12.0` | N/A (CSS) | Multiple tokens fall below WCAG 2.1 AA 4.5:1 against `--code-bg` (Section 6 below). |

---

## 5. Licence Compliance Matrix

| Asset | Declared Licence | Evidence | Deployment Status |
|---|---|---|---|
| Original code and docs | `Apache-2.0` | [LICENSE](LICENSE) (lines 1-201), [package.json](package.json) (line 6), [package-lock.json](package-lock.json) (line 10), [readme.md](readme.md) (lines 171-176) | Root `LICENSE` and `THIRD_PARTY_NOTICES.md` are in repo root; not currently copied into `_site/` by [pages.yml](.github/workflows/pages.yml) (`R-08`). |
| `vendor/marked.min.js` (`14.1.4`) | `MIT` + upstream Markdown terms | [marked-14.1.4-LICENSE.md](vendor/licenses/marked-14.1.4-LICENSE.md) (2,986 bytes) + header in minified file | Staged to `_site/vendor/` by [pages.yml](.github/workflows/pages.yml) (line 30). |
| `vendor/purify.min.js` (`3.1.7`) | `Apache-2.0 OR MPL-2.0` | [dompurify-3.1.7-LICENSE.txt](vendor/licenses/dompurify-3.1.7-LICENSE.txt) (28,295 bytes, both texts) + header | Staged to `_site/vendor/` by [pages.yml](.github/workflows/pages.yml) (line 30). |
| `vendor/highlight.*` (`11.10.0`) | `BSD-3-Clause` | [highlight.js-11.10.0-LICENSE.txt](vendor/licenses/highlight.js-11.10.0-LICENSE.txt) (1,543 bytes) + header | Staged to `_site/vendor/` by [pages.yml](.github/workflows/pages.yml) (line 30). |

---

## 6. Empirical Code and WCAG Contrast Verifications

### Node Reproduction of `src/paths.js` Defects (`R-03`, `R-07`)

Executed against [paths.js](src/paths.js) on Node `v24.18.0`:

```text
buildTree([{ relativePath: 'constructor/notes.md' }])
  -> THREW TypeError: Cannot read properties of undefined (reading 'push')

resolvePath('docs/page.md', '../../../index.md')
  -> 'index.md'  (silently clamped to root instead of returning null)

restoreTreeState(buildTree([{ relativePath: 'a.md' }]), new Set(['toString']), 'constructor')
  -> {"expanded":["toString"],"activePath":"constructor"}
```

### Computed WCAG 2.1 Contrast Ratios (`R-05`)

Calculated using standard sRGB relative luminance formula against rendered backgrounds in [styles.css](styles.css) and `vendor/highlight-github*.min.css` (WCAG 2.1 AA normal-text threshold = `4.50:1`):

| Surface / Selector | Foreground | Background | Ratio | WCAG AA (4.5:1) |
|---|---|---|---:|---|
| Dark `.btn--primary` ([styles.css](styles.css) lines 25-26, 73) | `#ffffff` | `#2f81f7` | `3.75:1` | FAIL |
| Light `.btn--primary` ([styles.css](styles.css) lines 10-11, 73) | `#ffffff` | `#0969da` | `5.19:1` | PASS |
| Dark `.markdown-body a` ([styles.css](styles.css) lines 20, 25, 200) | `#2f81f7` | `#0d1117` | `5.05:1` | PASS |
| Dark `.hljs-section` ([highlight-github-dark.min.css](vendor/highlight-github-dark.min.css) line 10 on `--code-bg`) | `#1f6feb` | `#161b22` | `3.73:1` | FAIL |
| Dark `.hljs-comment` ([highlight-github-dark.min.css](vendor/highlight-github-dark.min.css) line 10 on `--code-bg`) | `#8b949e` | `#161b22` | `5.62:1` | PASS |
| Light `.hljs-built_in` / `.hljs-symbol` ([highlight-github.min.css](vendor/highlight-github.min.css) line 10 on `--code-bg`) | `#e36209` | `#f6f8fa` | `3.28:1` | FAIL |
| Light `.hljs-name` / `.hljs-selector-tag` ([highlight-github.min.css](vendor/highlight-github.min.css) line 10 on `--code-bg`) | `#22863a` | `#f6f8fa` | `4.35:1` | FAIL |
| Light `.hljs-comment` ([highlight-github.min.css](vendor/highlight-github.min.css) line 10 on `--code-bg`) | `#6a737d` | `#f6f8fa` | `4.52:1` | PASS |
| Light `--text-muted` on `--bg-elevated` ([styles.css](styles.css) lines 6, 9) | `#656d76` | `#f6f8fa` | `4.93:1` | PASS |

---

## 7. Quantitative Repository Metrics

| Metric | Value | Source |
|---|---:|---|
| Application runtime files (excl. `vendor/`) | 4 (`index.html`, `styles.css`, `app.js`, `src/paths.js`) | `git ls-files` |
| Runtime LOC (excl. `vendor/`) | 907 (`index.html`: 64, `styles.css`: 242, `app.js`: 444, `src/paths.js`: 157) | Direct line count |
| Dev server LOC | 55 (`scripts/dev-server.mjs`) | Direct line count |
| Type declaration LOC | 51 (`src/paths.d.ts`) | Direct line count |
| Test files / total tests | 3 spec files + 1 fixture / 39 tests (23 Vitest + 12 functional E2E + 4 axe-core) | `npm run verify` |
| CI / Pages workflows | 2 (`.github/workflows/ci.yml`, `.github/workflows/pages.yml`) | `git ls-files` |
| Previous `.review/` folders | 3 (`CLAUDE_Fable_5_v1`, `CODEX_v1`, `Gemini_v1`) | `.review/` |

---

## 8. Recorded Questions (Unattended Review Mode)

No prompt gate required blocking user input (`gates` resolved cleanly via `portfolio-prompts/registry.yml` to `npm run verify`). The following owner decisions are recorded for the next triage session without blocking this review:

1. **Vendored library refresh and CSP hardening (`R-01`):** Should the next remediation tranche upgrade `vendor/purify.min.js` (`3.1.7` -> `3.5.1+`), `vendor/highlight.min.js` (`11.10.0` -> `11.12.0+`), and `vendor/marked.min.js` (`14.1.4` -> `18.x`) with refreshed `vendor/licenses/` texts, tighten `DOMPurify.sanitize()` (`FORBID_TAGS`/`FORBID_ATTR`), and add a strict `<meta>` Content-Security-Policy to [index.html](index.html)?
2. **Dark-theme and richer-syntax accessibility scope (`R-05`):** Should `markdown-renderer` fix dark-theme `.btn--primary` (`3.75:1`) and the remaining light/dark `highlight.js` token contrast gaps while keeping [accessibility-lane.md](docs/accessibility-lane.md)'s public claim scoped to S1-S4 light theme, or expand the claimed lane to include dark theme and a multi-language syntax fixture?
3. **Lifecycle disposition before `close-project` (`R-01`..`R-05`):** Given the 5 live `npm audit` vulnerabilities contradicting [backlog.md](docs/backlog.md) and the verified runtime/security bugs (`R-01`, `R-03`, `R-04`, `R-05`), should `markdown-renderer` reopen briefly from `resting` for a focused hardening pass before running `close-project`?

---

[<- Previous: Migration Plans](../07_MIGRATION_PLANS.md) | [Back to Index](../00_CODE_REVIEW_Antigravity_Gemini_4_v1_20261213T1505Z.md)
