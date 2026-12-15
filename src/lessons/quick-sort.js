/**
 * Lesson: Quick Sort — partition around a pivot, then recurse on each side.
 * Uses the Lomuto partition scheme with the last element as the pivot.
 */
import { arrayScene, randomArray } from "../core/arrays.js";

export default {
  id: "quick-sort",
  title: "Quick Sort",
  summary: "Pick a pivot, push smaller values left and bigger right, then repeat on each side.",
  level: "Intermediate",
  minutes: 10,
  autoplayMs: 1200,
  keywords: ["partition", "pivot", "divide and conquer", "n log n", "recursion"],
  params: { seed: 21, n: 8 },
  controls: [
    { type: "range", key: "n", label: "items", min: 5, max: 10 },
    { type: "button", label: "Shuffle", action: (p) => { p.seed = (p.seed * 13 + 7) % 9973; return p; } },
  ],
  learn: ["Choosing a pivot", "Partitioning in a single pass", "Why the pivot lands in its final spot", "Recursion and O(n log n) average"],
  learnAt: [1, 3, 6, 99],
  code: [
    "quickSort(a, lo, hi):",
    "  if lo >= hi: return",
    "  pivot = a[hi]",
    "  p = lo                      // boundary of the small side",
    "  for i = lo to hi - 1:",
    "    if a[i] < pivot:",
    "      swap(a[i], a[p]);  p = p + 1",
    "  swap(a[p], a[hi])           // pivot to its final place",
    "  quickSort(a, lo, p - 1);  quickSort(a, p + 1, hi)",
  ],
  legend: [["#c9b9f2", "pivot"], ["#f6c872", "scanning"], ["#9fc6ee", "smaller than pivot"], ["#a5d692", "final place"]],
  statsTitle: "Work done",
  stats: (s) => [
    { label: "Comparisons", value: s.cmp, on: s.kind === "cmp" },
    { label: "Swaps", value: s.swaps, on: s.kind === "swap" },
    { label: "Recursion depth", value: s.depth },
    { label: "Pending ranges", sub: "call stack", value: s.stack },
  ],
  statsFoot: (s) => s.range ? `Working on a[${s.range[0]}..${s.range[1]}].` : "",

  build(p) {
    const n = +p.n;
    let cells = randomArray(n, p.seed, 60).map((v, i) => ({ id: i, v: v + 5 }));
    const steps = [], fixed = new Set();
    let cmp = 0, swaps = 0;
    const snap = (x) => ({ cells: cells.slice(), cmp, swaps, fixed: new Set(fixed), hi: [], kind: "", depth: 0, stack: 0, ...x,
      metrics: [{ label: "comparisons", value: cmp }, { label: "swaps", value: swaps }, { label: "placed", value: `${fixed.size}/${n}`, cls: fixed.size ? "good" : "" }] });
    const swap = (i, j) => { [cells[i], cells[j]] = [cells[j], cells[i]]; swaps++; };

    steps.push(snap({ label: "Unsorted", tag: "Problem", title: "Divide and conquer", line: [0],
      body: `<p>Quick sort doesn't compare neighbours. It picks one value — the <span class="hl">pivot</span> — and splits everything else into “smaller” and “bigger”.</p>`,
      idea: "After one partition the pivot is exactly where it belongs. Then each side is just a smaller version of the same problem." }));

    const todo = [[0, n - 1, 0]];
    let first = true;
    while (todo.length) {
      const [lo, hi, depth] = todo.pop();
      if (lo > hi) continue;
      if (lo === hi) { fixed.add(lo); steps.push(snap({ range: [lo, hi], depth, stack: todo.length, label: "Single item", tag: "Step", title: `a[${lo}] alone is already sorted`, line: [1], body: `<p>A range of one item needs no work.</p>` })); continue; }
      const pv = cells[hi].v;
      steps.push(snap({ range: [lo, hi], piv: hi, p: lo, depth, stack: todo.length, label: `Pivot ${pv}`, tag: "Technique", title: `Pivot = ${pv} (last item of a[${lo}..${hi}])`, line: [2, 3],
        body: `<p>${first ? "Take the last value as the pivot. " : ""}The boundary <b>p</b> starts at ${lo}: everything left of p will be smaller than ${pv}.</p>` }));
      first = false;
      let pp = lo;
      for (let i = lo; i < hi; i++) {
        cmp++;
        const v = cells[i].v;
        steps.push(snap({ range: [lo, hi], piv: hi, p: pp, i, hi: [i], kind: "cmp", depth, stack: todo.length, small: [lo, pp], label: `${v} < ${pv}?`, tag: "Step", title: `Is ${v} smaller than ${pv}?`, line: [4, 5],
          body: v < pv ? `<p>Yes — it belongs on the small side.</p>` : `<p>No — leave it where it is; it's on the big side.</p>` }));
        if (v < pv) {
          if (i !== pp) {
            swap(i, pp);
            steps.push(snap({ range: [lo, hi], piv: hi, p: pp, i, hi: [i, pp], kind: "swap", depth, stack: todo.length, small: [lo, pp + 1], label: "Swap left", tag: "Technique", title: `Swap ${v} into the small side`, line: [6],
              body: `<p>Swap a[${i}] with a[${pp}], then move the boundary right.</p>`, changed: [["mod", `${v} → index ${pp}`]] }));
          }
          pp++;
        }
      }
      if (pp !== hi) swap(pp, hi);
      fixed.add(pp);
      steps.push(snap({ range: [lo, hi], p: pp, hi: [pp], kind: "swap", depth, stack: todo.length + 2, small: [lo, pp], label: `Place ${pv}`, tag: "Insight", title: `Pivot ${pv} lands at index ${pp} — for good`, line: [7, 8],
        body: `<p>Everything left of ${pp} is smaller, everything right is bigger. ${pv} will never move again.</p><p>Now recurse on a[${lo}..${pp - 1}] and a[${pp + 1}..${hi}].</p>`, changed: [["add", `${pv} fixed at ${pp}`]] }));
      todo.push([pp + 1, hi, depth + 1], [lo, pp - 1, depth + 1]);
    }
    for (let i = 0; i < n; i++) fixed.add(i);
    steps.push(snap({ label: "Sorted", tag: "Recap", title: "Sorted!", line: [],
      body: `<p>${cmp} comparisons, ${swaps} swaps. On average each partition halves the problem, giving <b>O(n log n)</b>.</p><p>Worst case: always picking the smallest or largest value as the pivot degrades to O(n²) — that's why real libraries pick a random or median-of-three pivot.</p>`,
      idea: "Quick sort sorts in place and is cache-friendly, which is why it is often the fastest in practice." }));
    return steps;
  },

  render(s) {
    const inR = (i) => !s.range || (i >= s.range[0] && i <= s.range[1]);
    const ptr = [];
    if (s.piv != null) ptr.push({ key: "pivot", at: s.piv, text: "pivot", fill: "purple" });
    if (s.i != null) ptr.push({ key: "i", at: s.i, text: "i", fill: "amber", row: 1.2 });
    if (s.p != null && s.range) ptr.push({ key: "p", at: Math.min(s.p, s.cells.length - 1), text: "p", fill: "blue", row: s.p === s.i ? 2.4 : 0 });
    return arrayScene({
      cells: s.cells, bars: true, maxV: 70,
      color: (i) => (s.fixed.has(i) ? "green" : i === s.piv ? "purple" : s.hi.includes(i) ? (s.kind === "swap" ? "coral" : "amber") : s.small && i >= s.small[0] && i < s.small[1] ? "blue" : inR(i) ? "paper" : "gray"),
      lift: (i) => (s.hi.includes(i) ? 0.35 : inR(i) || s.fixed.has(i) ? 0 : -0.2),
      pointers: ptr,
      tags: s.range ? [{ key: "rng", text: `range ${s.range[0]}..${s.range[1]}` }] : [],
    });
  },

  quiz: [
    { q: "After partitioning, where is the pivot?", options: ["At index 0", "In its final sorted position", "Still at the end", "Anywhere"], answer: 1, explain: "All smaller values are left of it and all bigger values right of it, so it never moves again." },
    { q: "Quick sort's average time complexity is…", options: ["O(n)", "O(n log n)", "O(n²)", "O(log n)"], answer: 1, explain: "Balanced partitions give log n levels with O(n) work each." },
    { q: "Which pivot choice causes the O(n²) worst case on sorted input?", options: ["Random element", "Median of three", "Always the last element", "The true median"], answer: 2, explain: "On sorted data the last element is the maximum, so every partition peels off just one item." },
  ],
};
