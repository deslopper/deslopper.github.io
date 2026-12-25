"use strict";
const byId = (id) => document.getElementById(id);
const esc = (value) =>
  String(value).replace(
    /[&<>"']/g,
    (ch) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        ch
      ],
  );
const signed = (n, digits = 3) =>
  (n < 0 ? "−" : "+") + Math.abs(n).toFixed(digits);
const fixed = (n, d = 3) => n.toFixed(d).replace("-", "−");
function percent(v) {
  if (v === 0 || v === 1) return v * 100 + "%";
  if (v < 0.001) return "&lt;0.1%";
  if (v > 0.9995) return "&gt;99.9%";
  return (100 * v).toFixed(1) + "%";
}
const activeButton = (label, active, attr, value, cls = "") =>
  '<button type="button" class="' +
  cls +
  (active ? " active" : "") +
  '" aria-pressed="' +
  active +
  '" data-' +
  attr +
  '="' +
  esc(value) +
  '">' +
  label +
  "</button>";
const state = {
  version: 0, category: 3, group: -1, property: "",
  term: "rather than", domain: 0, chart: 0, model: 0,
};
let D, B, P;

function equalizer(
  record,
  interactive = false,
  compact = false,
  previous = null,
) {
  const limit = 1.5;
  const rows = D.categories
    .map((name, i) => {
      const v = record.categories[i];
      if (Math.abs(v) > limit)
        throw Error("Category exceeds the shared chart scale");
      const w = (50 * Math.abs(v)) / limit;
      const other = previous
        ? '<i class="other-mark" style="left:' +
          (previous.categories[i] / limit + 1) * 50 +
          '%"></i>'
        : "";
      const bar =
        '<span class="track"><i class="bar ' +
        (v < 0 ? "negative" : "positive") +
        '" style="left:' +
        (v < 0 ? 50 - w : 50) +
        "%;width:" +
        w +
        '%"></i>' +
        other +
        "</span>";
      const content =
        "<span>" +
        esc(name) +
        "</span>" +
        bar +
        '<span class="val">' +
        signed(v) +
        "</span>";
      const tip =
        name +
        " " +
        signed(v) +
        (previous
          ? " (other version " + signed(previous.categories[i]) + ")"
          : "");
      return interactive
        ? '<button type="button" class="eq-row ' +
            (i === state.category ? "picked" : "") +
            '" aria-pressed="' +
            (i === state.category) +
            '" data-category="' +
            i +
            '" title="' +
            esc(tip) +
            '">' +
            content +
            "</button>"
        : '<div class="eq-row" title="' + esc(tip) + '">' + content + "</div>";
    })
    .join("");
  return (
    '<div class="eq ' +
    (compact ? "compact" : "") +
    '" aria-label="Six category scores from minus 1.5 to plus 1.5">' +
    rows +
    '<div class="eq-axis" aria-hidden="true"><span></span><span><i>−1.5</i><i>0.0</i><i>+1.5</i></span><span></span></div></div><p class="axis-text"><b>0.0</b> · 2022 research papers of the same length, adjusted by field</p>'
  );
}


function marked(text, ranges) {
  let html = "",
    offset = 0;
  for (const [a, b] of ranges) {
    html +=
      esc(text.slice(offset, a)) + "<mark>" + esc(text.slice(a, b)) + "</mark>";
    offset = b;
  }
  return html + esc(text.slice(offset));
}

