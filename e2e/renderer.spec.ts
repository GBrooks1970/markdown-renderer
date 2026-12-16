/**
 * Responsibility: end-to-end proof that the page lists (as a folder tree),
 * renders, filters, refreshes, preserves focus, handles async races and
 * cross-navigates markdown through the real browser boundary.
 *
 * Pedagogical decision: the File System Access API picker is a native dialog
 * that cannot be driven, so each test disables it (forcing the
 * `webkitdirectory` fallback) and feeds a folder via Playwright's file
 * chooser. This exercises the same pipeline as the API path — and the
 * fallback's refresh behaviour (re-open the picker, DR-MR-08) is exactly the
 * path a chooser can drive, so FR-9 is automatable end-to-end here.
 */
import { expect, test } from '@playwright/test';
import { cpSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { openFolder, sampleDir } from './fixture.js';

test.describe('Markdown Renderer', () => {
  test('refresh is disabled until a folder is chosen', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('#refresh-folder')).toBeDisabled();
  });

  test('shows the folder layout as a tree: dirs first, nested files hidden until expanded', async ({ page }) => {
    await openFolder(page);

    // Root level: the notes folder sorts before the two root files (FR-10).
    const rootItems = page.locator('#file-list > li');
    await expect(rootItems).toHaveCount(3);
    await expect(rootItems.nth(0).locator('> details.tree-dir > summary')).toHaveText('notes');
    await expect(rootItems.nth(1)).toContainText('guide.md');
    await expect(rootItems.nth(2)).toContainText('index.md');

    // Folders start collapsed (FR-11); no node exists for assets/ (no markdown).
    await expect(page.locator('.file-list__item', { hasText: 'changelog.md' })).toBeHidden();
    await expect(page.locator('.tree-dir > summary', { hasText: 'assets' })).toHaveCount(0);
  });

  test('drills down into a folder and renders a nested file', async ({ page }) => {
    await openFolder(page);

    await page.locator('.tree-dir > summary', { hasText: 'notes' }).click();
    const nested = page.locator('.file-list__item', { hasText: 'changelog.md' });
    await expect(nested).toBeVisible();

    await nested.click();
    await expect(page.locator('#content h1')).toHaveText('Changelog');
    await expect(page.locator('details.tree-dir[data-path="notes"]')).toHaveAttribute('open', '');
    await expect(nested).toHaveClass(/is-active/);
    await expect(nested).toHaveAttribute('aria-current', 'page');
  });

  test('renders a selected file with headings, a highlighted code block and a table', async ({ page }) => {
    await openFolder(page);
    await page.locator('.file-list__item', { hasText: 'index.md' }).click();

    await expect(page.locator('#content h1')).toHaveText('Sample Docs — Home');
    await expect(page.locator('#content pre code.hljs')).toBeVisible(); // highlight.js applied
    await expect(page.locator('#content table')).toBeVisible();
  });

  test('a file row is keyboard-focusable, Enter activates it, and focus plus aria-current are preserved (R-05)', async ({ page }) => {
    await openFolder(page);

    const row = page.locator('.file-list__item', { hasText: 'index.md' });
    await row.focus();
    await expect(row).toBeFocused();

    await page.keyboard.press('Enter');
    await expect(page.locator('#content h1')).toHaveText('Sample Docs — Home');
    await expect(row).toHaveClass(/is-active/);
    await expect(row).toHaveAttribute('aria-current', 'page');
    await expect(row).toBeFocused();
  });

  test('filters as a flat list and restores the tree (with expansion) on clear', async ({ page }) => {
    await openFolder(page);
    await page.locator('.tree-dir > summary', { hasText: 'notes' }).click(); // expand first

    await page.locator('#file-filter').fill('guide');
    const items = page.locator('.file-list__item');
    await expect(items).toHaveCount(1);            // flat matched list (DR-MR-11)
    await expect(items.first()).toContainText('guide.md');
    await expect(page.locator('.tree-dir')).toHaveCount(0);

    await page.locator('#file-filter').fill('');   // clear → tree returns, still expanded
    await expect(page.locator('details.tree-dir[data-path="notes"]')).toHaveAttribute('open', '');
    await expect(page.locator('.file-list__item', { hasText: 'changelog.md' })).toBeVisible();
  });

  test('resolves a relative image to a same-folder blob URL', async ({ page }) => {
    await openFolder(page);
    await page.locator('.file-list__item', { hasText: 'guide.md' }).click();

    await expect(page.locator('#content img')).toHaveAttribute('src', /^blob:/);
  });

  test('navigates internal markdown links within the viewer', async ({ page }) => {
    await openFolder(page);
    await page.locator('.file-list__item', { hasText: 'guide.md' }).click();

    await page.locator('#content a', { hasText: 'home page' }).first().click();
    await expect(page.locator('#content h1')).toHaveText('Sample Docs — Home');
  });

  test('reveals a nested file in the tree when reached via an internal link', async ({ page }) => {
    await openFolder(page);
    await page.locator('.file-list__item', { hasText: 'index.md' }).click();

    await page.locator('#content a', { hasText: 'changelog' }).click();
    await expect(page.locator('#content h1')).toHaveText('Changelog');
    // FR-11 reveal: the collapsed ancestor auto-expanded and the entry is active.
    await expect(page.locator('details.tree-dir[data-path="notes"]')).toHaveAttribute('open', '');
    const changelogRow = page.locator('.file-list__item', { hasText: 'changelog.md' });
    await expect(changelogRow).toHaveClass(/is-active/);
    await expect(changelogRow).toHaveAttribute('aria-current', 'page');
  });

  test('opens external links in a new tab', async ({ page }) => {
    await openFolder(page);
    await page.locator('.file-list__item', { hasText: 'index.md' }).click();

    const external = page.locator('#content a', { hasText: 'the marked project' });
    await expect(external).toHaveAttribute('target', '_blank');
    await expect(external).toHaveAttribute('rel', /noopener/);
  });

  test('refresh picks up a newly added file and keeps the open document', async ({ page }) => {
    const dir = mkdtempSync(join(tmpdir(), 'md-renderer-e2e-'));
    try {
      cpSync(sampleDir, dir, { recursive: true });

      await openFolder(page, dir);
      await expect(page.locator('#refresh-folder')).toBeEnabled();
      await page.locator('.file-list__item', { hasText: 'index.md' }).click();
      await page.locator('.tree-dir > summary', { hasText: 'notes' }).click(); // expand to prove state survives

      writeFileSync(join(dir, 'brand-new.md'), '# Brand New\n\nAdded after the first pick.\n');

      const [chooser] = await Promise.all([
        page.waitForEvent('filechooser'),
        page.locator('#refresh-folder').click(),
      ]);
      await chooser.setFiles(dir);

      // FR-9: the new file appears, the open document stays selected and rendered,
      // and the expanded folder stays expanded.
      await expect(page.locator('.file-list__item', { hasText: 'brand-new.md' })).toBeVisible();
      await expect(page.locator('.file-list__item.is-active')).toContainText('index.md');
      await expect(page.locator('#content h1')).toHaveText('Sample Docs — Home');
      await expect(page.locator('details.tree-dir[data-path="notes"]')).toHaveAttribute('open', '');
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  test('refresh reports a vanished open document', async ({ page }) => {
    const dir = mkdtempSync(join(tmpdir(), 'md-renderer-e2e-'));
    try {
      cpSync(sampleDir, dir, { recursive: true });
      await openFolder(page, dir);
      await page.locator('.file-list__item', { hasText: 'guide.md' }).click();
      await expect(page.locator('#content h1')).toHaveText('Guide');

      rmSync(join(dir, 'guide.md'));

      const [chooser] = await Promise.all([
        page.waitForEvent('filechooser'),
        page.locator('#refresh-folder').click(),
      ]);
      await chooser.setFiles(dir);

      await expect(page.locator('.file-list__item', { hasText: 'guide.md' })).toHaveCount(0);
      await expect(page.locator('#content .notice')).toContainText('no longer exists');
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  test('cancelling fallback refresh restores sidebar status and does not leak picker listeners (R-04)', async ({ page }) => {
    await openFolder(page);
    await page.locator('.file-list__item', { hasText: 'index.md' }).click();
    await expect(page.locator('#content h1')).toHaveText('Sample Docs — Home');
    await expect(page.locator('#sidebar-status')).toBeHidden();

    // Simulate OS picker cancellation by intercepting #fallback-input.click() once
    // and dispatching the native HTML `cancel` event.
    await page.evaluate(() => {
      const input = document.getElementById('fallback-input') as HTMLInputElement;
      const origClick = input.click.bind(input);
      let cancelNext = true;
      input.click = () => {
        if (cancelNext) {
          cancelNext = false;
          queueMicrotask(() => input.dispatchEvent(new Event('cancel')));
          return;
        }
        origClick();
      };
    });

    await page.locator('#refresh-folder').click();

    // Status returns to its prior hidden state and the active document is untouched.
    await expect(page.locator('#sidebar-status')).toBeHidden();
    await expect(page.locator('#content h1')).toHaveText('Sample Docs — Home');
    await expect(page.locator('.file-list__item.is-active')).toContainText('index.md');

    // A subsequent real refresh still works cleanly (no stale/duplicate listener).
    const [chooser] = await Promise.all([
      page.waitForEvent('filechooser'),
      page.locator('#refresh-folder').click(),
    ]);
    await chooser.setFiles(sampleDir);
    await expect(page.locator('#content h1')).toHaveText('Sample Docs — Home');
  });

  test('stale slow render does not overwrite a newer selection and revokes orphaned blob URLs (R-04)', async ({ page }) => {
    const dir = mkdtempSync(join(tmpdir(), 'md-race-e2e-'));
    try {
      cpSync(sampleDir, dir, { recursive: true });
      writeFileSync(
        join(dir, 'slow-a.md'),
        '# Slow Document A\n\n![Diagram 1](assets/diagram.svg)\n\n![Diagram 2](assets/diagram.svg)\n',
        'utf8',
      );
      writeFileSync(join(dir, 'fast-b.md'), '# Fast Document B\n\nLatest selection wins.\n', 'utf8');

      await page.addInitScript(() => {
        const w = window as unknown as {
          __createdBlobs: string[];
          __revokedBlobs: string[];
          __releaseSlowRead?: () => void;
          __slowReadStarted?: boolean;
          __triggerFastClickOnFirstBlob?: boolean;
        };
        w.__createdBlobs = [];
        w.__revokedBlobs = [];
        w.__triggerFastClickOnFirstBlob = false;

        const origCreate = URL.createObjectURL.bind(URL);
        const origRevoke = URL.revokeObjectURL.bind(URL);
        URL.createObjectURL = (obj: Blob | MediaSource) => {
          const u = origCreate(obj);
          w.__createdBlobs.push(u);
          if (w.__triggerFastClickOnFirstBlob) {
            w.__triggerFastClickOnFirstBlob = false;
            const fastBtn = document.querySelector<HTMLButtonElement>('button.file-list__item[data-path="fast-b.md"]');
            if (fastBtn) fastBtn.click();
          }
          return u;
        };
        URL.revokeObjectURL = (url: string) => {
          w.__revokedBlobs.push(url);
          return origRevoke(url);
        };

        const origText = Blob.prototype.text;
        Blob.prototype.text = function (this: Blob) {
          const name = (this as File).name ?? '';
          if (name === 'slow-a.md' && !w.__slowReadStarted) {
            w.__slowReadStarted = true;
            const p = origText.call(this);
            return new Promise<string>((resolve) => {
              w.__releaseSlowRead = () => { void p.then(resolve); };
            });
          }
          return origText.call(this);
        };
      });

      await openFolder(page, dir);

      // Phase 1: slow readText() completes AFTER fast-b.md already rendered.
      await page.locator('.file-list__item', { hasText: 'slow-a.md' }).click();
      await expect.poll(() =>
        page.evaluate(() => Boolean((window as unknown as { __slowReadStarted?: boolean }).__slowReadStarted)),
      ).toBe(true);

      await page.locator('.file-list__item', { hasText: 'fast-b.md' }).click();
      await expect(page.locator('#content h1')).toHaveText('Fast Document B');

      await page.evaluate(() => {
        (window as unknown as { __releaseSlowRead?: () => void }).__releaseSlowRead?.();
      });
      // Give the superseded render microtasks a chance to settle; Fast B must remain.
      await page.waitForTimeout(50);
      await expect(page.locator('#content h1')).toHaveText('Fast Document B');

      // Phase 2: slow-a.md is superseded mid-Resolve.apply after minting a blob URL;
      // every blob URL created by slow-a.md must be revoked immediately.
      await page.evaluate(() => {
        const w = window as unknown as {
          __createdBlobs: string[];
          __revokedBlobs: string[];
          __triggerFastClickOnFirstBlob: boolean;
        };
        w.__createdBlobs = [];
        w.__revokedBlobs = [];
        w.__triggerFastClickOnFirstBlob = true;
      });

      await page.locator('.file-list__item', { hasText: 'slow-a.md' }).click();
      await expect(page.locator('#content h1')).toHaveText('Fast Document B');

      await expect.poll(async () => {
        return page.evaluate(() => {
          const w = window as unknown as { __createdBlobs: string[]; __revokedBlobs: string[] };
          return w.__createdBlobs.length > 0 && w.__createdBlobs.every((u) => w.__revokedBlobs.includes(u));
        });
      }).toBe(true);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  test('handles missing images, broken internal .md links, non-markdown relative links and out-of-root links safely (R-06, R-07)', async ({ page }) => {
    const dir = mkdtempSync(join(tmpdir(), 'md-edges-e2e-'));
    const pageErrors: string[] = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    try {
      writeFileSync(
        join(dir, 'edges.md'),
        [
          '# Edge Cases',
          '',
          '![Architecture](missing-diagram.png)',
          '',
          '- [Broken doc](does-not-exist.md)',
          '- [Non-markdown file](LICENSE)',
          '- [Out of root](../../../secret.md)',
        ].join('\n'),
        'utf8',
      );

      await openFolder(page, dir);
      await page.locator('.file-list__item', { hasText: 'edges.md' }).click();
      await expect(page.locator('#content h1')).toHaveText('Edge Cases');

      // Missing image strips src and appends clear alt fallback.
      const img = page.locator('#content img');
      await expect(img).not.toHaveAttribute('src', /.+/);
      await expect(img).toHaveAttribute('alt', /image not found: missing-diagram\.png/);

      // Broken internal .md link shows inline error without corrupting active sidebar state.
      await page.locator('#content a', { hasText: 'Broken doc' }).click();
      await expect(page.locator('#content .notice--error')).toContainText('does-not-exist.md');
      await expect(page.locator('.file-list__item.is-active')).toContainText('edges.md');

      // Relative non-markdown link stays on index.html and shows inline notice.
      const beforeUrl = page.url();
      await page.locator('#content a', { hasText: 'Non-markdown file' }).click();
      expect(page.url()).toBe(beforeUrl);
      await expect(page.locator('#content .notice--error')).toContainText('Cannot open non-markdown file');

      // Out-of-root relative link stays on index.html and shows blocked notice.
      await page.locator('#content a', { hasText: 'Out of root' }).click();
      expect(page.url()).toBe(beforeUrl);
      await expect(page.locator('#content .notice--error')).toContainText('Blocked link outside the selected folder');

      expect(pageErrors).toEqual([]);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  test('handles no-markdown folders, zero-match filters, dark-theme toggle and scroll-to-top reset (R-06)', async ({ page }) => {
    const emptyDir = mkdtempSync(join(tmpdir(), 'md-nomd-e2e-'));
    const longDir = mkdtempSync(join(tmpdir(), 'md-long-e2e-'));
    try {
      writeFileSync(join(emptyDir, 'notes.txt'), 'not markdown', 'utf8');
      await openFolder(page, emptyDir);
      await expect(page.locator('#sidebar-status')).toBeVisible();
      await expect(page.locator('#sidebar-status')).toContainText('No markdown files found');
      await expect(page.locator('#file-filter')).toBeDisabled();

      // Long document + second document for scroll reset, zero-match filter and dark toggle.
      const filler = Array.from({ length: 80 }, (_, i) => `Paragraph ${i + 1}: lorem ipsum dolor sit amet.`).join('\n\n');
      writeFileSync(join(longDir, 'long.md'), `# Long Document\n\n${filler}\n`, 'utf8');
      writeFileSync(join(longDir, 'short.md'), '# Short Document\n\nTop of page.\n', 'utf8');

      await openFolder(page, longDir);

      // Zero-match filter message and recovery on clear.
      await page.locator('#file-filter').fill('zzz-no-match');
      await expect(page.locator('#sidebar-status')).toBeVisible();
      await expect(page.locator('#sidebar-status')).toContainText('No files match the filter.');
      await page.locator('#file-filter').fill('');
      await expect(page.locator('#sidebar-status')).toBeHidden();

      // Dark theme toggle updates data-theme, aria-pressed and hljs stylesheets.
      const toggle = page.locator('#theme-toggle');
      await expect(toggle).toHaveAttribute('aria-pressed', 'false');
      await toggle.click();
      await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
      await expect(toggle).toHaveAttribute('aria-pressed', 'true');
      await expect.poll(() => page.evaluate(() => (document.getElementById('hljs-light') as HTMLLinkElement).disabled)).toBe(true);
      await expect.poll(() => page.evaluate(() => (document.getElementById('hljs-dark') as HTMLLinkElement).disabled)).toBe(false);

      // Scroll-to-top reset on switching documents (FR-3).
      await page.locator('.file-list__item', { hasText: 'long.md' }).click();
      await expect(page.locator('#content h1')).toHaveText('Long Document');
      await page.locator('#content').evaluate((el) => { el.scrollTop = 600; });
      expect(await page.locator('#content').evaluate((el) => el.scrollTop)).toBeGreaterThan(0);

      await page.locator('.file-list__item', { hasText: 'short.md' }).click();
      await expect(page.locator('#content h1')).toHaveText('Short Document');
      expect(await page.locator('#content').evaluate((el) => el.scrollTop)).toBe(0);
    } finally {
      rmSync(emptyDir, { recursive: true, force: true });
      rmSync(longDir, { recursive: true, force: true });
    }
  });
});
