// Mobile numbered list & bottom-right thumb jump pad for homepage / section index pages.
// Active only on narrow viewports (<= 760px); completely hidden on desktop.
(() => {
  if (window.__mobileNumpad) return;
  window.__mobileNumpad = true;

  const nav = document.querySelector("main.sections nav");
  if (!nav) return;

  const style = document.createElement("style");
  style.textContent = `
    .mobile-num { display: none; }
    .mobile-numpad { display: none; }

    @media (max-width: 760px) {
      .sections {
        padding-bottom: max(8rem, calc(env(safe-area-inset-bottom) + 7.5rem)) !important;
      }
      .nav-item.has-mobile-num {
        display: inline-flex;
        align-items: baseline;
        gap: 0.55rem;
      }
      .mobile-num {
        display: inline-block;
        flex: none;
        min-width: 1.35rem;
        font-family: "Alegreya SC", Georgia, serif;
        font-weight: 700;
        font-size: 0.92rem;
        line-height: 1;
        color: var(--gold-deep);
        text-align: right;
        user-select: none;
      }
      .mobile-numpad {
        position: fixed;
        right: 0;
        bottom: 0;
        z-index: 20;
        display: grid;
        grid-template-columns: repeat(var(--pad-cols, 3), 2.35rem);
        gap: 0.15rem 0.2rem;
        padding: 1.4rem max(1.1rem, env(safe-area-inset-right)) max(1.1rem, env(safe-area-inset-bottom)) 1.6rem;
        background: radial-gradient(ellipse 100% 100% at 100% 100%, var(--beige-deep) 52%, rgba(221, 207, 181, 0) 100%);
        pointer-events: none;
      }
      .mobile-numpad[hidden] { display: none; }
      .mobile-numpad button {
        pointer-events: auto;
        width: 2.35rem;
        height: 2.35rem;
        padding: 0;
        border: 0;
        background: none;
        color: rgba(29, 26, 22, 0.72);
        font-family: "Alegreya", Georgia, serif;
        font-weight: 400;
        font-size: 1.2rem;
        line-height: 1;
        cursor: pointer;
        -webkit-tap-highlight-color: transparent;
        transition: color 180ms ease, font-weight 180ms ease;
      }
      .mobile-numpad button:active,
      .mobile-numpad button:focus-visible {
        color: var(--ink-deep);
        font-weight: 700;
        outline: none;
      }
    }
  `;
  document.head.appendChild(style);

  const pad = document.createElement("div");
  pad.className = "mobile-numpad";
  pad.setAttribute("role", "navigation");
  pad.setAttribute("aria-label", "Quick jump by number");
  document.body.appendChild(pad);

  // Number every clickable item inside each nav-level independently so switching levels keeps 1..N clean.
  function numberLevels() {
    const levels = nav.querySelectorAll(".nav-level");
    levels.forEach((level) => {
      const items = [...level.querySelectorAll(".nav-item:not(.planned)")];
      items.forEach((item, idx) => {
        if (item.querySelector(".mobile-num")) return;
        const badge = document.createElement("span");
        badge.className = "mobile-num";
        badge.setAttribute("aria-hidden", "true");
        badge.textContent = String(idx + 1);
        item.classList.add("has-mobile-num");
        item.prepend(badge);
      });
    });
  }

  function itemLabel(item) {
    const copy = item.cloneNode(true);
    copy.querySelectorAll(".mobile-num, [aria-hidden='true']").forEach((n) => n.remove());
    return copy.textContent.trim().replace(/\s+/g, " ");
  }

  function renderPad() {
    const activeLevel = nav.querySelector(".nav-level:not([hidden])");
    if (!activeLevel) {
      pad.hidden = true;
      pad.replaceChildren();
      return;
    }
    const items = [...activeLevel.querySelectorAll(".nav-item:not(.planned)")];
    if (!items.length) {
      pad.hidden = true;
      pad.replaceChildren();
      return;
    }
    pad.hidden = false;
    const cols = items.length <= 3 ? items.length : items.length === 4 ? 2 : 3;
    pad.style.setProperty("--pad-cols", String(cols));
    pad.replaceChildren();

    items.forEach((item, idx) => {
      const n = idx + 1;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.textContent = String(n);
      btn.setAttribute("aria-label", `${n}: ${itemLabel(item)}`);
      btn.addEventListener("click", () => {
        if (item.tagName === "A" && item.href) {
          window.location.href = item.href;
        } else {
          item.click();
        }
      });
      pad.appendChild(btn);
    });
  }

  numberLevels();
  renderPad();

  // Keep the pad in sync when multi-level pages (like index.html) switch levels.
  const observer = new MutationObserver(() => renderPad());
  nav.querySelectorAll(".nav-level").forEach((level) => {
    observer.observe(level, { attributes: true, attributeFilter: ["hidden"] });
  });
})();
