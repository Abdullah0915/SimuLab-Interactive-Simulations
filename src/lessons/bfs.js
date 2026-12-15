/**
 * Lesson: Breadth-First Search — explore a graph ring by ring using a queue.
 */
import { graphScene, NODES, neighbours } from "../core/graph.js";

export default {
  id: "bfs",
  title: "Breadth-First Search",
  summary: "Explore a graph in rings: every node one hop away, then two hops, then three.",
  level: "Intermediate",
  minutes: 9,
  autoplayMs: 1700,
  keywords: ["graph traversal", "queue", "shortest path", "unweighted", "levels"],
  params: { start: "A" },
  controls: [{ type: "select", key: "start", label: "Start at", options: Object.keys(NODES) }],
  learn: ["Graphs: nodes and edges", "Using a queue to explore in order", "Marking nodes as seen", "Fewest-hop paths in O(V + E)"],
  learnAt: [0, 2, 3, 99],
  code: [
    "bfs(graph, start):",
    "  queue = [start];  seen = {start};  dist[start] = 0",
    "  while queue not empty:",
    "    u = queue.dequeue()",
    "    for each v in neighbours(u):",
    "      if v not in seen:",
    "        seen.add(v);  dist[v] = dist[u] + 1",
    "        queue.enqueue(v)",
  ],
  legend: [["#f19274", "current"], ["#f6c872", "in queue (frontier)"], ["#a5d692", "done"], ["#9fc6ee", "BFS tree edge"]],
  statsTitle: "Hops from start",
  stats: (s) => Object.keys(NODES).map((n) => ({ label: n, sub: s.order.includes(n) ? `#${s.order.indexOf(n) + 1} visited` : "", value: s.dist[n] ?? "∞", on: n === s.current })),

  build(p) {
    const start = p.start;
    const dist = { [start]: 0 }, seen = new Set([start]), done = new Set(), tree = {}, order = [];
    const queue = [start];
    const steps = [];
    const snap = (x) => ({ dist: { ...dist }, seen: new Set(seen), done: new Set(done), tree: { ...tree }, queue: queue.slice(), order: order.slice(), ...x,
      metrics: [{ label: "visited", value: `${done.size}/${Object.keys(NODES).length}` }, { label: "queue", value: queue.length }, { label: "level", value: x.current ? dist[x.current] : 0 }] });
    steps.push(snap({ label: "The graph", tag: "Problem", title: "Visit every node, nearest first", line: [],
      body: `<p>8 places joined by roads. We want to reach every node from <b>${start}</b> — and know how many hops each one is.</p>`,
      idea: "BFS uses a <b>queue</b>: nodes discovered first get explored first, so it moves outward in rings." }));
    steps.push(snap({ current: null, label: `Start at ${start}`, tag: "Step", title: `Put ${start} in the queue`, line: [1],
      body: `<p>${start} is 0 hops from itself. Mark it seen so we never add it twice.</p>`, changed: [["add", `queue = [${start}]`]] }));
    while (queue.length) {
      const u = queue.shift();
      order.push(u);
      const found = [];
      steps.push(snap({ current: u, label: `Visit ${u}`, tag: "Step", title: `Dequeue ${u} (distance ${dist[u]})`, line: [2, 3],
        body: `<p>Take the oldest node from the front of the queue: <b>${u}</b>. Now look at its neighbours: ${neighbours(u).map((n) => n.v).join(", ")}.</p>` }));
      for (const { v, key } of neighbours(u)) {
        if (seen.has(v)) continue;
        seen.add(v); dist[v] = dist[u] + 1; tree[key] = true; queue.push(v); found.push(v);
        steps.push(snap({ current: u, newNode: v, label: `Found ${v}`, tag: "Technique", title: `Discover ${v} — ${dist[v]} hop${dist[v] > 1 ? "s" : ""} away`, line: [5, 6, 7],
          body: `<p>${v} hasn't been seen. Its distance is ${dist[u]} + 1 = <b>${dist[v]}</b>. Enqueue it at the back.</p>`, changed: [["add", `${v} enqueued`]] }));
      }
      done.add(u);
      if (!found.length) steps.push(snap({ current: u, label: `${u} done`, tag: "Step", title: `${u}: nothing new`, line: [4, 5], body: `<p>All of ${u}'s neighbours were already seen. Move on.</p>` }));
    }
    steps.push(snap({ current: null, label: "Done", tag: "Recap", title: "Every node reached, ring by ring", line: [],
      body: `<p>Visit order: <b>${order.join(" → ")}</b>. The blue edges form the <b>BFS tree</b>: following it back gives the fewest-hop path to any node.</p><p>Each node and edge is handled once: <b>O(V + E)</b>.</p>`,
      idea: "BFS finds shortest paths only when every edge costs the same. Different road lengths need Dijkstra — next lesson." }));
    return steps;
  },

  render(s) {
    const nodeColor = {}, badges = {}, badgeFill = {};
    for (const n of Object.keys(NODES)) {
      nodeColor[n] = n === s.current ? "coral" : s.done.has(n) ? "green" : s.queue.includes(n) ? "amber" : "paper";
      if (s.dist[n] != null) { badges[n] = `d=${s.dist[n]}`; badgeFill[n] = n === s.newNode ? "amber" : "paper"; }
    }
    const edgeColor = {};
    for (const k of Object.keys(s.tree)) edgeColor[k] = "blue";
    return graphScene({ nodeColor, edgeColor, badges, badgeFill, current: s.current, panel: s.queue.map((q) => ({ key: q, text: q, fill: q === s.newNode ? "coral" : "amber" })), panelTitle: "QUEUE →" });
  },

  quiz: [
    { q: "Which data structure drives BFS?", options: ["Stack", "Queue", "Priority queue", "Hash table only"], answer: 1, explain: "First discovered, first explored — a FIFO queue keeps the rings in order." },
    { q: "Why mark nodes as seen when they're enqueued?", options: ["To sort them", "So no node is added to the queue twice", "To save the weights", "It isn't needed"], answer: 1, explain: "Without it, nodes reachable from many neighbours would be queued repeatedly — or loop forever on cycles." },
    { q: "BFS gives shortest paths when…", options: ["Edges have different weights", "All edges cost the same", "The graph is a tree only", "Never"], answer: 1, explain: "It minimises hop count, which equals distance only if every edge has the same cost." },
  ],
};