const propsDescriptions = [
  "A one-token edit can change the passage label. The two interactive examples above show the measured changes.",
  "",
  "Pangram gives both passages in the saturation example a 100% AI fraction.",
  "A finding can identify the words or construction that prompted it.",
  "The tool can locate an individual word or a sequence of words in the passage.",
  "The tool uses a syntactic parse to identify a grammatical construction.",
  "The tool identifies patterns beyond word choice, such as sentence rhythm or punctuation.",
  "The reference can be chosen for the field and writing task without training a new model.",
  "The tool can compare usage against writing from a chosen period.",
  "Feature selection considers whether subject matter predicts a feature within human-authored texts.",
  "The tool gives the passage a score or reports the patterns it detects.",
  "The tool takes a completed passage as input and returns edited text.",
  "The tool works with the completed text alone, without access to the generating model.",
  "",
  "",
];
function renderTable() {
  const t = D.table1_comparison,
    names = [
      "All properties",
      "Score stability",
      "Linguistic coverage",
      "Reference corpus",
      "Unified workflow",
    ];
  byId("table-filters").innerHTML = names
    .map((s, i) => activeButton(s, state.group === i - 1, "group", i - 1))
    .join("");
  const sym = { yes: "✓", no: "×", partial: "◐", na: "·" };
  let n = 0,
    body = "";
  t.groups.forEach((g, i) => {
    const show = state.group < 0 || state.group === i;
    if (show)
      body += '<tr class="group"><th colspan="7">' + esc(g.name) + "</th></tr>";
    g.rows.forEach((r) => {
      const k = n++;
      if (!show) return;
      const open = state.property === String(k);
      body +=
        '<tr><th scope="row"><button class="property" data-prop="' +
        k +
        '" aria-expanded="' +
        open +
        '">' +
        esc(r.label) +
        (r.footnotes.length ? "<sup>" + r.footnotes.join(",") + "</sup>" : "") +
        "</button></th>" +
        r.values
          .map(
            (v, j) =>
              '<td class="' +
              v +
              (j === 5 ? " best" : "") +
              '" aria-label="' +
              v +
              '" title="' +
              v +
              '">' +
              sym[v] +
              "</td>",
          )
          .join("") +
        "</tr>";
      if (open)
        body +=
          '<tr class="expl"><td colspan="7">' +
          (r.footnotes.length
            ? r.footnotes.map((k) => esc(t.footnotes[k])).join(" ")
            : esc(propsDescriptions[k])) +
          "</td></tr>";
    });
  });
  byId("table-view").innerHTML =
    '<table><thead><tr><th scope="col">Property</th>' +
    t.tools
      .map(
        (s, i) =>
          '<th scope="col" class="' +
          (i === 5 ? "best" : "") +
          '">' +
          esc(s) +
          "</th>",
      )
      .join("") +
    "</tr></thead><tbody>" +
    body +
    '</tbody></table><div class="legend"><span>✓ Supported</span><span>◐ Partial</span><span>× Unsupported</span><span>· Outside the tool’s role</span></div>';
}
const categoryNotes = [
  "Compare how each passage describes the benefit of pretraining.",
  "The revised passage separates what the probe measures from what it cannot establish.",
  "The transition links the interpretation of pretraining to the evaluation that follows.",
  "One colon becomes a sentence boundary. The other becomes a comma before a list.",
  "The closing sentence becomes two sentences. The rhythm and readability score rises.",
  "A discourse tree describes relations across the whole passage. Its score has no single word-level location.",
];
function renderSaturation() {
  const ids = D.demo2_saturation.pair,
    v = state.version,
    id = ids[v],
    r = P[id],
    c = state.category,
    opp = P[ids[1 - v]];
  byId("sat-toggle").innerHTML = ids
    .map((_, i) =>
      activeButton(
        i ? "Revised" : "Original",
        i === v,
        "version",
        i,
      ),
    )
    .join("");
  byId("sat-intro").textContent =
    "The Slop Index averages six category scores. Positive values follow the direction of change after 2022, adjusted for the earlier trend. Negative values point the other way.";
  const cap = D.demo2_saturation.examples[id][c];
  byId("index-saturation").innerHTML =
    '<div class="split"><div><div class="row wraprow"><b class="metric">Pangram AI fraction</b><span class="sat-badge">' +
    ids.map((k) => percent(P[k].detector.score)).join(" → ") +
    '</span></div><hr><b class="metric">Slop Index</b><div class="index-pair"><strong class="big-num">' +
    fixed(r.index) +
    '</strong><span class="tiny">' +
    ids.map((k) => fixed(P[k].index)).join(" → ") +
    "</span></div>" +
    equalizer(r, true, false, opp) +
    '<p class="fine" style="margin-top:12px">Select a category to see the passage. The thin marker shows the other version.</p></div><div><div class="row wraprow"><b>' +
    esc(D.categories[c]) +
    '</b><span class="inline-num">' +
    ids.map((k) => signed(P[k].categories[c])).join(" → ") +
    '</span></div><p class="explain">' +
    (c === 5
      ? "The parser links the requirement about evidence to the sentence about evaluation. It labels this relation “" +
        esc(D.demo2_saturation.relations[id]) +
        "”. The score uses relations throughout the passage."
      : categoryNotes[c]) +
    '</p><div class="detail-reading" tabindex="0" aria-label="Full ' +
    (v ? "revised passage" : "original passage") +
    ' with highlighted example"><div class="passage">' +
    marked(r.text, cap) +
    "</div></div></div></div>";
  const rhythm = D.categories.indexOf("Rhythm and readability"),
    tree = D.categories.indexOf("Discourse trees");
  byId("index-saturation")
    .querySelector(".split>div")
    .insertAdjacentHTML(
      "beforeend",
      '<p class="eq-caption">The rhythm and readability score rises from ' +
        fixed(P[ids[0]].categories[rhythm]) +
        " to " +
        fixed(P[ids[1]].categories[rhythm]) +
        ". The discourse-tree score crosses zero, from " +
        fixed(P[ids[0]].categories[tree]) +
        " to " +
        fixed(P[ids[1]].categories[tree]) +
        ".</p>",
    );
  const reading = byId("index-saturation").querySelector(".detail-reading");
  const mark = reading.querySelector("mark");
  reading.scrollTop = Math.max(
    0,
    mark.getBoundingClientRect().top - reading.getBoundingClientRect().top - 30,
  );
}
function chartLine(values, labels, fmt, label) {
  const w = 420,
    h = 153,
    x = [60, 206, 352],
    max = Math.max(...values) * 1.18 || 1,
    y = (v) => 106 - (75 * v) / max;
  return (
    '<svg class="chart-svg" role="img" aria-label="' +
    esc(label) +
    '" viewBox="0 0 ' +
    w +
    " " +
    h +
    '"><line x1="26" x2="393" y1="106" y2="106" stroke="#b7c1ba"/><line x1="26" x2="393" y1="58" y2="58" stroke="#e5e9e5"/><polyline fill="none" stroke="#1b7166" stroke-width="2.8" points="' +
    values.map((v, i) => x[i] + "," + y(v)).join(" ") +
    '"/>' +
    values
      .map(
        (v, i) =>
          '<circle cx="' +
          x[i] +
          '" cy="' +
          y(v) +
          '" r="4" fill="#136e63"/><text x="' +
          x[i] +
          '" y="' +
          (y(v) - 11) +
          '" text-anchor="middle">' +
          fmt(v) +
          '</text><text x="' +
          x[i] +
          '" y="132" text-anchor="middle">' +
          labels[i] +
          "</text>",
      )
      .join("") +
    "</svg>"
  );
}
function forest() {
  const e = D.demo3_corpus_and_era;
  const values = [e.arxiv.prior, e.arxiv.recent, e.iclr.recent];
  const names = [
    "arXiv 2018 to 2022",
    "arXiv 2022 to 2026",
    "ICLR 2023 to 2027",
  ];
  const x = (v) => 178 + v * 825;
  return (
    '<p class="fine" style="margin-top:12px">Change in mean Slop Index with 95% intervals</p><svg class="chart-svg" viewBox="0 0 420 154" role="img" aria-label="Mean Slop Index changes with confidence intervals"><line x1="178" x2="178" y1="12" y2="124" stroke="#758279" stroke-dasharray="3 3"/>' +
    values
      .map(([v, l, h], i) => {
        const y = 25 + i * 42;
        return (
          '<g><text class="title" x="0" y="' +
          (y + 4) +
          '">' +
          names[i] +
          '</text><path d="M' +
          x(l) +
          " " +
          y +
          "H" +
          x(h) +
          " M" +
          x(l) +
          " " +
          (y - 4) +
          "v8 M" +
          x(h) +
          " " +
          (y - 4) +
          'v8" fill="none" stroke="#53786c" stroke-width="2"/><circle cx="' +
          x(v) +
          '" cy="' +
          y +
          '" r="4" fill="#12675d"/><text x="' +
          x(v) +
          '" y="' +
          (y + 17) +
          '" text-anchor="middle">' +
          signed(v) +
          "</text><title>" +
          names[i] +
          " " +
          signed(v) +
          " [" +
          fixed(l) +
          ", " +
          fixed(h) +
          "]</title></g>"
        );
      })
      .join("") +
    '<text x="178" y="151" text-anchor="middle">0.0</text></svg><details><summary>Means and intervals</summary><p class="fine">Held-out arXiv papers · ' +
    values
      .slice(0, 2)
      .map(
        ([v, l, h], i) =>
          names[i].slice(6) +
          " " +
          signed(v) +
          " [" +
          fixed(l) +
          ", " +
          fixed(h) +
          "]",
      )
      .join(" · ") +
    ". ICLR · " +
    e.iclr.each +
    " public abstracts per cycle · December 2022 " +
    fixed(e.iclr.mean2022) +
    " → December 2026 " +
    fixed(e.iclr.mean2026) +
    ", difference " +
    signed(e.iclr.recent[0]) +
    " [" +
    fixed(e.iclr.recent[1]) +
    ", " +
    fixed(e.iclr.recent[2]) +
    "].</p></details>"
  );
}
function renderEra() {
  const e = D.demo3_corpus_and_era,
    keys = [
      "rather than",
      "held out",
      "semicolon",
      "every",
      "a novel",
      "we can",
      "crucial",
    ];
  byId("era-shifts").innerHTML = forest();
  byId("terms").innerHTML = keys
    .map((t) =>
      activeButton(
        t === "semicolon" ? "semicolons" : esc(t),
        state.term === t,
        "term",
        t,
      ),
    )
    .join("");
  byId("term-note").textContent =
    "Occurrences per million words in " +
    e.paper_count.toLocaleString("en-US") +
    " whole papers.";
  const values = e.terms[state.term];
  byId("term-chart").innerHTML = chartLine(
    values,
    ["2018", "2022", "2026"],
    (v) => v.toLocaleString("en-US", { maximumFractionDigits: 2 }),
    state.term + " occurrences per million words: " + values.join(", "),
  );
  byId("domain-toggle").innerHTML = [
    "Pre-2023 ML papers",
    "GitHub code reviews",
  ]
    .map((t, i) => activeButton(t, state.domain === i, "domain", i))
    .join("");
  const entries = Object.entries(e.domain),
    max = Math.max(...entries.flatMap((r) => r[1]));
  byId("domain-chart").innerHTML =
    '<p class="fine">Mean occurrences per million words</p>' +
    entries
      .map(
        ([k, v]) =>
          '<div class="rate"><div class="row"><span>' +
          esc(k) +
          "</span><b>" +
          Math.round(v[state.domain]).toLocaleString("en-US") +
          '</b></div><div class="meter"><i style="width:' +
          (100 * v[state.domain]) / max +
          '%"></i></div></div>',
      )
      .join("") +
    '<p class="fine">' +
    (state.domain
      ? "2021 pull requests. Rates are averaged within each repository, then across repositories. Only comments by reviewers other than the author are included."
      : e.ml_papers +
        " complete arXiv machine learning papers from 2018 and 2022. Each paper has equal weight.") +
    '</p><hr><h5>Formatting in code reviews</h5><p class="fine">By 2026, Markdown headings were ' +
    fixed(e.headings_sd, 2) +
    " standard deviations above the earlier trend. Bold text was " +
    fixed(e.bold_sd, 2) +
    " above it.</p>";
}

