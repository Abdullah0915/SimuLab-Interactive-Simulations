/**
 * Lesson: Big-O Notation — every unit of work is one cube.
 */
import { svg, box, slab, at, atPx, pill, makeFit, layer, tile } from "../core/iso.js";

const CLASSES = [
  { id: "one", name: "O(1)", sub: "constant", f: () => 1, color: "coral", line: [0, 1] },
  { id: "log", name: "O(log n)", sub: "logarithmic", f: (n) => Math.max(1, Math.ceil(Math.log2(n))), color: "amber", line: [2, 3, 4, 5] },
  { id: "lin", name: "O(n)", sub: "linear", f: (n) => n, color: "green", line: [6, 7, 8] },
  { id: "quad", name: "O(n²)", sub: "quadratic", f: (n) => n * n, color: "purple", line: [9, 10, 11] },
];

export default {
  id: "big-o",
  title: "Big-O Notation",
  summary: "Count the work as cubes — and watch what happens when the input grows.",
  level: "Beginner",
  minutes: 8,
  autoplayMs: 2800,
  params: { n: 8 },
  controls: [{ type: "range", key: "n", label: "n =", min: 2, max: 12, keepStep: true }],
  learn: [
    "What Big-O actually counts",
    "Constant and logarithmic time",
    "Linear vs quadratic growth",
    "Why doubling n is the real test",
  ],
  learnAt: [0, 2, 4, 6],
  code: [
    "first(a):                 // O(1)",
    "  return a[0]",
    "search(a, x):             // O(log n)",
    "  while range not empty:",
    "    look at the middle",
    "    keep one half",
    "total(a):                 // O(n)",
    "  for each v in a:",
    "    sum = sum + v",
    "pairs(a):                 // O(n²)",
    "  for each i in a:",
    "    for each j in a: compare(i, j)",
  ],
  legend: [["#f19274", "O(1)"], ["#f6c872", "O(log n)"], ["#a5d692", "O(n)"], ["#c9b9f2", "O(n²)"]],
  statsTitle: "Steps taken",
  stats(s) {
    return CLASSES.map((c) => ({ label: c.name, sub: c.sub, value: s.shown.includes(c.id) ? c.f(s.n) : "–", on: s.focus === c.id }));
  },
  statsFoot: (s) => `Steps for n = ${s.n} items.`,

  build({ n }) {
    n = +n;
    const L = CLASSES[1].f(n);
    const m = (focus) => CLASSES.map((c) => ({ label: c.name, value: c.f(n), cls: c.id === focus ? "hot" : "" }));
    return [
      { label: "Count the work", tag: "Problem", title: "Fast or slow — compared to what?", n, shown: [], focus: null,
        body: `<p>Stopwatch timings depend on the laptop. Big-O ignores the machine and asks a simpler question: <span class="hl">how many basic steps</span> does the algorithm take for an input of size <b>n</b>?</p><p>Here the input is an array of <b>${n}</b> items. Every cube you'll see is one step of work.</p>`,
        idea: "Big-O describes how the step count <b>grows</b> with n — not the exact number of seconds.", metrics: [{ label: "input size", value: `n = ${n}` }] },
      { label: "O(1): constant", tag: "Technique", title: "O(1): constant", n, shown: ["one"], focus: "one", line: CLASSES[0].line,
        body: `<p>Reading <code class="inline">a[0]</code> or pushing onto a stack is <b>one step</b> — for 8 items or 8 million.</p><p>This is as good as it gets.</p>`,
        changed: [["add", "1 cube for O(1)"]], metrics: m("one") },
      { label: "O(log n)", tag: "Technique", title: "O(log n): halve every time", n, shown: ["one", "log"], focus: "log", line: CLASSES[1].line,
        body: `<p>Binary search throws away half of the remaining items each step. ${n} → ${Math.ceil(n / 2)} → … → 1 takes only <b>${L}</b> steps.</p><p>Double n and you pay just <b>one</b> more step.</p>`,
        changed: [["add", `${L} cubes for O(log n)`]], metrics: m("log") },
      { label: "O(n): linear", tag: "Technique", title: "O(n): touch everything once", n, shown: ["one", "log", "lin"], focus: "lin", line: CLASSES[2].line,
        body: `<p>Summing an array visits every item exactly once: <b>${n}</b> steps for ${n} items.</p><p>Twice the data, twice the work — a straight line.</p>`,
        changed: [["add", `${n} cubes for O(n)`]], metrics: m("lin") },
      { label: "O(n²): quadratic", tag: "Problem", title: "O(n²): every pair", n, shown: ["one", "log", "lin", "quad"], focus: "quad", line: CLASSES[3].line,
        body: `<p>Comparing every item with every other item is a loop inside a loop: <b>${n} × ${n} = ${n * n}</b> steps.</p><p>That whole platform is the cost of a nested loop.</p>`,
        changed: [["add", `${n * n} cubes for O(n²)`]], metrics: m("quad") },
      { label: "Side by side", tag: "Insight", title: "Same input, wildly different work", n, shown: ["one", "log", "lin", "quad"], focus: null,
        body: `<p>All four handle the same <b>${n}</b> items. The gap between them is the whole point of algorithm design.</p><p>Drag the <b>n</b> slider and watch the purple platform explode while the coral cube never moves.</p>`,
        idea: "Drop constants and small terms: 3n + 5 is still O(n). Big-O is about the <b>shape</b> of growth.", metrics: m(null) },
      { label: "Double it", tag: "Recap", title: "The doubling test", n, shown: ["one", "log", "lin", "quad"], focus: null, doubled: true,
        body: `<p>When n doubles from ${n} to ${2 * n}:</p><p>O(1) stays <b>1</b> · O(log n) adds <b>+1</b> · O(n) <b>×2</b> · O(n²) <b>×4</b> (${n * n} → ${4 * n * n}).</p><p>At a million items that is the difference between instant and never finishing.</p>`,
        metrics: CLASSES.map((c) => ({ label: c.name + " @2n", value: c.f(2 * n), cls: c.id === "quad" ? "bad" : c.id === "one" ? "good" : "" })) },
    ];
  },

  render(s) {
    const n = s.n, L = CLASSES[1].f(n);
    const rows = { quad: 0, lin: n + 1.4, log: n + 4, one: n + 6.6 };
    const fit = makeFit([-3, 0, n + 0.2, n + 7.8, 1.4], { max: 1.15 });
    const items = [];
    const show = (id) => s.shown.includes(id);
    const colorFor = (id) => (s.focus && s.focus !== id ? "paper" : CLASSES.find((c) => c.id === id).color);

    // platforms
    items.push({ x: 0, y: 0, z: -1, svg: at("slab-quad", 0, 0, 0, show("quad") ? slab(n + 0.2, n + 0.2) : tile(n + 0.2, n + 0.2, "slab", { dash: true, opacity: 0.6 })) });
    for (const [id, len] of [["lin", n], ["log", L], ["one", 1]]) {
      const y = rows[id];
      if (s.shown.length === 0 && id !== "lin") continue;
      items.push({ x: 0, y, z: -1, svg: at("slab-" + id, 0, y, 0, show(id) || s.shown.length === 0 ? slab(len + 0.2, 1.2) : tile(len + 0.2, 1.2, "slab", { dash: true, opacity: 0.6 })) });
    }
    const cube = (key, x, y, color) => items.push({ x, y, svg: at(key, x, y, 0.35, box(0.8, 0.8, 0.8, color, { sw: 1.3 })) });
    if (s.shown.length === 0) for (let i = 0; i < n; i++) cube("lin-" + i, i + 0.2, rows.lin + 0.2, "paper");
    if (show("quad")) for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) cube(`q-${i}-${j}`, i + 0.2, j + 0.2, colorFor("quad"));
    if (show("lin")) for (let i = 0; i < n; i++) cube("lin-" + i, i + 0.2, rows.lin + 0.2, colorFor("lin"));
    if (show("log")) for (let i = 0; i < L; i++) cube("log-" + i, i + 0.2, rows.log + 0.2, colorFor("log"));
    if (show("one")) cube("one-0", 0.2, rows.one + 0.2, colorFor("one"));

    // labels (unscaled)
    let labels = "";
    const lab = (key, x, y, z, t, o) => { const [px, py] = fit.pt(x, y, z); labels += atPx(key, px, py, pill(t, o)); };
    if (s.shown.length === 0) lab("lbl-n", n / 2, rows.lin, 2.2, `n = ${n}`, { fill: "coral", color: "white" });
    const counts = { one: 1, log: L, lin: n, quad: n * n };
    for (const c of CLASSES) {
      if (!show(c.id)) continue;
      const yy = c.id === "quad" ? n * 0.5 : rows[c.id] + 0.6;
      const v = s.doubled ? (c.id === "one" ? "1 → 1" : c.id === "log" ? `${L} → ${L + 1}` : c.id === "lin" ? `${n} → ${2 * n}` : `${n * n} → ${4 * n * n}`) : `${counts[c.id]} step${counts[c.id] > 1 ? "s" : ""}`;
      lab("lbl-" + c.id, -0.4, yy, 0.3, `${c.name}  ${v}`, { fill: s.focus === c.id ? c.color : "paper", size: 11, anchor: "end" });
    }
    return svg(fit.wrap(layer(items)) + labels);
  },

  quiz: [
    { q: "An algorithm takes 3n + 20 steps. What is its Big-O?", options: ["O(3n + 20)", "O(n)", "O(1)", "O(n²)"], answer: 1, explain: "Constants and lower-order terms are dropped — only the growth shape matters." },
    { q: "Doubling n makes an O(n²) algorithm do how much more work?", options: ["Same", "2×", "4×", "n×"], answer: 2, explain: "(2n)² = 4n². Quadratic algorithms get four times slower when the input doubles." },
    { q: "Which grows the slowest?", options: ["O(n)", "O(log n)", "O(n log n)", "O(n²)"], answer: 1, explain: "Logarithmic time only adds one step every time n doubles." },
  ],
};
