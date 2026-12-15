/**
 * Lesson: Caching — an LRU cache in front of a slow database.
 * The request sequence and cache size are editable; every hit, miss and
 * eviction is computed by a real LRU.
 */
import { svg, at, atPx, pill, server, database, slab, box, topText, wire, makeFit, layer, text } from "../core/iso.js";

const HIT_MS = 2, MISS_MS = 52;
const KCOL = ["coral", "amber", "green", "blue", "purple", "red", "gray"];

export default {
  id: "caching",
  title: "Caching with LRU",
  summary: "Keep hot data in memory, skip the slow trip to the database — and decide what to forget.",
  level: "Intermediate",
  minutes: 9,
  autoplayMs: 2000,
  keywords: ["cache", "lru", "redis", "memcached", "hit ratio", "eviction", "cache aside"],
  params: { seq: "1 2 1 3 4 1 2 5 1", cap: 3 },
  controls: [
    { type: "text", key: "seq", label: "Requests (user ids)" },
    { type: "range", key: "cap", label: "Cache slots", min: 1, max: 5 },
  ],
  learn: ["Cache-aside: check the cache first", "Hits vs misses and why they matter", "LRU eviction when the cache is full", "Hit ratio and average latency"],
  learnAt: [1, 2, 6, 99],
  code: [
    "get(id):",
    "  if id in cache:               // HIT  ~2 ms",
    "    cache.markRecent(id);  return cache[id]",
    "  row = db.query(id)            // MISS ~50 ms",
    "  if cache.full():",
    "    cache.evict(leastRecentlyUsed)",
    "  cache[id] = row",
    "  return row",
  ],
  legend: [["#a5d692", "hit"], ["#ee8070", "miss"], ["#ddd3c4", "evicted"]],
  statsTitle: "Cache performance",
  stats: (s) => [
    { label: "Hits", value: s.hits, on: s.kind === "hit" },
    { label: "Misses", value: s.misses, on: s.kind === "miss" },
    { label: "Hit ratio", value: s.hits + s.misses ? Math.round((100 * s.hits) / (s.hits + s.misses)) + "%" : "–" },
    { label: "Avg latency", value: s.hits + s.misses ? Math.round(s.totalMs / (s.hits + s.misses)) + " ms" : "–" },
    { label: "Without cache", value: MISS_MS + " ms" },
  ],

  build(p) {
    const cap = +p.cap;
    const seq = String(p.seq).split(/[\s,]+/).filter(Boolean).slice(0, 16).map((x) => x.replace(/[^\w]/g, "").slice(0, 3)).filter(Boolean);
    const cache = []; // most recent first
    let hits = 0, misses = 0, totalMs = 0;
    const steps = [];
    const colorOf = (k) => KCOL[(parseInt(k, 36) || 0) % KCOL.length];
    const snap = (x) => ({ cache: cache.slice(), hits, misses, totalMs, cap, ...x,
      metrics: [{ label: "hits", value: hits, cls: x.kind === "hit" ? "good" : "" }, { label: "misses", value: misses, cls: x.kind === "miss" ? "bad" : "" },
        { label: "hit ratio", value: hits + misses ? Math.round((100 * hits) / (hits + misses)) + "%" : "—" }, { label: "this request", value: x.ms ? x.ms + " ms" : "—", cls: x.kind === "hit" ? "good" : x.kind === "miss" ? "bad" : "" }] });
    steps.push(snap({ label: "Slow database", tag: "Problem", title: "Every page asks the database the same thing", line: [],
      body: `<p>The database is reliable but slow: about <b>${MISS_MS} ms</b> per query. Popular users get looked up again and again.</p><p>A <b>cache</b> keeps recent answers in memory, where reads take ~${HIT_MS} ms.</p>`,
      idea: `This cache holds only <b>${cap}</b> item${cap > 1 ? "s" : ""}. When it's full, it evicts the <b>least recently used</b> one.` }));
    for (const k of seq) {
      const key = { k, c: colorOf(k) };
      const at = cache.findIndex((x) => x.k === k);
      if (at >= 0) {
        hits++; totalMs += HIT_MS;
        const [it] = cache.splice(at, 1); cache.unshift(it);
        steps.push(snap({ req: key, kind: "hit", ms: HIT_MS, label: `GET ${k} ✓`, tag: "Insight", title: `GET user:${k} → cache HIT (${HIT_MS} ms)`, line: [0, 1, 2],
          body: `<p>user:${k} is already in memory. Answer in <b>${HIT_MS} ms</b> — the database never hears about it.</p><p>It moves to the front: now the <b>most recently used</b>.</p>`, changed: [["mod", `user:${k} → most recent`]] }));
      } else {
        misses++; totalMs += MISS_MS;
        let evicted = null;
        if (cache.length >= cap) evicted = cache.pop();
        cache.unshift(key);
        steps.push(snap({ req: key, kind: "miss", ms: MISS_MS, evicted, label: `GET ${k} ✗`, tag: evicted ? "Tradeoff" : "Step", title: `GET user:${k} → MISS${evicted ? `, evict user:${evicted.k}` : ""}`, line: evicted ? [3, 4, 5, 6] : [3, 6, 7],
          body: `<p>Not in the cache, so we pay the full <b>${MISS_MS} ms</b> database query, then store the answer for next time.</p>${evicted ? `<p>The cache was full. user:${evicted.k} hadn't been used for the longest time, so it's <b>evicted</b>.</p>` : ""}`,
          changed: [["add", `user:${k} cached`], ...(evicted ? [["rem", `user:${evicted.k} evicted`]] : [])] }));
      }
    }
    steps.push({ ...steps[steps.length - 1], req: null, kind: "", ms: 0, evicted: null, label: "Recap", tag: "Recap", title: `${hits} hits, ${misses} misses`, line: [],
      body: `<p>Average latency fell from ${MISS_MS} ms to <b>${hits + misses ? Math.round(totalMs / (hits + misses)) : 0} ms</b>.</p><p>Edit the request list or the number of slots under the scene: bigger caches and repeated keys raise the hit ratio.</p>`,
      idea: "The hard parts of caching are freshness (when to invalidate) and sizing — not the lookup itself." });
    return steps;
  },

  render(s) {
    const fit = makeFit([-0.5, -0.5, 17, 9, 4], { max: 1.15, mx: 30, my: 50 });
    const items = [
      { x: 0, y: 3, svg: at("app", 0, 3, 0, server("purple", { h: 2.2, stripes: 2 })) },
      { x: 13, y: 0, svg: at("db", 13.5, 0.3, 0, database(s.kind === "miss" ? "red" : "amber")) },
      { x: 5, y: 5, z: -1, svg: at("cslab", 5, 5.2, 0, slab(s.cap * 1.7 + 0.5, 2.3, "green", 0.4)) },
    ];
    s.cache.forEach((it, i) => {
      const hit = s.kind === "hit" && s.req?.k === it.k;
      items.push({ x: 5.4 + i * 1.7, y: 5.6, svg: at("k" + it.k, 5.4 + i * 1.7, 5.6, 0.4, box(1.4, 1.4, hit ? 1.3 : 0.9, hit ? "green" : it.c) + topText(it.k, 1.4, 1.4, hit ? 1.3 : 0.9, { size: 15 })) });
    });
    if (s.evicted) items.push({ x: 5.4 + s.cap * 1.7 + 2, y: 9, svg: at("k" + s.evicted.k, 5.4 + s.cap * 1.7 + 1.2, 8.6, 0, `<g opacity=".55">${box(1.4, 1.4, 0.9, "gray") + topText(s.evicted.k, 1.4, 1.4, 0.9, { size: 15 })}</g>`) });

    let wires = wire("ac", [[1.4, 5.4, 0.3], [5.4, 6.4, 0.3]], { dash: "6 6", opacity: 0.4 }) + wire("ad", [[2.4, 3.6, 0.3], [13.8, 1.4, 0.3]], { dash: "6 6", opacity: 0.4 });
    if (s.kind === "hit") wires += wire("hit", [[1.4, 5.4, 0.3], [5.4, 6.4, 0.3]], { color: "green", width: 3, flow: true, dash: "6 6", packets: 2, packetColor: "green", dur: 0.9 });
    if (s.kind === "miss") wires += wire("miss", [[2.4, 3.6, 0.3], [13.8, 1.4, 0.3]], { color: "red", width: 3, flow: true, dash: "6 6", packets: 2, packetColor: "red", dur: 2.2 });

    let labels = "";
    const L = (key, x, y, z, inner) => { const [px, py] = fit.pt(x, y, z); labels += atPx(key, px, py, inner); };
    L("appl", 1.2, 5.6, 0, pill("app server", { size: 11, dy: 18 }));
    L("dbl", 14.7, 2.7, 0, pill(`database · ${MISS_MS} ms`, { size: 11, dy: 18 }));
    L("cl", 5 + s.cap * 0.85, 7.5, 0, pill(`LRU cache · ${s.cap} slot${s.cap > 1 ? "s" : ""} · ${HIT_MS} ms`, { size: 11, dy: 44, fill: "green" }));
    if (s.cache.length) {
      L("mru", 6.1, 7.5, 0, text("↑ newest", { size: 10, color: "muted", dy: 14 }));
      if (s.cache.length === s.cap && s.cap > 1) L("lru", 6.1 + (s.cap - 1) * 1.7, 7.5, 0, text("↑ evict next", { size: 10, color: "muted", dy: 14 }));
    }
    if (s.req) L("req", 1.2, 4.2, 3.2, pill(`GET user:${s.req.k}`, { fill: s.kind === "hit" ? "green" : "red", dy: -14 }));
    if (s.evicted) L("ev", 5.4 + s.cap * 1.7 + 1.9, 10, 0, pill("evicted", { size: 10, dy: 14 }));
    return svg(fit.wrap(wires + layer(items)) + labels);
  },

  quiz: [
    { q: "In cache-aside, what happens on a miss?", options: ["Return an error", "Read from the database, then store the result in the cache", "Clear the cache", "Retry the cache"], answer: 1, explain: "The app fills the cache lazily, so the next read is a hit." },
    { q: "The cache is full. Which item does LRU evict?", options: ["The newest", "The one used longest ago", "The largest", "A random one"], answer: 1, explain: "Least Recently Used bets that old items are least likely to be needed soon." },
    { q: "Hit ratio 80%, hit = 2 ms, miss = 52 ms. Average latency?", options: ["2 ms", "12 ms", "27 ms", "52 ms"], answer: 1, explain: "0.8 × 2 + 0.2 × 52 = 1.6 + 10.4 = 12 ms." },
  ],
};