const series = [
  ["Slop Index", "slop_index_mean", "#0f766e"],
  ["Pangram AI fraction", "pangram_mean_ai_frac", "#a14f21"],
  ["GPTZero highlighted fraction", "gptzero_mean_highlighted_frac", "#536583"],
];
function radar() {
  const rows = B.models,
    cx = 244,
    cy = 176,
    rad = 117,
    angle = (i) => (i * 2 * Math.PI) / rows.length - Math.PI / 2;
  const point = (i, r) => [
    cx + Math.cos(angle(i)) * r,
    cy + Math.sin(angle(i)) * r,
  ];
  const coords = (r) => rows.map((_, i) => point(i, r).join(",")).join(" ");
  let grid = "";
  for (const r of [0.25, 0.5, 0.75, 1])
    grid +=
      '<polygon points="' +
      coords(r * rad) +
      '" fill="none" stroke="#d8ded8"/>';
  const rays = rows
    .map(
      (m, i) =>
        '<line x1="' +
        cx +
        '" y1="' +
        cy +
        '" x2="' +
        point(i, rad)[0] +
        '" y2="' +
        point(i, rad)[1] +
        '" stroke="#e4e8e2"/>',
    )
    .join("");
  const lines = series
    .map(
      ([title, key, color], j) =>
        '<polygon points="' +
        rows.map((m, i) => point(i, m[key] * rad).join(",")).join(" ") +
        '" stroke="' +
        color +
        '" stroke-width="2.3" fill="' +
        color +
        '" fill-opacity=".055" ' +
        (j === 2 ? 'stroke-dasharray="4 3"' : "") +
        "><title>" +
        title +
        "</title></polygon>",
    )
    .join("");
  const hot = rows
    .map((m, i) => {
      const [x, y] = point(i, rad + 10),
        ang = Math.cos(angle(i)),
        align = Math.abs(ang) < 0.1 ? "middle" : ang > 0 ? "start" : "end";
      const short = m.model_name
        .replace(/^Gemini /, "")
        .replace(/^Claude /, "")
        .replace(/ High$/, "");
      const [x0, y0] = point(i, rad);
      const targets = series
        .map(([, k, col]) => {
          const [px, py] = point(i, m[k] * rad);
          return (
            '<circle cx="' +
            px +
            '" cy="' +
            py +
            '" r="' +
            (i === state.model ? 4 : 2.2) +
            '" fill="' +
            col +
            '"/>'
          );
        })
        .join("");
      return (
        '<g data-model="' +
        i +
        '" class="radar-target ' +
        (i === state.model ? "selected" : "") +
        '" tabindex="0" role="button" aria-label="' +
        esc(m.model_name) +
        '"><title>' +
        esc(m.model_name) +
        " · " +
        fixed(m.slop_index_mean) +
        " Slop Index · " +
        percent(m.pangram_mean_ai_frac) +
        " Pangram · " +
        percent(m.gptzero_mean_highlighted_frac) +
        ' GPTZero</title><line x1="' +
        cx +
        '" y1="' +
        cy +
        '" x2="' +
        x0 +
        '" y2="' +
        y0 +
        '" stroke="transparent" stroke-width="10"/>' +
        targets +
        '<text x="' +
        x +
        '" y="' +
        (y + (align === "middle" ? -2 : 4)) +
        '" text-anchor="' +
        align +
        '">' +
        esc(short) +
        "</text></g>"
      );
    })
    .join("");
  return (
    '<svg class="chart-svg radar" viewBox="0 0 488 343" aria-label="Three measurements for each of eleven models" role="group">' +
    grid +
    rays +
    lines +
    hot +
    '</svg><div class="legend">' +
    series
      .map(
        ([s, k, c]) =>
          '<span><i class="swatch" style="background:' +
          c +
          '"></i>' +
          esc(s) +
          "</span>",
      )
      .join("") +
    '</div><p class="fine">Each spoke is one model. Rings mark 0.25, 0.50, 0.75 and 1.00. Slop Index is in index units. Detector fractions use the same numeric scale.</p>'
  );
}
function stacked() {
  const keys = ["pangram_h", "pangram_m", "pangram_ai", "missing_count"],
    labels = ["Human", "Mixed", "AI", "Missing"],
    colors = ["humanfill", "mixedfill", "aifill", "missingfill"];
  return (
    '<div style="margin:16px 0">' +
    B.models
      .map(
        (m, i) =>
          '<button type="button" class="bar-model ' +
          (i === state.model ? "active" : "") +
          '" data-model="' +
          i +
          '" aria-pressed="' +
          (i === state.model) +
          '"><span>' +
          esc(m.model_name) +
          '</span><span class="stacked">' +
          keys
            .map(
              (k, j) =>
                '<i class="' +
                colors[j] +
                '" style="width:' +
                (100 * m[k]) / (m.saved_count + m.missing_count) +
                '%" title="' +
                labels[j] +
                " " +
                m[k] +
                '"></i>',
            )
            .join("") +
          "</span></button>",
      )
      .join("") +
    '</div><div class="legend">' +
    labels
      .map(
        (s, i) =>
          '<span><i class="swatch ' + colors[i] + '"></i>' + s + "</span>",
      )
      .join("") +
    "</div>"
  );
}
function modelDetails() {
  const m = B.models[state.model],
    nums = [
      ["Mean Slop Index", fixed(m.slop_index_mean)],
      ["Pangram AI fraction", percent(m.pangram_mean_ai_frac)],
      ["GPTZero highlighted", percent(m.gptzero_mean_highlighted_frac)],
      [
        "Human / Mixed / AI",
        [m.pangram_h, m.pangram_m, m.pangram_ai].join(" / "),
      ],
      ["Final / draft", m.final_count + " / " + m.draft_count],
      ["Saved / missing", m.saved_count + " / " + m.missing_count],
    ];
  byId("model-values").innerHTML =
    "<small>" +
    esc(m.client) +
    "</small><h4>" +
    esc(m.model_name) +
    "</h4><dl>" +
    nums
      .map(([k, v]) => "<div><dt>" + k + "</dt><dd>" + v + "</dd></div>")
      .join("") +
    "</dl>";
  byId("model-select").value = String(state.model);
}
function selectModel(i) {
  state.model = i;
  modelDetails();
  byId("model-plot")
    .querySelectorAll("[data-model]")
    .forEach((b) => {
      const on = Number(b.dataset.model) === i;
      if (b.tagName.toLowerCase() === "g") {
        b.classList.toggle("selected", on);
        b.querySelectorAll("circle").forEach((n) =>
          n.setAttribute("r", on ? 4 : 2.2),
        );
      } else {
        b.classList.toggle("active", on);
        b.setAttribute("aria-pressed", on);
      }
    });
}
function renderModel() {
  byId("cohort").textContent = B.cohort_note;
  byId("chart-toggle").innerHTML = ["Radar chart", "Pangram labels"]
    .map((s, i) => activeButton(s, state.chart === i, "chart", i))
    .join("");
  byId("model-select").innerHTML = B.models
    .map(
      (m, i) => '<option value="' + i + '">' + esc(m.model_name) + "</option>",
    )
    .join("");
  byId("model-plot").innerHTML = state.chart ? stacked() : radar();
  const o = B.original;
  byId("model-baseline").innerHTML =
    "<b>Original passages</b> · mean Slop Index " +
    fixed(o.slop_index_mean) +
    " · " +
    o.pangram_h +
    " Human, " +
    o.pangram_m +
    " Mixed, " +
    o.pangram_ai +
    " AI.";
  modelDetails();
}
function animateComparison(previous) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  document.querySelectorAll(".eq .bar").forEach((bar, i) => {
    const from = previous[i];
    if (!from) return;
    const to = { left: bar.style.left, width: bar.style.width };
    if (from.left !== to.left || from.width !== to.width)
      bar.animate([from, to], { duration: 340, easing: "ease-out" });
  });
}

