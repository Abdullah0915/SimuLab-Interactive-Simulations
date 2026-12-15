/**
 * Lesson: Load Balancing — from one overloaded server to a pool behind a
 * load balancer; round robin vs least connections; health checks.
 */
import { svg, at, atPx, pill, laptop, server, puck, wire, makeFit, layer, box } from "../core/iso.js";

const SRV = [[10, 0], [10, 3.6], [10, 7.2]];
const LB = [5, 3.4];
const COLORS = ["coral", "amber", "purple", "blue", "red", "green"];

export default {
  id: "load-balancing",
  title: "Load Balancing",
  summary: "One server can't take it. Spread the traffic — and choose how to spread it.",
  level: "Intermediate",
  minutes: 9,
  autoplayMs: 2100,
  keywords: ["load balancer", "round robin", "least connections", "horizontal scaling", "health check", "failover"],
  learn: ["Vertical vs horizontal scaling", "Round robin distribution", "Why least-connections handles slow servers", "Health checks and failover"],
  learnAt: [1, 2, 10, 13],
  code: [
    "roundRobin():",
    "  i = (i + 1) mod servers.length",
    "  return servers[i]",
    "",
    "leastConnections():",
    "  return server with min(active requests)",
    "",
    "healthCheck():   // every few seconds",
    "  if no reply: remove server from rotation",
  ],
  legend: [["#9fc6ee", "healthy server"], ["#f6c872", "slow server"], ["#ee8070", "overloaded / down"]],
  statsTitle: "Active requests",
  stats: (s) => s.servers.map((q, i) => ({ label: `Server ${i + 1}`, sub: s.dead === i ? "down" : s.slow && i === 0 ? "slow" : "", value: s.dead === i ? "✕" : q.length, on: s.target === i })),

  build() {
    let id = 0;
    const mk = () => ({ id: id++, c: COLORS[id % COLORS.length] });
    const steps = [];
    const S = (o) => ({ servers: [[], [], []], pool: 1, lb: false, ...o });
    const clone = (sv) => sv.map((q) => q.slice());
    const met = (sv, extra = []) => [...extra, { label: "requests in flight", value: sv.flat().length }, { label: "busiest server", value: Math.max(...sv.map((q) => q.length)), cls: Math.max(...sv.map((q) => q.length)) > 4 ? "bad" : "" }];

    // 1. one server overloaded
    let sv = [[mk(), mk(), mk(), mk(), mk(), mk(), mk()], [], []];
    steps.push(S({ servers: clone(sv), pool: 1, overloaded: true, label: "One server", tag: "Problem", title: "Launch day: one server, too many users",
      body: `<p>Every request lands on the same machine. It can only work on a few at once; the rest queue up and users wait — or time out.</p><p>Buying a bigger machine (<b>vertical scaling</b>) helps for a while, but there is always a biggest machine.</p>`,
      idea: "Horizontal scaling: add more ordinary servers and share the work.", metrics: met(sv, [{ label: "CPU", value: "100%", cls: "bad" }]) }));
    // 2. add pool + LB
    sv = [[], [], []];
    steps.push(S({ servers: clone(sv), pool: 3, lb: true, label: "Add a balancer", tag: "Technique", title: "Put a load balancer in front of three servers",
      body: `<p>Users now talk to one address: the <b>load balancer</b>. It forwards each request to one of the servers behind it.</p><p>The servers are identical and stateless, so any of them can answer any request.</p>`,
      changed: [["add", "Load balancer"], ["add", "Servers 2 and 3"]], metrics: met(sv) }));
    // 3-8. round robin
    for (let k = 0; k < 6; k++) {
      const t = k % 3, r = mk();
      const before = clone(sv);
      steps.push(S({ servers: before, pool: 3, lb: true, incoming: r, label: `Req ${k + 1} → S${t + 1}`, tag: k ? "Step" : "Technique", title: `Round robin: request ${k + 1} → server ${t + 1}`, line: [0, 1, 2], target: t,
        body: k === 0 ? `<p><b>Round robin</b> hands requests out in turn: 1, 2, 3, 1, 2, 3… No measurements, no state except a counter.</p>` : `<p>Next in turn is server ${t + 1}.</p>`, metrics: met(before) }));
      sv[t].push(r);
    }
    steps.push(S({ servers: clone(sv), pool: 3, lb: true, label: "Even split", tag: "Insight", title: "Two requests each — perfectly even", line: [2],
      body: `<p>When every server is equally fast and every request costs the same, round robin is ideal.</p><p>But real fleets are rarely that tidy.</p>`, metrics: met(sv) }));
    // 10. slow server
    sv = [sv[0], [], []];
    steps.push(S({ servers: clone(sv), pool: 3, lb: true, slow: true, label: "A slow server", tag: "Problem", title: "Server 1 is older and 3× slower",
      body: `<p>Servers 2 and 3 have already finished. Server 1 is still chewing on its two requests — yet round robin would keep giving it a full third of the traffic.</p><p>Its queue grows and those users see slow pages.</p>`, metrics: met(sv) }));
    // 11-13. least connections
    for (let k = 0; k < 3; k++) {
      const loads = sv.map((q) => q.length);
      const t = loads.indexOf(Math.min(...loads.slice(1)), 1);
      const r = mk();
      steps.push(S({ servers: clone(sv), pool: 3, lb: true, slow: true, incoming: r, target: t, label: `Least conn → S${t + 1}`, tag: k ? "Step" : "Technique", title: `Least connections: send to server ${t + 1} (${loads[t]} active)`, line: [4, 5],
        body: k === 0 ? `<p><b>Least connections</b> asks: who is busy with the fewest requests right now? Slow servers stay busy longer, so they automatically receive less work.</p>` : `<p>Server 1 still has ${loads[0]} in flight, so it is skipped again.</p>`, metrics: met(sv) }));
      sv[t].push(r);
    }
    // 14. health check
    const dead = 2;
    const moved = sv[dead].splice(0);
    sv[1].push(...moved);
    steps.push(S({ servers: clone(sv), pool: 3, lb: true, slow: true, dead, label: "Server dies", tag: "Tradeoff", title: "Server 3 crashes — health checks notice", line: [7, 8],
      body: `<p>The balancer pings every server every few seconds. Server 3 stops answering, so it is <b>removed from rotation</b> and its work is retried elsewhere.</p><p>Users never learn a server died. That's <b>high availability</b>.</p>`,
      changed: [["rem", "Server 3 out of rotation"], ["mod", `${moved.length} request(s) retried on server 2`]], metrics: met(sv) }));
    steps.push(S({ servers: clone(sv), pool: 3, lb: true, slow: true, dead, label: "Recap", tag: "Recap", title: "Balancers buy scale and resilience",
      body: `<p><b>Round robin</b>: simple, great for identical servers. <b>Least connections</b>: adapts to slow servers and long requests. <b>Health checks</b>: route around failure.</p><p>Push the traffic yourself in the <a href="#/playground/load-balancer"><b>Load Balancer Lab</b></a>.</p>`,
      idea: "The balancer itself must not be a single point of failure — real setups run two or more of them.", metrics: met(sv) }));
    return steps;
  },

  render(s) {
    const fit = makeFit([-0.5, -1, 13, 10.5, 5], { max: 1.15, mx: 40, my: 40 });
    const items = [{ x: 0, y: 3, svg: at("you", 0, 3.2, 0, laptop("purple")) }];
    if (s.lb) items.push({ x: 5, y: 3.4, svg: at("lb", ...LB, 0, puck("LB", "balancer", "green", { w: 2.4 })) });
    for (let i = 0; i < s.pool; i++) {
      const [x, y] = SRV[i];
      const q = s.servers[i];
      const color = s.dead === i ? "gray" : s.overloaded ? "red" : s.slow && i === 0 ? "amber" : "blue";
      items.push({ x, y, svg: at("srv" + i, x, y, 0, server(color, { h: 2.2, led: s.dead === i ? "#c4493a" : undefined })) });
      q.forEach((r, k) => items.push({ x: x + 0.9, y: y + 0.9, z: 3 + k, svg: at("r" + r.id, x + 0.75, y + 0.75, 2.5 + k * 0.62, box(0.9, 0.9, 0.55, r.c, { sw: 1.2 })) }));
    }
    if (s.incoming) items.push({ x: 5.8, y: 4.2, z: 3, svg: at("r" + s.incoming.id, LB[0] + 0.75, LB[1] + 0.75, 1.5, box(0.9, 0.9, 0.55, s.incoming.c, { sw: 1.2 })) });

    let wires = "";
    const lbC = [6.2, 4.6, 0.2], you = [1.6, 4.8, 0.5];
    if (s.lb) {
      wires += wire("in", [you, [5.2, 4.6, 0.2]], { dash: "6 6", flow: true, packets: 2, packetColor: "coral" });
      for (let i = 0; i < s.pool; i++) wires += wire("o" + i, [[7.4, 4.6, 0.2], [SRV[i][0] + 0.3, SRV[i][1] + 1.2, 0.2]], { dash: "6 6", opacity: s.dead === i ? 0.15 : s.target === i ? 1 : 0.4, width: s.target === i ? 3 : 2, color: s.target === i ? "coral" : undefined, flow: s.target === i });
    } else wires += wire("direct", [you, [10.3, 1.2, 0.2]], { dash: "6 6", flow: true, packets: 4, packetColor: "red", dur: 1.2 });

    let labels = "";
    const L = (key, x, y, z, inner) => { const [px, py] = fit.pt(x, y, z); labels += atPx(key, px, py, inner); };
    L("youl", 2.8, 6.8, 0, pill("users", { icon: "◉", dy: 12 }));
    for (let i = 0; i < s.pool; i++) {
      const [x, y] = SRV[i];
      const tag = s.dead === i ? "DOWN" : s.overloaded ? `queue ${s.servers[i].length} · CPU 100%` : s.slow && i === 0 ? "slow · 3×" : `server ${i + 1}`;
      L("sl" + i, x + 2.4, y + 2.4, 0, pill(tag, { size: 11, anchor: "start", dy: 6, fill: s.dead === i || s.overloaded ? "red" : s.slow && i === 0 ? "amber" : "paper" }));
    }
    return svg(fit.wrap(wires + layer(items)) + labels);
  },

  quiz: [
    { q: "Horizontal scaling means…", options: ["Buying a bigger server", "Adding more servers behind a balancer", "Adding more RAM", "Compressing responses"], answer: 1, explain: "Scale out with many ordinary machines rather than up with one huge one." },
    { q: "One server is much slower than the rest. Which strategy copes best?", options: ["Round robin", "Least connections", "Always server 1", "Random"], answer: 1, explain: "Slow servers keep connections open longer, so least-connections naturally sends them less." },
    { q: "How does a load balancer know a server has died?", options: ["Users email it", "Health checks stop getting replies", "DNS tells it", "It never knows"], answer: 1, explain: "Periodic health checks remove unresponsive servers from rotation." },
  ],
};
