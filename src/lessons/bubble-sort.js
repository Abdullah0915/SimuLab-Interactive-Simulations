/**
 * Lesson: Bubble Sort — neighbours swap until the largest values bubble up.
 * Steps are recorded while really sorting the array, so every frame is true.
 */
import { arrayScene, randomArray } from "../core/arrays.js";

export default {
  id: "bubble-sort",
  title: "Bubble Sort",
  summary: "Compare neighbours, swap if they're out of order, repeat until nothing moves.",
  level: "Beginner",
  minutes: 8,
  autoplayMs: 1100,
  keywords: ["swap", "comparison sort", "n squared", "stable"],
  params: { seed: 3, n: 7 },
  controls: [
    { type: "range", key: "n", label: "items", min: 4, max: 10 },
    { type: "button", label: "Shuffle", action: (p) => { p.seed = (p.seed * 17 + 5) % 9973; return p; } },
    { type: "button", label: "Worst case", ghost: true, action: (p) => { p.seed = -1; return p; } },
  ],
  learn: ["Comparing adjacent pairs", "How a swap moves values", "Why the largest value settles each pass", "Early exit and O(n²) cost"],
  learnAt: [1, 2, 6, 99],
  code: [
    "bubbleSort(a):",
    "  for pass = 1 to n - 1:",
    "    swapped = false",
    "    for j = 0 to n - pass - 1:",
    "      if a[j] > a[j + 1]:",
    "        swap(a[j], a[j + 1])",
    "        swapped = true",
    "    if not swapped: break   // already sorted",
  ],
  legend: [["#f6c872", "comparing"], ["#f19274", "swapping"], ["#a5d692", "in final place"]],
  statsTitle: "Work done",
  stats: (s) => [
    { label: "Comparisons", value: s.cmp, on: s.kind === "cmp" },
    { label: "Swaps", value: s.swaps, on: s.kind === "swap" },
    { label: "Passes", value: s.pass },
    { label: "Worst case comparisons", sub: "n(n−1)/2", value: (s.cells.length * (s.cells.length - 1)) / 2 },
  ],

  build(p) {
    const n = +p.n;
    const vals = p.seed === -1 ? Array.from({ length: n }, (_, i) => (n - i) * 9) : randomArray(n, p.seed, 60).map((v) => v + 5);
    let cells = vals.map((v, i) => ({ id: i, v }));
    const steps = [];
    let cmp = 0, swaps = 0, sorted = n;
    const snap = (extra) => ({ cells: cells.slice(), cmp, swaps, sortedFrom: sorted, pass: n - sorted, hi: [], kind: "", ...extra,
      metrics: [{ label: "comparisons", value: cmp }, { label: "swaps", value: swaps }, { label: "sorted", value: `${n - sorted}/${n}`, cls: n - sorted ? "good" : "" }] });
    steps.push(snap({ label: "Unsorted", tag: "Problem", title: "Put these columns in order", line: [0],
      body: `<p>${n} values, smallest should end on the left. Bubble sort only ever looks at <b>two neighbours</b> at a time.</p><p>Column height = value.</p>`,
      idea: "Big values “bubble” to the right, one swap at a time." }));
    for (let pass = 1; pass < n; pass++) {
      let swapped = false;
      for (let j = 0; j < n - pass; j++) {
        cmp++;
        const [a, b] = [cells[j].v, cells[j + 1].v];
        steps.push(snap({ hi: [j, j + 1], kind: "cmp", label: `${a} vs ${b}`, tag: "Step", title: `Compare a[${j}] = ${a} and a[${j + 1}] = ${b}`, line: [3, 4],
          body: a > b ? `<p><b>${a}</b> is bigger than <b>${b}</b> — they're in the wrong order.</p>` : `<p>${a} ≤ ${b} — already in order, leave them.</p>` }));
        if (a > b) {
          [cells[j], cells[j + 1]] = [cells[j + 1], cells[j]];
          swaps++; swapped = true;
          steps.push(snap({ hi: [j, j + 1], kind: "swap", label: "Swap", tag: "Technique", title: `Swap ${a} and ${b}`, line: [5, 6],
            body: `<p>${a} moves one place right. Keep carrying the larger value along — that's the “bubble”.</p>`, changed: [["mod", `${a} ↔ ${b}`]] }));
        }
      }
      sorted = n - pass;
      if (!swapped) {
        sorted = 0;
        steps.push(snap({ label: "Early exit", tag: "Insight", title: `Pass ${pass}: no swaps — done early`, line: [7],
          body: `<p>A full pass without a single swap means every neighbour pair is in order, so the whole array is sorted. We can stop.</p>`, idea: "This early exit makes bubble sort O(n) on already-sorted input." }));
        break;
      }
      steps.push(snap({ label: `Pass ${pass} done`, tag: "Insight", title: `Pass ${pass}: ${cells[n - pass].v} is in its final place`, line: [1],
        body: `<p>The largest unsorted value has bubbled all the way right. Next pass can stop one column earlier.</p>`, changed: [["add", `${cells[n - pass].v} settled`]] }));
    }
    sorted = 0;
    steps.push(snap({ label: "Sorted", tag: "Recap", title: "Sorted!", line: [],
      body: `<p>${cmp} comparisons and ${swaps} swaps for ${n} items. Worst case is n(n−1)/2 = ${(n * (n - 1)) / 2} comparisons — <b>O(n²)</b>.</p><p>Fine for tiny arrays, painful at scale. Race it against quick sort in the <a href="#/playground/sorting"><b>Playground</b></a>.</p>`,
      idea: "Bubble sort is <b>stable</b> and <b>in-place</b>, but its quadratic cost rules it out for big data." }));
    return steps;
  },

  render(s) {
    const n = s.cells.length;
    return arrayScene({
      cells: s.cells, bars: true, maxV: 75,
      color: (i) => (i >= s.sortedFrom ? "green" : s.hi.includes(i) ? (s.kind === "swap" ? "coral" : "amber") : "paper"),
      lift: (i) => (s.hi.includes(i) ? 0.35 : 0),
      pointers: s.hi.length ? [{ key: "j", at: s.hi[0], text: "j", fill: "amber" }, { key: "j1", at: s.hi[1], text: "j+1", fill: "amber" }] : [],
      tags: [{ key: "n", text: `n = ${n}` }],
    });
  },

  quiz: [
    { q: "After the first pass of bubble sort, what is guaranteed?", options: ["The smallest value is first", "The largest value is last", "Half the array is sorted", "Nothing"], answer: 1, explain: "The largest value is carried by swaps all the way to the right end." },
    { q: "Bubble sort's worst-case time complexity is…", options: ["O(n)", "O(n log n)", "O(n²)", "O(log n)"], answer: 2, explain: "Up to n−1 passes, each with up to n−1 comparisons." },
    { q: "Why can bubble sort finish in O(n) on sorted input?", options: ["It skips comparisons", "A pass with no swaps lets it stop early", "It uses binary search", "It cannot"], answer: 1, explain: "If a full pass makes no swaps, the array is already sorted, so it breaks out." },
  ],
};
