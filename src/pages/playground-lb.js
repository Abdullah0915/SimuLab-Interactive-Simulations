/**
 * Playground: Load Balancer Simulator — a live discrete-time simulation.
 *
 * Requests arrive as a Poisson process (rate λ per second). The load balancer
 * picks a server using the selected strategy. Each server runs `workers`
 * requests at once; extra requests wait in a bounded queue and are dropped
 * when it is full. Service times are exponential around the server's mean.
 * Killing a server makes it fail requests until the health check (every
 * second) removes it from rotation.
 */
import { svg, at, atPx, server, puck, laptop, pill, wire, makeFit, layer, col, pal } from "../core/iso.js";

const STRATS = {
  "Round robin": (sv, st) => { const live = sv.filter((s) => s.inRotation); return live[st.rr++ % live.length]; },
  "Random": (sv) => { const live = sv.filter((s) => s.inRotation); return live[(Math.random() * live.length) | 0]; },
  "Least connections": (sv) => sv.filter((s) => s.inRotation).reduce((a, b) => (load(b) < load(a) ? b : a)),
  "Power of two choices": (sv) => {
    const live = sv.filter((s) => s.inRotation);
    const a = live[(Math.random() * live.length) | 0], b = live[(Math.random() * live.length) | 0];
    return load(a) <= load(b) ? a : b;
  },
};
const load = (s) => s.active.length + s.queue.length;
const expo = (mean) => -Math.log(1 - Math.random()) * mean;
const HOP = 0.35; // seconds a packet takes to travel one hop (visual network delay)

