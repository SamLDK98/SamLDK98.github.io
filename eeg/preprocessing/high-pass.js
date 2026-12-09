/* Minimal interactive illustrations and Butterworth high-pass responses at 500 Hz.
   Filter values and curves use the same transfer functions. */
(() => {
'use strict';
const FS = 500, NS = 'http://www.w3.org/2000/svg';
const INK = '#1d1a16', DIM = 'rgba(29,26,22,.56)', HAIR = 'rgba(29,26,22,.16)';
const RAW = 'rgba(29,26,22,.36)', AMP = '#875a12', FREQ = '#275ca8', POW = '#28744b';
const MONO = '"IBM Plex Mono",monospace';

const $ = id => document.getElementById(id);
const num = (x, d = 1) => Number(x).toFixed(d);

function gain(f, fc, n, passes = 1) {
  if (f <= 0) return 0;
  const ratio = Math.tan(Math.PI * fc / FS) / Math.tan(Math.PI * f / FS);
  return Math.pow(1 + Math.pow(ratio, 2 * n), -passes / 2);
}

function el(svg, tag, attrs, text) {
  const node = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  if (text !== undefined) node.textContent = text;
  svg.appendChild(node);
  return node;
}

function plot(id, h = 190, L = 12, Rpad = 12, T = 20, Bpad = 22) {
  const svg = $(id);
  const w = Math.max(260, Math.round(svg.getBoundingClientRect().width) || 600);
  svg.replaceChildren();
  svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
  return { svg, w, h, L, R: w - Rpad, T, B: h - Bpad };
}

function line(p, x1, y1, x2, y2, color = HAIR, dash = '', width = 1) {
  return el(p.svg, 'line', { x1, y1, x2, y2, stroke: color, 'stroke-width': width, 'stroke-dasharray': dash });
}

function label(p, x, y, s, anchor = 'middle', color = DIM, size = 11) {
  return el(p.svg, 'text', { x, y, 'text-anchor': anchor, fill: color, 'font-size': size, 'font-family': MONO }, s);
}

function path(p, points, color, width = 1.8, dash = '', opacity = 1) {
  const d = points.map(([x, y], i) => (i ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1)).join(' ');
  const attrs = { d, fill: 'none', stroke: color, 'stroke-width': width, 'stroke-dasharray': dash, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' };
  if (opacity < 1) attrs['stroke-opacity'] = opacity;
  return el(p.svg, 'path', attrs);
}

function bindChoices(attr, initial, onChange) {
  let current = initial;
  const buttons = Array.from(document.querySelectorAll(`[${attr}]`));
  buttons.forEach(btn => {
    btn.addEventListener('click', () => {
      current = btn.getAttribute(attr);
      buttons.forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
      onChange(current);
    });
  });
  return () => current;
}

/* 1. Slow + fast wave */
let showDrift = false;
function drawDrift() {
  const p = plot('drift-waves', 180, 8, 8, 16, 16);
  const cy = 92, scale = 52;
  const slow = t => Math.sin(2 * Math.PI * 0.25 * t);
  const fast = t => 0.35 * Math.sin(2 * Math.PI * 2 * t);
  const pts = f => Array.from({ length: 601 }, (_, i) => {
    const t = i / 600 * 4;
    return [p.L + t / 4 * (p.R - p.L), cy - scale * f(t)];
  });
  line(p, p.L, cy, p.R, cy);
  path(p, pts(t => slow(t) + fast(t)), INK, 1.9, '', showDrift ? 0.24 : 1);
  if (showDrift) {
    path(p, pts(slow), AMP, 2, '6 4');
    path(p, pts(fast), FREQ, 1.6);
    label(p, p.L + 2, 14, 'slow wave', 'start', AMP);
    label(p, p.R - 2, 14, 'fast wave', 'end', FREQ);
  }
}

/* 2. Complex synthetic signal */
let showComplex = false;
function drawComplex() {
  const p = plot('complex-drift-waves', 180, 8, 8, 16, 16);
  const cy = 92, scale = 46;
  const slow = t => 0.8 * Math.sin(2 * Math.PI * 0.14 * t - 0.4) + 0.23 * Math.sin(2 * Math.PI * 0.31 * t + 1.1);
  const tones = [[0.18, 3.7, 0.2], [0.13, 5.3, 1.7], [0.1, 7.1, 0.9], [0.09, 9.8, 2.4], [0.07, 12.7, 0.5], [0.05, 17.3, 2.9]];
  const fast = t => tones.reduce((s, [a, f, ph]) => s + a * Math.sin(2 * Math.PI * f * t + ph), 0);
  const pts = f => Array.from({ length: 1201 }, (_, i) => {
    const t = i / 1200 * 8;
    return [p.L + t / 8 * (p.R - p.L), cy - scale * f(t)];
  });
  line(p, p.L, cy, p.R, cy);
  path(p, pts(t => slow(t) + fast(t)), INK, 1.5, '', showComplex ? 0.45 : 1);
  if (showComplex) {
    path(p, pts(slow), AMP, 2.1, '6 4');
    label(p, p.R - 2, 14, 'slow drift', 'end', AMP);
  }
}

/* 3. Before / after cutoff slider */
function syncSlider(input) {
  const min = +input.min, max = +input.max, val = +input.value;
  input.style.setProperty('--pct', ((val - min) / (max - min) * 100).toFixed(1) + '%');
}

function drawWaves() {
  const slider = $('wave-cutoff');
  syncSlider(slider);
  const fc = +slider.value;
  $('wave-cutoff-value').textContent = num(fc) + ' Hz';
  const p = plot('waves', 252, 8, 8, 16, 22);
  const sx = t => p.L + t / 8 * (p.R - p.L);
  const sy = (y, c) => c - y * 20;
  const gSlow = gain(0.25, fc, 2, 2), gFast = gain(6, fc, 2, 2);

  for (const [cy, labelY, name, filtered] of [[66, 14, 'before', false], [186, 132, 'after', true]]) {
    line(p, p.L, cy, p.R, cy);
    label(p, p.L + 2, labelY, name, 'start', filtered ? FREQ : DIM);
    const pts = [];
    for (let i = 0; i <= 1000; i++) {
      const t = i / 125;
      const y = 1.7 * Math.sin(2 * Math.PI * 0.25 * t) * (filtered ? gSlow : 1) +
                0.55 * Math.sin(2 * Math.PI * 6 * t) * (filtered ? gFast : 1);
      pts.push([sx(t), sy(y, cy)]);
    }
    path(p, pts, filtered ? FREQ : RAW, filtered ? 1.7 : 1.4);
  }
  label(p, p.R - 2, 132, `0.25 Hz: ${num(100 * gSlow, 0)}% · 6 Hz: ${num(100 * gFast, 0)}%`, 'end', DIM);
  label(p, sx(0), p.h - 4, '0 s', 'start', DIM);
  label(p, sx(8), p.h - 4, '8 s', 'end', DIM);
}

/* 4. Frequency response with direct pointer probe */
const respState = { fc: 1, n: 2, passes: 1, probeF: null };
const LOG_LO = Math.log10(0.05), LOG_HI = Math.log10(20);
let respGeom = null;

function drawResponse() {
  const { fc, n, passes, probeF } = respState;
  const p = plot('response', 210, 36, 12, 22, 26);
  const sx = f => p.L + (Math.log10(f) - LOG_LO) / (LOG_HI - LOG_LO) * (p.R - p.L);
  const sy = g => p.B - g * (p.B - p.T);
  respGeom = { p, sx, sy };

  for (const y of [0, 0.5, 1]) {
    line(p, p.L, sy(y), p.R, sy(y));
    label(p, p.L - 8, sy(y) + 4, Math.round(y * 100) + '%', 'end');
  }
  const ticks = p.w < 400 ? [0.1, 1, 10] : [0.1, 0.5, 1, 5, 20];
  ticks.forEach(f => label(p, sx(f), p.B + 17, f === 20 ? '20 Hz' : String(f)));

  if (n !== 1) {
    const refPts = [];
    for (let i = 0; i <= 300; i++) {
      const f = 10 ** (LOG_LO + (LOG_HI - LOG_LO) * i / 300);
      refPts.push([sx(f), sy(gain(f, fc, 1, passes))]);
    }
    path(p, refPts, RAW, 1.2, '4 4');
  }

  const pts = [];
  for (let i = 0; i <= 320; i++) {
    const f = 10 ** (LOG_LO + (LOG_HI - LOG_LO) * i / 320);
    pts.push([sx(f), sy(gain(f, fc, n, passes))]);
  }
  path(p, pts, FREQ, 2.2);

  // Cutoff marker
  const gCut = gain(fc, fc, n, passes);
  line(p, sx(fc), p.T, sx(fc), p.B, AMP, '3 4', 1.2);
  el(p.svg, 'circle', { cx: sx(fc), cy: sy(gCut), r: 3.5, fill: AMP });

  if (probeF !== null) {
    const gProbe = gain(probeF, fc, n, passes);
    const px = sx(probeF), py = sy(gProbe);
    line(p, px, p.T, px, p.B, POW, '2 3', 1.1);
    el(p.svg, 'circle', { cx: px, cy: py, r: 4, fill: POW });
    const fStr = probeF < 1 ? num(probeF, 2) : num(probeF, 1);
    label(p, p.R, 12, `${fStr} Hz · ${num(gProbe * 100, 1)}%`, 'end', POW);
  } else {
    label(p, p.R, 12, `cutoff ${fc} Hz · ${num(gCut * 100, 0)}%`, 'end', AMP);
  }
}

function handleResponsePointer(e) {
  if (!respGeom) return;
  const svg = $('response');
  const rect = svg.getBoundingClientRect();
  if (!rect.width) return;
  const x = (e.clientX - rect.left) / rect.width * respGeom.p.w;
  const u = Math.min(1, Math.max(0, (x - respGeom.p.L) / (respGeom.p.R - respGeom.p.L)));
  respState.probeF = 10 ** (LOG_LO + (LOG_HI - LOG_LO) * u);
  drawResponse();
}

/* 5. Step response (Butterworth cascaded biquads) */
function sections(n, fc) {
  const w = 2 * Math.PI * fc / FS, c = Math.cos(w), s = Math.sin(w);
  if (n === 1) {
    const k = Math.tan(Math.PI * fc / FS);
    return [[1 / (1 + k), -1 / (1 + k), 0, (k - 1) / (k + 1), 0]];
  }
  return Array.from({ length: n / 2 }, (_, j) => {
    const q = 1 / (2 * Math.cos((2 * j + 1) * Math.PI / (2 * n)));
    const a = s / (2 * q), d = 1 + a;
    return [(1 + c) / 2 / d, -(1 + c) / d, (1 + c) / 2 / d, -2 * c / d, (1 - a) / d];
  });
}

function filter(xs, sos) {
  const y = Float64Array.from(xs);
  for (const [b0, b1, b2, a1, a2] of sos) {
    let z1 = 0, z2 = 0;
    for (let i = 0; i < y.length; i++) {
      const x = y[i], v = b0 * x + z1;
      z1 = b1 * x - a1 * v + z2;
      z2 = b2 * x - a2 * v;
      y[i] = v;
    }
  }
  return y;
}

const cache = new Map();
function stepData(n, passes) {
  const key = n + ':' + passes;
  if (cache.has(key)) return cache.get(key);
  const input = Float64Array.from({ length: FS * 30 }, (_, i) => i >= FS * 15 ? 1 : 0);
  const sos = sections(n, 1);
  let result = filter(input, sos);
  if (passes === 2) result = filter(result.reverse(), sos).reverse();
  const points = [];
  for (let i = FS * 12; i <= FS * 18; i += 2) points.push([i / FS - 15, input[i], result[i]]);
  cache.set(key, points);
  return points;
}

const stepState = { n: 2, passes: 2 };
function drawStep() {
  const { n, passes } = stepState;
  const p = plot('step', 210, 32, 12, 18, 24);
  const sx = t => p.L + (t + 3) / 6 * (p.R - p.L);
  const sy = y => p.B - (y + 0.65) / 1.9 * (p.B - p.T);
  const data = stepData(n, passes);

  for (const v of [0, 1]) {
    line(p, p.L, sy(v), p.R, sy(v));
    label(p, p.L - 8, sy(v) + 4, String(v), 'end');
  }
  line(p, sx(0), p.T, sx(0), p.B, AMP, '3 4', 1.1);
  for (const [t, txt] of [[-3, '−3 s'], [0, '0'], [3, '+3 s']]) label(p, sx(t), p.B + 16, txt);

  path(p, data.map(([t, x]) => [sx(t), sy(x)]), RAW, 1.3);
  path(p, data.map(([t, , y]) => [sx(t), sy(y)]), FREQ, 2);

  label(p, p.R - 2, sy(1) - 6, 'input', 'end', RAW);
  label(p, p.R - 2, sy(0) - 6, 'filtered', 'end', FREQ);
}

/* Bind interactions */
bindChoices('data-drift', '0', v => { showDrift = v === '1'; drawDrift(); });
bindChoices('data-complex', '0', v => { showComplex = v === '1'; drawComplex(); });
$('wave-cutoff').addEventListener('input', drawWaves);
bindChoices('data-fc', '1', v => { respState.fc = +v; drawResponse(); });
bindChoices('data-order', '2', v => { respState.n = +v; drawResponse(); });
bindChoices('data-passes', '1', v => { respState.passes = +v; drawResponse(); });
bindChoices('data-step-order', '2', v => { stepState.n = +v; drawStep(); });
bindChoices('data-step-passes', '2', v => { stepState.passes = +v; drawStep(); });

const respSvg = $('response');
respSvg.addEventListener('pointermove', handleResponsePointer);
respSvg.addEventListener('pointerdown', handleResponsePointer);
respSvg.addEventListener('pointerleave', () => { respState.probeF = null; drawResponse(); });

const redrawAll = () => { drawDrift(); drawComplex(); drawWaves(); drawResponse(); drawStep(); };
new ResizeObserver(redrawAll).observe(document.querySelector('.sheet'));
redrawAll();

window.highPassDemo = Object.freeze({ gain, sections, filter, stepData });
})();
