/* Pure path/URL helpers — no DOM, no I/O, no dependencies.
 *
 * Single responsibility (SOLID): the small, bug-prone decisions about how a
 * markdown link/image reference resolves against the picked folder, and how a
 * filename/URL is classified. Kept separate from app.js so it can be unit
 * tested in isolation (see spec/paths.spec.ts).
 *
 * Consumed identically by both runtimes via the global object:
 *   - browser : window.MarkdownRendererPaths   (classic <script>, file:// safe)
 *   - tests   : globalThis.MarkdownRendererPaths (side-effect import in Vitest)
 *
 * Therefore: NO import/export here. A bare assignment to globalThis keeps the
 * file loadable as a classic script (so the page still runs from file://).
 */
(function (root) {
  "use strict";

  /**
   * True when `href` points outside the folder (has a scheme, or is protocol-relative).
   * @param {string} href
   * @returns {boolean}
   */
  function isExternal(href) {
    return /^[a-z][a-z0-9+.\-]*:/i.test(href) || href.indexOf("//") === 0;
  }

  /**
   * True when `name` looks like a markdown file.
   * @param {string} name
   * @returns {boolean}
   */
  function isMarkdownPath(name) {
    return /\.(md|markdown)$/i.test(name);
  }

  /**
   * Deterministic case-insensitive alphabetical comparator with codepoint tiebreak.
   * Locale-independent so ordering never varies across OS/browser locales.
   * @param {string} a
   * @param {string} b
   * @returns {number}
   */
  function compareNames(a, b) {
    var al = a.toLowerCase();
    var bl = b.toLowerCase();
    if (al !== bl) return al < bl ? -1 : 1;
    return a < b ? -1 : a > b ? 1 : 0;
  }

  /**
   * Resolve `ref` relative to the directory of `baseFilePath`, POSIX-style.
   * Normalises backslashes, strips query/hash, decodes percent-encoding, and
   * collapses `.` / `..`. Fails closed (returns null) when `ref` is empty or
   * traverses above the selected folder root.
   * @param {string} baseFilePath
   * @param {string} ref
   * @returns {string | null}
   */
  function resolvePath(baseFilePath, ref) {
    var clean = String(ref).split("#")[0].split("?")[0];
    try { clean = decodeURIComponent(clean); } catch (_) { /* keep raw */ }
    clean = clean.replace(/\\/g, "/");
    if (!clean) return null;

    var normBase = String(baseFilePath).replace(/\\/g, "/");
    var stack = clean.charAt(0) === "/"
      ? []
      : normBase.split("/").slice(0, -1).filter(Boolean);
    var parts = clean.split("/");
    for (var i = 0; i < parts.length; i++) {
      var part = parts[i];
      if (part === "" || part === ".") continue;
      if (part === "..") {
        if (stack.length === 0) return null; // fail closed on out-of-root escape
        stack.pop();
      } else {
        stack.push(part);
      }
    }
    return stack.length ? stack.join("/") : null;
  }

  /**
   * Normalise a relative path: `\` -> `/`, strip leading `./` prefixes.
   * @param {string} relativePath
   * @returns {string}
   */
  function normaliseRelativePath(relativePath) {
    var s = String(relativePath).replace(/\\/g, "/");
    while (s.indexOf("./") === 0) s = s.slice(2);
    return s;
  }

  /**
   * Folder paths above `relativePath`, outermost first (none for root-level files).
   * @param {string} relativePath
   * @returns {string[]}
   */
  function ancestorsOf(relativePath) {
    var segments = normaliseRelativePath(relativePath).split("/").filter(Boolean);
    var out = [];
    var path = "";
    for (var i = 0; i < segments.length - 1; i++) {
      path = path ? path + "/" + segments[i] : segments[i];
      out.push(path);
    }
    return out;
  }

  /**
   * Directories before files; case-insensitive alphabetical within each group,
   * with a codepoint tiebreak so ordering is deterministic across locales.
   * @param {{ kind: "dir" | "file", name: string }} a
   * @param {{ kind: "dir" | "file", name: string }} b
   * @returns {number}
   */
  function compareNodes(a, b) {
    if (a.kind !== b.kind) return a.kind === "dir" ? -1 : 1;
    return compareNames(a.name, b.name);
  }

  /**
   * @param {{ kind: "dir", name: string, path: string, children: Array<any> }} dir
   */
  function sortChildren(dir) {
    dir.children.sort(compareNodes);
    for (var i = 0; i < dir.children.length; i++) {
      if (dir.children[i].kind === "dir") sortChildren(dir.children[i]);
    }
  }

  /**
   * Build a nested tree from a flat descriptor list (each item needs a
   * `relativePath`; the item itself is carried through as `descriptor`).
   * Directory nodes exist only where a markdown file requires them, so empty
   * folders cannot appear by construction (FR-10, DR-MR-09).
   * Uses a Map for directory lookup so Object.prototype keys (`constructor`,
   * `prototype`, `__proto__`, `toString`) are treated as ordinary folder names.
   * Returns the root: { kind: 'dir', name: '', path: '', children: [...] }.
   * @param {Array<{ relativePath: string }>} descriptors
   */
  function buildTree(descriptors) {
    /** @type {{ kind: "dir", name: string, path: string, children: Array<any> }} */
    var rootDir = { kind: "dir", name: "", path: "", children: [] };
    /** @type {Map<string, { kind: "dir", name: string, path: string, children: Array<any> }>} */
    var dirNodes = new Map([["", rootDir]]); // path -> node, prototype-safe
    for (var i = 0; i < descriptors.length; i++) {
      var d = descriptors[i];
      var segments = normaliseRelativePath(d.relativePath).split("/").filter(Boolean);
      if (segments.length === 0) continue;
      var node = rootDir;
      var path = "";
      for (var j = 0; j < segments.length - 1; j++) {
        path = path ? path + "/" + segments[j] : segments[j];
        var dir = dirNodes.get(path);
        if (!dir) {
          dir = { kind: "dir", name: segments[j], path: path, children: [] };
          dirNodes.set(path, dir);
          node.children.push(dir);
        }
        node = dir;
      }
      node.children.push({
        kind: "file",
        name: segments[segments.length - 1],
        path: segments.join("/"),
        descriptor: d,
      });
    }
    sortChildren(rootDir);
    return rootDir;
  }

  /**
   * Reconcile sidebar state with a freshly built tree after a refresh (FR-9):
   * expanded folder paths that no longer exist are dropped; `activePath` is
   * kept only if the file still exists, and its ancestors are added to the
   * expanded set so the restored selection is visible (FR-11 reveal).
   * Uses Set for prototype-safe membership checks.
   * @param {{ kind: "dir", name: string, path: string, children: Array<any> }} treeRoot
   * @param {Iterable<string> & { forEach(cb: (p: string) => void): void }} expandedPaths
   * @param {string | null} activePath
   * @returns {{ expanded: string[], activePath: string | null }}
   */
  function restoreTreeState(treeRoot, expandedPaths, activePath) {
    /** @type {Set<string>} */
    var dirs = new Set();
    /** @type {Set<string>} */
    var files = new Set();
    /** @param {{ kind: "dir", children: Array<any> }} dir */
    (function collect(dir) {
      for (var i = 0; i < dir.children.length; i++) {
        var child = dir.children[i];
        if (child.kind === "dir") { dirs.add(child.path); collect(child); }
        else files.add(child.path);
      }
    })(treeRoot);

    /** @type {string[]} */
    var expanded = [];
    /** @type {Set<string>} */
    var seenExpanded = new Set();
    expandedPaths.forEach(function (p) {
      if (dirs.has(p) && !seenExpanded.has(p)) {
        seenExpanded.add(p);
        expanded.push(p);
      }
    });

    var active = activePath && files.has(normaliseRelativePath(activePath)) ? activePath : null;
    if (active) {
      var ancestors = ancestorsOf(active);
      for (var i = 0; i < ancestors.length; i++) {
        if (!seenExpanded.has(ancestors[i])) {
          seenExpanded.add(ancestors[i]);
          expanded.push(ancestors[i]);
        }
      }
    }
    return { expanded: expanded, activePath: active };
  }

  /** @type {any} */ (root).MarkdownRendererPaths = {
    isExternal: isExternal,
    isMarkdownPath: isMarkdownPath,
    compareNames: compareNames,
    resolvePath: resolvePath,
    buildTree: buildTree,
    ancestorsOf: ancestorsOf,
    restoreTreeState: restoreTreeState,
  };
})(typeof globalThis !== "undefined" ? globalThis : /** @type {any} */ (this));
