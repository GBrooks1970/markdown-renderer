/* Markdown Renderer — application logic (vanilla JS, classic script so it runs from file://).
 *
 * Modules (IIFE-scoped, no build step):
 *   FolderAccess  — acquire a directory via File System Access API or <input webkitdirectory> fallback
 *   Enumeration   — collect + sort markdown descriptors; expose a lazy folder index for any file
 *   Render        — markdown -> sanitised HTML -> syntax highlight (race-safe with sequence guard)
 *   Resolve       — relative images (same-folder blob URLs) + internal .md link navigation
 *   UI            — wire DOM, sidebar tree + filter, focus preservation, refresh, theme
 *
 * See docs/design-document.md (FR-1..FR-8, DR-MR-01..07) and
 * docs/design-document-folder-navigation.md (FR-9..FR-11, DR-MR-08..11).
 */
(function () {
  "use strict";

  // Pure path/URL helpers, published as a global by src/paths.js (unit-tested there).
  const Paths = window.MarkdownRendererPaths;

  // Explicit DOMPurify allow/forbid policy (DR-MR-03, MR-MAINT-01 R-01):
  // - HTML profile only (excludes SVG/MathML elements like <svg><image href=...>;
  //   local .svg images still render via <img src="blob:..."> in Resolve.apply).
  // - Forbids <style>, media/embed/form tags and inline style/srcset/poster/formaction
  //   attributes to prevent CSS injection, outbound fetches and form spoofing.
  const SANITISE_CONFIG = {
    USE_PROFILES: { html: true },
    FORBID_TAGS: [
      "style",
      "audio",
      "video",
      "source",
      "picture",
      "iframe",
      "object",
      "embed",
      "form",
      "textarea",
      "select",
      "button",
    ],
    FORBID_ATTR: ["style", "srcset", "poster", "formaction"],
  };

  // ---------------------------------------------------------------------------
  // FolderAccess
  // ---------------------------------------------------------------------------
  const FolderAccess = (() => {
    const supportsFsApi = typeof window.showDirectoryPicker === "function";
    let cancelPending = null;

    async function pickViaInput() {
      const input = document.getElementById("fallback-input");
      if (cancelPending) {
        cancelPending();
      }
      return new Promise((resolve) => {
        let settled = false;
        const finish = (result) => {
          if (settled) return;
          settled = true;
          input.removeEventListener("change", onChange);
          input.removeEventListener("cancel", onCancel);
          if (cancelPending === abort) cancelPending = null;
          resolve(result);
        };
        const onChange = () => {
          finish(input.files && input.files.length ? input.files : null);
        };
        const onCancel = () => {
          finish(null);
        };
        const abort = () => {
          finish(null);
        };
        cancelPending = abort;
        input.value = "";
        input.addEventListener("change", onChange);
        input.addEventListener("cancel", onCancel);
        input.click();
      });
    }

    // Returns a normalised DirectorySource, or null if the user cancelled.
    async function selectFolder() {
      if (supportsFsApi) {
        try {
          const handle = await window.showDirectoryPicker();
          return { kind: "fsapi", handle, label: handle.name };
        } catch (err) {
          if (err && err.name === "AbortError") return null; // user cancelled
          // Fall through to the fallback if the API throws for any other reason.
        }
      }
      const fileList = await pickViaInput();
      if (!fileList) return null;
      const first = (fileList[0].webkitRelativePath || fileList[0].name).replace(/\\/g, "/");
      const label = first.split("/")[0] || "(selected folder)";
      return { kind: "input", fileList, label };
    }

    return { supportsFsApi, selectFolder };
  })();

  // ---------------------------------------------------------------------------
  // Enumeration + lazy folder index
  // ---------------------------------------------------------------------------
  const Enumeration = (() => {
    function makeDescriptor(relativePath, readBlob) {
      return {
        relativePath,
        name: relativePath.split("/").pop(),
        async readText() {
          const blob = await readBlob();
          if (!blob) throw new Error("File not found: " + relativePath);
          return blob.text();
        },
        readBlob,
      };
    }

    async function walkFsApi(dirHandle, prefix, mdOut) {
      for await (const entry of dirHandle.values()) {
        const path = prefix ? prefix + "/" + entry.name : entry.name;
        if (entry.kind === "file") {
          if (Paths.isMarkdownPath(entry.name)) {
            mdOut.push(makeDescriptor(path, async () => entry.getFile()));
          }
        } else if (entry.kind === "directory") {
          try { await walkFsApi(entry, path, mdOut); }
          catch (_) { /* skip unreadable sub-directory */ }
        }
      }
    }

    // Build the markdown list + a folder index (read any file by resolved path).
    async function build(source) {
      const markdown = [];
      let index;

      if (source.kind === "fsapi") {
        await walkFsApi(source.handle, "", markdown);
        const root = source.handle;
        index = {
          async readBlob(path) {
            const parts = path.split("/").filter(Boolean);
            try {
              let dir = root;
              for (let i = 0; i < parts.length - 1; i++) dir = await dir.getDirectoryHandle(parts[i]);
              const fh = await dir.getFileHandle(parts[parts.length - 1]);
              return await fh.getFile();
            } catch (_) { return null; }
          },
        };
      } else {
        const fileMap = new Map(); // resolvedPath -> File
        for (const file of source.fileList) {
          const raw = (file.webkitRelativePath || file.name).replace(/\\/g, "/");
          // webkitRelativePath is prefixed with the picked folder's own name;
          // strip it so both backends yield the same folder-relative paths
          // (the fsapi walk starts inside the picked folder).
          const path = raw.includes("/") ? raw.slice(raw.indexOf("/") + 1) : raw;
          fileMap.set(path, file);
          if (Paths.isMarkdownPath(file.name)) {
            markdown.push(makeDescriptor(path, async () => file));
          }
        }
        index = {
          async readBlob(path) { return fileMap.get(path) || null; },
        };
      }

      // descriptor(path): a renderable descriptor for any file path in the folder.
      index.descriptor = (path) => makeDescriptor(path, () => index.readBlob(path));

      markdown.sort((a, b) => Paths.compareNames(a.relativePath, b.relativePath));
      return { markdown, index };
    }

    return { build };
  })();

  // ---------------------------------------------------------------------------
  // Resolve — path maths + relative resource resolution
  // ---------------------------------------------------------------------------
  const Resolve = (() => {
    const { isExternal, isMarkdownPath, resolvePath } = Paths;

    // Rewrite images (-> blob URLs) and links (internal .md -> navigate) on an
    // INERT fragment (template.content) before it is inserted, so nothing is
    // fetched from a relative URL. Returns object URLs created (to revoke later).
    async function apply(fragment, currentPath, index, onNavigate, onNotice) {
      const created = [];

      for (const img of fragment.querySelectorAll("img")) {
        img.removeAttribute("srcset");
        const src = (img.getAttribute("src") || "").trim();
        if (!src || isExternal(src)) {
          // Decision D-MR-2: strip all external/scheme img[src] from untrusted
          // Markdown (including http:, https:, //, data:, and raw blob:).
          img.removeAttribute("src");
          continue;
        }
        const target = resolvePath(currentPath, src);
        const blob = target ? await index.readBlob(target) : null;
        if (blob) {
          const url = URL.createObjectURL(blob);
          created.push(url);
          img.src = url;
        } else {
          img.removeAttribute("src");
          img.alt = (img.alt ? img.alt + " " : "") + "(image not found: " + src + ")";
        }
      }

      for (const a of fragment.querySelectorAll("a[href]")) {
        const href = (a.getAttribute("href") || "").trim();
        if (!href || href.startsWith("#")) continue;            // in-page anchor
        if (isExternal(href)) { a.target = "_blank"; a.rel = "noopener noreferrer"; continue; }
        const target = resolvePath(currentPath, href);
        if (target && isMarkdownPath(target)) {
          a.addEventListener("click", (e) => {
            e.preventDefault();
            onNavigate(target);
          });
        } else {
          // Non-markdown relative link or out-of-root path: never navigate away from index.html.
          a.addEventListener("click", (e) => {
            e.preventDefault();
            if (onNotice) {
              onNotice(
                target
                  ? "Cannot open non-markdown file in viewer: " + target
                  : "Blocked link outside the selected folder: " + href,
                true
              );
            }
          });
        }
      }
      return created;
    }

    return { apply };
  })();

  // ---------------------------------------------------------------------------
  // Render
  // ---------------------------------------------------------------------------
  const Render = (() => {
    let liveUrls = []; // object URLs for the currently-displayed document
    let renderSeq = 0;

    function revoke() {
      renderSeq += 1;
      liveUrls.forEach(URL.revokeObjectURL);
      liveUrls = [];
    }

    async function render(descriptor, container, ctx) {
      const seq = ++renderSeq;
      let text;
      try {
        text = await descriptor.readText();
      } catch (err) {
        if (seq !== renderSeq) return;
        liveUrls.forEach(URL.revokeObjectURL);
        liveUrls = [];
        container.innerHTML = "";
        container.appendChild(notice("Could not read file: " + descriptor.relativePath, true));
        return;
      }
      if (seq !== renderSeq) return;

      const dirty = window.marked.parse(text);
      const clean = window.DOMPurify.sanitize(dirty, SANITISE_CONFIG);

      // Inert template: images in template.content do not load until inserted.
      const tpl = document.createElement("template");
      tpl.innerHTML = clean;

      tpl.content.querySelectorAll("pre code").forEach((el) => window.hljs.highlightElement(el));
      const created = await Resolve.apply(
        tpl.content,
        descriptor.relativePath,
        ctx.index,
        ctx.onNavigate,
        ctx.onNotice
      );

      if (seq !== renderSeq) {
        // Stale render superseded while awaiting async resource resolution:
        // revoke freshly minted blob URLs immediately and do not touch container.
        created.forEach(URL.revokeObjectURL);
        return;
      }

      liveUrls.forEach(URL.revokeObjectURL);
      liveUrls = created;
      container.innerHTML = "";
      container.appendChild(tpl.content);
      container.scrollTop = 0; // FR-3: reset scroll on new document
    }

    return { render, revoke };
  })();

  function notice(message, isError) {
    const div = document.createElement("div");
    div.className = "notice" + (isError ? " notice--error" : "");
    div.textContent = message;
    return div;
  }

  // ---------------------------------------------------------------------------
  // UI
  // ---------------------------------------------------------------------------
  (function UI() {
    const els = {
      choose:   document.getElementById("choose-folder"),
      refresh:  document.getElementById("refresh-folder"),
      theme:    document.getElementById("theme-toggle"),
      path:     document.getElementById("folder-path"),
      filter:   document.getElementById("file-filter"),
      status:   document.getElementById("sidebar-status"),
      list:     document.getElementById("file-list"),
      content:  document.getElementById("content"),
      hljsLight:document.getElementById("hljs-light"),
      hljsDark: document.getElementById("hljs-dark"),
    };

    // expanded (Set of folder paths) is the single source of truth for
    // drilldown state; <details> toggle events write it, renders read it.
    let state = { source: null, descriptors: [], index: null, activePath: null, expanded: new Set() };
    let sidebarRendered = false;
    let lastSidebarTerm = null;

    function setStatus(msg) {
      els.status.textContent = msg;
      els.status.hidden = !msg;
    }

    function showInlineNotice(message, isError) {
      const existing = els.content.querySelector(".notice--inline");
      if (existing) existing.remove();
      const banner = notice(message, isError);
      banner.classList.add("notice--inline");
      banner.setAttribute("role", "alert");
      els.content.prepend(banner);
      els.content.scrollTop = 0;
    }

    function setPathDisplay(source) {
      els.path.value = source.label + (source.kind === "input" ? "  (fallback picker)" : "");
    }

    function fileItem(descriptor, showPath) {
      const li = document.createElement("li");

      // A real <button>, not a clickable <li> — keyboard-focusable and
      // Enter/Space-activatable for free, per the original folder-navigation
      // design (docs/design-document-folder-navigation.md).
      const btn = document.createElement("button");
      btn.type = "button";
      const isActive = descriptor.relativePath === state.activePath;
      btn.className = "file-list__item" + (isActive ? " is-active" : "");
      btn.dataset.path = descriptor.relativePath;
      btn.title = descriptor.relativePath;
      if (isActive) btn.setAttribute("aria-current", "page");

      const name = document.createElement("span");
      name.textContent = descriptor.name;
      btn.appendChild(name);

      if (showPath && descriptor.relativePath.includes("/")) {
        const sub = document.createElement("span");
        sub.className = "file-list__path";
        sub.textContent = descriptor.relativePath.slice(0, descriptor.relativePath.lastIndexOf("/"));
        btn.appendChild(sub);
      }

      btn.addEventListener("click", () => open(descriptor));
      li.appendChild(btn);
      return li;
    }

    // FR-10/FR-11: folders as <details>/<summary>, files as plain rows.
    function treeNode(node) {
      if (node.kind === "file") return fileItem(node.descriptor, false);

      const li = document.createElement("li");
      const details = document.createElement("details");
      details.className = "tree-dir";
      details.dataset.path = node.path;
      details.open = state.expanded.has(node.path);

      const summary = document.createElement("summary");
      summary.className = "tree-dir__label";
      summary.textContent = node.name;
      summary.title = node.path;
      details.appendChild(summary);

      const ul = document.createElement("ul");
      ul.className = "tree-dir__children";
      for (const child of node.children) ul.appendChild(treeNode(child));
      details.appendChild(ul);

      details.addEventListener("toggle", () => {
        if (details.open) state.expanded.add(node.path);
        else state.expanded.delete(node.path);
      });

      li.appendChild(details);
      return li;
    }

    function captureSidebarFocus() {
      const activeEl = document.activeElement;
      if (!activeEl || !els.list.contains(activeEl)) return null;
      if (activeEl.classList.contains("file-list__item") && activeEl.dataset.path) {
        return { kind: "file", path: activeEl.dataset.path };
      }
      if (activeEl.tagName === "SUMMARY" && activeEl.parentElement && activeEl.parentElement.dataset.path) {
        return { kind: "dir", path: activeEl.parentElement.dataset.path };
      }
      return null;
    }

    function restoreSidebarFocus(target) {
      if (!target) return;
      if (target.kind === "file") {
        for (const btn of els.list.querySelectorAll(".file-list__item")) {
          if (btn.dataset.path === target.path) {
            btn.focus({ preventScroll: true });
            return;
          }
        }
      } else if (target.kind === "dir") {
        for (const details of els.list.querySelectorAll("details.tree-dir")) {
          if (details.dataset.path === target.path) {
            const summary = details.querySelector(":scope > summary");
            if (summary) summary.focus({ preventScroll: true });
            return;
          }
        }
      }
    }

    // Update active highlighting, aria-current, and ancestor disclosure in-place
    // so keyboard focus stays on the activated file row without rebuilding DOM.
    function syncActiveState() {
      for (const details of els.list.querySelectorAll("details.tree-dir")) {
        if (state.expanded.has(details.dataset.path) && !details.open) {
          details.open = true;
        }
      }
      let activeBtn = null;
      for (const btn of els.list.querySelectorAll(".file-list__item")) {
        const isActive = btn.dataset.path === state.activePath;
        btn.classList.toggle("is-active", isActive);
        if (isActive) {
          btn.setAttribute("aria-current", "page");
          activeBtn = btn;
        } else {
          btn.removeAttribute("aria-current");
        }
      }
      if (activeBtn) activeBtn.scrollIntoView({ block: "nearest" });
    }

    function renderSidebar() {
      const focusedBefore = captureSidebarFocus();
      const term = els.filter.value.trim().toLowerCase();
      els.list.innerHTML = "";
      sidebarRendered = true;
      lastSidebarTerm = term;

      if (!state.descriptors.length) {
        if (state.source) setStatus("No markdown files found in this folder.");
        return;
      }

      // DR-MR-11: while filtering, a flat matched list; otherwise the tree.
      if (term) {
        const visible = state.descriptors.filter((d) => d.relativePath.toLowerCase().includes(term));
        if (!visible.length) { setStatus("No files match the filter."); return; }
        setStatus("");
        for (const d of visible) els.list.appendChild(fileItem(d, true));
      } else {
        setStatus("");
        const root = Paths.buildTree(state.descriptors);
        for (const child of root.children) els.list.appendChild(treeNode(child));
      }

      restoreSidebarFocus(focusedBefore);
      const active = els.list.querySelector(".is-active");
      if (active) active.scrollIntoView({ block: "nearest" });
    }

    async function navigateTo(targetPath) {
      const existing = state.descriptors.find((d) => d.relativePath === targetPath);
      if (existing) {
        await open(existing);
        return;
      }
      const blob = state.index ? await state.index.readBlob(targetPath) : null;
      if (blob) {
        await open(state.index.descriptor(targetPath));
        return;
      }
      // Missing internal .md link: report clearly without corrupting activePath or tree state.
      showInlineNotice("Linked markdown file not found: " + targetPath, true);
    }

    async function open(descriptor) {
      state.activePath = descriptor.relativePath;
      // FR-11: reveal the active file — expand its ancestors (matters when it
      // was reached via an internal link into a collapsed folder).
      for (const ancestor of Paths.ancestorsOf(descriptor.relativePath)) state.expanded.add(ancestor);

      const currentTerm = els.filter.value.trim().toLowerCase();
      if (sidebarRendered && lastSidebarTerm === currentTerm && els.list.childElementCount > 0) {
        syncActiveState();
      } else {
        renderSidebar();
      }

      await Render.render(descriptor, els.content, {
        index: state.index,
        onNavigate: navigateTo,
        onNotice: showInlineNotice,
      });
    }

    async function adoptSource(source, restoreFrom) {
      setPathDisplay(source);
      setStatus("Reading folder…");

      let markdown, index;
      try {
        ({ markdown, index } = await Enumeration.build(source));
      } catch (err) {
        setStatus("Could not read this folder — it may have been moved or deleted. Choose it again.");
        console.error(err);
        return;
      }

      const prevActive = restoreFrom ? restoreFrom.activePath : null;
      const restored = Paths.restoreTreeState(
        Paths.buildTree(markdown),
        restoreFrom ? restoreFrom.expanded : new Set(),
        prevActive
      );

      state = {
        source,
        descriptors: markdown,
        index,
        activePath: restored.activePath,
        expanded: new Set(restored.expanded),
      };
      sidebarRendered = false;
      els.filter.disabled = markdown.length === 0;
      els.refresh.disabled = false;
      renderSidebar();

      // FR-9: re-render the active document from its FRESH descriptor, or say
      // clearly that it has gone; stale object URLs are revoked either way.
      if (restored.activePath) {
        const active = markdown.find((d) => d.relativePath === restored.activePath);
        await Render.render(active, els.content, {
          index,
          onNavigate: navigateTo,
          onNotice: showInlineNotice,
        });
      } else if (prevActive) {
        Render.revoke();
        els.content.innerHTML = "";
        els.content.appendChild(notice(
          "The open file (" + prevActive + ") no longer exists in this folder. Choose another file.", false));
      }
    }

    async function chooseFolder() {
      const source = await FolderAccess.selectFolder();
      if (!source) return;          // cancelled
      await adoptSource(source, null);
    }

    // FR-9 / DR-MR-08: silent re-walk on the FS Access API path; the fallback
    // FileList is a one-time snapshot, so refresh routes through the picker.
    async function refreshFolder() {
      if (!state.source) return;

      const prevStatus = els.status.textContent;
      let next = state.source;
      if (next.kind === "fsapi") {
        try {
          const handle = next.handle;
          const query = handle.queryPermission ? await handle.queryPermission({ mode: "read" }) : "granted";
          if (query !== "granted") {
            const granted = handle.requestPermission ? await handle.requestPermission({ mode: "read" }) : "denied";
            if (granted !== "granted") next = await FolderAccess.selectFolder(); // last resort: re-pick
          }
        } catch (_) {
          next = await FolderAccess.selectFolder();
        }
      } else {
        setStatus("This browser's picker takes a one-time snapshot — choose the folder again to refresh it.");
        next = await FolderAccess.selectFolder();
      }
      if (!next) {
        setStatus(prevStatus);
        return;                     // cancelled — current state and status stay untouched
      }

      await adoptSource(next, state);
    }

    function toggleTheme() {
      const dark = document.documentElement.getAttribute("data-theme") !== "dark";
      document.documentElement.setAttribute("data-theme", dark ? "dark" : "light");
      els.theme.setAttribute("aria-pressed", dark ? "true" : "false");
      els.hljsLight.disabled = dark;
      els.hljsDark.disabled = !dark;
    }

    // Wire events
    els.choose.addEventListener("click", chooseFolder);
    els.refresh.addEventListener("click", refreshFolder);
    els.theme.addEventListener("click", toggleTheme);
    els.filter.addEventListener("input", renderSidebar);

    // Configure marked once (GitHub-flavoured line breaks off; headings/tables on by default).
    if (window.marked && window.marked.setOptions) {
      window.marked.setOptions({ gfm: true, breaks: false });
    }

    if (!FolderAccess.supportsFsApi) {
      setStatus("This browser uses the folder picker (File System Access API unavailable). Choose a folder to begin.");
    }
  })();
})();