export function renderLoadBalancer(app) {
  const cfg = { rps: 22, servers: 4, strategy: "Round robin", workers: 3, mean: 0.45, slow: true, queueMax: 12 };
  let sim, raf = 0, last = 0, paused = false;

  app.innerHTML = `<div class="pg-layout">
    <aside class="card pg-side">
      <div class="pg-tabs"><a href="#/playground/sorting">Sorting race</a><a href="#/playground/load-balancer" class="active">Load balancer</a></div>
      <h2>Load Balancer Lab</h2>
      <p>Live traffic hits a load balancer in front of a server pool. Change the strategy, push the traffic, or kill a server and watch latency react.</p>
      <div class="form-row"><label>Strategy</label><select id="strategy">${Object.keys(STRATS).map((k) => `<option>${k}</option>`).join("")}</select></div>
      <div class="form-row"><label>Traffic (requests / s) <b id="rpsOut">${cfg.rps}</b></label><input type="range" id="rps" min="2" max="60" value="${cfg.rps}"></div>
      <div class="form-row"><label>Servers <b id="svOut">${cfg.servers}</b></label><input type="range" id="servers" min="2" max="6" value="${cfg.servers}"></div>
      <div class="form-row"><label>Workers per server <b id="wkOut">${cfg.workers}</b></label><input type="range" id="workers" min="1" max="8" value="${cfg.workers}"></div>
      <div class="form-row checks"><label><input type="checkbox" id="slow" checked> Server 1 is 3× slower (old hardware)</label></div>
      <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn primary" id="pause" style="justify-content:center">❚❚ Pause</button><button class="btn" id="kill">✕ Kill a server</button><button class="btn" id="reset">⟳</button></div>
      <div class="card" style="padding:10px 12px;box-shadow:none;font-size:12px;color:var(--ink-2)" id="tip"></div>
    </aside>
    <section class="pg-main">
      <div class="kpis">
        <div class="card kpi"><small>Throughput</small><b id="kThr">0</b> <span style="color:var(--muted)">req/s</span></div>
        <div class="card kpi"><small>Avg latency</small><b id="kAvg">0</b> <span style="color:var(--muted)">ms</span></div>
        <div class="card kpi"><small>p95 latency</small><b id="kP95">0</b> <span style="color:var(--muted)">ms</span></div>
        <div class="card kpi"><small>Errors / dropped</small><b id="kDrop">0</b></div>
        <div class="card kpi"><small>Utilisation</small><b id="kUtil">0</b><span style="color:var(--muted)">%</span></div>
      </div>
      <div class="card scene lb-stage" style="margin:0" id="stage"></div>
      <div class="card chart-card"><canvas id="chart"></canvas></div>
    </section>
  </div>`;
  const $ = (s) => app.querySelector(s);

  const TIPS = {
    "Round robin": "<b>Round robin</b> hands requests out in turn. Simple — but the slow server gets the same share and its queue grows.",
    "Random": "<b>Random</b> needs no state at all, but streaks of bad luck pile work onto one server.",
    "Least connections": "<b>Least connections</b> sends each request to the server with the fewest in flight, so slow servers naturally receive less.",
    "Power of two choices": "<b>Power of two choices</b> samples two servers and picks the less busy one — almost as good as least connections, without global state.",
  };

  function reset() {
    sim = {
      t: 0, nextArrival: 0, rr: 0, packets: [], done: [], drops: 0, served: 0,
      servers: Array.from({ length: cfg.servers }, (_, i) => ({
        id: i, mean: cfg.mean * (cfg.slow && i === 0 ? 3 : 1), active: [], queue: [], alive: true, inRotation: true, busyTime: 0,
      })),
      history: [], lastSample: 0,
    };
    $("#tip").innerHTML = TIPS[cfg.strategy];
    drawStatic();
  }

  /* ---------------- simulation ---------------- */
  function arrive() {
    const live = sim.servers.filter((s) => s.inRotation);
    const req = { born: sim.t, phase: "toLb", t0: sim.t, srv: null };
    sim.packets.push(req);
    if (!live.length) { req.fail = true; }
  }
  function step(dt) {
    sim.t += dt;
    while (sim.nextArrival <= sim.t) { arrive(); sim.nextArrival += expo(1 / cfg.rps); }
    for (const p of sim.packets) {
      if (p.phase === "toLb" && sim.t - p.t0 >= HOP) {
        const live = sim.servers.filter((s) => s.inRotation);
        if (!live.length) { p.phase = "dead"; sim.drops++; continue; }
        p.srv = STRATS[cfg.strategy](sim.servers, sim);
        p.phase = "toSrv"; p.t0 = sim.t;
      } else if (p.phase === "toSrv" && sim.t - p.t0 >= HOP) {
        const s = p.srv;
        p.atSrv = sim.t;
        if (!s.alive) { p.phase = "dead"; sim.drops++; continue; }
        if (s.active.length < cfg.workers) { s.active.push(p); p.phase = "work"; p.end = sim.t + expo(s.mean); }
        else if (s.queue.length < cfg.queueMax) { s.queue.push(p); p.phase = "queued"; }
        else { p.phase = "dead"; sim.drops++; }
      } else if (p.phase === "back" && sim.t - p.t0 >= HOP * 2) {
        p.phase = "gone";
      }
    }
    for (const s of sim.servers) {
      s.busyTime += (s.active.length / cfg.workers) * dt;
      for (const p of s.active.slice()) {
        if (sim.t >= p.end) {
          s.active.splice(s.active.indexOf(p), 1);
          p.phase = "back"; p.t0 = sim.t;
          sim.done.push({ at: sim.t, lat: sim.t - p.atSrv + 0.04 }); // server time + ~40 ms network
          sim.served++;
          if (s.queue.length) { const q = s.queue.shift(); s.active.push(q); q.phase = "work"; q.end = sim.t + expo(s.mean); }
        }
      }
    }
    // health checks: every second, rotation = alive
    if (Math.floor(sim.t) !== Math.floor(sim.t - dt)) sim.servers.forEach((s) => (s.inRotation = s.alive));
    sim.packets = sim.packets.filter((p) => p.phase !== "gone" && p.phase !== "dead");
    const cutoff = sim.t - 5;
    while (sim.done.length && sim.done[0].at < cutoff) sim.done.shift();
    if (sim.t - sim.lastSample > 0.25) { sim.lastSample = sim.t; sample(); }
  }
  function sample() {
    const lats = sim.done.map((d) => d.lat * 1000).sort((a, b) => a - b);
    const avg = lats.length ? lats.reduce((a, b) => a + b, 0) / lats.length : 0;
    const p95 = lats.length ? lats[Math.floor(lats.length * 0.95)] : 0;
    const util = sim.servers.filter((s) => s.alive).reduce((a, s) => a + s.active.length / cfg.workers, 0) / Math.max(1, sim.servers.filter((s) => s.alive).length);
    sim.history.push({ t: sim.t, avg, p95 });
    if (sim.history.length > 160) sim.history.shift();
    $("#kThr").textContent = (sim.done.length / Math.min(5, Math.max(sim.t, 0.5))).toFixed(1);
    $("#kAvg").textContent = Math.round(avg);
    $("#kP95").textContent = Math.round(p95);
    $("#kDrop").textContent = sim.drops;
    $("#kUtil").textContent = Math.round(util * 100);
    $("#kP95").parentElement.style.background = p95 > 2000 ? "var(--bad-bg)" : p95 > 900 ? "var(--warn-bg)" : "";
    drawChart();
  }

  /* ---------------- drawing ---------------- */
  let geo;
  function drawStatic() {
    const n = cfg.servers, gap = 3.9;
    const span = (n - 1) * gap;
    const fit = makeFit([-1, -1.5, 14, span + 3.5, 3], { max: 1.4, mx: 30, my: 30 });
    const sy = (i) => i * gap;
    const lbY = span / 2;
    geo = { fit, sy, lbY,
      client: [3.4, lbY + 1.2, 0.4], lbIn: [5.2, lbY + 1.2, 0.4], lbOut: [7.6, lbY + 1.2, 0.4],
      srv: (i) => [10.2, sy(i) + 1.2, 0.4] };
    const items = [
      { x: 0, y: lbY, svg: at("client", 0.2, lbY - 0.3, 0, laptop("purple")) },
      { x: 5, y: lbY, svg: at("lb", 5.2, lbY, 0, puck("LB", cfg.strategy.split(" ")[0].toLowerCase(), "green", { w: 2.4 })) },
    ];
    sim.servers.forEach((s, i) => items.push({ x: 10, y: sy(i), svg: `<g id="srv${i}">${at("srv" + i, 10, sy(i), 0, server(s.alive ? (i === 0 && cfg.slow ? "amber" : "blue") : "gray", { led: s.alive ? "#7ccf6a" : "#c4493a" }))}</g>` }));
    let wires = wire("w-in", [geo.client, geo.lbIn], { dash: "5 5", opacity: 0.6 });
    sim.servers.forEach((s, i) => (wires += wire("w" + i, [geo.lbOut, geo.srv(i)], { dash: "5 5", opacity: s.alive ? 0.6 : 0.2 })));
    let labels = "";
    sim.servers.forEach((s, i) => {
      const [px, py] = fit.pt(11.2, sy(i) + 1.2, 2.6);
      labels += atPx("lab" + i, px, py - 16, pill(`S${i + 1}`, { size: 11, fill: s.alive ? (i === 0 && cfg.slow ? "amber" : "paper") : "red" }));
    });
    const [ux, uy] = fit.pt(1.6, lbY + 3.4, 0);
    labels += atPx("you", ux, uy + 16, pill(`clients · ${cfg.rps} req/s`, { size: 11 }));
    $("#stage").innerHTML = svg(fit.wrap(wires + layer(items) + `<g id="pk"></g>`) + labels) + `<div class="lb-panel" id="lbpanel"></div>`;
  }

  function lerp(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
  function proj([x, y, z]) { const c = Math.cos(Math.PI / 6); return [(x - y) * c * 26, (x + y) * 0.5 * 26 - z * 26]; }

  function drawDynamic() {
    const pk = $("#pk");
    if (!pk) return;
    const ink = pal().ink;
    let s = "";
    for (const p of sim.packets) {
      let pos, color = col("coral");
      const u = Math.min(1, (sim.t - p.t0) / HOP);
      if (p.phase === "toLb") pos = lerp(geo.client, geo.lbIn, u);
      else if (p.phase === "toSrv") pos = lerp(geo.lbOut, geo.srv(p.srv.id), u), color = col("amber");
      else if (p.phase === "back") { pos = lerp(geo.srv(p.srv.id), geo.client, Math.min(1, (sim.t - p.t0) / (HOP * 2))); color = col("green"); }
      else continue;
      const [x, y] = proj(pos);
      s += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="5" fill="${color}" stroke="${ink}" stroke-width="1.2"/>`;
    }
    pk.innerHTML = s;
    const panel = $("#lbpanel");
    if (panel) panel.innerHTML = sim.servers.map((sv, i) => {
      const busy = sv.active.length / cfg.workers, qf = sv.queue.length / cfg.queueMax;
      const barC = !sv.alive ? "var(--bad)" : qf > 0.6 ? "#e2694f" : qf > 0.2 ? "#f6c872" : "#a5d692";
      return `<div class="lb-row ${sv.alive ? "" : "down"}"><b>S${i + 1}${sv.alive ? (i === 0 && cfg.slow ? " · slow" : "") : " · DOWN"}</b><span>${sv.active.length}/${cfg.workers} busy · queue ${sv.queue.length}</span><div class="bar"><i style="width:${Math.max(2, 100 * Math.max(busy * 0.5, qf))}%;background:${barC}"></i></div></div>`;
    }).join("");
  }

  function drawChart() {
    const cv = $("#chart");
    if (!cv) return;
    const dpr = devicePixelRatio || 1, w = cv.clientWidth, h = cv.clientHeight;
    if (cv.width !== w * dpr) { cv.width = w * dpr; cv.height = h * dpr; }
    const g = cv.getContext("2d");
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, w, h);
    const H = sim.history, maxV = Math.max(500, ...H.map((x) => x.p95)) * 1.1;
    const css = getComputedStyle(document.documentElement);
    g.font = "11px JetBrains Mono, monospace";
    g.fillStyle = css.getPropertyValue("--muted");
    g.fillText("latency (ms) — last 40 s", 8, 14);
    g.strokeStyle = css.getPropertyValue("--line"); g.lineWidth = 1;
    for (let k = 1; k <= 3; k++) { const y = 20 + ((h - 30) * k) / 4; g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); g.fillText(Math.round(maxV * (1 - k / 4)), w - 44, y - 3); }
    const line = (key, color, width) => {
      g.strokeStyle = color; g.lineWidth = width; g.beginPath();
      H.forEach((p, i) => { const x = (i / 159) * (w - 50); const y = 20 + (h - 30) * (1 - p[key] / maxV); i ? g.lineTo(x, y) : g.moveTo(x, y); });
      g.stroke();
    };
    line("p95", "#e2694f", 2.2); line("avg", "#4f9a5b", 2.2);
    g.fillStyle = "#e2694f"; g.fillText("■ p95", 230, 14); g.fillStyle = "#4f9a5b"; g.fillText("■ avg", 290, 14);
  }

  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000 || 0);
    last = now;
    if (!paused) { const sub = 4; for (let k = 0; k < sub; k++) step(dt / sub); drawDynamic(); }
    raf = requestAnimationFrame(frame);
  }

  $("#strategy").onchange = (e) => { cfg.strategy = e.target.value; $("#tip").innerHTML = TIPS[cfg.strategy]; sim.history = []; sim.drops = 0; drawStatic(); };
  $("#rps").oninput = (e) => { cfg.rps = +e.target.value; $("#rpsOut").textContent = cfg.rps; drawStatic(); };
  $("#servers").oninput = (e) => { cfg.servers = +e.target.value; $("#svOut").textContent = cfg.servers; reset(); };
  $("#workers").oninput = (e) => { cfg.workers = +e.target.value; $("#wkOut").textContent = cfg.workers; };
  $("#slow").onchange = (e) => { cfg.slow = e.target.checked; reset(); };
  $("#pause").onclick = () => { paused = !paused; $("#pause").textContent = paused ? "▶ Resume" : "❚❚ Pause"; };
  $("#reset").onclick = reset;
  $("#kill").onclick = () => {
    const alive = sim.servers.filter((s) => s.alive);
    if (alive.length <= 1) { sim.servers.forEach((s) => (s.alive = true)); $("#kill").textContent = "✕ Kill a server"; drawStatic(); return; }
    const victim = alive[alive.length - 1];
    victim.alive = false;
    victim.active.concat(victim.queue).forEach((p) => { p.phase = "dead"; sim.drops++; });
    victim.active = []; victim.queue = [];
    if (sim.servers.filter((s) => s.alive).length <= 1) $("#kill").textContent = "↺ Revive all";
    drawStatic();
  };
  reset();
  raf = requestAnimationFrame((t) => { last = t; frame(t); });
  return () => cancelAnimationFrame(raf);
}
