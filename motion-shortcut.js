// Shared page-wide pause. Individual widget pause states remain independent.
(() => {
  if (window.pageMotion) return;
  // A page can start with everything stopped until S is pressed: <html data-motion-start="paused">.
  let paused = document.documentElement.dataset.motionStart === 'paused';
  const listeners = new Set();
  const motion = Object.freeze({
    get paused() { return paused; },
    subscribe(update) { listeners.add(update); return () => listeners.delete(update); },
    toggle() { paused = !paused; listeners.forEach(update => update()); return paused; }
  });
  window.pageMotion = motion;
  document.addEventListener('keydown', event => {
    if (event.defaultPrevented || event.repeat || event.isComposing || event.ctrlKey || event.metaKey || event.altKey || String(event.key).toLowerCase() !== 's') return;
    const target = event.target;
    if (target?.isContentEditable || target?.closest?.('textarea, select, [role="textbox"]')) return;
    if (target?.tagName === 'INPUT' && !['range', 'checkbox', 'radio', 'button', 'submit', 'reset', 'image'].includes(String(target.type).toLowerCase())) return;
    event.preventDefault();
    motion.toggle();
  });
})();
