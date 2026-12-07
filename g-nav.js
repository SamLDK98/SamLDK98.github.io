// Keyboard navigation, in the spirit of yazi: press g, then type the start of a link's name.
// Letters narrow the list of this page's menu links; once one is left, it opens.
// Enter opens the top match, 1–9 open a numbered match, Backspace removes a letter, Esc cancels.
// Space, on its own, goes back to the previous page.
(() => {
  if (window.gNav || window !== window.top) return;   // once per page, and never inside embedded widgets
  window.gNav = true;
  const scriptSrc = document.currentScript ? document.currentScript.src : location.href;   // g-nav.js sits at the site root

  const PROSE = "p, td, th, figcaption, blockquote, .katex, .MathJax";
  const fold = (s) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]/g, "");
  const tidy = (s) => s.replace(/\s+/g, " ").replace(/^[\s←→↩‹›«»<>·•|-]+|[\s←→↩‹›«»<>·•|-]+$/g, "").trim();
  const here = location.href.split("#")[0];

  function visible(el) {
    if (el.checkVisibility) return el.checkVisibility({ opacityProperty: true, visibilityProperty: true });
    return !!(el.offsetWidth || el.offsetHeight || el.getClientRects().length);
  }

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

  // this page's menu: visible internal links and menu buttons, leaving out links inside body text
  function candidates() {
    const seen = new Set(), out = [];
    const els = document.querySelectorAll("a[href], button[data-open-level], button.nav-item");
    for (const el of els) {
      if (!visible(el) || el.closest("#g-nav")) continue;
      if (el.matches("a") && el.closest(PROSE) && !el.matches(".kicker, .crumb")) continue;
      let key;
      if (el.matches("a")) {
        const url = new URL(el.getAttribute("href"), location.href);
        if (url.origin !== location.origin && url.protocol !== "file:") continue;   // external links aren't the site's menu
        const page = url.href.split("#")[0];
        if (page === here && url.hash === location.hash) continue;               // the page we're already on
        if (page === here && !url.hash) continue;
        key = url.href;
      } else {
        key = "button:" + (el.dataset.openLevel || labelOf(el));
      }
      const label = labelOf(el);
      if (!fold(label) || seen.has(key)) continue;
      seen.add(key);
      out.push({ label, key: fold(label), go: () => el.click() });
    }
    const home = new URL("index.html", scriptSrc).href;
    if (here !== home && !here.endsWith("/") && !out.some((c) => c.key === "home")) {
      out.push({ label: "Home", key: "home", go: () => (location.href = home) });
    }
    if (history.length > 1 && !out.some((c) => c.key === "back")) {
      out.push({ label: "Back", key: "back", go: () => history.back() });
    }
    return out;
  }

  // the shortest prefix that picks out each candidate on its own
  function uniquePrefix(c, all) {
    for (let n = 1; n <= c.key.length; n++) {
      const p = c.key.slice(0, n);
      if (all.every((o) => o === c || !o.key.startsWith(p))) return n;
    }
    return 0;
  }

  /* ---------- the panel ---------- */
  const css = `
    #g-nav { position: fixed; left: 16px; bottom: 16px; z-index: 2147483000; max-width: min(26rem, calc(100vw - 32px));
      max-height: min(70vh, 34rem); overflow: auto; padding: 0.7rem 0.9rem 0.8rem; border-radius: 10px;
      background: #121110; color: #efe6d6; box-shadow: 0 18px 50px -18px rgba(0,0,0,0.75);
      font: 16px/1.4 "Alegreya", Georgia, serif; -webkit-font-smoothing: antialiased; }
    #g-nav[hidden] { display: none; }
    #g-nav .g-head { display: flex; justify-content: space-between; gap: 1rem; margin-bottom: 0.35rem;
      font-size: 0.8rem; letter-spacing: 0.06em; text-transform: uppercase; color: #d9a441; }
    #g-nav .g-typed { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; text-transform: none; letter-spacing: 0; color: #efe6d6; }
    #g-nav ol { list-style: none; margin: 0; padding: 0; }
    #g-nav li { display: flex; gap: 0.6rem; align-items: baseline; padding: 0.12rem 0.3rem; border-radius: 5px; cursor: pointer; }
    #g-nav li:first-child { background: rgba(239,230,214,0.08); }
    #g-nav li:hover { background: rgba(239,230,214,0.14); }
    #g-nav .g-num { width: 1rem; flex: none; font-size: 0.8rem; color: rgba(239,230,214,0.4); text-align: right; }
    #g-nav .g-keys { flex: none; min-width: 2.6rem; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 0.9rem; color: rgba(239,230,214,0.35); }
    #g-nav .g-keys b { color: #d9a441; font-weight: 700; }
    #g-nav .g-keys i { font-style: normal; color: #efe6d6; text-decoration: underline; text-decoration-color: rgba(239,230,214,0.4); }
    #g-nav .g-label { color: rgba(239,230,214,0.85); }
    #g-nav .g-foot { margin-top: 0.45rem; font-size: 0.78rem; color: rgba(239,230,214,0.45); }
    #g-nav .g-empty { color: rgba(239,230,214,0.6); }
    @keyframes g-nav-shake { 25%,75% { transform: translateX(-4px); } 50% { transform: translateX(4px); } }
    #g-nav.g-shake { animation: g-nav-shake 220ms ease; }
    @media (prefers-reduced-motion: reduce) { #g-nav.g-shake { animation: none; } }
  `;
  let panel = null, active = false, typed = "", list = [];

  function ensurePanel() {
    if (panel) return;
    const style = document.createElement("style");
    style.textContent = css;
    document.head.appendChild(style);
    panel = document.createElement("div");
    panel.id = "g-nav";
    panel.hidden = true;
    panel.setAttribute("role", "dialog");
    panel.setAttribute("aria-label", "Go to");
    document.body.appendChild(panel);
    panel.addEventListener("mousedown", (e) => e.preventDefault());
    panel.addEventListener("click", (e) => {
      const li = e.target.closest("li[data-i]");
      if (li) choose(matches()[+li.dataset.i]);
    });
  }

  const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const matches = () => list.filter((c) => c.key.startsWith(typed));

  function render() {
    const m = matches();
    const rows = m.map((c, i) => {
      const n = uniquePrefix(c, list);
      const shown = n ? c.key.slice(0, Math.max(n, typed.length)) : c.key;
      const keys = `<b>${esc(shown.slice(0, typed.length))}</b><i>${esc(shown.slice(typed.length))}</i>${n ? "" : " ↵"}`;
      return `<li data-i="${i}"><span class="g-num">${i < 9 ? i + 1 : ""}</span><span class="g-keys">${keys}</span><span class="g-label">${esc(c.label)}</span></li>`;
    }).join("");
    panel.innerHTML = `<div class="g-head"><span>Go to</span><span class="g-typed">g${esc(typed)}</span></div>` +
      (rows ? `<ol>${rows}</ol>` : `<div class="g-empty">Nothing to go to on this page.</div>`) +
      `<div class="g-foot">type letters · ↵ top match · 1–9 pick · ⌫ undo · esc close</div>`;
  }

  function open() {
    ensurePanel();
    list = candidates();
    typed = "";
    active = true;
    render();
    panel.hidden = false;
  }
  function close() { active = false; typed = ""; if (panel) panel.hidden = true; }
  function choose(c) { if (!c) return; close(); c.go(); }
  function shake() { panel.classList.remove("g-shake"); void panel.offsetWidth; panel.classList.add("g-shake"); }

  function typing(target) {
    if (!target || target === document.body) return false;
    if (target.isContentEditable || target.closest?.("textarea, select, [role='textbox']")) return true;
    return target.tagName === "INPUT" && !["range", "checkbox", "radio", "button", "submit", "reset", "image"].includes(String(target.type).toLowerCase());
  }

  window.addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return;
    if (!active) {
      if (e.key !== "g" || e.repeat || e.defaultPrevented || typing(e.target)) return;
      e.preventDefault(); e.stopImmediatePropagation();
      open();
      return;
    }
    // while the panel is open, it takes every key
    e.preventDefault(); e.stopImmediatePropagation();
    if (e.key === "Escape") return close();
    if (e.key === "Backspace") { typed = typed.slice(0, -1); return render(); }
    if (e.key === "Enter") return choose(matches()[0]);
    if (/^[1-9]$/.test(e.key) && matches().length > 1 && !matches().some((c) => c.key.startsWith(typed + e.key))) {
      return choose(matches()[+e.key - 1]);
    }
    const ch = fold(e.key);
    if (e.key.length !== 1 || ch.length !== 1) return;
    const next = typed + ch;
    const m = list.filter((c) => c.key.startsWith(next));
    if (!m.length) return shake();
    typed = next;
    if (m.length === 1) return choose(m[0]);
    render();
  }, true);

  // Space goes back a page. This listener runs after the page's own handlers (window, bubble phase),
  // so a widget that uses Space for play/pause keeps it, and so do focused buttons, links and fields.
  const INTERACTIVE = "a[href], button, input, select, textarea, summary, label, [contenteditable], [tabindex], [role='button'], [role='slider'], [role='checkbox'], [role='switch'], [role='tab'], video, audio";
  window.addEventListener("keydown", (e) => {
    if (e.key !== " " || active || e.defaultPrevented || e.repeat || e.shiftKey || e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return;
    if (e.target && e.target !== document.body && e.target.closest?.(INTERACTIVE)) return;
    if (history.length <= 1) return;               // nowhere to go back to: leave Space scrolling the page
    e.preventDefault();
    history.back();
  });

  document.addEventListener("mousedown", (e) => { if (active && !e.target.closest("#g-nav")) close(); }, true);
  addEventListener("blur", () => { if (active) close(); });
  addEventListener("pageshow", () => close());   // coming back via the back button shouldn't leave it open
})();
