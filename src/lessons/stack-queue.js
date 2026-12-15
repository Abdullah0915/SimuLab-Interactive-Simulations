/**
 * Lesson: Stacks & Queues — the same operations applied to a LIFO stack and a
 * FIFO queue side by side, so the difference in what comes out is obvious.
 */
import { svg, box, at, atPx, pill, slab, makeFit, layer, topText, text } from "../core/iso.js";

const COLORS = ["coral", "amber", "green", "blue", "purple", "red"];
const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

export default {
  id: "stack-queue",
  title: "Stacks & Queues",
  summary: "Same items in, different items out: last-in-first-out vs first-in-first-out.",
  level: "Beginner",
  minutes: 6,
  autoplayMs: 2200,
  keywords: ["lifo", "fifo", "push", "pop", "enqueue", "dequeue", "undo", "bfs"],
  params: { ops: ["add", "add", "add", "remove", "add", "remove", "remove"] },
  controls: [
    { type: "button", label: "+ push / enqueue", toEnd: true, action: (p) => { if (p.ops.length < 24) p.ops.push("add"); return p; } },
    { type: "button", label: "− pop / dequeue", toEnd: true, ghost: true, action: (p) => { p.ops.push("remove"); return p; } },
    { type: "button", label: "Reset", ghost: true, action: (p) => { p.ops = ["add", "add", "add", "remove", "add", "remove", "remove"]; return p; } },
  ],
  learn: ["LIFO: the stack's top is the only door", "FIFO: queues serve in arrival order", "Both operations are O(1)", "Where each one shows up in real systems"],
  learnAt: [4, 4, 6, 99],
  code: [
    "stack.push(x)      // put on top",
    "stack.pop()        // take from top     O(1)",
    "",
    "queue.enqueue(x)   // join at the back",
    "queue.dequeue()    // leave from front  O(1)",
  ],
  legend: [["#f19274", "items"], ["#ddd3c4", "removed"]],
  statsTitle: "Output order",
  stats: (s) => [
    { label: "Stack popped", sub: "LIFO", value: s.outS.join(" ") || "–", on: s.kind === "remove" },
    { label: "Queue served", sub: "FIFO", value: s.outQ.join(" ") || "–", on: s.kind === "remove" },
    { label: "Size", value: s.stack.length },
  ],

  build(p) {
    const stack = [], queue = [], outS = [], outQ = [];
    let next = 0;
    const steps = [];
    const snap = (x) => ({ stack: stack.slice(), queue: queue.slice(), outS: outS.slice(), outQ: outQ.slice(), ...x,
      metrics: [{ label: "stack top", value: stack.at(-1)?.l ?? "∅" }, { label: "queue front", value: queue[0]?.l ?? "∅" }, { label: "size", value: stack.length }] });
    steps.push(snap({ label: "Two containers", tag: "Problem", title: "Where does the next item come from?", line: [],
      body: `<p>A <b>stack</b> is a pile of plates: you add and remove at the top. A <b>queue</b> is a line at a counter: join at the back, leave from the front.</p><p>We'll apply the exact same operations to both.</p>`,
      idea: "The only difference is <b>which end</b> items leave from — and that changes everything." }));
    for (const op of p.ops) {
      if (op === "add") {
        const it = { l: LETTERS[next % 26], c: COLORS[next % COLORS.length], id: next };
        next++;
        stack.push(it); queue.push(it);
        steps.push(snap({ kind: "add", item: it, label: `add ${it.l}`, tag: "Step", title: `push(${it.l}) and enqueue(${it.l})`, line: [0, 3],
          body: `<p><b>${it.l}</b> lands on top of the stack and at the back of the queue.</p>`, changed: [["add", `${it.l} added to both`]] }));
      } else {
        if (!stack.length) {
          steps.push(snap({ kind: "empty", label: "empty!", tag: "Problem", title: "Underflow: nothing to remove", line: [1, 4],
            body: `<p>Both are empty. Real code must check <code class="inline">isEmpty()</code> first or it will crash.</p>` }));
          continue;
        }
        const a = stack.pop(), b = queue.shift();
        outS.push(a.l); outQ.push(b.l);
        steps.push(snap({ kind: "remove", outA: a, outB: b, label: `remove`, tag: "Insight", title: `pop() → ${a.l}   ·   dequeue() → ${b.l}`, line: [1, 4],
          body: a.l === b.l ? `<p>Only one item was inside, so both gave back <b>${a.l}</b>.</p>` : `<p>The stack returns the <b>newest</b> item, <b>${a.l}</b>. The queue returns the <b>oldest</b>, <b>${b.l}</b>.</p>`,
          changed: [["rem", `stack lost ${a.l}`], ["rem", `queue lost ${b.l}`]] }));
      }
    }
    steps.push({ ...steps[steps.length - 1], label: "Where they live", tag: "Recap", title: "Where you meet them", line: [0, 1, 3, 4], kind: "",
      body: `<p><b>Stacks:</b> undo history, the browser back button, function calls, depth-first search.</p><p><b>Queues:</b> print jobs, message brokers, request buffers in a server, breadth-first search.</p><p>Use the buttons under the scene to push and pop your own items.</p>`,
      idea: "Both give O(1) add and remove — pick by the order you need things back." });
    return steps;
  },

  render(s) {
    const fit = makeFit([-0.5, -0.5, 14.5, 7.5, 5], { max: 1.6, mx: 30, my: 40 });
    const items = [];
    // stack platform
    items.push({ x: -1, y: -1, svg: at("sbase", 0, 0, 0, slab(3, 3, "slab", 0.35)) });
    s.stack.forEach((it, k) => items.push({ x: 0.4, y: 0.4, z: k, svg: at("s" + it.id, 0.4, 0.4, 0.35 + k * 0.75, box(2.2, 2.2, 0.6, it.c) + topText(it.l, 2.2, 2.2, 0.6, { size: 16 })) }));
    // queue conveyor
    items.push({ x: 4.6, y: 0, z: -1, svg: at("qbase", 4.6, 0.2, 0, slab(9.6, 2.6, "slab", 0.35)) });
    s.queue.forEach((it, k) => items.push({ x: 5 + k * 1.5, y: 0.6, svg: at("q" + it.id, 5 + k * 1.5, 0.6, 0.35, box(1.2, 1.8, 1.0, it.c) + topText(it.l, 1.2, 1.8, 1.0, { size: 15 })) }));
    // outputs
    if (s.outA) items.push({ x: 0.4, y: 5, svg: at("s" + s.outA.id, 0.4, 5, 0, box(2.2, 2.2, 0.6, "gray") + topText(s.outA.l, 2.2, 2.2, 0.6, { size: 16 })) });
    if (s.outB) items.push({ x: 2.8, y: 5, svg: at("q" + s.outB.id, 2.6, 5.8, 0, box(1.2, 1.8, 1.0, "gray") + topText(s.outB.l, 1.2, 1.8, 1.0, { size: 15 })) });

    let labels = "";
    const L = (key, x, y, z, inner) => { const [px, py] = fit.pt(x, y, z); labels += atPx(key, px, py, inner); };
    L("stitle", 0, 3, 0, pill("STACK · LIFO", { size: 11, dy: 4, anchor: "end" }));
    L("qtitle", 14.2, 2.8, 0, pill("QUEUE · FIFO", { size: 11, dy: 18 }));
    if (s.stack.length) L("top", 1.5, 1.5, 0.35 + s.stack.length * 0.75 + 0.6, pill("top", { fill: "coral", size: 11, dy: -14 }));
    if (s.queue.length) {
      L("front", 5.6, 0.9, 1.6, pill("front", { fill: "blue", size: 11, dy: -10 }));
      if (s.queue.length > 1) L("back", 5.6 + (s.queue.length - 1) * 1.5, 0.9, 1.6, pill("back", { fill: "paper", size: 11, dy: -10 }));
    }
    if (s.outA) L("outS", 1.5, 7.4, 0, pill(`pop() → ${s.outA.l}`, { fill: "coral", size: 11, dy: 14 }));
    if (s.outB) L("outQ", 3.2, 7.8, 0, pill(`dequeue() → ${s.outB.l}`, { fill: "blue", size: 11, dy: 30 }));
    if (!s.stack.length && !s.outA) L("empty", 1.5, 1.5, 1.2, text("empty", { color: "muted", size: 11 }));
    return svg(fit.wrap(layer(items)) + labels);
  },

  quiz: [
    { q: "Push A, B, C onto a stack, then pop once. What comes out?", options: ["A", "B", "C", "Nothing"], answer: 2, explain: "Last in, first out: C was added last." },
    { q: "Enqueue A, B, C, then dequeue once. What comes out?", options: ["A", "B", "C", "Nothing"], answer: 0, explain: "First in, first out: A has waited longest." },
    { q: "Which structure does breadth-first search use?", options: ["Stack", "Queue", "Hash table", "Heap"], answer: 1, explain: "BFS explores nodes in the order they were discovered — FIFO." },
  ],
};
