// Simulation Benchmarks charts, view toggles, and COMPASS2* hover popover.
(function () {
  "use strict";

  const C = {
    base: "#BC4C3B",
    lang: "#D9A441",
    way: "#8EB4E2",
    fixed: "#5584C5",
    ours: "#2A5594",
    oursLight: "#4B7BC2",
    oursSoft: "#EBF2FC",
    vla: "#9BA3AE",
    agent: "#7BA5D9",
    code: "#6C8DB8",
    grid: "#E3E6EA",
    axis: "#8A9099",
    ink: "#1D1D1F",
    text: "#33363B",
    muted: "#5B6270",
  };

  const NOTE_HTML =
    '<span class="sim-pop-title">* Note on COMPASS2</span>' +
    'The next-generation <span class="sc">C<small>OMPASS</small></span> system is still under active development. ' +
    'Here, <b><span class="sc">C<small>OMPASS</small></span>2</b> / <b><span class="sc">C<small>OMPASS</small></span>2-High</b> denote a ' +
    '<b>minimal extension of <span class="sc">C<small>OMPASS</small></span></b> that allows the agent to trigger an ' +
    '<b>on-demand mid-episode field rebuild</b> when premise checks detect dynamic scene changes or occlusion ' +
    '(e.g., moving conveyors or cup swaps in RoboMME-Plus), while keeping the frozen π<sub>0.5</sub> policy in closed-loop control between updates.';

  // ---------- shared hover popover for every * marker (HTML + SVG) ----------
  const pop = document.createElement("div");
  pop.className = "sim-popover";
  pop.setAttribute("role", "tooltip");
  pop.innerHTML = NOTE_HTML;
  document.body.appendChild(pop);

  let hideTimer = null;
  function showPopover(anchorEl) {
    clearTimeout(hideTimer);
    pop.classList.add("show");
    const r = anchorEl.getBoundingClientRect();
    const pw = pop.offsetWidth || 360;
    const ph = pop.offsetHeight || 130;
    let left = r.left + r.width / 2 - pw / 2;
    left = Math.max(12, Math.min(window.innerWidth - pw - 12, left));
    let top = r.top - ph - 10;
    if (top < 12) top = r.bottom + 10;
    pop.style.left = left + "px";
    pop.style.top = top + "px";
  }
  function hidePopover() {
    hideTimer = setTimeout(() => pop.classList.remove("show"), 90);
  }
  function bindStarHover(node) {
    node.addEventListener("mouseenter", () => showPopover(node));
    node.addEventListener("mouseleave", hidePopover);
    node.addEventListener("focus", () => showPopover(node));
    node.addEventListener("blur", hidePopover);
    node.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (pop.classList.contains("show")) hidePopover();
      else showPopover(node);
    });
  }
  document.addEventListener("click", () => pop.classList.remove("show"));
  document.addEventListener("scroll", () => pop.classList.remove("show"), { passive: true });
  document.querySelectorAll(".sim-star").forEach(bindStarHover);

  const NS = "http://www.w3.org/2000/svg";
  const el = (tag, attrs = {}, parent) => {
    const e = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
    if (parent) parent.appendChild(e);
    return e;
  };
  const txt = (parent, x, y, s, attrs = {}) => {
    const t = el("text", { x, y, ...attrs }, parent);
    t.textContent = s;
    return t;
  };

  const nameHTML = (s) =>
    s
      .replace(/COMPASS/g, '<span class="sc">C<small>OMPASS</small></span>')
      .replace(/\*/g, '<span class="sim-star" tabindex="0" aria-label="Note on COMPASS2">*</span>');

  function setLegend(id, items) {
    const L = document.getElementById(id);
    if (!L) return;
    L.innerHTML = items
      .map(
        ([name, color]) =>
          `<span><i style="background:${color}"></i><em class="lgn">${nameHTML(name)}</em></span>`
      )
      .join("");
    L.querySelectorAll(".sim-star").forEach(bindStarHover);
  }

  // ---------- grouped vertical bar chart (matching main.js) ----------
  function groupedBars(container, groups, series, opts) {
    const W = opts.width || 900;
    const H = opts.height || 280;
    const m = { l: 44, r: 10, t: 22, b: 36 };
    const svg = el(
      "svg",
      { viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": opts.label || "" },
      null
    );
    container.innerHTML = "";
    container.appendChild(svg);

    const gAxis = el("g", {}, svg);
    const gBars = el("g", {}, svg);
    const ih = H - m.t - m.b;
    const iw = W - m.l - m.r;
    const gw = iw / groups.length;
    const pad = gw * (opts.pad || 0.14);
    const bw = (gw - 2 * pad) / series.length;
    const rects = [];

    groups.forEach((g, gi) => {
      txt(gAxis, m.l + gi * gw + gw / 2, H - 11, g, {
        "text-anchor": "middle",
        "font-size": opts.groupFont || 13.5,
        fill: C.ink,
        "font-weight": 600,
      });
      series.forEach((s, si) => {
        const x = m.l + gi * gw + pad + si * bw;
        const r = el(
          "rect",
          {
            x: x + 1.5,
            width: Math.max(bw - 3, 4),
            rx: 2.5,
            fill: s.color,
            class: "bar-rect",
          },
          gBars
        );
        const isHi = !!s.highlight;
        const v = txt(gBars, x + bw / 2, 0, "", {
          "text-anchor": "middle",
          "font-size": bw > 34 ? 12 : bw > 24 ? 11 : 10,
          class: "val",
          fill: isHi ? C.ours : C.muted,
          "font-weight": isHi ? 700 : 500,
        });
        rects.push({ r, v, gi, si });
      });
    });

    function update(metric) {
      const max = metric.max || 100;
      gAxis.querySelectorAll(".tick").forEach((n) => n.remove());
      (metric.ticks || [0, 25, 50, 75, 100]).forEach((tk) => {
        const y = m.t + ih - (ih * tk) / max;
        el(
          "line",
          {
            x1: m.l,
            x2: W - m.r,
            y1: y,
            y2: y,
            stroke: tk === 0 ? C.axis : C.grid,
            class: "tick",
          },
          gAxis
        );
        txt(gAxis, m.l - 8, y + 4, metric.tickSuffix ? tk + metric.tickSuffix : String(tk), {
          "text-anchor": "end",
          "font-size": 11.5,
          fill: C.muted,
          class: "tick",
        });
      });
      rects.forEach(({ r, v, gi, si }) => {
        const val = metric.data[series[si].key][gi];
        const h = (ih * val) / max;
        r.setAttribute("y", m.t + ih - h);
        r.setAttribute("height", Math.max(h, 0.0001));
        v.setAttribute("y", m.t + ih - h - 5);
        v.textContent = metric.fmt ? metric.fmt(val) : val.toFixed(1);
      });
    }
    return update;
  }

  // ---------- horizontal ranked bar chart ----------
  function horizontalBars(container, rows, opts) {
    const W = opts.width || 900;
    const rowH = opts.rowH || 29;
    const m = { l: opts.left || 240, r: opts.right || 220, t: 10, b: 28 };
    const H = m.t + rows.length * rowH + m.b;
    const iw = W - m.l - m.r;
    const max = opts.max || 100;
    const ticks = opts.ticks || [0, 25, 50, 75, 100];

    const svg = el(
      "svg",
      { viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": opts.label || "" },
      null
    );
    container.innerHTML = "";
    container.appendChild(svg);

    const gBg = el("g", {}, svg);
    const gAxis = el("g", {}, svg);
    const gBars = el("g", {}, svg);

    ticks.forEach((tk) => {
      const x = m.l + (iw * tk) / max;
      el(
        "line",
        {
          x1: x,
          x2: x,
          y1: m.t,
          y2: m.t + rows.length * rowH,
          stroke: tk === 0 ? C.axis : C.grid,
          "stroke-width": 1,
        },
        gAxis
      );
      txt(gAxis, x, m.t + rows.length * rowH + 17, tk + "%", {
        "text-anchor": "middle",
        "font-size": 11.5,
        fill: C.muted,
      });
    });

    rows.forEach((row, i) => {
      const y0 = m.t + i * rowH;
      const cy = y0 + rowH / 2;
      const bh = row.ours ? 18 : 14;
      const rowG = el("g", row.starNote ? { class: "sim-star-row", tabindex: "0" } : {}, gBars);

      if (row.ours) {
        el(
          "rect",
          {
            x: 2,
            y: y0 + 2,
            width: W - 4,
            height: rowH - 4,
            rx: 6,
            fill: C.oursSoft,
          },
          gBg
        );
      }

      if (row.starNote) {
        // invisible hit area over the entire row so hovering anywhere on COMPASS2* shows the note
        el(
          "rect",
          { x: 2, y: y0 + 1, width: W - 4, height: rowH - 2, rx: 6, fill: "transparent" },
          rowG
        );
      }

      txt(rowG, m.l - 12, cy + 4.5, row.name, {
        "text-anchor": "end",
        "font-size": row.ours ? 13 : 12.2,
        "font-weight": row.ours ? 700 : 500,
        fill: row.ours ? C.ours : row.base ? C.base : C.ink,
      });

      const bw = Math.max((iw * row.val) / max, 2);
      el(
        "rect",
        {
          x: m.l,
          y: cy - bh / 2,
          width: bw,
          height: bh,
          rx: 3,
          fill: row.color,
        },
        rowG
      );

      const valX = m.l + bw + 8;
      txt(rowG, valX, cy + 4.5, row.val.toFixed(1) + "%", {
        "text-anchor": "start",
        "font-size": row.ours ? 13 : 12,
        "font-weight": row.ours ? 750 : 600,
        fill: row.ours ? C.ours : C.text,
      });

      if (row.note) {
        txt(rowG, valX + 48, cy + 4, row.note, {
          "text-anchor": "start",
          "font-size": 11,
          "font-weight": row.ours ? 600 : 400,
          fill: row.ours ? C.ours : C.muted,
        });
      }

      if (row.starNote) {
        bindStarHover(rowG);
      }
    });
  }

  // ---------- S1: RoboFollow (pure COMPASS + all 9 RoboFollow paper Table 1 policy baselines) ----------
  const RF_LEGEND_POLICIES = [
    ["RoboFollow paper policies (Table 1)", C.vla],
    ["Our frozen π₀.₅ base (held-out)", C.base],
    ["COMPASS (fixed Wₖ)", C.fixed],
    ["COMPASS (adaptive Wₖ)", C.ours],
  ];
  const RF_LEGEND_ARMS = [
    ["Base policy (π₀.₅)", C.base],
    ["COMPASS-language", C.lang],
    ["COMPASS-waypoint", C.way],
    ["COMPASS (fixed Wₖ)", C.fixed],
    ["COMPASS (adaptive Wₖ)", C.ours],
  ];

  // Avg CR (%) across S1–S4, L0–L3 (16-cell mean). Paper policies from arXiv:2609.25636 Table 1.
  const RF_POLICIES = [
    { name: "COMPASS (adaptive Wₖ)", val: 92.7, color: C.ours, ours: true, note: "IS 97.6 · ES 92.9 · 0 online VLM" },
    { name: "COMPASS (fixed Wₖ)", val: 83.7, color: C.fixed, ours: true, note: "IS 92.1 · ES 86.1 · 0 online VLM" },
    { name: "π₀.₅ (our frozen base)", val: 49.5, color: C.base, base: true, note: "Held-out · IS 61.3 · ES 55.9" },
    { name: "π₀.₅ (paper)", val: 47.3, color: C.vla, note: "Paper · IS 55.7 · ES 53.0" },
    { name: "ACoT-VLA", val: 42.5, color: C.vla, note: "Paper · IS 53.5 · ES 49.3" },
    { name: "π₀", val: 38.9, color: C.vla, note: "Paper · IS 48.4 · ES 44.9" },
    { name: "FAST-WAM", val: 30.3, color: C.vla, note: "Paper · IS 39.3 · ES 35.2" },
    { name: "LingBot-VLA", val: 27.4, color: C.vla, note: "Paper · IS 35.2 · ES 32.5" },
    { name: "Motus", val: 27.3, color: C.vla, note: "Paper · IS 36.8 · ES 30.8" },
    { name: "X-VLA", val: 22.3, color: C.vla, note: "Paper · IS 34.3 · ES 30.9" },
    { name: "GR00T N1.6", val: 20.5, color: C.vla, note: "Paper · IS 32.7 · ES 25.6" },
    { name: "OpenVLA-OFT", val: 3.5, color: C.vla, note: "Paper · IS 10.7 · ES 4.2" },
  ];

  const RF_SERIES = [
    { key: "base", name: "Base policy (π₀.₅)", color: C.base },
    { key: "lang", name: "COMPASS-language", color: C.lang },
    { key: "way", name: "COMPASS-waypoint", color: C.way },
    { key: "fixed", name: "COMPASS (fixed Wₖ)", color: C.fixed },
    { key: "adapt", name: "COMPASS (adaptive Wₖ)", color: C.ours, highlight: true },
  ];
  const RF_OVERALL = {
    groups: ["Avg IS", "Avg ES", "Avg CR", "Pooled SR (276)"],
    max: 105,
    ticks: [0, 25, 50, 75, 100],
    tickSuffix: "%",
    fmt: (v) => v.toFixed(1),
    data: {
      base: [61.3, 55.9, 49.5, 42.8],
      lang: [78.9, 72.8, 69.4, 70.3],
      way: [84.4, 74.0, 64.6, 72.5],
      fixed: [92.1, 86.1, 83.7, 85.1],
      adapt: [97.6, 92.9, 92.7, 93.8],
    },
  };
  const RF_LEVELS = {
    groups: ["L0 (38)", "L1 (41)", "L2 (87)", "L3 (110)"],
    max: 105,
    ticks: [0, 25, 50, 75, 100],
    tickSuffix: "%",
    fmt: (v) => v.toFixed(1),
    data: {
      base: [100.0, 46.3, 20.7, 39.1],
      lang: [100.0, 39.0, 100.0, 48.2],
      way: [57.9, 80.5, 77.0, 70.9],
      fixed: [94.7, 75.6, 92.0, 80.0],
      adapt: [97.4, 97.6, 94.3, 90.9],
    },
  };

  const rfPolEl = document.getElementById("chart-sim-rf-policies");
  const rfOverallEl = document.getElementById("chart-sim-rf-overall");
  const rfLevelsEl = document.getElementById("chart-sim-rf-levels");
  if (rfPolEl && rfOverallEl && rfLevelsEl) {
    setLegend("legend-sim-rf", RF_LEGEND_POLICIES);
    horizontalBars(rfPolEl, RF_POLICIES, {
      width: 900,
      rowH: 28,
      left: 200,
      right: 225,
      max: 100,
      ticks: [0, 25, 50, 75, 100],
      label: "RoboFollow Avg CR comparison against all nine paper policy baselines",
    });
    groupedBars(rfOverallEl, RF_OVERALL.groups, RF_SERIES, {
      width: 900,
      height: 280,
      label: "RoboFollow held-out metrics across five arms",
    })(RF_OVERALL);
    groupedBars(rfLevelsEl, RF_LEVELS.groups, RF_SERIES, {
      width: 900,
      height: 280,
      label: "RoboFollow held-out success rate by difficulty level L0 to L3",
    })(RF_LEVELS);
  }

  // ---------- S2: RoboMME Regular (static compile-once, 0 online VLM queries -> COMPASS) ----------
  const MME_LEGEND_LB = [
    ["Frozen π₀.₅ base", C.base],
    ["Memory VLAs", C.vla],
    ["Agent / Code", C.code],
    ["COMPASS (Demo-Only)", C.oursLight],
    ["COMPASS-High (val-tuned)", C.ours],
  ];
  const MME_LEGEND_SUITE = [
    ["Frozen π₀.₅ base", C.base],
    ["ZoeInside-MemVLA (best VLA)", C.vla],
    ["COMPASS (Demo-Only)", C.oursLight],
    ["COMPASS-High (val-tuned)", C.ours],
  ];
  const MME_LB = [
    { name: "COMPASS-High (val-tuned)", val: 99.62, color: C.ours, ours: true, note: "Tied #1 · $0 eval" },
    { name: "GigaEvo-Robotics (Code)", val: 99.62, color: C.code, note: "Extra rollouts" },
    { name: "Code-as-Memory (Code)", val: 99.38, color: C.code, note: "25 demos · ee_pose" },
    { name: "Astra-Guide (Agent+VLA)", val: 97.12, color: C.agent, note: "Online VLM" },
    { name: "COMPASS (Demo-Only)", val: 93.62, color: C.oursLight, ours: true, note: "0 rollouts · $0 eval" },
    { name: "Embodied-Astra (Agent)", val: 92.12, color: C.agent, note: "Online VLM" },
    { name: "ZoeInside-MemVLA (VLA)", val: 88.11, color: C.vla, note: "Best VLA (extra data)" },
    { name: "SimpleMemVLA (VLA, 1×)", val: 79.83, color: C.vla, note: "Best 1× VLA" },
    { name: "FrameSamp+Modul (VLA, 1×)", val: 44.51, color: C.vla, note: "Perceptual memory" },
    { name: "π₀.₅ baseline (frozen base)", val: 17.93, color: C.base, base: true, note: "Steered frozen policy" },
  ];

  const mmeLbEl = document.getElementById("chart-sim-mme-lb");
  const mmeSuiteEl = document.getElementById("chart-sim-mme-suite");
  if (mmeLbEl && mmeSuiteEl) {
    setLegend("legend-sim-mme", MME_LEGEND_LB);
    horizontalBars(mmeLbEl, MME_LB, {
      width: 900,
      rowH: 30,
      left: 225,
      right: 195,
      max: 100,
      ticks: [0, 25, 50, 75, 100],
      label: "RoboMME Regular official leaderboard comparison",
    });

    const MME_SUITE_SERIES = [
      { key: "base", name: "π₀.₅ base", color: C.base },
      { key: "vla", name: "ZoeInside-MemVLA", color: C.vla },
      { key: "demo", name: "COMPASS (Demo-Only)", color: C.oursLight, highlight: true },
      { key: "high", name: "COMPASS-High", color: C.ours, highlight: true },
    ];
    groupedBars(
      mmeSuiteEl,
      ["Counting", "Permanence", "Reference", "Imitation"],
      MME_SUITE_SERIES,
      { width: 900, height: 270, label: "RoboMME Regular suite averages" }
    )({
      max: 105,
      ticks: [0, 25, 50, 75, 100],
      tickSuffix: "%",
      fmt: (v) => v.toFixed(1),
      data: {
        base: [28.8, 17.0, 17.2, 8.8],
        vla: [90.2, 94.9, 82.9, 84.6],
        demo: [90.0, 96.5, 97.5, 90.5],
        high: [99.0, 100.0, 99.5, 100.0],
      },
    });
  }

  // ---------- S3: RoboMME-Plus (actual mid-episode rebuild -> COMPASS2* with hover tooltip) ----------
  const PLUS_LEGEND_LB = [
    ["Best VLA (ZS)", C.base],
    ["Online Agent", C.agent],
    ["Code (Hybrid R=10)", C.code],
    ["COMPASS2* (Clean R=10)", C.oursLight],
    ["COMPASS2-High* (R=10)", C.ours],
  ];
  const PLUS_LEGEND_DETAIL = [
    ["RAX (R=10)", C.agent],
    ["ATTEST (#2, R=10)", C.code],
    ["COMPASS2* (#3, R=10)", C.oursLight],
    ["COMPASS2-High* (#1, R=10)", C.ours],
  ];
  const PLUS_LB = [
    { name: "COMPASS2-High* (Hybrid R=10)", val: 65.50, color: C.ours, ours: true, starNote: true, note: "#1 · ~1.1 rebuilds/ep" },
    { name: "ATTEST (Code, R=10)", val: 58.69, color: C.code, note: "#2 · Code" },
    { name: "COMPASS2* (Clean R=10)", val: 55.50, color: C.oursLight, ours: true, starNote: true, note: "#3 · ~0.5 rebuilds/ep" },
    { name: "PoliAct-CA1-Preview (R=10)", val: 49.81, color: C.agent, note: "Agent" },
    { name: "RAX (Code, R=10)", val: 46.50, color: C.code, note: "Code" },
    { name: "ASPIRE (Code, R=10)", val: 42.75, color: C.code, note: "Code" },
    { name: "One-Shot Embodied-Astra (R=0)", val: 35.12, color: C.agent, note: "Online VLM" },
    { name: "Embodied-Astra (ZS)", val: 24.25, color: C.agent, note: "Online VLM" },
    { name: "3-tier Astra (Agent+VLA, ZS)", val: 8.75, color: C.agent, note: "Online VLM + VLA" },
    { name: "GPS-VLA 2.2× (VLA, ZS)", val: 4.29, color: C.base, base: true, note: "Best VLA" },
    { name: "FrameSamp+Modul (VLA, ZS)", val: 2.38, color: C.vla, note: "Perceptual VLA" },
  ];

  const plusLbEl = document.getElementById("chart-sim-plus-lb");
  const plusSuiteEl = document.getElementById("chart-sim-plus-suite");
  const plusDiffEl = document.getElementById("chart-sim-plus-diff");
  if (plusLbEl && plusSuiteEl && plusDiffEl) {
    setLegend("legend-sim-plus", PLUS_LEGEND_LB);
    horizontalBars(plusLbEl, PLUS_LB, {
      width: 900,
      rowH: 30,
      left: 246,
      right: 205,
      max: 75,
      ticks: [0, 20, 40, 60],
      label: "RoboMME-Plus official leaderboard comparison",
    });

    const PLUS_SUITE_SERIES = [
      { key: "rax", name: "RAX", color: C.agent },
      { key: "attest", name: "ATTEST", color: C.code },
      { key: "c2", name: "COMPASS2*", color: C.oursLight, highlight: true },
      { key: "high", name: "COMPASS2-High*", color: C.ours, highlight: true },
    ];
    groupedBars(
      plusSuiteEl,
      ["Counting", "Permanence", "Reference", "Imitation"],
      PLUS_SUITE_SERIES,
      { width: 510, height: 265, groupFont: 12.5, label: "RoboMME-Plus success rate by memory suite" }
    )({
      max: 90,
      ticks: [0, 25, 50, 75],
      tickSuffix: "%",
      fmt: (v) => v.toFixed(0),
      data: {
        rax: [62.5, 56.5, 49.0, 18.0],
        attest: [72.0, 62.5, 56.8, 43.5],
        c2: [80.0, 48.0, 60.5, 33.5],
        high: [69.0, 71.5, 79.0, 42.5],
      },
    });

    groupedBars(
      plusDiffEl,
      ["Easy (160)", "Medium (240)", "Hard (400)", "Overall (800)"],
      [{ key: "high", name: "COMPASS2-High*", color: C.ours, highlight: true }],
      { width: 370, height: 265, pad: 0.24, groupFont: 12, label: "COMPASS2-High* success rate by difficulty on RoboMME-Plus" }
    )({
      max: 100,
      ticks: [0, 25, 50, 75, 100],
      tickSuffix: "%",
      fmt: (v) => v.toFixed(1) + "%",
      data: {
        high: [88.1, 75.4, 50.5, 65.5],
      },
    });
  }

  // ---------- view toggles inside each simulation chart card ----------
  const LEGENDS = {
    "rf:policies": ["legend-sim-rf", RF_LEGEND_POLICIES],
    "rf:overall": ["legend-sim-rf", RF_LEGEND_ARMS],
    "rf:levels": ["legend-sim-rf", RF_LEGEND_ARMS],
    "mme:lb": ["legend-sim-mme", MME_LEGEND_LB],
    "mme:suite": ["legend-sim-mme", MME_LEGEND_SUITE],
    "plus:lb": ["legend-sim-plus", PLUS_LEGEND_LB],
    "plus:detail": ["legend-sim-plus", PLUS_LEGEND_DETAIL],
  };

  document.querySelectorAll("[data-sim-group]").forEach((seg) => {
    const group = seg.dataset.simGroup;
    const btns = [...seg.querySelectorAll("[data-sim-view]")];
    btns.forEach((b) => {
      b.addEventListener("click", () => {
        const view = b.dataset.simView;
        btns.forEach((x) => x.classList.toggle("on", x === b));
        document
          .querySelectorAll(`[data-sim-panel^="${group}:"]`)
          .forEach((p) => {
            p.hidden = p.dataset.simPanel !== `${group}:${view}`;
          });
        const lg = LEGENDS[`${group}:${view}`];
        if (lg) setLegend(lg[0], lg[1]);
      });
    });
  });
})();
