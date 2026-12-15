/**
 * Playground: Sorting Race — run up to four sorting algorithms on the same
 * array, side by side, and count comparisons and writes as they go.
 *
 * Each algorithm is a generator that yields operations:
 *   ["cmp", i, j]   compare a[i] and a[j]
 *   ["swap", i, j]  swap them
 *   ["set", i, v]   write v into a[i]
 * The runner applies a fixed number of operations per frame to every lane,
 * so "who finishes first" is a fair race in operation count.
 */
import { confetti } from "../core/quiz.js";

const ALGOS = {
  "Bubble sort": function* (a) {
    for (let n = a.length; n > 1; n--) {
      let swapped = false;
      for (let i = 0; i < n - 1; i++) {
        yield ["cmp", i, i + 1];
        if (a[i] > a[i + 1]) { yield ["swap", i, i + 1]; swapped = true; }
      }
      if (!swapped) return;
    }
  },
  "Insertion sort": function* (a) {
    for (let i = 1; i < a.length; i++) {
      for (let j = i; j > 0; j--) {
        yield ["cmp", j - 1, j];
        if (a[j - 1] > a[j]) yield ["swap", j - 1, j]; else break;
      }
    }
  },
  "Selection sort": function* (a) {
    for (let i = 0; i < a.length - 1; i++) {
      let m = i;
      for (let j = i + 1; j < a.length; j++) { yield ["cmp", m, j]; if (a[j] < a[m]) m = j; }
      if (m !== i) yield ["swap", i, m];
    }
  },
  "Merge sort": function* (a) {
    function* sort(lo, hi) {
      if (hi - lo < 2) return;
      const mid = (lo + hi) >> 1;
      yield* sort(lo, mid); yield* sort(mid, hi);
      const left = a.slice(lo, mid), right = a.slice(mid, hi);
      let i = 0, j = 0, k = lo;
      while (i < left.length && j < right.length) {
        yield ["cmp", lo + i, mid + j];
        yield ["set", k++, left[i] <= right[j] ? left[i++] : right[j++]];
      }
      while (i < left.length) yield ["set", k++, left[i++]];
      while (j < right.length) yield ["set", k++, right[j++]];
    }
    yield* sort(0, a.length);
  },
  "Quick sort": function* (a) {
    function* qs(lo, hi) {
      if (lo >= hi) return;
      const mid = (lo + hi) >> 1;
      yield ["swap", mid, hi];                       // middle element as pivot
      let p = lo;
      for (let i = lo; i < hi; i++) {
        yield ["cmp", i, hi];
        if (a[i] < a[hi]) { if (i !== p) yield ["swap", i, p]; p++; }
      }
      yield ["swap", p, hi];
      yield* qs(lo, p - 1); yield* qs(p + 1, hi);
    }
    yield* qs(0, a.length - 1);
  },
  "Heap sort": function* (a) {
    const n = a.length;
    function* sift(i, size) {
      for (;;) {
        let m = i; const l = 2 * i + 1, r = l + 1;
        if (l < size) { yield ["cmp", l, m]; if (a[l] > a[m]) m = l; }
        if (r < size) { yield ["cmp", r, m]; if (a[r] > a[m]) m = r; }
        if (m === i) return;
        yield ["swap", i, m]; i = m;
      }
    }
    for (let i = (n >> 1) - 1; i >= 0; i--) yield* sift(i, n);
    for (let end = n - 1; end > 0; end--) { yield ["swap", 0, end]; yield* sift(0, end); }
  },
};
const COLORS = { bar: "#e8dccb", barD: "#4a443c", cmp: "#f6c872", swap: "#e2694f", done: "#a5d692" };

function makeArray(n, order) {
  let a = Array.from({ length: n }, (_, i) => Math.round(((i + 1) / n) * 100));
  if (order === "few unique") a = a.map((v) => Math.ceil(v / 25) * 25);
  if (order !== "reversed" && order !== "sorted") {
    for (let i = n - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; }
  }
  if (order === "reversed") a.reverse();
  if (order === "nearly sorted") { a.sort((x, y) => x - y); for (let k = 0; k < Math.max(1, n / 12); k++) { const i = (Math.random() * (n - 1)) | 0; [a[i], a[i + 1]] = [a[i + 1], a[i]]; } }
  return a;
}

