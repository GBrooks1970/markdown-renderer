/**
 * Responsibility: verify path containment and HTTP response behaviour of
 * scripts/dev-server.mjs, including sibling-prefix traversal rejection (R-07).
 */
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { request as httpRequest, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { createDevServer, resolveSafePath } from '../scripts/dev-server.mjs';

interface RawResponse {
  statusCode: number;
  contentType: string;
  body: string;
}

/** Send a raw HTTP GET without client-side URL dot-segment normalisation. */
function rawGet(port: number, rawPath: string): Promise<RawResponse> {
  return new Promise((resolvePromise, rejectPromise) => {
    const req = httpRequest(
      { hostname: '127.0.0.1', port, method: 'GET', path: rawPath },
      (res) => {
        const chunks: Buffer[] = [];
        res.on('data', (chunk: Buffer) => chunks.push(chunk));
        res.on('end', () => {
          resolvePromise({
            statusCode: res.statusCode ?? 0,
            contentType: String(res.headers['content-type'] ?? ''),
            body: Buffer.concat(chunks).toString('utf8'),
          });
        });
      },
    );
    req.on('error', rejectPromise);
    req.end();
  });
}

describe('dev-server resolveSafePath', () => {
  const rootDir = resolve('/tmp/markdown-renderer');

  it('resolves valid paths inside root', () => {
    expect(resolveSafePath(rootDir, '/')).toBe(join(rootDir, 'index.html'));
    expect(resolveSafePath(rootDir, '/index.html')).toBe(join(rootDir, 'index.html'));
    expect(resolveSafePath(rootDir, '/sample-docs/guide.md?v=1')).toBe(join(rootDir, 'sample-docs', 'guide.md'));
  });

  it('rejects sibling-prefix traversal and encoded traversal attempts', () => {
    expect(resolveSafePath(rootDir, '/../markdown-renderer-sibling/secret.txt')).toBeNull();
    expect(resolveSafePath(rootDir, '/%2e%2e/markdown-renderer-sibling/secret.txt')).toBeNull();
    expect(resolveSafePath(rootDir, '/..%2fmarkdown-renderer-sibling/secret.txt')).toBeNull();
    expect(resolveSafePath(rootDir, '/..\\markdown-renderer-sibling\\secret.txt')).toBeNull();
    expect(resolveSafePath(rootDir, '/a/../../outside.txt')).toBeNull();
  });

  it('rejects malformed URI encoding and null bytes', () => {
    expect(resolveSafePath(rootDir, '/%E0%A4%A')).toBeNull();
    expect(resolveSafePath(rootDir, '/index.html%00.png')).toBeNull();
  });
});

describe('dev-server HTTP containment', () => {
  let baseDir: string;
  let rootDir: string;
  let siblingDir: string;
  let server: Server;
  let port: number;

  beforeAll(async () => {
    baseDir = mkdtempSync(join(tmpdir(), 'md-dev-server-'));
    rootDir = join(baseDir, 'markdown-renderer');
    siblingDir = join(baseDir, 'markdown-renderer-sibling');
    mkdirSync(rootDir, { recursive: true });
    mkdirSync(siblingDir, { recursive: true });

    writeFileSync(join(rootDir, 'index.html'), '<!doctype html><title>OK</title>', 'utf8');
    writeFileSync(join(rootDir, 'banner.webp'), 'fake-webp-bytes', 'utf8');
    writeFileSync(join(siblingDir, 'secret.txt'), 'TOP-SECRET-SIBLING-DATA', 'utf8');

    server = createDevServer(rootDir);
    await new Promise<void>((res) => {
      server.listen(0, '127.0.0.1', () => {
        port = (server.address() as AddressInfo).port;
        res();
      });
    });
  });

  afterAll(async () => {
    await new Promise<void>((res) => server.close(() => res()));
    rmSync(baseDir, { recursive: true, force: true });
  });

  it('serves in-root files with expected MIME types', async () => {
    const html = await rawGet(port, '/index.html');
    expect(html.statusCode).toBe(200);
    expect(html.contentType).toBe('text/html; charset=utf-8');
    expect(html.body).toContain('<title>OK</title>');

    const webp = await rawGet(port, '/banner.webp');
    expect(webp.statusCode).toBe(200);
    expect(webp.contentType).toBe('image/webp');
  });

  it('returns 403 Forbidden for raw and percent-encoded sibling-prefix traversal (R-07)', async () => {
    const raw = await rawGet(port, '/../markdown-renderer-sibling/secret.txt');
    expect(raw.statusCode).toBe(403);
    expect(raw.body).not.toContain('TOP-SECRET-SIBLING-DATA');

    const encoded = await rawGet(port, '/%2e%2e/markdown-renderer-sibling/secret.txt');
    expect(encoded.statusCode).toBe(403);
    expect(encoded.body).not.toContain('TOP-SECRET-SIBLING-DATA');
  });

  it('returns 404 Not found for missing in-root files', async () => {
    const missing = await rawGet(port, '/no-such-file.md');
    expect(missing.statusCode).toBe(404);
  });
});
