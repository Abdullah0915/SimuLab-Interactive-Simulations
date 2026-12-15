/**
 * Course registry: tracks → chapters → lessons.
 *
 * ─── Lesson contract ────────────────────────────────────────────────────────
 * Every lesson module default-exports an object:
 *
 *   id, title, summary, level ("Beginner"|"Intermediate"|"Advanced"), minutes
 *   learn      : string[]            "You'll learn" checklist
 *   learnAt    : number[]            step index at which each item is ticked
 *   code?      : string[]            pseudocode lines (highlighted per step)
 *   params?    : object              default parameters for build()
 *   controls?  : Control[]           inputs rendered over the scene; editing
 *                                    them rebuilds the steps
 *   build(p)   : Step[]              the simulation, as a list of frames
 *   render(s,p): string              SVG/HTML markup for one frame
 *   mount?(el, s, p, api)            wire up interactive HTML scenes
 *   legend?    : [colour, label][]
 *   stats?(s)  : {label,sub,value,on}[]   side panel ("Steps taken" etc.)
 *   statsTitle?, statsFoot?(s)
 *   quiz       : {q, options, answer, explain}[]
 *
 * A Step is a plain object: { label, title, tag, body, idea?, changed?,
 * line?, metrics?, ...anything render() needs }.
 * Control: { type: "number"|"text"|"range"|"select"|"button", key?, label,
 *            min?, max?, step?, options?, action?(params) → params }
 * ────────────────────────────────────────────────────────────────────────────
 */
import bigO from "./big-o.js";
import binarySearch from "./binary-search.js";
import bubbleSort from "./bubble-sort.js";
import quickSort from "./quick-sort.js";
import stackQueue from "./stack-queue.js";
import hashTable from "./hash-table.js";
import bfs from "./bfs.js";
import dijkstra from "./dijkstra.js";
import requestLifecycle from "./request-lifecycle.js";
import loadBalancing from "./load-balancing.js";
import caching from "./caching.js";
import consistentHashing from "./consistent-hashing.js";
import hashing from "./hashing.js";
import blockchain from "./blockchain.js";
import proofOfWork from "./proof-of-work.js";

export const TRACKS = [
  {
    id: "algorithms", name: "Algorithms", color: "#e2694f", icon: "◆",
    blurb: "Data structures and algorithms, one animated step at a time.",
    chapters: [
      { id: "01", name: "Foundations", color: "#f19274", lessons: [bigO] },
      { id: "02", name: "Searching & Sorting", color: "#f6c872", lessons: [binarySearch, bubbleSort, quickSort] },
      { id: "03", name: "Data Structures", color: "#9fc6ee", lessons: [stackQueue, hashTable] },
      { id: "04", name: "Graphs", color: "#c9b9f2", lessons: [bfs, dijkstra] },
    ],
  },
  {
    id: "systems", name: "System Design", color: "#4f9a5b", icon: "▣",
    blurb: "From one server to millions of users — load balancers, caches and sharding.",
    chapters: [
      { id: "05", name: "Foundations", color: "#a5d692", lessons: [requestLifecycle] },
      { id: "06", name: "Scaling", color: "#7fc4a8", lessons: [loadBalancing, caching, consistentHashing] },
    ],
  },
  {
    id: "blockchain", name: "Bitcoin", color: "#d48a1e", icon: "⬡",
    blurb: "Real SHA-256, real chains, real proof-of-work — in your browser.",
    chapters: [
      { id: "07", name: "How Bitcoin Works", color: "#f6c872", lessons: [hashing, blockchain, proofOfWork] },
    ],
  },
];

/** Flat list of lessons with their track/chapter attached. */
export const LESSONS = [];
for (const t of TRACKS) for (const c of t.chapters) c.lessons.forEach((l, i) => {
  l.track = t.id; l.trackName = t.name; l.chapter = c; l.index = i; l.chapterSize = c.lessons.length;
  LESSONS.push(l);
});
export const byId = (id) => LESSONS.find((l) => l.id === id);
export const nextLesson = (id) => LESSONS[LESSONS.findIndex((l) => l.id === id) + 1];