export function renderSortingRace(app) {
  const cfg = { n: 48, speed: 3, order: "random", picked: ["Bubble sort", "Insertion sort", "Merge sort", "Quick sort"] };
  let lanes = [], running = false, raf = 0, finishOrder = [], base = [];

  app.innerHTML = `<div class="pg-layout">
    <aside class="card pg-side">
      <div class="pg-tabs"><a href="#/playground/sorting" class="active">Sorting race</a><a href="#/playground/load-balancer">Load balancer</a></div>
      <h2>Sorting Race</h2>
      <p>Same array, different algorithms. Each frame every lane performs the same number of operations, so the finish order shows which does the least work.</p>
      <div class="form-row"><label>Array size <b id="nOut">${cfg.n}</b></label><input type="range" id="n" min="8" max="160" value="${cfg.n}"></div>
      <div class="form-row"><label>Speed (ops / frame) <b id="sOut">${cfg.speed}</b></label><input type="range" id="speed" min="1" max="40" value="${cfg.speed}"></div>
      <div class="form-row"><label>Starting order</label><select id="order">${["random", "nearly sorted", "reversed", "few unique"].map((o) => `<option>${o}</option>`).join("")}</select></div>
      <div class="form-row"><label>Algorithms (pick up to 4)</label><div class="checks">${Object.keys(ALGOS).map((k) => `<label><input type="checkbox" value="${k}" ${cfg.picked.includes(k) ? "checked" : ""}> ${k}</label>`).join("")}</div></div>
      <div style="display:flex;gap:8px"><button class="btn primary" id="go" style="justify-content:center">▶ Start race</button><button class="btn" id="step" title="One operation">⏭</button><button class="btn" id="shuffle" title="New array">⟳</button></div>
      <div class="card" style="padding:10px 12px;box-shadow:none"><b style="font-family:var(--sans)">Results</b><div id="results" style="margin-top:6px;color:var(--muted);font-size:12px">Press start — results appear as lanes finish.</div></div>
      <div class="legend" style="padding:0"><span><i style="background:${COLORS.cmp}"></i>compare</span><span><i style="background:${COLORS.swap}"></i>write / swap</span><span><i style="background:${COLORS.done}"></i>sorted</span></div>
    </aside>
    <section class="pg-main"><div class="race" id="race"></div></section>
  </div>`;
  const $ = (s) => app.querySelector(s);

  function setup(newArray = true) {
    running = false; cancelAnimationFrame(raf); finishOrder = [];
    $("#go").textContent = "▶ Start race";
    if (newArray || base.length !== cfg.n) base = makeArray(cfg.n, cfg.order);
    $("#race").innerHTML = cfg.picked.map((name, k) => `<div class="card lane" data-k="${k}"><div class="lane-head"><b>${name}</b><span id="m${k}">0 comparisons · 0 writes</span></div><canvas></canvas></div>`).join("");
    lanes = cfg.picked.map((name, k) => {
      const a = base.slice();
      const el = $(`.lane[data-k="${k}"]`);
      return { name, a, gen: ALGOS[name](a), cmp: 0, wr: 0, hi: [], kind: "", done: false, el, cv: el.querySelector("canvas"), meta: $("#m" + k) };
    });
    $("#results").innerHTML = "Press start — results appear as lanes finish.";
    draw();
  }

  function stepLane(L) {
    if (L.done) return;
    const r = L.gen.next();
    if (r.done) {
      L.done = true; L.hi = []; finishOrder.push(L);
      const place = finishOrder.length;
      L.el.querySelector(".lane-head b").insertAdjacentHTML("beforeend", ` <span class="medal">${["🥇 1st", "🥈 2nd", "🥉 3rd", "4th"][place - 1]}</span>`);
      if (place === 1) L.el.classList.add("winner");
      showResults();
      if (finishOrder.length === lanes.length) { running = false; $("#go").textContent = "▶ Race again"; confetti(); }
      return;
    }
    const [op, i, j] = r.value;
    L.kind = op;
    if (op === "cmp") { L.cmp++; L.hi = [i, j]; }
    else if (op === "swap") { [L.a[i], L.a[j]] = [L.a[j], L.a[i]]; L.wr += 2; L.hi = [i, j]; }
    else { L.a[i] = j; L.wr++; L.hi = [i]; }
  }

  function showResults() {
    $("#results").innerHTML = finishOrder.map((L, k) => `<div style="display:flex;justify-content:space-between;color:var(--ink)"><span>${["🥇", "🥈", "🥉", "4."][k]} ${L.name}</span><span>${(L.cmp + L.wr).toLocaleString()} ops</span></div>`).join("");
  }

  function draw() {
    const dark = document.documentElement.dataset.theme === "dark";
    for (const L of lanes) {
      const cv = L.cv, dpr = devicePixelRatio || 1;
      const w = cv.clientWidth, h = cv.clientHeight;
      if (cv.width !== w * dpr || cv.height !== h * dpr) { cv.width = w * dpr; cv.height = h * dpr; }
      const g = cv.getContext("2d");
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, w, h);
      const n = L.a.length, pad = 12, bw = (w - pad * 2) / n, gap = n > 80 ? 0 : Math.min(3, bw * 0.18);
      for (let i = 0; i < n; i++) {
        const v = L.a[i], bh = (v / 100) * (h - pad * 2 - 10);
        const x = pad + i * bw, y = h - pad - bh;
        let c = dark ? COLORS.barD : COLORS.bar;
        if (L.done) c = COLORS.done;
        else if (L.hi.includes(i)) c = L.kind === "cmp" ? COLORS.cmp : COLORS.swap;
        g.fillStyle = c;
        g.fillRect(x + gap / 2, y, bw - gap, bh);
        if (bw > 6) {   // slim darker side to hint at depth
          g.fillStyle = "rgba(0,0,0,.12)";
          g.fillRect(x + bw - gap / 2 - Math.max(2, bw * 0.22), y, Math.max(2, bw * 0.22), bh);
          g.strokeStyle = dark ? "#efe5d6" : "#2b2622"; g.lineWidth = 1;
          g.strokeRect(x + gap / 2 + 0.5, y + 0.5, bw - gap - 1, bh - 1);
        }
      }
      L.meta.textContent = `${L.cmp.toLocaleString()} comparisons · ${L.wr.toLocaleString()} writes`;
    }
  }

  function loop() {
    if (!running) return;
    for (let s = 0; s < cfg.speed; s++) lanes.forEach(stepLane);
    draw();
    if (running) raf = requestAnimationFrame(loop);
  }

  $("#go").onclick = () => {
    if (lanes.every((L) => L.done) || !lanes.length) setup(false);
    running = !running;
    $("#go").textContent = running ? "❚❚ Pause" : "▶ Resume";
    if (running) loop();
  };
  $("#step").onclick = () => { running = false; $("#go").textContent = "▶ Resume"; lanes.forEach(stepLane); draw(); };
  $("#shuffle").onclick = () => setup(true);
  $("#n").oninput = (e) => { cfg.n = +e.target.value; $("#nOut").textContent = cfg.n; setup(true); };
  $("#speed").oninput = (e) => { cfg.speed = +e.target.value; $("#sOut").textContent = cfg.speed; };
  $("#order").onchange = (e) => { cfg.order = e.target.value; setup(true); };
  app.querySelectorAll(".checks input").forEach((cb) => (cb.onchange = () => {
    const sel = [...app.querySelectorAll(".checks input:checked")].map((x) => x.value);
    if (sel.length > 4 || sel.length === 0) { cb.checked = !cb.checked; return; }
    cfg.picked = sel; setup(false);
  }));
  const onResize = () => draw();
  addEventListener("resize", onResize);
  setup(true);
  return () => { running = false; cancelAnimationFrame(raf); removeEventListener("resize", onResize); };
}
