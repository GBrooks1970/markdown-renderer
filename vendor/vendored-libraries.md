# Vendored Libraries

These third-party libraries are committed locally (not loaded from a CDN) so the
page works fully offline and is reproducible — see decision **DR-MR-02** in
[`../docs/design-document.md`](../docs/design-document.md).

| File | Library | Version | Licence | Source | SHA-256 |
|------|---------|---------|---------|--------|---------|
| `marked.min.js` | marked | 18.4.1 | [MIT + upstream Markdown terms](licenses/marked-18.4.1-LICENSE.md) | https://cdn.jsdelivr.net/npm/marked@18.4.1/lib/marked.umd.js | `37cbf86d5a315ddec5bfdbe48e4faa381d58f15bd1fc8d2b304d7dd72adff6bb` |
| `purify.min.js` | DOMPurify | 3.5.1 | [Apache-2.0 OR MPL-2.0](licenses/dompurify-3.5.1-LICENSE.txt) | https://cdn.jsdelivr.net/npm/dompurify@3.5.1/dist/purify.min.js | `a13be6d8a4a810f42894a3112b219d642e403146100afee22d923a0ae9476d64` |
| `highlight.min.js` | highlight.js | 11.12.0 | [BSD-3-Clause](licenses/highlight.js-11.12.0-LICENSE.txt) | https://cdn.jsdelivr.net/npm/@highlightjs/cdn-assets@11.12.0/highlight.min.js | `8ab71eb09c51f501e5e25157d9cff100e46cc29bcbfc744d0b746d451fca7f53` |
| `highlight-github.min.css` | highlight.js theme (GitHub light) | 11.12.0 | [BSD-3-Clause](licenses/highlight.js-11.12.0-LICENSE.txt) | https://cdn.jsdelivr.net/npm/@highlightjs/cdn-assets@11.12.0/styles/github.min.css | `3a9a5def8b9c311e5ae43abde85c63133185eed4f0d9f67fea4b00a8308cf066` |
| `highlight-github-dark.min.css` | highlight.js theme (GitHub dark) | 11.12.0 | [BSD-3-Clause](licenses/highlight.js-11.12.0-LICENSE.txt) | https://cdn.jsdelivr.net/npm/@highlightjs/cdn-assets@11.12.0/styles/github-dark.min.css | `9f208d022102b1d0c7aebfecd8e42ca7997d5de636649d2b31ea63093d809019` |

## Updating

Re-download the pinned URLs above (bump the version in the URL, update this table and
recompute each SHA-256 digest). Refresh the matching upstream licence text under
[`licenses/`](licenses/) and update [`../THIRD_PARTY_NOTICES.md`](../THIRD_PARTY_NOTICES.md).
Do **not** switch to CDN `<script src>` tags — that would break offline operation.

Licence headers are preserved inside each minified file. Complete version-pinned terms are bundled
under [`licenses/`](licenses/), with the repository-level boundary summarised in
[`../THIRD_PARTY_NOTICES.md`](../THIRD_PARTY_NOTICES.md).
