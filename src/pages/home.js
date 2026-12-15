/**
 * Home page — hero, tracks, features.
 */
import { TRACKS, LESSONS } from "../lessons/index.js";
import { store } from "../core/store.js";
import { svg, at, box, slab, server, database, laptop, puck, wire, layer, makeFit, esc, pill, atPx, topText } from "../core/iso.js";

function heroArt() {
  const fit = makeFit([-0.4, -0.6, 12.6, 10.6, 3], { max: 1.8, mx: 16, my: 16, w: 600, h: 380 });
  const items = [
    { x: 0, y: 7, svg: at("lap", 0, 7, 0, laptop("purple")) },
    { x: 5, y: 4.4, svg: at("lb", 5, 4.4, 0, puck("LB", "balancer", "green", { w: 2.4 })) },
    { x: 10, y: 0, svg: at("s1", 10, 0, 0, server("blue")) },
    { x: 10, y: 3.4, svg: at("s2", 10, 3.4, 0, server("blue")) },
    { x: 10, y: 6.8, svg: at("s3", 10, 6.8, 0, server("blue")) },
  ];
  const wires =
    wire("hw0", [[3.2, 8.4, 0], [5, 5.8, 0]], { packets: 3, dur: 1.6, flow: true, dash: "6 6", packetColor: "coral" }) +
    wire("hw1", [[7.4, 5.2, 0], [10.2, 1.2, 0]], { packets: 2, dur: 1.4, delay: 0.3, packetColor: "amber" }) +
    wire("hw2", [[7.4, 5.6, 0], [10.2, 4.6, 0]], { packets: 2, dur: 1.4, delay: 0.8, packetColor: "amber" }) +
    wire("hw3", [[7.4, 6.0, 0], [10.2, 8.0, 0]], { packets: 2, dur: 1.4, delay: 1.2, packetColor: "amber" });
  const [ux, uy] = fit.pt(1.6, 10.6, 0);
  return svg(fit.wrap(wires + layer(items)) + atPx("you", ux, uy + 10, pill("you", { icon: "◉" })), "-300 -190 600 380");
}

function trackArt(id) {
  const fit = (b) => makeFit(b, { w: 600, h: 200, mx: 20, my: 14, max: 2 });
  const VB = "-300 -100 600 200";
  if (id === "algorithms") {
    const h = [1.2, 2.4, 0.8, 3, 1.8, 2.2, 0.6, 1.5];
    const F = fit([0, 0, h.length * 1.2, 1, 3.2]);
    return svg(F.wrap(at("base", -0.3, -0.3, 0, slab(h.length * 1.2 + 0.4, 1.6, "slab", 0.25)) + layer(h.map((v, i) => ({ x: i, y: 0, svg: at("b" + i, i * 1.2, 0, 0.25, box(0.95, 0.95, v, i === 3 ? "coral" : i === 1 ? "amber" : "paper")) })))), VB);
  }
  if (id === "systems") {
    const F = fit([0, 0, 9.5, 3, 2.6]);
    return svg(F.wrap(wire("tw", [[2.4, 1.2, 0.3], [7, 1.2, 0.3]], { dash: "5 5", flow: true }) + layer([
      { x: 0, y: 0, svg: at("a", 0, 0, 0, server("green", { h: 2.2 })) },
      { x: 3.4, y: 0, svg: at("b", 3.4, 0.3, 0, puck("LB", "", "amber", { w: 1.8 })) },
      { x: 7, y: 0, svg: at("d", 7, 0, 0, database("blue")) },
    ])), VB);
  }
  const F = fit([0, 0, 9.2, 2, 1.4]);
  let inner = "";
  for (let i = 0; i < 3; i++) inner += at("k" + i, i * 3.3, 0, 0, box(2.2, 2, 1.2, i === 2 ? "amber" : "paper") + topText("#" + (i + 1), 2.2, 2, 1.2, { size: 14 }));
  inner = wire("c1", [[2.2, 1, 0.6], [3.3, 1, 0.6]], { width: 3 }) + wire("c2", [[5.5, 1, 0.6], [6.6, 1, 0.6]], { width: 3 }) + inner;
  return svg(F.wrap(inner), VB);
}

export function renderHome(app) {
  const st = store.get().lessons;
  const done = LESSONS.filter((l) => st[l.id]?.done).length;
  const totalSteps = LESSONS.reduce((n, l) => n + l.build(structuredClone(l.params || {})).length, 0);
  app.innerHTML = `<div class="page">
    <section class="hero">
      <div>
        <span class="tag step">Interactive course · ${LESSONS.length} lessons</span>
        <h1 style="margin-top:14px">See how computing <em>really</em> works.</h1>
        <p>SimuLab turns algorithms, system design and Bitcoin into animated isometric simulations. Step through each idea, change the inputs, and watch the machine react — then prove it with a quick quiz.</p>
        <div class="hero-cta">
          <a class="btn primary" href="#/learn" style="flex:0 0 auto;min-width:210px"><span>${done ? "Continue learning" : "Start learning"}</span><span>→</span></a>
          <a class="btn" href="#/playground/sorting">▶ Open playground</a>
        </div>
        <div class="stats-strip">
          <div><b>${LESSONS.length}</b>lessons</div><div><b>${totalSteps}+</b>animated steps</div><div><b>3</b>tracks</div><div><b>2</b>live labs</div>
        </div>
      </div>
      <div class="card hero-art scene" style="margin:0">${heroArt()}</div>
    </section>

    <div class="section-title"><h2>Choose a track</h2><span>${done} of ${LESSONS.length} lessons complete</span></div>
    <div class="tracks">
      ${TRACKS.map((t) => `<div class="card track-card">
        <div class="tc-art">${trackArt(t.id)}</div>
        <div style="display:flex;align-items:center;gap:8px"><span class="folder" style="background:${t.color}"></span><h3>${esc(t.name)}</h3></div>
        <p style="margin:0;color:var(--muted)">${esc(t.blurb)}</p>
        <ul>${t.chapters.flatMap((c) => c.lessons).map((l) => `<li><a href="#/lesson/${l.id}/1"><span>${esc(l.title)}</span><span>${st[l.id]?.done ? "✓" : l.minutes + " min"}</span></a></li>`).join("")}</ul>
      </div>`).join("")}
    </div>

    <div class="section-title"><h2>How it works</h2><span>built for learning by doing</span></div>
    <div class="features">
      <div class="card feature"><div class="fi">▤</div><b>Step-through lessons</b><p>Every idea is a sequence of frames. Use ← → or autoplay and watch objects move between states.</p></div>
      <div class="card feature"><div class="fi">✎</div><b>Change the inputs</b><p>Pick a search target, reshuffle an array, edit block data — the simulation is recomputed live.</p></div>
      <div class="card feature"><div class="fi">{ }</div><b>Code in sync</b><p>Pseudocode highlights the exact line running at each step, beside live counters.</p></div>
      <div class="card feature"><div class="fi">✓</div><b>Quiz & progress</b><p>Finish a lesson with a short quiz. Progress is saved in your browser.</p></div>
    </div>

    <div class="footer"><span>SimuLab · an interactive simulation course · built by Abdullah Bin Saqib</span><span>Press <kbd>Ctrl</kbd> <kbd>K</kbd> to search anything</span></div>
  </div>`;
  return null;
}