function focusNew(selector) {
  const b = document.querySelector(selector);
  if (b) b.focus({ preventScroll: true });
}
function setup() {
  renderTable();
  renderSaturation();
  renderEra();
  renderModel();
  document.querySelectorAll("section.showcase").forEach(section => section.addEventListener("click", e => {
    const button = e.target.closest("button,[data-model]");
    if (!button) return;
    const d = button.dataset;
    const previous = "version" in d
      ? Array.from(section.querySelectorAll(".eq .bar"), el => ({left: el.style.left, width: el.style.width}))
      : [];
    if ("group" in d) {
      state.group = +d.group;
      state.property = "";
      renderTable();
      focusNew('[data-group="' + d.group + '"]');
    } else if ("prop" in d) {
      state.property = state.property === d.prop ? "" : d.prop;
      renderTable();
      focusNew('[data-prop="' + d.prop + '"]');
    } else if ("version" in d) {
      state.version = +d.version;
      renderSaturation();
      focusNew('[data-version="' + d.version + '"]');
    } else if ("category" in d) {
      state.category = +d.category;
      renderSaturation();
      focusNew('[data-category="' + d.category + '"]');
    } else if ("term" in d) {
      state.term = d.term;
      renderEra();
      focusNew('[data-term="' + d.term + '"]');
    } else if ("domain" in d) {
      state.domain = +d.domain;
      renderEra();
      focusNew('[data-domain="' + d.domain + '"]');
    } else if ("chart" in d) {
      state.chart = +d.chart;
      renderModel();
      focusNew('[data-chart="' + d.chart + '"]');
    } else if ("model" in d) selectModel(+d.model);
    if ("version" in d) animateComparison(previous);
  }));
  byId("model-select").addEventListener("change", e => selectModel(+e.target.value));
  byId("model-plot").addEventListener("pointerover", (e) => {
    const b = e.target.closest("[data-model]");
    if (b) selectModel(+b.dataset.model);
  });
  byId("model-plot").addEventListener("focusin", (e) => {
    const b = e.target.closest("[data-model]");
    if (b) selectModel(+b.dataset.model);
  });
  byId("model-plot").addEventListener("keydown", (e) => {
    if ([" ", "Enter"].includes(e.key) && e.target.matches("[data-model]")) {
      e.preventDefault();
      selectModel(+e.target.dataset.model);
    }
  });
}
async function loadData(path) {
  const response = await fetch(new URL(path, import.meta.url));
  if (!response.ok) throw Error("Could not load " + path);
  return response.json();
}
try {
  [D, B] = await Promise.all([
    loadData("../data/demos.json?v=1719fcece740"),
    loadData("../data/model_benchmark.json?v=4db80ccd3b5b"),
  ]);
  P = D.passages;
  setup();
} catch (error) {
  document.querySelectorAll("[data-load-error]").forEach(note => { note.hidden = false; });
  console.error(error);
}
