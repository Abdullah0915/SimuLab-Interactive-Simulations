/**
 * Lesson: Hash Tables — a hash function turns a key into a bucket index;
 * collisions are handled by chaining (items stack up in the same bucket).
 */
import { svg, box, at, atPx, pill, slab, tile, makeFit, layer, topText, text, puck } from "../core/iso.js";

const B = 7;
const COLORS = ["coral", "amber", "green", "blue", "purple", "red"];
const hash = (k) => [...k].reduce((a, c) => a + c.charCodeAt(0), 0);

export default {
  id: "hash-table",
  title: "Hash Tables",
  summary: "Turn a key into an address in one step — and see what happens when two keys collide.",
  level: "Intermediate",
  minutes: 8,
  autoplayMs: 2300,
  keywords: ["hash map", "dictionary", "collision", "chaining", "bucket", "load factor"],
  params: { keys: ["cat", "dog", "emu", "owl", "bee"], find: "owl", newKey: "" },
  controls: [
    { type: "text", key: "newKey", label: "Add key", redraw: true, toEnd: true, normalize: (p) => { const k = String(p.newKey).trim().toLowerCase().slice(0, 8); if (k && !p.keys.includes(k) && p.keys.length < 14) p.keys.push(k); p.newKey = ""; return p; } },
    { type: "text", key: "find", label: "Look up" },
    { type: "button", label: "Reset", ghost: true, action: (p) => { p.keys = ["cat", "dog", "emu", "owl", "bee"]; p.find = "owl"; return p; } },
  ],
  learn: ["What a hash function does", "Mapping a hash to a bucket with mod", "Collisions and chaining", "Average O(1) lookups and load factor"],
  learnAt: [1, 2, 5, 99],
  code: [
    "hash(key) = sum of character codes",
    "index = hash(key) mod 7",
    "put(key):",
    "  bucket[index].append(key)    // chain on collision",
    "get(key):",
    "  for each k in bucket[index]:",
    "    if k == key: return found",
    "  return not found",
  ],
  legend: [["#f6c872", "bucket being used"], ["#f19274", "key"], ["#a5d692", "match"]],
  statsTitle: "Table health",
  stats: (s) => {
    const n = s.buckets.reduce((a, b) => a + b.length, 0);
    return [
      { label: "Keys stored", value: n },
      { label: "Buckets", value: B },
      { label: "Load factor", sub: "keys / buckets", value: (n / B).toFixed(2), on: n / B > 0.75 },
      { label: "Longest chain", value: Math.max(...s.buckets.map((b) => b.length)) },
      { label: "Lookup comparisons", value: s.probes ?? "–", on: s.probes != null },
    ];
  },

  build(p) {
    const buckets = Array.from({ length: B }, () => []);
    const steps = [];
    const snap = (x) => ({ buckets: buckets.map((b) => b.slice()), ...x });
    steps.push(snap({ label: "Buckets", tag: "Problem", title: "Find anything in one step?", line: [],
      body: `<p>An array gives instant access <b>if you know the index</b>. A hash table invents the index from the key itself.</p><p>Here are ${B} empty buckets, numbered 0–${B - 1}.</p>`,
      idea: "Hash the key → get a number → use it as the array index.", metrics: [{ label: "buckets", value: B }, { label: "keys", value: 0 }] }));
    p.keys.forEach((k, idx) => {
      const h = hash(k), i = h % B;
      const item = { k, id: idx, c: COLORS[idx % COLORS.length] };
      const coll = buckets[i].length > 0;
      steps.push(snap({ flying: item, active: i, label: `hash("${k}")`, tag: "Technique", title: `hash("${k}") = ${h} → bucket ${h} mod ${B} = ${i}`, line: [0, 1],
        body: `<p>${[...k].map((c) => `'${c}'=${c.charCodeAt(0)}`).join(" + ")} = <b>${h}</b>.</p><p>${h} mod ${B} = <span class="hl">${i}</span>.</p>`,
        metrics: [{ label: "key", value: `"${k}"`, cls: "hot" }, { label: "hash", value: h }, { label: "index", value: i }] }));
      buckets[i].push(item);
      steps.push(snap({ active: i, label: coll ? "Collision!" : `Store in ${i}`, tag: coll ? "Tradeoff" : "Step", title: coll ? `Collision in bucket ${i} — chain it` : `Store "${k}" in bucket ${i}`, line: [2, 3],
        body: coll ? `<p>Bucket ${i} already holds ${buckets[i].slice(0, -1).map((x) => `"${x.k}"`).join(", ")}. Two different keys, same index: a <b>collision</b>.</p><p>With <b>chaining</b>, the bucket keeps a small list and we append.</p>` : `<p>Bucket ${i} was empty, so "${k}" goes straight in.</p>`,
        changed: [["add", `"${k}" → bucket ${i}`]], metrics: [{ label: "keys", value: idx + 1 }, { label: "load factor", value: ((idx + 1) / B).toFixed(2), cls: (idx + 1) / B > 0.75 ? "bad" : "" }] }));
    });
    const f = String(p.find || "").trim().toLowerCase();
    if (f) {
      const h = hash(f), i = h % B;
      steps.push(snap({ active: i, probe: -1, label: `get("${f}")`, tag: "Technique", title: `Look up "${f}": go straight to bucket ${i}`, line: [4, 1],
        body: `<p>hash("${f}") = ${h}, ${h} mod ${B} = <b>${i}</b>. No scanning of other buckets — we jump directly there.</p>`, probes: 0,
        metrics: [{ label: "lookup", value: `"${f}"`, cls: "hot" }, { label: "bucket", value: i }] }));
      const chain = buckets[i];
      let found = false;
      chain.forEach((it, j) => {
        if (found) return;
        const hit = it.k === f;
        steps.push(snap({ active: i, probe: j, hit, label: hit ? "Match" : `skip "${it.k}"`, tag: hit ? "Insight" : "Step", title: hit ? `"${it.k}" — found after ${j + 1} comparison${j ? "s" : ""}` : `"${it.k}" ≠ "${f}", keep walking the chain`, line: [5, 6], probes: j + 1,
          body: hit ? `<p>Found it. Even with collisions we only compared against the keys in <b>one</b> bucket.</p>` : `<p>Wrong key in the same bucket — that's the cost of a collision.</p>`,
          metrics: [{ label: "comparisons", value: j + 1, cls: hit ? "good" : "" }] }));
        if (hit) found = true;
      });
      if (!found) steps.push(snap({ active: i, label: "Not found", tag: "Recap", title: `"${f}" is not in the table`, line: [7], probes: chain.length,
        body: `<p>We checked the ${chain.length} key${chain.length === 1 ? "" : "s"} in bucket ${i} and stopped. No other bucket could contain it.</p>` }));
    }
    steps.push({ ...steps[steps.length - 1], label: "Load factor", tag: "Recap", title: "Average O(1) — if you keep it roomy", line: [],
      body: `<p>Lookups cost O(1) on average as long as chains stay short. When <b>keys / buckets</b> passes ~0.75, real hash tables <b>resize</b> (double the buckets and re-hash everything).</p><p>Add your own keys with the box under the scene and watch the chains grow.</p>`,
      idea: "A bad hash function that sends everything to one bucket turns a hash table into a slow O(n) list." });
    return steps;
  },

  render(s) {
    const fit = makeFit([-0.5, -0.5, B * 1.8 + 0.2, 7.5, 5], { max: 1.6, mx: 40, my: 40, dy: -10 });
    const items = [];
    for (let i = 0; i < B; i++) {
      const x = i * 1.8;
      items.push({ x, y: 0, z: -1, svg: at("b" + i, x, 0, 0, slab(1.6, 1.6, s.active === i ? "amber" : "slab", 0.3)) });
      s.buckets[i].forEach((it, j) => {
        const hit = s.probe === j && s.active === i;
        items.push({ x, y: 0, z: j, svg: at("k" + it.id, x + 0.15, 0.15, 0.3 + j * 0.62, box(1.3, 1.3, 0.55, hit ? (s.hit ? "green" : "amber") : it.c, { sw: 1.3 }) + topText(it.k, 1.3, 1.3, 0.55, { size: 11 })) });
      });
    }
    if (s.flying) items.push({ x: 4, y: 6, svg: at("k" + s.flying.id, B * 0.9 - 0.65, 5.9, 1.9, box(1.3, 1.3, 0.55, s.flying.c) + topText(s.flying.k, 1.3, 1.3, 0.55, { size: 11 })) });
    items.push({ x: 3, y: 5, z: -1, svg: at("hashfn", B * 0.9 - 1.3, 5.2, 0, puck("hash()", "mod 7", "purple", { w: 2.6 })) });

    let labels = "";
    for (let i = 0; i < B; i++) {
      const [px, py] = fit.pt(i * 1.8 + 0.8, 1.6, 0);
      labels += atPx("ix" + i, px, py + 18, text(`[${i}]`, { size: 11, color: s.active === i ? "text" : "muted" }));
    }
    if (s.active != null) {
      const [px, py] = fit.pt(s.active * 1.8 + 0.8, 0.8, 0.3 + Math.max(1, s.buckets[s.active].length) * 0.62 + 1.2);
      labels += atPx("arrow", px, py, pill(`bucket ${s.active}`, { fill: "amber", size: 11 }));
    }
    return svg(fit.wrap(layer(items)) + labels);
  },

  quiz: [
    { q: "What does `hash(key) mod buckets` give you?", options: ["The value", "A bucket index", "The number of keys", "A sorted order"], answer: 1, explain: "The modulo folds any hash number into the range 0 … buckets−1." },
    { q: "Two keys land in the same bucket. This is called…", options: ["Overflow", "A collision", "Rehashing", "Underflow"], answer: 1, explain: "Collisions are unavoidable; chaining or probing handles them." },
    { q: "Why do hash tables resize when the load factor gets high?", options: ["To save memory", "To keep chains short so lookups stay O(1)", "To sort the keys", "Because arrays can't grow"], answer: 1, explain: "More buckets spread keys out again, keeping the expected chain length constant." },
  ],
};
