<!--
  AUDIENCE: Engineers and AI agents maintaining this project's test suite.
  PURPOSE:  Design/implementation note for the accessibility evidence lane (MR-09,
            portfolio P-08) — the authoritative record of exactly what is scanned,
            with which rules, and how findings are handled.
  LOCATION: docs/accessibility-lane.md
-->

# Accessibility Evidence Lane (MR-09 / MR-MAINT-01)

**Status:** Expanded specification fixed before implementation (`MR-09`, expanded under approved `MR-MAINT-01 v1` Decision `D-MR-3`)
**Created:** 2026-07-14
**Updated:** 2026-12-16
**Source:** portfolio backlog item P-08 (`MR-09`) and `MR-MAINT-01` (`docs/implementation-plans/2026-12-14_mr-maint-01-security-hardening-and-defects.md`, finding `R-05`, Decision `D-MR-3`).

This note is written **before** any axe code so that the scope of the accessibility claim is
fixed by design, not by whatever happened to pass. Public wording (README, portfolio) may claim
only the states and rule tags recorded here.

---

## 1. Host choice

**Host: `markdown-renderer` (this repository).** Rationale:

- Public, owned, and Apache-2.0 licensed — results are reviewer-visible with no access hurdles.
- A deterministic, dependency-free static page: scans run against a stable DOM with no network,
  auth, or data variability.
- Already Playwright-tested (`e2e/renderer.spec.ts`, Chromium, `webkitdirectory` fallback), so the
  axe engine rides the existing browser test stack with zero new infrastructure.
- As a *reading surface*, accessibility is a genuine product quality here, not a box-tick.

**Why not Mobile Forex:** the portfolio backlog allows Mobile Forex only if a documented
role-targeting reason outweighs Markdown Renderer's simpler deterministic surface. No such reason
exists at the time of writing: no active engagement targets a mobile-accessibility role, and the
Mobile Forex surface is neither public nor as deterministic. Default stands.

## 2. Engine and where it runs

- **Engine:** `axe-core` via **`@axe-core/playwright`**, installed as a **dev-dependency only**.
  The shipped page stays build-free, vendored, and `file://`-capable (DR-MR-02/DR-MR-04): nothing
  in this lane adds a runtime dependency or build step.
- **Where:** a new spec `e2e/accessibility.spec.ts` inside the existing Playwright E2E suite, so
  the lane runs as part of **`npm run verify`** (typecheck + Vitest + Playwright) and therefore in
  the normal CI gate — the single existing check **`verify (Node 24)`**, unchanged in name and
  triggers. The lane cannot be skipped without failing the normal gate.
- **Evidence on failure:** CI already uploads the Playwright report as a failure-only artifact
  (14-day retention); each axe scan additionally attaches its violations array as a JSON test
  attachment so findings are readable straight from the report.

## 3. Representative states scanned (the exact scope of the claim)

Six deterministic UI states, reached with the suite's existing fixture-loading helper
(`sample-docs/` and a synthetic multi-language markdown fixture via the `webkitdirectory` fallback):

| State | How it is reached | Why it is meaningful |
|---|---|---|
| **S1 — Initial page** | Open `index.html`; no folder chosen (refresh disabled), light theme | The empty/entry experience: landmark structure, control labelling, focus order of the picker controls. |
| **S2 — Tree populated and drilled** | Load `sample-docs/`, expand the `notes` directory, light theme | The `<details>`-based tree sidebar (FR-10/FR-11): expandable structure semantics, link/summary names. |
| **S3 — Document rendered** | Select `index.md`, whose render includes headings, a highlighted code block, and a table, light theme | The core reading surface incl. vendored `highlight.js` styling — a primary source of colour-contrast findings. |
| **S4 — Filter flat list** | Type `guide` into `#file-filter` so the tree is replaced by the flat match list (FR-5), light theme | A dynamic content swap: list semantics and the filter input's labelling. |
| **S5 — Dark theme, document rendered** | Load `sample-docs/`, toggle `#theme-toggle` to `data-theme="dark"`, select `index.md` | Dark-theme surface contrast across controls (incl. `.btn--primary`), sidebar, document body, and dark `highlight.js` tokens (`MR-MAINT-01`, Decision `D-MR-3`). |
| **S6 — Multi-language code blocks (light and dark)** | Render a multi-language markdown fixture containing HTML, CSS, JavaScript, Python and Markdown fenced code blocks, scanned in both light and dark themes | Exercises token classes omitted by `sample-docs/index.md` (`.hljs-built_in`, `.hljs-symbol`, `.hljs-name`, `.hljs-quote`, `.hljs-selector-tag`, `.hljs-selector-pseudo`, `.hljs-section`) so contrast regressions cannot hide in untested highlight tokens (`MR-MAINT-01`, Decision `D-MR-3`). |

Each scan waits on the state's own functional assertions (the same ones the existing E2E tests
use) before invoking axe, so results are deterministic. Together, `S1-S6` cover both the default
light theme (`S1-S4`, `S6` light) and the dark theme (`S5`, `S6` dark). Scanning further states is
optional and **must not** widen the public claim beyond these six.

## 4. Standards and rules claimed

