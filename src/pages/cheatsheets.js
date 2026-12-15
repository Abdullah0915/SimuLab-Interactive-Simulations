/**
 * Cheatsheets — quick-reference tables for all three tracks.
 */
const cx = (t) => {
  const cls = /n²|2\^n|n!/.test(t) ? "r" : /n log n|\bn\b|O\(n\)|O\(V/.test(t) ? "y" : "g";
  return `<span class="cx ${cls}">${t}</span>`;
};

const SORTS = [
  ["Bubble sort", "O(n)", "O(n²)", "O(n²)", "O(1)", "Yes"],
  ["Insertion sort", "O(n)", "O(n²)", "O(n²)", "O(1)", "Yes"],
  ["Selection sort", "O(n²)", "O(n²)", "O(n²)", "O(1)", "No"],
  ["Merge sort", "O(n log n)", "O(n log n)", "O(n log n)", "O(n)", "Yes"],
  ["Quick sort", "O(n log n)", "O(n log n)", "O(n²)", "O(log n)", "No"],
  ["Heap sort", "O(n log n)", "O(n log n)", "O(n log n)", "O(1)", "No"],
];
const DS = [
  ["Array", "O(1)", "O(n)", "O(n)", "O(n)"],
  ["Stack / Queue", "O(n)", "O(n)", "O(1)", "O(1)"],
  ["Linked list", "O(n)", "O(n)", "O(1)", "O(1)"],
  ["Hash table", "—", "O(1)", "O(1)", "O(1)"],
  ["Binary search tree (balanced)", "O(log n)", "O(log n)", "O(log n)", "O(log n)"],
  ["Binary heap", "—", "O(n)", "O(log n)", "O(log n)"],
];
const GRAPH = [
  ["Breadth-first search", "O(V + E)", "Shortest path in unweighted graphs"],
  ["Depth-first search", "O(V + E)", "Cycle detection, topological sort"],
  ["Dijkstra (binary heap)", "O((V + E) log V)", "Shortest path, non-negative weights"],
  ["Bellman–Ford", "O(V · E)", "Negative weights, detects negative cycles"],
  ["Binary search", "O(log n)", "Sorted arrays, answer-space search"],
];
// Classic "latency numbers every programmer should know" (approximate, order of magnitude)
const LAT = [
  ["L1 cache reference", 0.5, "0.5 ns"],
  ["Main memory reference", 100, "100 ns"],
  ["Read 1 MB from memory", 3000, "3 µs"],
  ["SSD random read", 16000, "16 µs"],
  ["Redis / in-memory cache GET (same DC)", 200000, "~0.2 ms"],
  ["Round trip within a data centre", 500000, "0.5 ms"],
  ["Read 1 MB from SSD", 1000000, "1 ms"],
  ["Database query (indexed)", 5000000, "~5 ms"],
  ["Disk seek", 10000000, "10 ms"],
  ["Round trip California ↔ Europe", 150000000, "150 ms"],
];
const GLOSS = [
  ["Hash", "Fixed-size fingerprint of any data. SHA-256 gives 256 bits; changing one character changes ~half the bits."],
  ["Block", "A batch of transactions plus a header containing the previous block's hash, a timestamp and a nonce."],
  ["Nonce", "A number miners change over and over until the block hash falls below the target."],
  ["Target / difficulty", "The threshold a block hash must be under. Lower target ⇒ more leading zeros ⇒ more work."],
  ["Proof-of-work", "Evidence that expected work was done: easy to verify (one hash), expensive to produce (billions)."],
  ["Chain work", "Nodes follow the valid chain with the most accumulated work, not simply the longest."],
  ["Merkle root", "One hash that commits to every transaction in a block via a binary tree of hashes."],
  ["Confirmation", "Each block on top of yours. More confirmations ⇒ exponentially harder to rewrite history."],
];
const SD = [
  ["Load balancer", "Spreads requests across servers; enables horizontal scaling and failover."],
  ["Cache", "Keeps hot data in memory near the app. Watch hit ratio, TTLs and invalidation."],
  ["CDN", "Caches static files at edge locations close to users."],
  ["Replication", "Copies of data on several machines: more read throughput and durability."],
  ["Sharding", "Splits data across machines by key; consistent hashing limits movement on resize."],
  ["Queue", "Decouples producers from consumers and absorbs traffic spikes."],
  ["CAP theorem", "Under a network partition you choose consistency or availability."],
];

export function renderCheatsheets(app) {
  const max = Math.log10(LAT[LAT.length - 1][1]);
  app.innerHTML = `<div class="page">
    <div class="section-title" style="margin-top:6px"><h2 style="font-size:34px">Cheatsheets</h2><span>everything from the course, on one page</span></div>
    <div class="sheet-grid">
      <div class="card sheet" style="grid-column:1/-1"><div class="card-title"><span class="dotc"></span>Sorting algorithms</div>
        <table><tr><th>Algorithm</th><th>Best</th><th>Average</th><th>Worst</th><th>Memory</th><th>Stable</th></tr>
        ${SORTS.map((r) => `<tr><td><b>${r[0]}</b></td>${r.slice(1, 5).map((c) => `<td>${cx(c)}</td>`).join("")}<td>${r[5]}</td></tr>`).join("")}</table></div>
      <div class="card sheet"><div class="card-title"><span class="dotc"></span>Data structures (average)</div>
        <table><tr><th>Structure</th><th>Access</th><th>Search</th><th>Insert</th><th>Delete</th></tr>
        ${DS.map((r) => `<tr><td><b>${r[0]}</b></td>${r.slice(1).map((c) => `<td>${c === "—" ? "—" : cx(c)}</td>`).join("")}</tr>`).join("")}</table></div>
      <div class="card sheet"><div class="card-title"><span class="dotc"></span>Search & graph algorithms</div>
        <table><tr><th>Algorithm</th><th>Time</th><th>Use it for</th></tr>
        ${GRAPH.map((r) => `<tr><td><b>${r[0]}</b></td><td>${cx(r[1])}</td><td>${r[2]}</td></tr>`).join("")}</table></div>
      <div class="card sheet" style="grid-column:1/-1"><div class="card-title"><span class="dotc" style="background:#4f9a5b"></span>Latency numbers (log scale, approximate)</div>
        <table><tr><th style="width:36%">Operation</th><th style="width:12%">Time</th><th></th></tr>
        ${LAT.map((r) => `<tr><td>${r[0]}</td><td><b>${r[2]}</b></td><td><div class="lat-bar" style="width:${Math.max(1, ((Math.log10(r[1]) + 1) / (max + 1)) * 100)}%;background:#4f9a5b"></div></td></tr>`).join("")}</table></div>
      <div class="card sheet"><div class="card-title"><span class="dotc" style="background:#4f9a5b"></span>System design building blocks</div>
        <table>${SD.map((r) => `<tr><td style="width:34%"><b>${r[0]}</b></td><td>${r[1]}</td></tr>`).join("")}</table></div>
      <div class="card sheet"><div class="card-title"><span class="dotc" style="background:#d48a1e"></span>Bitcoin glossary</div>
        <table>${GLOSS.map((r) => `<tr><td style="width:30%"><b>${r[0]}</b></td><td>${r[1]}</td></tr>`).join("")}</table></div>
    </div>
  </div>`;
  return null;
}
