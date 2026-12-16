// Type a local page name to navigate. Only ambiguous prefixes need a chooser.
(() => {
  if (window.gNav) return;
  window.gNav = true;
  const script = document.currentScript;
  const HOME = new URL("index.html", script.src).href;

  function typing(target) {
    if (!target || target === document.body) return false;
    if (target.isContentEditable || target.closest?.("textarea, select, [role='textbox']")) return true;
    return target.tagName === "INPUT" && !["range", "checkbox", "radio", "button", "submit", "reset", "image"].includes(String(target.type).toLowerCase());
  }

  // Also handle focus inside same-site widgets and the standalone keyboard trainer.
  window.addEventListener("keydown", (e) => {
    if (e.key !== "~" || e.ctrlKey || e.metaKey || e.isComposing || typing(e.target)) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    if (!e.repeat) window.top.location.href = HOME;
  }, true);
  if (window !== window.top || script.hasAttribute("data-home-only")) return;

  const fold = (s) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]/g, "");
  const tidy = (s) => s.replace(/\s+/g, " ").replace(/^[\s←→↩‹›«»<>·•|-]+|[\s←→↩‹›«»<>·•|-]+$/g, "").trim();
  const pageOf = (href) => href.split("#")[0];

  function labelOf(el) {
    const named = el.querySelector("strong, h1, h2, h3, h4, [class*='title']");
    let text = named ? named.textContent : "";
    if (!fold(text)) {
      const copy = el.cloneNode(true);
      copy.querySelectorAll("[aria-hidden='true'], svg, style, script").forEach((n) => n.remove());
      text = copy.textContent;
    }
    if (!fold(text)) text = el.getAttribute("aria-label") || el.title || "";
    return tidy(text);
  }

  function candidates() {
    const level = document.querySelector(".nav-level:not([hidden])");
    const openPart = level?.querySelector(".part-panel.is-open");
    const scope = openPart || level || document;
    const controls = [...scope.querySelectorAll("a[href], button[data-open-level]")];
    if (level && !openPart) controls.push(...document.querySelectorAll("button.emblem-btn[data-part]"));
    const seen = new Set(), items = [];
    for (const el of controls) {
      if (el.closest('[hidden], [inert], [aria-hidden="true"], template, #g-nav') || el.disabled) continue;
      // The Fourier index also offers its page links before a drawer is expanded.
      if (!el.getClientRects().length && !(level && !openPart && el.closest(".part-panel"))) continue;
      if (el.matches("a")) {
        const raw = el.getAttribute("href");
        if (!raw || raw.startsWith("#") || el.hasAttribute("download")) continue;
        let url;
        try { url = new URL(raw, document.baseURI); } catch { continue; }
        if (url.origin !== location.origin || url.protocol !== location.protocol ||
            pageOf(url.href) === pageOf(location.href) || !/\.html?$/i.test(url.pathname)) continue;
        if (seen.has(url.href)) continue;
        seen.add(url.href);
      }
      const label = labelOf(el), key = fold(label);
      if (key) items.push({ el, label, key });
    }
    return items;
  }

  /* ---------- the panel ---------- */
  // Same family as the usage-tracker panel: near-black glass, soft top glow, film grain, hairline gradient edge.
  const GRAIN = "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 0.55 0'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>\")";
  const css = `
    #g-nav { --g-ink: #ece6da; --g-dim: rgba(236,230,218,0.42); --g-acc: #e0a84e;
      position: fixed; left: 50%; top: 18px; transform: translateX(-50%); z-index: 2147483000;
      display: flex; align-items: center; gap: 0.9rem; min-width: 9rem; max-width: calc(100vw - 32px);
      min-height: 2.6rem; padding: .65rem 1.05rem; border-radius: 14px; isolation: isolate; box-sizing: border-box;
      background:
        radial-gradient(90% 120% at 50% -40%, rgba(224,168,78,0.16), transparent 70%),
        rgba(12,12,14,0.97);
      -webkit-backdrop-filter: blur(22px) saturate(140%); backdrop-filter: blur(22px) saturate(140%);
      color: var(--g-ink);
      box-shadow: 0 0 0 1px rgba(255,255,255,0.04), 0 18px 50px -16px rgba(0,0,0,0.8), 0 6px 18px -8px rgba(0,0,0,0.55);
      font: 15px/1 "Space Grotesk", ui-sans-serif, system-ui, -apple-system, sans-serif; -webkit-font-smoothing: antialiased;
      white-space: nowrap; animation: g-nav-in 150ms cubic-bezier(.2,.8,.2,1); }
    /* grain */
    #g-nav::before { content: ""; position: absolute; inset: 0; border-radius: inherit; pointer-events: none; z-index: -1;
      background-image: ${GRAIN}; background-size: 160px; opacity: 0.07; mix-blend-mode: overlay; }
    /* hairline edge, bright at the top fading down */
    #g-nav::after { content: ""; position: absolute; inset: 0; border-radius: inherit; pointer-events: none; padding: 1px;
      background: linear-gradient(180deg, rgba(255,255,255,0.22), rgba(255,255,255,0.04) 55%, rgba(224,168,78,0.12));
      -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
      -webkit-mask-composite: xor; mask-composite: exclude; }
    #g-nav[hidden] { display: none; }
    #g-nav .g-typed { flex: none; max-width: 32vw; overflow-wrap: anywhere; white-space: normal; font-family: "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 0.95rem;
      letter-spacing: 0.06em; color: var(--g-acc); text-shadow: 0 0 14px rgba(224,168,78,0.55); }
    #g-nav .g-typed::after { content: ""; display: inline-block; width: 2px; height: 1em; margin-left: 3px; vertical-align: -0.15em;
      background: var(--g-acc); opacity: 0.8; animation: g-nav-blink 1.1s steps(1) infinite; }
    #g-nav ol { list-style: none; margin: 0; padding: 0; display: flex; gap: 0.25rem; min-width: 0; flex-direction: column; max-height: 65vh; overflow-y: auto; }
    #g-nav ol:not(:first-child) { padding-left: 0.9rem; margin-left: -0.15rem; border-left: 1px solid rgba(255,255,255,0.09); }
    #g-nav li::before { content: none; }
    #g-nav li { display: block; white-space: normal; overflow-wrap: anywhere; text-align: left; line-height: 1.35; margin: 0; flex: none; padding: 0.3rem 0.55rem; border-radius: 9px; cursor: pointer;
      color: rgba(236,230,218,0.5); transition: background 120ms ease; }
    #g-nav li[aria-selected="true"] { color: rgba(236,230,218,0.9); background: rgba(224,168,78,0.13); box-shadow: inset 0 0 0 1px rgba(224,168,78,0.25); }
    #g-nav li:hover { background: rgba(236,230,218,0.08); }
    #g-nav li .k { color: #fff; font-weight: 600; }
    #g-nav li .t { color: var(--g-acc); font-weight: 600; }
    @keyframes g-nav-in { from { opacity: 0; transform: translate(-50%, -6px); } }
    @keyframes g-nav-blink { 50% { opacity: 0; } }
    @keyframes g-nav-shake { 25%,75% { transform: translateX(calc(-50% - 5px)); } 50% { transform: translateX(calc(-50% + 5px)); } }
    #g-nav.g-shake { animation: g-nav-shake 220ms ease; }
    @media (prefers-reduced-motion: reduce) { #g-nav, #g-nav.g-shake, #g-nav .g-typed::after { animation: none; } }
  `;
  let panel, list, prefix;
  let typed = "", items = [], matches = [], selected = 0;

  function ensurePanel() {
    if (panel) return;
    const style = document.createElement("style");
    style.textContent = css;
    document.head.appendChild(style);
    panel = document.createElement("div");
    panel.id = "g-nav";
    panel.hidden = true;
    prefix = document.createElement("span");
    prefix.className = "g-typed";
    list = document.createElement("ol");
    list.setAttribute("role", "listbox");
    list.setAttribute("aria-label", "Matching pages");
    list.setAttribute("aria-live", "polite");
    panel.append(prefix, list);
    document.body.appendChild(panel);
    list.addEventListener("click", e => {
      const row = e.target.closest("li[data-i]");
      if (row) choose(matches[Number(row.dataset.i)]);
    });
  }

  function close() {
    typed = "";
    items = matches = [];
    if (panel) panel.hidden = true;
  }

  function choose(item) {
    if (!item) return;
    close();
    item.el.click();
  }

  function render() {
    ensurePanel();
    prefix.textContent = typed;
    list.replaceChildren();
    selected = 0;
    matches.forEach(({label, key}, i) => {
      const row = document.createElement("li");
      row.dataset.i = i;
      row.setAttribute("role", "option");
      row.setAttribute("aria-selected", String(i === selected));
      const need = matches.reduce((n, other, j) => {
        if (j === i) return n;
        let k = typed.length;
        while (k < key.length && key[k] === other.key[k]) k++;
        return Math.max(n, k + 1);
      }, typed.length);
      let n = 0;
      for (const ch of label) {
        const cls = n < typed.length ? "t" : n < need ? "k" : "";
        if (!cls) row.append(ch);
        else {
          const span = document.createElement("span");
          span.className = cls;
          span.textContent = ch;
          row.append(span);
        }
        n += fold(ch).length;
      }
      list.append(row);
    });
    panel.hidden = false;
    list.scrollTop = 0;
  }

  function filter(next) {
    if (!next) return close();
    const found = items.filter(item => item.key.startsWith(next));
    if (!found.length) {
      if (typed) {
        panel.classList.remove("g-shake");
        void panel.offsetWidth;
        panel.classList.add("g-shake");
      }
      return;
    }
    if (found.length === 1) return choose(found[0]);
    matches = found;
    typed = next;
    render();
  }

  window.addEventListener("keydown", e => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.isComposing || e.defaultPrevented || typing(e.target)) return;
    const k = e.key;
    if (!typed) {
      if (e.repeat || !/^[a-z]$/i.test(k) || document.querySelector("dialog[open]")) return;
      items = candidates();
      if (!items.some(item => item.key.startsWith(fold(k)))) return;
    } else if (k === "Tab") return close();
    else if (k.length !== 1 && !["Enter", "Escape", "Backspace", "ArrowDown", "ArrowUp"].includes(k)) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    if (k === "Escape") return close();
    if (k === "Backspace") return filter(typed.slice(0, -1));
    if (k === "Enter") return choose(matches[selected]);
    if (k === "ArrowDown" || k === "ArrowUp") {
      list.children[selected].setAttribute("aria-selected", "false");
      selected = (selected + (k === "ArrowDown" ? 1 : -1) + matches.length) % matches.length;
      list.children[selected].setAttribute("aria-selected", "true");
      list.children[selected].scrollIntoView({block: "nearest"});
      return;
    }
    if (e.repeat) return;
    const next = typed + fold(k);
    if (/^[1-9]$/.test(k) && !matches.some(item => item.key.startsWith(next))) return choose(matches[Number(k)-1]);
    filter(next);
  }, true);

  // Space goes back a page. This listener runs after the page's own handlers (window, bubble phase),
  // so a widget that uses Space for play/pause keeps it, and so do focused buttons, links and fields.
  const INTERACTIVE = "a[href], button, input, select, textarea, summary, label, [contenteditable], [tabindex], [role='button'], [role='slider'], [role='checkbox'], [role='switch'], [role='tab'], video, audio";
  window.addEventListener("keydown", (e) => {
    if (e.key !== " " || typed || e.defaultPrevented || e.repeat || e.shiftKey || e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return;
    if (e.target && e.target !== document.body && e.target.closest?.(INTERACTIVE)) return;
    if (history.length <= 1) return;               // nowhere to go back to: leave Space scrolling the page
    e.preventDefault();
    history.back();
  });

  document.addEventListener("pointerdown", e => { if (typed && !panel.contains(e.target)) close(); }, true);
  for (const event of ["blur", "pageshow", "hashchange", "popstate"]) window.addEventListener(event, close);
})();
