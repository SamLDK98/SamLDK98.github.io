// Tell the host page how tall this widget is, so its iframe never scrolls.
(function () {
  function post() {
    var el = document.querySelector(".widget");
    if (!el || window.parent === window) return;
    var h = Math.ceil(el.getBoundingClientRect().height);
    if (h > 40) window.parent.postMessage({ type: "expo-widget-height", height: h }, "*");
  }
  window.postWidgetHeight = post;
  window.addEventListener("load", function () { post(); setTimeout(post, 300); });
  var t;
  window.addEventListener("resize", function () { clearTimeout(t); t = setTimeout(post, 120); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(post);
})();

// Sliders: fill the track up to the thumb, and pulse the thumb until the reader first uses it.
(function () {
  function fill(r) {
    var min = +r.min || 0, max = r.max === "" ? 100 : +r.max, v = +r.value;
    r.style.setProperty("--pct", ((v - min) / (max - min) * 100) + "%");
  }
  function init() {
    document.querySelectorAll('input[type="range"]').forEach(function (r) {
      fill(r);
      r.classList.add("fresh");
      var stop = function () { r.classList.remove("fresh"); };
      r.addEventListener("pointerdown", stop); r.addEventListener("keydown", stop);
      r.addEventListener("input", function () { stop(); fill(r); });
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();

// Native range controls complement pointer dragging without rebuilding focused inputs.
window.createPointControls = function (options) {
  var panel = document.createElement("details");
  panel.className = "point-controls";
  var summary = document.createElement("summary");
  summary.textContent = "Adjust values";
  panel.appendChild(summary);
  var hint = document.createElement("p");
  hint.className = "control-help";
  hint.textContent = "Use the sliders, or focus one and press the arrow keys.";
  panel.appendChild(hint);
  var controls = options.getValues().map(function (_, i) {
    var label = document.createElement("label"), caption = document.createElement("span");
    var value = document.createElement("output"), input = document.createElement("input");
    var id = "point-value-" + i;
    label.htmlFor = id;
    caption.textContent = options.labels ? options.labels[i] : "Point " + (i + 1);
    value.htmlFor = id;
    input.id = id; input.type = "range";
    input.min = options.min; input.max = options.max; input.step = options.step;
    input.addEventListener("input", function () { options.setValue(i, +input.value); });
    label.append(caption, value, input); panel.appendChild(label);
    return { input: input, output: value };
  });
  var widget = document.querySelector(".widget");
  widget.appendChild(panel);
  panel.addEventListener("toggle", function () { if (window.postWidgetHeight) window.postWidgetHeight(); });
  function sync() {
    options.getValues().forEach(function (v, i) {
      var c = controls[i]; c.input.value = v;
      c.output.value = String(v); c.input.setAttribute("aria-valuetext", String(v));
      c.input.style.setProperty("--pct", ((v - options.min) / (options.max - options.min) * 100) + "%");
    });
  }
  sync(); return sync;
};

// Expanded controls and changing SVG dimensions must also update embedded frame height.
if (window.ResizeObserver) {
  var widgetSizeObserver = new ResizeObserver(function () { if (window.postWidgetHeight) window.postWidgetHeight(); });
  var observedWidget = document.querySelector(".widget");
  if (observedWidget) widgetSizeObserver.observe(observedWidget);
}
