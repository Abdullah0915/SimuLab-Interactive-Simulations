/**
 * Lesson: Dijkstra's Algorithm — shortest paths when roads have lengths.
 */
import { graphScene, NODES, neighbours, edgeKey } from "../core/graph.js";

export default {
  id: "dijkstra",
  title: "Dijkstra's Shortest Path",
  summary: "Always settle the closest unfinished node next — and relax its roads.",
  level: "Advanced",
  minutes: 11,
  autoplayMs: 1900,
  keywords: ["shortest path", "weighted graph", "priority queue", "relaxation", "greedy", "maps"],
  params: { start: "A", goal: "H" },
  controls: [
    { type: "select", key: "start", label: "From", options: Object.keys(NODES) },
    { type: "select", key: "goal", label: "To", options: Object.keys(NODES) },
  ],
  learn: ["Weighted edges and tentative distances", "Picking the closest node with a priority queue", "Relaxing an edge", "Reading the shortest path back"],
  learnAt: [1, 2, 3, 99],
  code: [
    "dijkstra(graph, s):",
    "  dist[*] = ∞;  dist[s] = 0;  pq = {s: 0}",
    "  while pq not empty:",
    "    u = pq.popMin()               // closest unsettled",
    "    for each (v, w) in neighbours(u):",
    "      if dist[u] + w < dist[v]:    // relax",
    "        dist[v] = dist[u] + w;  prev[v] = u",
    "        pq.push(v, dist[v])",
  ],
  legend: [["#f19274", "settling now"], ["#f6c872", "tentative"], ["#a5d692", "settled (final)"], ["#c9b9f2", "shortest path"]],
  statsTitle: "Distance table",
  stats: (s) => Object.keys(NODES).map((n) => ({ label: n, sub: s.prev[n] ? `via ${s.prev[n]}` : "", value: s.dist[n] === Infinity ? "∞" : s.dist[n], on: n === s.current || n === s.relaxed })),

  build(p) {
    const { start, goal } = p;
    const dist = {}, prev = {}, settled = new Set();
    for (const n of Object.keys(NODES)) dist[n] = Infinity;
    dist[start] = 0;
    const steps = [];
    const pq = () => Object.keys(NODES).filter((n) => !settled.has(n) && dist[n] < Infinity).sort((a, b) => dist[a] - dist[b] || a.localeCompare(b));
    const snap = (x) => ({ dist: { ...dist }, prev: { ...prev }, settled: new Set(settled), pq: pq(), ...x,
      metrics: [{ label: "settled", value: `${settled.size}/8` }, { label: `dist to ${goal}`, value: dist[goal] === Infinity ? "∞" : dist[goal], cls: settled.has(goal) ? "good" : "" }] });
    steps.push(snap({ label: "Weighted roads", tag: "Problem", title: `Cheapest route from ${start} to ${goal}?`, line: [],
      body: `<p>Now each road has a length. The route with the fewest hops is not always the shortest — BFS can't help here.</p>`,
      idea: "Dijkstra is greedy: the unsettled node with the smallest known distance can never get any closer, so lock it in." }));
    steps.push(snap({ label: "Initialise", tag: "Step", title: `Everything is ∞, except ${start} = 0`, line: [1],
      body: `<p>We know nothing yet, so every tentative distance is infinity. The start costs 0.</p>` }));
    while (pq().length) {
      const u = pq()[0];
      settled.add(u);
      steps.push(snap({ current: u, label: `Settle ${u}`, tag: "Technique", title: `Pop ${u} — closest unsettled at ${dist[u]}`, line: [2, 3],
        body: `<p>${u} has the smallest tentative distance (<b>${dist[u]}</b>). No other route can beat that, so it's final.</p>`, changed: [["add", `${u} settled at ${dist[u]}`]] }));
      for (const { v, w, key } of neighbours(u)) {
        if (settled.has(v)) continue;
        const cand = dist[u] + w;
        const better = cand < dist[v];
        const old = dist[v];
        if (better) { dist[v] = cand; prev[v] = u; }
        steps.push(snap({ current: u, relaxed: v, edge: key, better, label: better ? `${v} = ${cand}` : `${v} keeps ${old}`, tag: better ? "Insight" : "Step",
          title: better ? `Relax ${u}→${v}: ${dist[u]} + ${w} = ${cand} < ${old === Infinity ? "∞" : old}` : `${u}→${v}: ${dist[u]} + ${w} = ${cand} is not better than ${old}`, line: better ? [4, 5, 6, 7] : [4, 5],
          body: better ? `<p>Going through ${u} reaches ${v} for <b>${cand}</b>. Update the table and remember ${v} came from ${u}.</p>` : `<p>${v} already has a cheaper route (${old}). Ignore this road.</p>`,
          changed: better ? [["mod", `dist[${v}] → ${cand}`]] : [] }));
      }
    }
    const path = [];
    for (let n = goal; n; n = prev[n]) path.unshift(n);
    steps.push(snap({ path, label: "Shortest path", tag: "Recap", title: `${path.join(" → ")}  =  ${dist[goal]}`, line: [6],
      body: `<p>Follow <b>prev</b> pointers back from ${goal} to read the route. Total length <b>${dist[goal]}</b>, using ${path.length - 1} roads.</p><p>With a binary-heap priority queue Dijkstra runs in <b>O((V + E) log V)</b>. Pick other endpoints with the controls.</p>`,
      idea: "Dijkstra requires non-negative weights. Navigation apps use it (plus heuristics like A*) on graphs with millions of roads." }));
    return steps;
  },

  render(s) {
    const nodeColor = {}, badges = {}, badgeFill = {}, edgeColor = {};
    for (const n of Object.keys(NODES)) {
      nodeColor[n] = n === s.current ? "coral" : s.path?.includes(n) ? "purple" : s.settled.has(n) ? "green" : s.dist[n] < Infinity ? "amber" : "paper";
      badges[n] = s.dist[n] === Infinity ? "∞" : s.dist[n];
      badgeFill[n] = n === s.relaxed ? (s.better ? "amber" : "gray") : "paper";
    }
    for (const [n, from] of Object.entries(s.prev)) edgeColor[edgeKey(n, from)] = s.path ? "gray" : "blue";
    if (s.path) for (let i = 1; i < s.path.length; i++) edgeColor[edgeKey(s.path[i - 1], s.path[i])] = "purple";
    if (s.edge) edgeColor[s.edge] = s.better ? "coral" : "gray";
    return graphScene({ nodeColor, edgeColor, badges, badgeFill, weights: true, current: s.current,
      panel: s.pq.map((n) => ({ key: n, text: `${n}:${s.dist[n]}`, fill: n === s.current ? "coral" : "amber" })), panelTitle: "PRIORITY QUEUE" });
  },

  quiz: [
    { q: "Which node does Dijkstra settle next?", options: ["The newest one", "The unsettled node with the smallest tentative distance", "The node with most edges", "A random one"], answer: 1, explain: "That greedy choice is what guarantees the distance is final." },
    { q: "“Relaxing” an edge u→v means…", options: ["Deleting it", "Checking if going through u gives v a shorter distance", "Doubling its weight", "Marking v settled"], answer: 1, explain: "If dist[u] + w < dist[v], update dist[v] and prev[v]." },
    { q: "Dijkstra can give wrong answers when…", options: ["The graph has cycles", "Some edge weights are negative", "There are more than 100 nodes", "Weights are decimals"], answer: 1, explain: "A negative edge could make an already-settled node cheaper, breaking the greedy guarantee. Use Bellman–Ford instead." },
  ],
};
