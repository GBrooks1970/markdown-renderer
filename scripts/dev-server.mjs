/**
 * Responsibility: serve the static page over http://localhost for local use and
 * for the Playwright `webServer`. Dependency-free (Node built-ins only), in
 * keeping with the project's no-dependency runtime.
 *
 * Why a server at all? The File System Access API needs a secure context
 * (localhost counts); `file://` only supports the fallback picker. Serving over
 * localhost lets you exercise both paths.
 *
 * Usage: `npm run dev`  (port from MR_PORT, default 4180)
 */
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, extname, isAbsolute, relative, resolve, sep } from 'node:path';

const root = dirname(dirname(fileURLToPath(import.meta.url))); // project root (parent of scripts/)
const port = Number.parseInt(process.env.MR_PORT ?? '4180', 10);

/** @type {Record<string, string>} */
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.md': 'text/markdown; charset=utf-8',
  '.markdown': 'text/markdown; charset=utf-8',
};

/**
 * Resolve a raw HTTP request URL path safely inside `rootDir`.
 * Rejects malformed URI encoding, null bytes, absolute-path escapes, and any
 * `..` traversal outside `rootDir` (including sibling-prefix directories like
 * `../markdown-renderer-sibling/...`), returning `null`.
 *
 * @param {string} rootDir
 * @param {string} rawUrlPath
 * @returns {string | null}
 */
export function resolveSafePath(rootDir, rawUrlPath) {
  const rawPath = String(rawUrlPath).split('?')[0].split('#')[0];
  let pathname;
  try {
    pathname = decodeURIComponent(rawPath);
  } catch {
    return null;
  }
  if (pathname.includes('\0')) return null;

  pathname = pathname.replace(/\\/g, '/');
  if (pathname === '/' || pathname.endsWith('/')) pathname += 'index.html';

  const relInput = pathname.startsWith('/') ? pathname.slice(1) : pathname;
  if (isAbsolute(relInput)) return null;

  const resolvedRoot = resolve(rootDir);
  const filePath = resolve(resolvedRoot, relInput);
  const rel = relative(resolvedRoot, filePath);
  if (rel === '..' || rel.startsWith('..' + sep) || isAbsolute(rel)) {
    return null;
  }
  return filePath;
}

/**
 * Create the static HTTP dev server rooted at `rootDir`.
 *
 * @param {string} [rootDir]
 */
export function createDevServer(rootDir = root) {
  return createServer(async (req, res) => {
    const filePath = resolveSafePath(rootDir, req.url ?? '/');
    if (!filePath) {
      res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' }).end('Forbidden');
      return;
    }

    try {
      const body = await readFile(filePath);
      res.writeHead(200, {
        'Content-Type': TYPES[extname(filePath).toLowerCase()] ?? 'application/octet-stream',
      });
      res.end(body);
    } catch {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }).end('Not found');
    }
  });
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  const server = createDevServer(root);
  server.listen(port, '127.0.0.1', () => {
    console.log(`markdown-renderer dev server: http://127.0.0.1:${port}/`);
  });
}
