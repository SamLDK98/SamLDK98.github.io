/* Minimal interactive illustrations and Butterworth high-pass responses at 500 Hz.
   Filter values and curves use the same transfer functions. */
(() => {
'use strict';
const FS = 500, NS = 'http://www.w3.org/2000/svg';
const INK = '#1d1a16', DIM = 'rgba(29,26,22,.56)', HAIR = 'rgba(29,26,22,.16)';
const RAW = 'rgba(29,26,22,.36)', AMP = '#875a12', FREQ = '#275ca8', POW = '#28744b', NEG = '#a63d40';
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

/* 0a. Continuous displacements forming one sinusoidal cycle */
let showDispWave = false;
function drawWaveDisplacements() {
  const svgEl = $('wave-displacements');
  if (!svgEl) return;
  const p = plot('wave-displacements', 164, 16, 16, 14, 14);
  const cy = 82, amp = 62;
  const sx = t => p.L + t * (p.R - p.L);
  line(p, p.L, cy, p.R, cy);

  const count = 28;
  const stemOpacity = showDispWave ? 0.28 : 1;
  for (let i = 1; i < count; i++) {
    const t = i / count;
    const v = Math.sin(2 * Math.PI * t);
    if (Math.abs(v) < 1e-6) continue;
    const x = sx(t), y = cy - amp * v;
    const col = v >= 0 ? POW : NEG;
    el(p.svg, 'line', { x1: x, y1: cy, x2: x, y2: y, stroke: col, 'stroke-width': 1.6, 'stroke-opacity': stemOpacity, 'stroke-linecap': 'round' });
    el(p.svg, 'circle', { cx: x, cy: y, r: 2.8, fill: col, 'fill-opacity': showDispWave ? 0.45 : 1 });
  }

  if (showDispWave) {
    const half = (t0, t1, col) => {
      const pts = Array.from({ length: 121 }, (_, i) => {
        const t = t0 + (t1 - t0) * i / 120;
        return [sx(t), cy - amp * Math.sin(2 * Math.PI * t)];
      });
      path(p, pts, col, 2.2);
    };
    half(0, 0.5, POW);
    half(0.5, 1, NEG);
  }
}

/* 0b. Basic point-by-point addition of two in-phase waves */
function drawBasicAdd() {
  const slider = $('basic-add-progress');
  if (!slider) return;
  syncSlider(slider);
  const progress = +slider.value / 100;
  $('basic-add-value').textContent = Math.round(progress * 100) + '%';

  const p = plot('basic-add-waves', 196, 16, 16, 16, 16);
  const cy = 98, sc = 25;
  const sx = t => p.L + t * (p.R - p.L);
  line(p, p.L, cy, p.R, cy);

  const count = 24;
  const wave1 = t => 2 * Math.sin(2 * Math.PI * t);
  const wave2 = t => 1 * Math.sin(2 * Math.PI * t);

  // Subtle dashed reference for wave 1 and wave 2
  const refPts = fn => Array.from({ length: 161 }, (_, i) => {
    const t = i / 160;
    return [sx(t), cy - sc * fn(t)];
  });
  path(p, refPts(wave1), RAW, 1.1, '3 4', 0.65);

  for (let i = 1; i < count; i++) {
    const t = i / count;
    const a = wave1(t), b = wave2(t);
    if (Math.abs(a) < 1e-6) continue;
    const x = sx(t);
    const col1 = a >= 0 ? POW : NEG;
    const col2 = b >= 0 ? '#5fa87d' : '#d47477';
    const y1 = cy - sc * a;
    const y2Start = cy - sc * (a * progress);
    const y2End = cy - sc * (a * progress + b);

    // First wave stem
    el(p.svg, 'line', { x1: x, y1: cy, x2: x, y2: y1, stroke: col1, 'stroke-width': 2.2, 'stroke-linecap': 'round', 'stroke-opacity': 0.85 });
    // Second wave stem (offset slightly right when overlapping at 0%, aligns smoothly as it stacks)
    const dx = 3 * (1 - progress);
    el(p.svg, 'line', { x1: x + dx, y1: y2Start, x2: x + dx, y2: y2End, stroke: col2, 'stroke-width': 1.8, 'stroke-linecap': 'round' });
    el(p.svg, 'circle', { cx: x + dx, cy: y2End, r: 2.7, fill: progress > 0.95 ? INK : col2 });
  }

  // Sum curve fades in as the second wave finishes stacking
  if (progress > 0.7) {
    const alpha = (progress - 0.7) / 0.3;
    path(p, refPts(t => wave1(t) + wave2(t)), INK, 1.9, '', 0.85 * alpha);
  }
  label(p, p.L + 2, 14, 'wave 1 + wave 2', 'start', DIM);
  if (progress > 0.95) label(p, p.R - 2, 14, 'sum', 'end', INK);
}

/* 0c. Three examples comparing slow, fast, and summed moving centre line */
const centreExamples = [
  { fSlow: 0.25, aSlow: 1.0, fFast: 3.0, aFast: 0.32, dur: 4 },
  { fSlow: 0.5,  aSlow: 0.9, fFast: 5.0, aFast: 0.30, dur: 4 },
  { fSlow: 0.2,  aSlow: 0.65, fFast: 4.0, aFast: 0.38, dur: 5 }
];
const centreState = { idx: 0, probeT: null };
let centreGeom = null;

function drawCentreCompare() {
  const svgEl = $('centre-compare');
  if (!svgEl) return;
  const ex = centreExamples[centreState.idx];
  const p = plot('centre-compare', 292, 10, 10, 14, 14);
  const sx = t => p.L + (t / ex.dur) * (p.R - p.L);
  centreGeom = { p, dur: ex.dur };

  const slow = t => ex.aSlow * Math.sin(2 * Math.PI * ex.fSlow * t);
  const fast = t => ex.aFast * Math.sin(2 * Math.PI * ex.fFast * t);
  const pts = (fn, cy, sc, steps = 400) => Array.from({ length: steps + 1 }, (_, i) => {
    const t = i / steps * ex.dur;
    return [sx(t), cy - sc * fn(t)];
  });

  const rows = [
    { cy: 52,  sc: 24, labelY: 16, name: `slow (${ex.fSlow} Hz)`, col: AMP, fn: slow, right: 'centre: 0' },
    { cy: 136, sc: 24, labelY: 100, name: `fast (${ex.fFast} Hz)`, col: FREQ, fn: fast, right: 'centre: 0' },
    { cy: 236, sc: 28, labelY: 184, name: 'sum', col: INK, fn: t => slow(t) + fast(t), right: 'moving centre: slow wave' }
  ];

  rows.forEach((r, idx) => {
    line(p, p.L, r.cy, p.R, r.cy);
    label(p, p.L + 2, r.labelY, r.name, 'start', r.col);
    if (idx === 2) {
      path(p, pts(slow, r.cy, r.sc, 240), AMP, 1.6, '5 4', 0.85);
    }
    path(p, pts(r.fn, r.cy, r.sc, idx === 0 ? 240 : 480), r.col, idx === 2 ? 1.8 : 1.7);
    if (centreState.probeT === null || idx < 2) {
      label(p, p.R - 2, r.labelY, r.right, 'end', idx === 2 ? AMP : DIM);
    }
  });

  if (centreState.probeT !== null) {
    const t = centreState.probeT;
    const px = sx(t);
    const sVal = slow(t);
    const sign = sVal >= 0 ? '+' : '−';
    line(p, px, 22, px, p.h - 10, AMP, '2 3', 1);
    el(p.svg, 'circle', { cx: px, cy: rows[0].cy - rows[0].sc * sVal, r: 3.5, fill: AMP });
    el(p.svg, 'circle', { cx: px, cy: rows[2].cy - rows[2].sc * sVal, r: 3.5, fill: AMP });
    label(p, p.R - 2, rows[2].labelY, `local centre: ${sign}${Math.abs(sVal).toFixed(2)}`, 'end', AMP);
  }
}

function handleCentrePointer(e) {
  if (!centreGeom) return;
  const rect = $('centre-compare').getBoundingClientRect();
  if (!rect.width) return;
  const x = (e.clientX - rect.left) / rect.width * centreGeom.p.w;
  const u = Math.min(1, Math.max(0, (x - centreGeom.p.L) / (centreGeom.p.R - centreGeom.p.L)));
  centreState.probeT = u * centreGeom.dur;
  drawCentreCompare();
}

/* 0d. Ripple construction: slow + fast displacement addition */
function drawRipple() {
  const slider = $('ripple-progress');
  if (!slider) return;
  syncSlider(slider);
  const progress = +slider.value / 1000;
  $('ripple-progress-value').textContent = Math.round(progress * 100) + '%';

  const p = plot('ripple-waves', 324, 8, 8, 12, 12);
  const sx = t => p.L + t * (p.R - p.L);
  const clamp = v => Math.max(0, Math.min(1, v));
  const slow = t => 3 * Math.sin(Math.PI * t);
  const fast = t => 0.8 * Math.sin(8 * Math.PI * t);
  const sc = 17, ySlow = 78, yFast = 158, ySum = 296;

  // Gradient matching the 4 cycles (8 half-cycles) of the fast wave
  const defs = el(p.svg, 'defs', {});
  const grad = el(defs, 'linearGradient', { id: 'hp-ripple-grad', gradientUnits: 'userSpaceOnUse', x1: p.L, x2: p.R, y1: 0, y2: 0 });
  for (let i = 0; i < 8; i++) {
    const col = i % 2 === 0 ? POW : NEG;
    el(grad, 'stop', { offset: (i * 12.5) + '%', 'stop-color': col });
    el(grad, 'stop', { offset: ((i + 1) * 12.5) + '%', 'stop-color': col });
  }
  const paint = clamp(2 * progress);
  const morph = clamp(2 * progress - 1);
  const clip = el(defs, 'clipPath', { id: 'hp-ripple-clip' });
  el(clip, 'rect', { x: p.L, y: 0, width: (p.R - p.L) * paint, height: p.h });

  // Top: slow 0.5 Hz
  line(p, p.L, ySlow, p.R, ySlow);
  label(p, p.L + 2, 14, 'slow 0.5 Hz', 'start', AMP);
  const slowPts = Array.from({ length: 241 }, (_, i) => {
    const t = i / 240;
    return [sx(t), ySlow - sc * slow(t)];
  });
  path(p, slowPts, AMP, 1.9);

  // Middle: fast 4 Hz (green above, red below)
  line(p, p.L, yFast, p.R, yFast);
  label(p, p.L + 2, 124, 'fast 4 Hz', 'start', DIM);
  for (let h = 0; h < 8; h++) {
    const t0 = h / 8, t1 = (h + 1) / 8;
    const pts = Array.from({ length: 31 }, (_, i) => {
      const t = t0 + (t1 - t0) * i / 30;
      return [sx(t), yFast - sc * fast(t)];
    });
    path(p, pts, h % 2 === 0 ? POW : NEG, 1.8);
  }

  // Bottom: sum
  line(p, p.L, ySum, p.R, ySum);
  label(p, p.L + 2, 224, 'their sum', 'start', INK);
  const refPts = Array.from({ length: 241 }, (_, i) => {
    const t = i / 240;
    return [sx(t), ySum - sc * slow(t)];
  });
  path(p, refPts, AMP, 1.3, '4 5', 0.55);

  const band = 0.035;
  const front = morph * (1 + 2 * band) - band;
  const val = t => {
    const b = clamp((front - t + band) / (2 * band));
    const w = b * b * (3 - 2 * b);
    return slow(t) + w * fast(t);
  };
  const sumPts = Array.from({ length: 481 }, (_, i) => {
    const t = i / 480;
    return [sx(t), ySum - sc * val(t)];
  });
  path(p, sumPts, AMP, 2);
  const colored = path(p, sumPts, 'url(#hp-ripple-grad)', 2);
  colored.setAttribute('clip-path', 'url(#hp-ripple-clip)');

  if (progress > 0 && progress < 1 && progress !== 0.5) {
    const tFront = progress < 0.5 ? paint : clamp(front);
    const fx = sx(tFront), fy = ySum - sc * val(tFront);
    line(p, fx, 224, fx, ySum + 14, DIM, '2 4', 1);
    el(p.svg, 'circle', { cx: fx, cy: fy, r: 3.5, fill: fast(tFront) >= 0 ? POW : NEG });
  }
}

/* 1. Slow + fast wave */
let driftMode = 'combined';
function drawDrift() {
  const p = plot('drift-waves', 184, 8, 8, 16, 16);
  const cy = 94, scale = 52;
  const sx = t => p.L + t / 4 * (p.R - p.L);
  const slow = t => Math.sin(2 * Math.PI * 0.25 * t);
  const fast = t => 0.35 * Math.sin(2 * Math.PI * 2 * t);
  const pts = (f, t0 = 0, t1 = 4, steps = 600) => Array.from({ length: steps + 1 }, (_, i) => {
    const t = t0 + i / steps * (t1 - t0);
    return [sx(t), cy - scale * f(t)];
  });
  line(p, p.L, cy, p.R, cy);

  if (driftMode === 'cycle') {
    const x0 = sx(0.75), x1 = sx(1.25);
    el(p.svg, 'rect', { x: x0, y: 14, width: x1 - x0, height: p.h - 26, fill: AMP, 'fill-opacity': 0.09, rx: 2 });
    path(p, pts(t => slow(t) + fast(t)), INK, 1.8, '', 0.28);
    path(p, pts(slow), AMP, 1.6, '6 4', 0.45);
    path(p, pts(t => slow(t) + fast(t), 0.75, 1.25, 100), INK, 2.2);
    path(p, pts(slow, 0.75, 1.25, 60), AMP, 2.2, '5 3');
    label(p, x1 + 10, cy - scale * 0.96 + 4, 'slow wave is nearly flat', 'start', AMP);
    label(p, x1 + 10, cy - scale * 0.96 + 18, 'over 1 fast cycle', 'start', DIM);
  } else {
    path(p, pts(t => slow(t) + fast(t)), INK, 1.9, '', driftMode === 'components' ? 0.24 : 1);
    if (driftMode === 'components') {
      path(p, pts(slow), AMP, 2, '6 4');
      path(p, pts(fast), FREQ, 1.6);
      label(p, p.L + 2, 14, 'slow wave', 'start', AMP);
      label(p, p.R - 2, 14, 'fast wave', 'end', FREQ);
    }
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
const dispToggle = $('wave-displacements-toggle');
if (dispToggle) {
  dispToggle.addEventListener('click', () => {
    showDispWave = !showDispWave;
    dispToggle.setAttribute('aria-pressed', String(showDispWave));
    dispToggle.textContent = showDispWave ? 'Hide wave' : 'Show wave';
    drawWaveDisplacements();
  });
}
$('basic-add-progress').addEventListener('input', drawBasicAdd);
bindChoices('data-ce', '0', v => { centreState.idx = +v; centreState.probeT = null; drawCentreCompare(); });
const centreSvg = $('centre-compare');
if (centreSvg) {
  centreSvg.addEventListener('pointermove', handleCentrePointer);
  centreSvg.addEventListener('pointerdown', handleCentrePointer);
  centreSvg.addEventListener('pointerleave', () => { centreState.probeT = null; drawCentreCompare(); });
}
$('ripple-progress').addEventListener('input', drawRipple);
bindChoices('data-drift', 'combined', v => { driftMode = v; drawDrift(); });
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

const redrawAll = () => { drawWaveDisplacements(); drawBasicAdd(); drawCentreCompare(); drawRipple(); drawDrift(); drawComplex(); drawWaves(); drawResponse(); drawStep(); };
new ResizeObserver(redrawAll).observe(document.querySelector('.sheet'));
redrawAll();

window.highPassDemo = Object.freeze({ gain, sections, filter, stepData });
})();
