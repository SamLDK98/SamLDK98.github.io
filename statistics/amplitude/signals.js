// Shared signal tools for the amplitude widgets: a seeded random generator (so every visit shows the
// same signals), normal noise, simple statistics, and a trace drawn as a path.
var Sig = (function () {
  function rng(seed) {
    return function () {
      seed |= 0; seed = seed + 0x6D2B79F5 | 0;
      var t = Math.imul(seed ^ seed >>> 15, 1 | seed);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function gauss(r) { return Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r()); }
  // noise with a gentle low-pass, so it looks like a recording rather than static
  function eegNoise(n, sd, r) {
    var x = new Float64Array(n), a = 0.75, y = 0;
    for (var i = 0; i < n; i++) { y = a * y + gauss(r); x[i] = y; }
    var s = std(x);
    for (i = 0; i < n; i++) x[i] = x[i] / s * sd;
    return x;
  }
  function mean(x) { var s = 0; for (var i = 0; i < x.length; i++) s += x[i]; return s / x.length; }
  function std(x) { var m = mean(x), s = 0; for (var i = 0; i < x.length; i++) s += (x[i] - m) * (x[i] - m); return Math.sqrt(s / x.length); }
  function quantile(sorted, p) { var k = (sorted.length - 1) * p, a = Math.floor(k), b = Math.ceil(k); return sorted[a] + (sorted[b] - sorted[a]) * (k - a); }
  function median(x) { return quantile(Float64Array.from(x).sort(), 0.5); }
  function smad(x) { var m = median(x), d = new Float64Array(x.length); for (var i = 0; i < x.length; i++) d[i] = Math.abs(x[i] - m); return 1.4826 * median(d); }
  function maxAbs(x, c) { var M = 0; for (var i = 0; i < x.length; i++) M = Math.max(M, Math.abs(x[i] - c)); return M; }
  function pctAbs(x, c, p) { var d = new Float64Array(x.length); for (var i = 0; i < x.length; i++) d[i] = Math.abs(x[i] - c); d.sort(); return quantile(d, p); }
  // a trace as an SVG path; long signals are drawn as a min-max envelope, one column per pixel
  function path(x, X0, X1, yOf) {
    var n = x.length, w = X1 - X0, d = "";
    if (n <= w * 2) {
      for (var i = 0; i < n; i++) d += (i ? "L" : "M") + (X0 + w * i / (n - 1)).toFixed(1) + " " + yOf(x[i]).toFixed(1);
      return d;
    }
    for (var c = 0; c < w; c++) {
      var a = Math.floor(n * c / w), b = Math.floor(n * (c + 1) / w), lo = Infinity, hi = -Infinity;
      for (var j = a; j < b; j++) { if (x[j] < lo) lo = x[j]; if (x[j] > hi) hi = x[j]; }
      d += (c ? "L" : "M") + (X0 + c).toFixed(1) + " " + yOf(lo).toFixed(1) + "L" + (X0 + c).toFixed(1) + " " + yOf(hi).toFixed(1);
    }
    return d;
  }
  return { rng: rng, gauss: gauss, eegNoise: eegNoise, mean: mean, std: std, median: median, smad: smad, maxAbs: maxAbs, pctAbs: pctAbs, quantile: quantile, path: path };
})();
