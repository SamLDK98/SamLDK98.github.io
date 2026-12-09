/* Minimal interactive frequency-response and minimum-order plots for Filter Design Families. */
(() => {
'use strict';
const D = window.filterFamilyData, NS = 'http://www.w3.org/2000/svg';
const INK = '#1d1a16', DIM = 'rgba(29,26,22,.56)', HAIR = 'rgba(29,26,22,.16)', AMP = '#875a12';
const MONO = '"IBM Plex Mono",monospace';
const $ = id => document.getElementById(id);
const fmt = (v, n = 1) => Number(v).toFixed(n);

const families = {
  butter: { name: 'Butterworth', colour: '#275ca8', dash: '' },
  cheby1: { name: 'Chebyshev I', colour: '#9a5b04', dash: '7 3' },
  cheby2: { name: 'Chebyshev II', colour: '#28744b', dash: '2 3' },
  ellip:  { name: 'Elliptic', colour: '#a63d40', dash: '9 3 2 3' },
  bessel: { name: 'Bessel', colour: '#71508e', dash: '5 4' }
};

function el(svg, tag, attrs, text) {
  const node = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  if (text !== undefined) node.textContent = text;
  svg.appendChild(node);
  return node;
}

function make(id, height, L = 40, Rpad = 12, T = 24, Bpad = 26) {
  const svg = $(id);
  const w = Math.max(260, Math.round(svg.getBoundingClientRect().width) || 600);
  svg.replaceChildren();
  svg.setAttribute('viewBox', `0 0 ${w} ${height}`);
  return { svg, w, h: height, L, R: w - Rpad, T, B: height - Bpad };
}

function label(p, x, y, s, anchor = 'middle', colour = DIM, size = 11) {
  return el(p.svg, 'text', { x, y, 'text-anchor': anchor, fill: colour, 'font-size': size, 'font-family': MONO }, s);
}

function line(p, x1, y1, x2, y2, colour = HAIR, dash = '', width = 1) {
  return el(p.svg, 'line', { x1, y1, x2, y2, stroke: colour, 'stroke-width': width, 'stroke-dasharray': dash });
}

function magnitude(sos, f) {
  const w = 2 * Math.PI * f / D.fs, c = Math.cos(w), s = Math.sin(w), c2 = Math.cos(2 * w), s2 = Math.sin(2 * w);
  let g = 1;
  for (const [b0, b1, b2, a0, a1, a2] of sos) {
    const nr = b0 + b1 * c + b2 * c2, ni = -b1 * s - b2 * s2;
    const dr = a0 + a1 * c + a2 * c2, di = -a1 * s - a2 * s2;
    g *= Math.hypot(nr, ni) / Math.hypot(dr, di);
  }
  return g;
}

const state = { family: 'butter', order: '4', view: 'full', overlay: true, probeF: null, stop: '40' };
let respGeom = null;

function drawResponse() {
  const { family: selected, order: n, view, overlay, probeF } = state;
  const zoom = view === 'zoom';
  const p = make('family-response', 235, 42, 12, 24, 26);
  const lo = zoom ? 0.8 : 0.05, hi = 20;
  const minDb = zoom ? -4 : -80, maxDb = 0;
  const sx = x => p.L + Math.log(x / lo) / Math.log(hi / lo) * (p.R - p.L);
  const sy = db => p.B - (Math.max(minDb, Math.min(maxDb, db)) - minDb) / (maxDb - minDb) * (p.B - p.T);
  respGeom = { p, lo, hi };

  for (const y of zoom ? [0, -1, -2, -3, -4] : [0, -20, -40, -60, -80]) {
    line(p, p.L, sy(y), p.R, sy(y));
    label(p, p.L - 8, sy(y) + 4, y === 0 ? '0 dB' : String(y), 'end');
  }
  const ticks = zoom ? (p.w < 400 ? [1, 5, 20] : [1, 2, 5, 10, 20]) : (p.w < 400 ? [0.1, 1, 10] : [0.1, 0.5, 1, 5, 20]);
  ticks.forEach(t => label(p, sx(t), p.B + 17, t === 20 ? '20 Hz' : String(t)));

  line(p, sx(1), p.T, sx(1), p.B, AMP, '3 4', 1.1);

  const keys = overlay ? Object.keys(families).filter(k => k !== selected).concat(selected) : [selected];
  for (const k of keys) {
    const fam = families[k];
    const points = D.frequencies.map((x, i) => [x, D.curves[n][k].db[i]]).filter(([x]) => x >= lo && x <= hi);
    const d = points.map(([x, y], i) => (i ? 'L' : 'M') + sx(x).toFixed(2) + ' ' + sy(y).toFixed(2)).join(' ');
    el(p.svg, 'path', {
      d, fill: 'none', stroke: fam.colour,
      'stroke-width': k === selected ? 2.4 : 1.2,
      'stroke-opacity': k === selected ? 1 : 0.42,
      'stroke-dasharray': fam.dash,
      'stroke-linecap': 'round', 'stroke-linejoin': 'round'
    });
  }

  const sel = families[selected];
  if (probeF !== null && probeF >= lo && probeF <= hi) {
    const g = magnitude(D.curves[n][selected].sos, probeF);
    const db = 20 * Math.log10(Math.max(g, 1e-15));
    const px = sx(probeF);
    line(p, px, p.T, px, p.B, INK, '2 3', 1);
    if (db >= minDb) el(p.svg, 'circle', { cx: px, cy: sy(db), r: 4, fill: sel.colour });
    const fStr = probeF < 1 ? fmt(probeF, 2) : fmt(probeF, 1);
    label(p, p.R, 13, `${sel.name} · ${fStr} Hz · ${fmt(db, 1)} dB (${fmt(g * 100, 0)}%)`, 'end', sel.colour);
  } else {
    label(p, p.R, 13, `${sel.name} · order ${n} · −3.0 dB at 1 Hz`, 'end', sel.colour);
  }
}

function handlePointer(e) {
  if (!respGeom) return;
  const rect = $('family-response').getBoundingClientRect();
  if (!rect.width) return;
  const x = (e.clientX - rect.left) / rect.width * respGeom.p.w;
  const u = Math.min(1, Math.max(0, (x - respGeom.p.L) / (respGeom.p.R - respGeom.p.L)));
  state.probeF = respGeom.lo * Math.pow(respGeom.hi / respGeom.lo, u);
  drawResponse();
}

function drawOrders() {
  const designs = D.specs[state.stop];
  const keys = Object.keys(designs);
  const L = 104, Rpad = 28;
  const p = make('required-orders', 176, L, Rpad, 14, 26);
  const max = 8, bw = (p.R - p.L) / max;

  for (let i = 0; i <= max; i += 2) {
    const gx = p.L + bw * i;
    line(p, gx, p.T, gx, p.B, HAIR);
    label(p, gx, p.B + 17, i === 0 ? '0' : String(i));
  }
  keys.forEach((key, idx) => {
    const y = p.T + 10 + idx * 32;
    const n = designs[key].order;
    const fam = families[key];
    label(p, p.L - 10, y + 13, fam.name, 'end', INK);
    el(p.svg, 'rect', { x: p.L, y, width: bw * n, height: 18, fill: fam.colour, 'fill-opacity': 0.72, rx: 2 });
    label(p, p.L + bw * n + 8, y + 13, String(n), 'start', INK);
  });
}

function bindChoices(attr, onChange) {
  const btns = Array.from(document.querySelectorAll(`[${attr}]`));
  btns.forEach(btn => {
    btn.addEventListener('click', () => {
      btns.forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
      onChange(btn.getAttribute(attr));
    });
  });
}

bindChoices('data-family', v => { state.family = v; drawResponse(); });
bindChoices('data-ff-order', v => { state.order = v; drawResponse(); });
bindChoices('data-ff-view', v => { state.view = v; state.probeF = null; drawResponse(); });
bindChoices('data-stop', v => { state.stop = v; drawOrders(); });

const overlayBtn = $('ff-overlay');
overlayBtn.addEventListener('click', () => {
  state.overlay = !state.overlay;
  overlayBtn.setAttribute('aria-pressed', String(state.overlay));
  drawResponse();
});

const respSvg = $('family-response');
respSvg.addEventListener('pointermove', handlePointer);
respSvg.addEventListener('pointerdown', handlePointer);
respSvg.addEventListener('pointerleave', () => { state.probeF = null; drawResponse(); });

const redraw = () => { drawResponse(); drawOrders(); };
new ResizeObserver(redraw).observe(document.querySelector('.sheet'));
redraw();

window.filterFamilyDemo = Object.freeze({ magnitude });
})();
