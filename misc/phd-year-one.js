(() => {
  "use strict";

  const SVG_NS = "http://www.w3.org/2000/svg";
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const motion = { duration: 180, easing: "ease" };

  function svgElement(tag, attributes = {}, content) {
    const element = document.createElementNS(SVG_NS, tag);

    for (const [key, value] of Object.entries(attributes)) {
      element.setAttribute(key, String(value));
    }

    if (content !== undefined) {
      element.textContent = content;
    }

    return element;
  }

  function fadeIn(element) {
    if (typeof element.getAnimations === "function") {
      element.getAnimations().forEach(animation => animation.cancel());
    }

    if (reducedMotion.matches || typeof element.animate !== "function") {
      return;
    }

    element.animate(
      [{ opacity: 0 }, { opacity: 1 }],
      motion
    );
  }

  function observeWidth(element, callback) {
    let previousWidth = -1;

    function update() {
      const width = element.getBoundingClientRect().width;

      if (width <= 0 || width === previousWidth) return;

      previousWidth = width;
      callback(width);
    }

    update();

    if ("ResizeObserver" in window) {
      const observer = new ResizeObserver(update);
      observer.observe(element);
    } else {
      window.addEventListener("resize", update, { passive: true });
    }
  }

  /* Quiet radio groups with roving keyboard focus. */

  function setupChoices(group, onSelect) {
    const radios = Array.from(group.querySelectorAll('[role="radio"]'));
    let selected = radios.findIndex(radio => radio.getAttribute("aria-checked") === "true");

    if (selected < 0) selected = 0;

    function select(index, moveFocus = false, initial = false) {
      const changed = index !== selected;
      selected = index;

      radios.forEach((radio, i) => {
        const checked = i === selected;

        radio.setAttribute("aria-checked", String(checked));
        radio.tabIndex = checked ? 0 : -1;
      });

      if (moveFocus) {
        radios[selected].focus({ preventScroll: true });
      }

      if (changed || initial) {
        onSelect(selected, initial);
      }
    }

    radios.forEach((radio, index) => {
      radio.addEventListener("click", () => {
        select(index, true);
      });

      radio.addEventListener("keydown", event => {
        if (event.altKey || event.ctrlKey || event.metaKey) return;

        let next;

        switch (event.key) {
          case "ArrowRight":
          case "ArrowDown":
            next = (index + 1) % radios.length;
            break;

          case "ArrowLeft":
          case "ArrowUp":
            next = (index - 1 + radios.length) % radios.length;
            break;

          case "Home":
            next = 0;
            break;

          case "End":
            next = radios.length - 1;
            break;

          case " ":
          case "Enter":
            next = index;
            break;

          default:
            return;
        }

        event.preventDefault();
        event.stopPropagation();
        select(next, true);
      });
    });

    select(selected, false, true);
  }

  /* Widget 1: study design evolution */

  const sharedBaseline = "Pre-dose and post-dose EEG in every session";

  const finalArms = "Zolpidem 5 mg, botanical drink, double placebo";

  const finalRecordings =
    "Rest, auditory prepulse inhibition, 40 Hz ASSR, local-global oddball";

  const phases = [
    {
      date: "October 2025",
      arms: "Ethanol, botanical drink, placebo",
      recordings: "Eyes-closed rest (alpha, aperiodic slope), 40 Hz ASSR",
      baseline: sharedBaseline,
      question: "Which EEG features track the drink, with ethanol as the positive control?"
    },
    {
      date: "March 2026",
      arms: "Botanical drink, zolpidem 10 mg, baclofen, placebo",
      recordings: "Rest, 40 Hz ASSR, roving mismatch, flanker, reversal learning (about 3 hours)",
      baseline: sharedBaseline,
      question: "Does perturbing inhibition change precision-weighted prediction error across the cortical hierarchy?"
    },
    {
      date: "April 2026",
      arms: "Zolpidem 10 mg, botanical drink, double placebo",
      recordings: "Rest, 40 Hz ASSR, local-global oddball",
      baseline: "Pre-dose EEG retained, post-dose wait cut to about 60 minutes",
      question: "What can scalp EEG establish: a multivariate profile, or a coupling between state and response?"
    },
    {
      date: "July to October 2026",
      arms: finalArms,
      recordings: finalRecordings,
      baseline: "Pre-dose EEG dropped, cap fitted after dosing",
      question: "Is the effect a circuit-level operation or a population-level change, and can the two be told apart?"
    },
    {
      date: "November to December 2026",
      arms: finalArms,
      recordings: finalRecordings,
      baseline: "Placebo session is the EEG baseline",
      question: "How far do EEG, task constraints and generative models support mechanistic claims about inhibitory modulation?"
    }
  ];

  function setupEvolution() {
    const slider = document.getElementById("phase-slider");
    const date = document.getElementById("phase-date");
    const rows = Array.from(document.querySelectorAll("#phase-details dd[data-field]"));

    const rowStates = new Map();

    rows.forEach(row => {
      const current = document.createElement("span");
      current.className = "phase-current";
      current.textContent = row.textContent;

      row.replaceChildren(current);

      rowStates.set(row, {
        current,
        previous: null,
        animations: []
      });
    });

    function settleRow(state) {
      state.animations.forEach(animation => animation.cancel());
      state.animations = [];

      if (state.previous) {
        state.previous.remove();
        state.previous = null;
      }

      state.current.style.opacity = "1";
    }

    function updateRow(row, value, immediate) {
      const state = rowStates.get(row);
      const oldValue = state.current.textContent;

      settleRow(state);

      // An unchanged value stays fully visible across adjacent phases.
      if (oldValue === value) return;

      state.current.textContent = value;

      if (
        immediate ||
        reducedMotion.matches ||
        typeof state.current.animate !== "function"
      ) {
        return;
      }

      const previous = document.createElement("span");

      previous.className = "phase-previous";
      previous.setAttribute("aria-hidden", "true");
      previous.textContent = oldValue;

      row.append(previous);
      state.previous = previous;

      const outgoing = previous.animate(
        [{ opacity: 1 }, { opacity: 0 }],
        { ...motion, fill: "forwards" }
      );

      const incoming = state.current.animate(
        [{ opacity: 0 }, { opacity: 1 }],
        motion
      );

      state.animations = [outgoing, incoming];

      outgoing.onfinish = () => {
        if (state.previous !== previous) return;

        previous.remove();
        state.previous = null;
        state.animations = [];
      };
    }

    function renderPhase(index, immediate = false) {
      const phase = phases[index];

      date.textContent = phase.date;
      slider.setAttribute("aria-valuetext", phase.date);

      rows.forEach(row => {
        updateRow(row, phase[row.dataset.field], immediate);
      });
    }

    function resetPhase() {
      slider.value = "0";
      renderPhase(0, true);
    }

    slider.addEventListener("input", () => {
      renderPhase(slider.valueAsNumber);
    });

    window.addEventListener("pageshow", resetPhase);

    reducedMotion.addEventListener("change", event => {
      if (event.matches) {
        rowStates.forEach(settleRow);
      }
    });

    resetPhase();
  }

  /* Widget 2: circuit mechanisms and a shared spectrum */

  const mechanisms = [
    {
      lines: [
        "Inhibitory synaptic gain onto E increased"
      ]
    },
    {
      lines: [
        "Excitatory drive to E reduced,",
        "inhibition unchanged"
      ]
    },
    {
      lines: [
        "Inhibition of the inhibitory population,",
        "releasing E"
      ]
    },
    {
      lines: [
        "Inhibitory decay time constant lengthened,",
        "amplitude unchanged"
      ]
    }
  ];

  const spectrumVertices = {
    placebo: [
      [1, 3.6], [2, 2.9], [4, 1.9], [6, 1.6],
      [8, 2.4], [10, 3.4], [11, 3.1], [13, 1.4],
      [16, 0.1], [20, -0.9], [25, -1.9], [30, -2.7],
      [36, -3.4], [40, -3.1], [45, -4.1]
    ],
    observed: [
      [1, 3.5], [2, 2.8], [4, 1.8], [6, 1.3],
      [8, 1.1], [10, 1.3], [11, 1.2], [13, 0.7],
      [16, 0.6], [20, 0.4], [25, -0.4], [30, -1.4],
      [36, -2.4], [40, -2.2], [45, -3.4]
    ]
  };

  const spectrumBounds = {
    left: 38,
    right: 342,
    top: 48,
    bottom: 248,
    minHz: 1,
    maxHz: 45,
    minDb: -6,
    maxDb: 4
  };

  function frequencyX(hz) {
    const { left, right, minHz, maxHz } = spectrumBounds;
    const fraction = Math.log(hz / minHz) / Math.log(maxHz / minHz);

    return left + fraction * (right - left);
  }

  function powerY(db) {
    const { top, bottom, minDb, maxDb } = spectrumBounds;

    return top + (maxDb - db) / (maxDb - minDb) * (bottom - top);
  }

  function coordinate(value) {
    return Number(value.toFixed(3));
  }

  /*
   * Shape-preserving piecewise cubic Hermite interpolation.
   * Slopes are calculated in logarithmic frequency coordinates.
   */

  function monotonePath(points) {
    const count = points.length;

    if (count < 2) return "";

    const widths = [];
    const slopes = [];
    const tangents = new Array(count).fill(0);

    for (let i = 0; i < count - 1; i++) {
      const width = points[i + 1][0] - points[i][0];

      widths.push(width);
      slopes.push((points[i + 1][1] - points[i][1]) / width);
    }

    function endpointSlope(h0, h1, d0, d1) {
      const slope = ((2 * h0 + h1) * d0 - h0 * d1) / (h0 + h1);

      if (Math.sign(slope) !== Math.sign(d0)) {
        return 0;
      }

      if (
        Math.sign(d0) !== Math.sign(d1) &&
        Math.abs(slope) > Math.abs(3 * d0)
      ) {
        return 3 * d0;
      }

      return slope;
    }

    if (count === 2) {
      tangents[0] = slopes[0];
      tangents[1] = slopes[0];
    } else {
      tangents[0] = endpointSlope(
        widths[0],
        widths[1],
        slopes[0],
        slopes[1]
      );

      for (let i = 1; i < count - 1; i++) {
        const before = slopes[i - 1];
        const after = slopes[i];

        if (before * after <= 0) {
          tangents[i] = 0;
          continue;
        }

        const w1 = 2 * widths[i] + widths[i - 1];
        const w2 = widths[i] + 2 * widths[i - 1];

        tangents[i] = (w1 + w2) / (w1 / before + w2 / after);
      }

      const last = count - 2;

      tangents[count - 1] = endpointSlope(
        widths[last],
        widths[last - 1],
        slopes[last],
        slopes[last - 1]
      );
    }

    let path = `M ${coordinate(points[0][0])} ${coordinate(points[0][1])}`;

    for (let i = 0; i < count - 1; i++) {
      const [x0, y0] = points[i];
      const [x1, y1] = points[i + 1];
      const third = widths[i] / 3;

      const c1x = x0 + third;
      const c1y = y0 + tangents[i] * third;
      const c2x = x1 - third;
      const c2y = y1 - tangents[i + 1] * third;

      path += [
        " C",
        coordinate(c1x),
        coordinate(c1y),
        coordinate(c2x),
        coordinate(c2y),
        coordinate(x1),
        coordinate(y1)
      ].join(" ");
    }

    return path;
  }

  function spectrumPath(vertices) {
    return monotonePath(
      vertices.map(([hz, db]) => [frequencyX(hz), powerY(db)])
    );
  }

  // Both paths are constructed once and shared by every mechanism.
  const spectrumPaths = Object.freeze({
    placebo: spectrumPath(spectrumVertices.placebo),
    observed: spectrumPath(spectrumVertices.observed)
  });

  function drawSpectrum() {
    const axes = document.getElementById("spectrum-axes");
    const { left, right, top, bottom } = spectrumBounds;

    const fragment = document.createDocumentFragment();

    fragment.append(
      svgElement("path", {
        class: "spectrum-axis",
        d: `M ${left} ${top} V ${bottom} H ${right}`
      })
    );

    [1, 4, 8, 13, 20, 30, 40].forEach(hz => {
      const x = coordinate(frequencyX(hz));

      fragment.append(
        svgElement("path", {
          class: "spectrum-tick",
          d: `M ${x} ${bottom} v 5`
        }),
        svgElement("text", {
          class: "spectrum-tick-label",
          x,
          y: bottom + 20,
          "text-anchor": "middle"
        }, String(hz))
      );
    });

    [-6, -3, 0, 3].forEach(db => {
      const y = coordinate(powerY(db));
      const label = db > 0 ? `+${db}` : String(db).replace("-", "−");

      fragment.append(
        svgElement("path", {
          class: "spectrum-tick",
          d: `M ${left - 5} ${y} H ${left}`
        }),
        svgElement("text", {
          class: "spectrum-tick-label",
          x: left - 10,
          y: y + 3.5,
          "text-anchor": "end"
        }, label)
      );
    });

    axes.replaceChildren(fragment);

    document.getElementById("placebo-curve")
      .setAttribute("d", spectrumPaths.placebo);

    document.getElementById("observed-curve")
      .setAttribute("d", spectrumPaths.observed);

    const alphaX = coordinate(frequencyX(10));
    const alphaY = coordinate(powerY(1.3));
    const betaX = coordinate(frequencyX(20));
    const betaY = coordinate(powerY(0.4));

    document.getElementById("alpha-leader").setAttribute(
      "d",
      `M ${alphaX} ${alphaY + 4} V 173 H 205`
    );

    document.getElementById("beta-leader").setAttribute(
      "d",
      `M ${betaX} ${betaY - 4} V 44 H 292`
    );
  }

  function setupInverse() {
    const plot = document.getElementById("inverse-plot");
    const figure = plot.closest("figure");
    const spectrum = document.getElementById("spectrum");
    const circuit = document.getElementById("circuit");
    const parameter = document.getElementById("circuit-parameter");
    const description = document.getElementById("inverse-description");
    const status = document.getElementById("mechanism-status");
    const choices = document.getElementById("mechanism-choices");

    const highlights = Array.from(
      circuit.querySelectorAll("[data-mechanism]")
    );

    const spectrumDescription =
      "Observed alpha power falls by 2.1 dB at 10 Hz and beta power rises by 1.3 dB at 20 Hz relative to placebo.";

    drawSpectrum();

    function renderMechanism(index, initial) {
      const mechanism = mechanisms[index];

      highlights.forEach(group => {
        const active = Number(group.dataset.mechanism) === index;

        group.classList.toggle("is-active", active);
        group.setAttribute("aria-hidden", String(!active));
      });

      const fragment = document.createDocumentFragment();
      const startY = mechanism.lines.length === 1 ? 248 : 239;

      mechanism.lines.forEach((line, i) => {
        fragment.append(
          svgElement("tspan", {
            x: 180,
            y: startY + i * 18
          }, line)
        );
      });

      parameter.replaceChildren(fragment);

      const message = mechanism.lines.join(" ");

      description.textContent = `${message}. ${spectrumDescription}`;

      if (!initial) {
        status.textContent = message;
        fadeIn(parameter);
      }
    }

    let stacked = null;

    function arrangePlot(width) {
      const next = width < 640;

      if (next === stacked) return;

      stacked = next;
      plot.classList.toggle("is-stacked", stacked);

      if (stacked) {
        plot.setAttribute("viewBox", "0 0 360 574");
        circuit.setAttribute("transform", "translate(0 0)");
        spectrum.setAttribute("transform", "translate(0 284)");
      } else {
        plot.setAttribute("viewBox", "0 0 720 300");
        circuit.setAttribute("transform", "translate(0 0)");
        spectrum.setAttribute("transform", "translate(360 0)");
      }
    }

    observeWidth(figure, arrangePlot);
    setupChoices(choices, renderMechanism);
  }

  /* Widget 3: cumulative measurement constraints */

  const layers = [
    {
      name: "Rest",
      explanation:
        "Alpha power registers that something changed centrally. Every circuit explanation remains available."
    },
    {
      name: "Prepulse inhibition",
      explanation:
        "Expressing suppression as a proportion of the test-alone response separates stimulus-history regulation from overall responsiveness. Adaptation, synaptic depression and refractoriness produce the same suppression without GABA."
    },
    {
      name: "40 Hz ASSR",
      explanation:
        "A 25 ms cycle forces the network to respond, terminate and recover, so timing parameters are constrained separately from amplitude. Which population carries the timing is not fixed."
    },
    {
      name: "Local-global oddball",
      explanation:
        "Short-timescale mismatch and seconds-long context violation separate, which excitatory-drive and adaptation accounts predict differently. Neither is excluded by the separation alone."
    },
    {
      name: "Neural-mass model",
      explanation:
        "Candidate parameter families are compared against the whole response pattern rather than one measure. The result holds only for the model space tested, and only where parameters are separately recoverable."
    }
  ];

  // A one denotes a narrowed cell. A zero denotes an open cell.
  const candidates = [
    {
      name: "Inhibitory gain",
      compact: ["Inhibitory", "gain"],
      cells: [0, 1, 1, 0, 1]
    },
    {
      name: "Inhibitory time constant",
      compact: ["Inhibitory", "time constant"],
      cells: [0, 0, 1, 0, 1]
    },
    {
      name: "Excitatory drive",
      compact: ["Excitatory", "drive"],
      cells: [0, 0, 0, 1, 1]
    },
    {
      name: "Disinhibition",
      compact: ["Disinhibition"],
      cells: [0, 0, 0, 0, 1]
    },
    {
      name: "Adaptation or depression",
      compact: ["Adaptation or", "depression"],
      cells: [0, 0, 0, 1, 0]
    },
    {
      name: "Global responsiveness",
      compact: ["Global", "responsiveness"],
      cells: [0, 1, 0, 0, 0]
    }
  ];

  function setupConstraints() {
    const matrix = document.getElementById("constraint-matrix");
    const headers = document.getElementById("matrix-headers");
    const rows = document.getElementById("matrix-rows");
    const description = document.getElementById("matrix-description");
    const choices = document.getElementById("layer-choices");
    const explanation = document.getElementById("layer-explanation");
    const count = document.getElementById("open-count");

    let selectedIdx = 0;
    let compact = null;
    let headerNodes = [];
    let cellNodes = [];

    function buildMatrix(useCompactLayout) {
      compact = useCompactLayout;

      const layout = compact
        ? {
            width: 320,
            height: 402,
            labelX: 122,
            firstX: 143,
            columnGap: 32,
            headerY: 142,
            firstY: 176,
            rowGap: 40,
            angle: -74
          }
        : {
            width: 420,
            height: 324,
            labelX: 198,
            firstX: 220,
            columnGap: 36,
            headerY: 140,
            firstY: 165,
            rowGap: 27,
            angle: -72
          };

      matrix.setAttribute(
        "viewBox",
        `0 0 ${layout.width} ${layout.height}`
      );

      const headerFragment = document.createDocumentFragment();
      const rowFragment = document.createDocumentFragment();

      headerNodes = [];
      cellNodes = [];

      function columnX(index) {
        return layout.firstX + index * layout.columnGap;
      }

      layers.forEach((layer, col) => {
        const x = columnX(col);

        const heading = svgElement("text", {
          class: "matrix-heading",
          transform: `translate(${x - 2} ${layout.headerY}) rotate(${layout.angle})`,
          "text-anchor": "start"
        }, layer.name);

        headerNodes.push(heading);
        headerFragment.append(heading);
      });

      candidates.forEach((candidate, row) => {
        const y = layout.firstY + row * layout.rowGap;
        const group = svgElement("g");
        const label = svgElement("text", {
          class: "matrix-row-label",
          "text-anchor": "end"
        });

        const lines = compact ? candidate.compact : [candidate.name];
        const firstBaseline = y + 4.5 - (lines.length - 1) * 7.5;

        lines.forEach((line, i) => {
          label.append(
            svgElement("tspan", {
              x: layout.labelX,
              y: firstBaseline + i * 15
            }, line)
          );
        });

        group.append(label);

        const candidateCells = [];

        candidate.cells.forEach((value, col) => {
          const square = svgElement("rect", {
            class: "matrix-cell",
            x: columnX(col) - 4.5,
            y: y - 4.5,
            width: 9,
            height: 9,
            rx: 1.5,
            "aria-hidden": "true"
          });

          candidateCells.push(square);
          group.append(square);
        });

        cellNodes.push(candidateCells);
        rowFragment.append(group);
      });

      headers.replaceChildren(headerFragment);
      rows.replaceChildren(rowFragment);

      renderMatrix();
    }

    function renderMatrix() {
      headerNodes.forEach((heading, col) => {
        heading.classList.toggle("is-present", col <= selectedIdx);
      });

      const openRows = [];
      const rowDescriptions = [];

      candidates.forEach((candidate, row) => {
        const narrowedBy = [];

        candidate.cells.forEach((value, col) => {
          const square = cellNodes[row][col];
          const present = col <= selectedIdx;
          const narrowed = present && value === 1;

          square.classList.toggle("is-open", present && !narrowed);
          square.classList.toggle("is-narrowed", narrowed);

          if (narrowed) {
            narrowedBy.push(layers[col].name);
          }
        });

        // Count a row only if no active column has narrowed it.
        // The supplied cell table yields 6, 4, 3, 1, 0 cumulatively.
        const stillOpen = !candidate.cells
          .slice(0, selectedIdx + 1)
          .some(value => value === 1);

        if (stillOpen) {
          openRows.push(candidate.name);
          rowDescriptions.push(`${candidate.name} remains open.`);
        } else {
          rowDescriptions.push(
            `${candidate.name} is narrowed by ${narrowedBy.join(", ")}.`
          );
        }
      });

      count.textContent = `${openRows.length} open`;

      description.textContent = [
        `Measurements through ${layers[selectedIdx].name}.`,
        ...rowDescriptions,
        `${openRows.length} open.`
      ].join(" ");
    }

    function renderLayer(index, initial) {
      const previousCount = count.textContent;

      selectedIdx = index;
      explanation.textContent = layers[index].explanation;

      renderMatrix();

      if (!initial) {
        fadeIn(explanation);

        if (previousCount !== count.textContent) {
          fadeIn(count);
        }
      }
    }

    const initialWidth = matrix.getBoundingClientRect().width;
    buildMatrix(initialWidth > 0 && initialWidth < 370);

    observeWidth(matrix, width => {
      const nextCompact = width < 370;

      if (nextCompact !== compact) {
        buildMatrix(nextCompact);
      }
    });

    setupChoices(choices, renderLayer);
  }

  function initialise() {
    setupEvolution();
    setupInverse();
    setupConstraints();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initialise, { once: true });
  } else {
    initialise();
  }
})();
