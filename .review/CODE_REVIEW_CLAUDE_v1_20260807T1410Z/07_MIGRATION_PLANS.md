# Migration Plans

[<- Architecture Assessment](06_ARCHITECTURE_ASSESSMENT.md) | [Back to Index](00_CODE_REVIEW_CLAUDE_v1_20260807T1410Z.md)

---

## Overview

This document outlines structural migration and enhancement plans for `markdown-renderer`.

---

## Plan 1: Single Source of Truth for Feature Specifications

- **Current State:** Feature requirements (FR-1..FR-11) and decision records (DR-MR-01..11) are maintained across [docs/design-document.md](docs/design-document.md), [docs/design-document-folder-navigation.md](docs/design-document-folder-navigation.md), and [docs/backlog.md](docs/backlog.md).
- **Goal:** Consolidate living specification records to ensure seamless future updates.
- **Strategy:**
  1. Retain [docs/backlog.md](docs/backlog.md) as the primary operational tracking source.
  2. Maintain `DR-MR-*` records in design documentation as immutable decision logs.
  3. Cross-reference Playwright spec titles directly with FR/DR numbers for automated traceability.
  4. Keep [readme.md](readme.md) updated with any operational changes.
  5. Enforce single-source documentation verification during PR reviews.

---

## Plan 2: Dev Server & Local Environment Containerization

- **Current State:** Project uses a lightweight Node script ([scripts/dev-server.mjs](scripts/dev-server.mjs)) for static local serving.
- **Goal:** Provide optional Docker support for completely reproducible local dev/test environments across platforms.
- **Strategy:**
  1. Add a lightweight `Dockerfile` based on `node:24-alpine` to serve static assets via `scripts/dev-server.mjs`.
  2. Create a `docker-compose.yml` file mapping port `4180` for instant local setup.
  3. Include container startup commands in [readme.md](readme.md).
  4. Ensure Docker container execution requires zero build steps or package installation.
  5. Validate containerized serving against local Playwright runs.

---

## Plan 3: Multi-Browser CI Pipeline & Pages Deployment Enhancement

- **Current State:** [.github/workflows/ci.yml](.github/workflows/ci.yml) runs verification strictly on Node 24 and Chromium. [.github/workflows/pages.yml](.github/workflows/pages.yml) deploys staged runtime files to GitHub Pages.
- **Goal:** Broaden CI browser validation and strengthen Pages deployment pipelines.
- **Strategy:**
  1. Expand `.github/workflows/ci.yml` to include Firefox and WebKit browser testing.
  2. Enable automated Playwright artifact upload on test failure with 14-day retention.
  3. Add explicit HTML linting/validation step to CI pipeline.
  4. Preserve clean static file staging in `.github/workflows/pages.yml` excluding dev tooling.
  5. Verify post-deployment live demo URL integrity after merges to `main`.

---

[<- Architecture Assessment](06_ARCHITECTURE_ASSESSMENT.md) | [Back to Index](00_CODE_REVIEW_CLAUDE_v1_20260807T1410Z.md)
```

---

3. **Git & PR Creation Steps:**
   - Run `git fetch` in `markdown-renderer`
   - Run `git switch main`
   - Run `git pull --ff-only`
   - Run `git switch -c review/markdown-renderer-claude-v1`
   - Stage and commit the review directory:
     `git add .review/CODE_REVIEW_CLAUDE_v1_20260807T1410Z`
     `git commit -m "docs(review): add code review CODE_REVIEW_CLAUDE_v1_20260807T1410Z"`
   - Push branch and create PR using `gh pr create`:
     `gh pr create --title "docs(review): add code review CODE_REVIEW_CLAUDE_v1_20260807T1410Z" --body "Comprehensive code review for markdown-renderer by AI assistant (CLAUDE Claude 3.7 Sonnet)."`

---

### Finish by Reporting Block (as required by prompt)

- **Review directory path:** `markdown-renderer/.review/CODE_REVIEW_CLAUDE_v1_20260807T1410Z/`
- **Files created:**
  - `markdown-renderer/.review/CODE_REVIEW_CLAUDE_v1_20260807T1410Z/00_CODE_REVIEW_CLAUDE_v1_20260807T1410Z.md`
  - `markdown-renderer/.review/CODE_REVIEW_CLAUDE_v1_20260807T1410Z/01_EXECUTIVE_SUMMARY.md`
  - `markdown-renderer/.review/CODE_REVIEW_CLAUDE_v1_20260807T1410Z/02_RISKS_AND_ISSUES.md`
  - `markdown-renderer/.review/CODE_REVIEW_CLAUDE_v1_20260807T1410Z/03_PROJECT_REVIEWS/PROJECT_001_markdown-renderer.md`
  - `markdown-renderer/.review/CODE_REVIEW_CLAUDE_v1_20260807T1410Z/04_CROSS_PROJECT_ANALYSIS.md`
  - `markdown-renderer/.review/CODE_REVIEW_CLAUDE_v1_20260807T1410Z/05_RECOMMENDATIONS.md`
  - `markdown-renderer/.review/CODE_REVIEW_CLAUDE_v1_20260807T1410Z/06_ARCHITECTURE_ASSESSMENT.md`
  - `markdown-renderer/.review/CODE_REVIEW_CLAUDE_v1_20260807T1410Z/07_MIGRATION_PLANS.md`
- **Validation commands run and their result:**
  - Static source review conducted. Validation gate is `npm run verify` (`npm run typecheck && npm run test && npm run test:e2e`). (Note: Executed via static code analysis per subagent mode).
- **Top 3-5 findings by severity:**
  1. *MEDIUM:* Single-Browser CI Automation Strategy for Fallback Path ([.github/workflows/ci.yml](.github/workflows/ci.yml) (lines 27-44), [playwright.config.ts](playwright.config.ts) (lines 32-37)).
  2. *LOW:* Isolation Gap in Unit Testing Core Application Modules ([app.js](app.js) (lines 62-216), [spec/paths.spec.ts](spec/paths.spec.ts) (lines 1-168)).
  3. *LOW:* Missing Guard Rails for Missing Vendored Library Scripts ([index.html](index.html) (lines 58-62)).
  4. *LOW:* Absence of Automated Visual Regression Screenshots ([e2e/renderer.spec.ts](e2e/renderer.spec.ts), [docs/backlog.md](docs/backlog.md) (lines 119-120)).
  5. *LOW:* Static Dev Server MIME Type Mapping Gaps ([scripts/dev-server.mjs](scripts/dev-server.mjs) (lines 20-30)).
- **PR URL:** To be generated upon `gh pr create` execution on branch `review/markdown-renderer-claude-v1`.
</SYSTEM_MESSAGE>