- **Included:** WCAG 2.0/2.1 levels A and AA, via the axe tags
  **`wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`** —
  `new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])`.
- **Deliberately excluded:** axe **`best-practice`** rules. They are advisory, not WCAG
  success criteria, and including them would blur what the pass actually certifies. This exclusion
  is intentional and permanent for this lane.
- **No "WCAG compliant" phrasing anywhere.** The claim is precisely: *these six states pass the
  axe-core rules tagged wcag2a/wcag2aa/wcag21a/wcag21aa, with the waivers (if any) listed below.*

## 5. Remediation and waiver policy

- Every violation found is either **fixed** or **waived** — never ignored, and never resolved by
  disabling a whole scan or dropping a state.
- **Fixes** to the shipped page are allowed only when justified by a recorded violation, and must
  keep the page build-free, vendored, and `file://`-capable, with the full existing test suite
  green after each fix (`npm run verify` rerun in full).
- **Waivers** are the exception: a waiver is recorded per rule **and** per scope (axe rule id +
  selector scope + reason + evidence) in §6 below, and excluded precisely in the spec
  (per-rule/per-element), never by disabling entire scans. Expected candidate: colour contrast
  inside the vendored `highlight.js` theme — where switching to an accessible vendored theme is
  preferred over waiving.
- If a fix would break the `file://`/vendoring runtime contract, the fix is reverted and a narrow
  waiver recorded instead: the runtime contract outranks an individual axe rule.

## 6. Recorded waivers

**None.** The spec excludes nothing: every scan (`S1-S6`) runs the full §4 tag set with no per-rule or
per-element exclusions. All violations found were fixed in the page (§7).

## 7. Findings and resolutions (implementation record)

First run of the lane (2026-07-14, `@axe-core/playwright` 4.12.1 / axe-core 4.12.1, tags per §4)
found **one violation**; all other scans were clean. The 2026-12-16 `MR-MAINT-01` expansion
(`S5` dark theme and `S6` multi-language code blocks in light and dark themes) surfaced additional
dark-theme button and syntax-token contrast failures. Every violation was fixed in `styles.css`
while keeping vendored stylesheets pristine — no waiver required:

| State | Axe rule (impact) | Finding | Resolution |
|---|---|---|---|
| S3 | `color-contrast` (serious) | The vendored `highlight-github.min.css` (light) theme paints the doctag/keyword/template/type token group `#d73a49`, which is **4.30:1** against the code-block background `#f6f8fa` — below the WCAG AA 4.5:1 minimum. Flagged nodes: `.hljs-keyword` (x2), `.hljs-variable.language_`. | **Fixed in `styles.css`** (vendor files stay pristine): a `[data-theme="light"]`-scoped override recolours that token group to GitHub's darker red `#b31d28` (**6.32:1** on the same background). Scoped to the light theme because the dark hljs sheet uses different colours. |
| S5 | `color-contrast` (serious) | Dark-theme `.btn--primary` (`#choose-folder`) painted `#ffffff` on `--accent` (`#2f81f7`), measured by `@axe-core/playwright` 4.14.1 at **3.74:1** — below the WCAG AA 4.5:1 minimum for normal text. | **Fixed in `styles.css`** (`MR-MAINT-01`, `R-05`): introduced `--btn-primary-bg` (`#0969da` light, **5.19:1**; `#1f6feb` dark, **4.63:1** with `#ffffff`) for `.btn--primary` while preserving `--accent: #2f81f7` (**5.05:1** on `#0d1117`) for dark-theme body links. Negative-control probe reverting `--btn-primary-bg` to `#2f81f7` confirmed `S5` fails `color-contrast` at `3.74:1`. |
| S6 (light) | `color-contrast` (serious) | Vendored `highlight-github.min.css` painted `.hljs-built_in`/`.hljs-symbol` at `#e36209` (**3.28:1** on `#f6f8fa`) and `.hljs-name`/`.hljs-quote`/`.hljs-selector-tag`/`.hljs-selector-pseudo` at `#22863a` (**4.35:1** on `#f6f8fa`). | **Fixed in `styles.css`** (`MR-MAINT-01`, `R-05`, vendor CSS untouched): added `[data-theme="light"]` overrides using `#953800` (**6.94:1**) for `.hljs-built_in`/`.hljs-symbol` and `#116329` (**6.94:1**) for `.hljs-name`/`.hljs-quote`/`.hljs-selector-tag`/`.hljs-selector-pseudo`. |
| S6 (dark) | `color-contrast` (serious) | Vendored `highlight-github-dark.min.css` painted `.hljs-section` at `#1f6feb` (**3.73:1** on `--code-bg` `#161b22`). | **Fixed in `styles.css`** (`MR-MAINT-01`, `R-05`, vendor CSS untouched): added `[data-theme="dark"] .hljs-section { color: #58a6ff; }` (**6.85:1** on `#161b22`). |

S1, S2, and S4 passed with zero violations on the first run; S5 and S6 (light and dark) pass with zero violations under the `MR-MAINT-01` fixes.

## 8. How to run it

```bash
npm run verify                                   # full gate (typecheck + unit + E2E incl. this lane)
npx playwright test e2e/accessibility.spec.ts    # the accessibility lane alone
```
