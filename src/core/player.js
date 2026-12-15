/**
 * player.js — renders a lesson page and drives its step-through simulation.
 *
 * The page is built once per lesson; moving between steps only patches the
 * parts that change (scene, step card, code highlight, stats, timeline) so
 * the scene morpher can animate objects between frames.
 */
import { TRACKS, byId, nextLesson } from "../lessons/index.js";
import { morph } from "./scene.js";
import { store } from "./store.js";
import { esc } from "./iso.js";
import { openQuiz } from "./quiz.js";

let cur = null;          // { lesson, params, steps, i, playing, timer }

/* ------------------------------------------------------------------ */
/* Public API                                                          */
/* ------------------------------------------------------------------ */

export function showLesson(app, id, stepNo) {
  const lesson = byId(id);
  if (!lesson) { location.hash = "#/learn"; return; }
  document.body.dataset.track = lesson.track;

  if (!cur || cur.lesson !== lesson || !app.querySelector(".lesson-layout")) {
    stop();
    const params = structuredClone(lesson.params || {});
    cur = { lesson, params, steps: lesson.build(params), i: 0, playing: false, timer: 0 };
    app.innerHTML = layout(lesson);
    bindStatic(app);
  }
  const i = Math.min(Math.max((stepNo || 1) - 1, 0), cur.steps.length - 1);
  go(i, { fromRoute: true });
}

export function leaveLesson() { stop(); cur = null; }

/** Keyboard shortcuts (registered once by main.js). */
export function lessonKey(e) {
  if (!cur || !document.querySelector(".lesson-layout")) return false;
  if (e.target.closest("input, textarea, select")) return false;
  if (e.key === "ArrowRight") { next(); return true; }
  if (e.key === "ArrowLeft") { go(cur.i - 1); return true; }
  if (e.key === " ") { togglePlay(); return true; }
  if (e.key === "r" || e.key === "R") { replay(); return true; }
  return false;
}

/* ------------------------------------------------------------------ */
/* Navigation                                                          */
/* ------------------------------------------------------------------ */

function go(i, o = {}) {
  if (!cur) return;
  if (i < 0 || i >= cur.steps.length) return;
  cur.i = i;
  const { lesson } = cur;
  const hash = `#/lesson/${lesson.id}/${i + 1}`;
  if (location.hash !== hash) history.replaceState(null, "", hash);
  store.visit(lesson.id, i);
  paint(o);
}

function next() {
  if (!cur) return;
  if (cur.i < cur.steps.length - 1) go(cur.i + 1);
  else { stop(); startQuiz(); }
}

function togglePlay() {
  if (!cur) return;
  if (cur.playing) stop();
  else {
    if (cur.i >= cur.steps.length - 1) go(0);
    cur.playing = true;
    tick();
  }
  paintTools();
}
function tick() {
  clearTimeout(cur.timer);
  if (!cur.playing) return;
  const ms = cur.lesson.autoplayMs || 2600;
  cur.timer = setTimeout(() => {
    if (!cur || !cur.playing) return;
    if (cur.i >= cur.steps.length - 1) { stop(); return; }
    go(cur.i + 1);
    tick();
  }, ms);
}
function stop() {
  if (!cur) return;
  cur.playing = false;
  clearTimeout(cur.timer);
  paintTools();
}
function replay() { stop(); go(0); togglePlay(); }

function rebuild(params, redrawControls = true, toEnd = false, keepStep = false) {
  const was = cur.i;
  cur.params = params;
  cur.steps = cur.lesson.build(params);
  stop();
  if (redrawControls) renderControls();
  go(toEnd ? cur.steps.length - 1 : keepStep ? Math.min(was, cur.steps.length - 1) : 0);
}

function startQuiz() {
  const { lesson } = cur;
  openQuiz(lesson, (score, total) => {
    store.complete(lesson.id, score, total);
    refreshSidebar();
    paintLearn();
    return nextLesson(lesson.id);
  });
}

/* ------------------------------------------------------------------ */
/* Painting                                                            */
/* ------------------------------------------------------------------ */

function paint(o = {}) {
  const { lesson, steps, i, params } = cur;
  const s = steps[i];
  const root = document.querySelector(".lesson-layout");
  if (!root) return;

  // scene
  const scene = root.querySelector("#scene");
  morph(scene, lesson.render(s, params), { instant: o.instant });
  lesson.mount?.(scene, s, params, { rebuild, go, step: i, steps });

  // metrics
  const m = root.querySelector("#metrics");
  m.innerHTML = (s.metrics || []).map((x) =>
    `<div class="metric ${x.cls || ""}"><small>${esc(x.label)}</small><b>${esc(x.value)}</b></div>`).join("");

  // step card
  const card = root.querySelector("#stepCard");
  const last = i === steps.length - 1;
  card.innerHTML = `
    <div class="step-top"><small>Step ${i + 1} / ${steps.length}</small>${s.tag ? `<span class="tag ${s.tag.toLowerCase()}">${esc(s.tag)}</span>` : ""}</div>
    <h2>${esc(s.title)}</h2>
    <div class="step-body">${s.body || ""}</div>
    ${s.idea ? `<div class="key-idea"><div class="ic">✦</div><div><small>Key idea</small>${s.idea}</div></div>` : ""}
    ${s.changed?.length ? `<div class="changed"><small>What changed</small>${s.changed.map(([k, t]) =>
      `<div class="${k}"><i>${k === "add" ? "+" : k === "rem" ? "−" : "~"}</i><span>${t}</span></div>`).join("")}</div>` : ""}
    <div style="flex:1"></div>
    <div class="step-nav">
      <button class="btn" id="backBtn" ${i === 0 ? "disabled" : ""}>← Back</button>
      <button class="btn primary ${last ? "good" : ""}" id="nextBtn"><span>${last ? "Take the quiz" : "Next: " + esc(steps[i + 1].label || "continue")}</span><span>${last ? "✓" : "→"}</span></button>
    </div>
    <div class="kbd-hints"><kbd>←</kbd><kbd>→</kbd> step · <kbd>R</kbd> replay · <kbd>Space</kbd> autoplay</div>`;
  card.querySelector("#backBtn").onclick = () => { stop(); go(cur.i - 1); };
  card.querySelector("#nextBtn").onclick = () => { stop(); next(); };

  // code highlight
  const code = root.querySelector("#code");
  if (code) {
    const lines = [].concat(s.line ?? []);
    code.querySelectorAll("div").forEach((d, k) => d.classList.toggle("on", lines.includes(k)));
    const on = code.querySelector(".on");
    if (on && (on.offsetTop < code.scrollTop || on.offsetTop + on.offsetHeight > code.scrollTop + code.clientHeight)) code.scrollTop = on.offsetTop - 20;
  }

  // stats
  const stats = root.querySelector("#stats");
  if (stats && lesson.stats) {
    stats.innerHTML = lesson.stats(s, params).map((r) =>
      `<div class="stat-row ${r.on ? "on" : ""}"><span>${esc(r.label)}${r.sub ? `<small>${esc(r.sub)}</small>` : ""}</span><b>${esc(r.value)}</b></div>`).join("") +
      (lesson.statsFoot ? `<div class="stat-foot">${lesson.statsFoot(s, params)}</div>` : "");
  }

  paintTimeline();
  paintLearn();
  paintTools();
}

function paintTimeline() {
  const { steps, i } = cur;
  const tl = document.querySelector("#timeline");
  if (!tl) return;
  const compact = steps.length > 14;
  tl.classList.toggle("compact", compact);
  tl.querySelector(".timeline-head b").textContent = `Step ${i + 1} of ${steps.length}`;
  const track = tl.querySelector(".tl-track");
  if (track.childElementCount !== steps.length) {
    track.innerHTML = steps.map((s, k) =>
      `<button class="tl-step" data-k="${k}" title="${esc(s.label || s.title)}"><span class="tl-dot">${k + 1}</span><span class="tl-label">${esc(s.label || "")}</span></button>`).join("");
    track.querySelectorAll(".tl-step").forEach((b) => (b.onclick = () => { stop(); go(+b.dataset.k); }));
  }
  track.querySelectorAll(".tl-step").forEach((b, k) => {
    b.classList.toggle("done", k <= i);
    b.classList.toggle("cur", k === i);
  });
  const c = track.querySelector(".cur");
  if (c) track.scrollLeft = c.offsetLeft - track.clientWidth / 2 + c.clientWidth / 2;
}

function paintLearn() {
  const { lesson, i } = cur;
  const el = document.querySelector("#learn");
  if (!el) return;
  const done = store.lesson(lesson.id).done;
  el.innerHTML = lesson.learn.map((t, k) => {
    const ok = done || i >= Math.min(lesson.learnAt?.[k] ?? 99, cur.steps.length - 1);
    return `<div class="${ok ? "ok" : ""}"><i>${ok ? "✓" : ""}</i><span>${t}</span></div>`;
  }).join("");
}

function paintTools() {
  const b = document.querySelector("#playBtn");
  if (b && cur) { b.textContent = cur.playing ? "❚❚ Pause" : "▶ Play"; b.classList.toggle("on", cur.playing); }
}

/* ------------------------------------------------------------------ */
/* Static layout                                                       */
/* ------------------------------------------------------------------ */

export function sidebarHTML(activeId) {
  const st = store.get().lessons;
  let total = 0, done = 0;
  const groups = TRACKS.map((t) => {
    const chapters = t.chapters.map((c) => {
      const has = c.lessons.some((l) => l.id === activeId);
      const d = c.lessons.filter((l) => st[l.id]?.done).length;
      total += c.lessons.length; done += d;
      return `<details class="chapter" ${has || !activeId ? "open" : ""}>
        <summary><span class="chev">›</span><span class="folder" style="background:${c.color}"></span>${c.id}. ${esc(c.name)}<span class="count">${d}/${c.lessons.length}</span></summary>
        ${c.lessons.map((l) => `<a class="lesson-link ${l.id === activeId ? "active" : ""}" href="#/lesson/${l.id}/${(st[l.id]?.last ?? 0) + 1}">${esc(l.title)}${st[l.id]?.done ? `<span class="tick">✓</span>` : ""}</a>`).join("")}
      </details>`;
    }).join("");
    return `<div class="track-label"><i style="background:${t.color}"></i>${esc(t.name)}</div>${chapters}`;
  }).join("");
  return `<div class="card course"><div class="course-head">Course <span>${total} lessons</span></div>${groups}</div>
    <div class="card progress-card"><b>Progress</b><div class="bar"><i style="width:${(done / total) * 100}%"></i></div><span>${done} / ${total}</span></div>`;
}

function refreshSidebar() {
  const sb = document.querySelector(".sidebar");
  if (sb && cur) sb.innerHTML = sidebarHTML(cur.lesson.id);
}

const KW = /\b(function|for|each|while|if|else|return|let|to|and|or|not|in|do|repeat|until|break|true|false|null|new)\b/g;
function hl(line) {
  const [code, comment] = line.split("//");
  let h = esc(code).replace(KW, `<span class="kw">$1</span>`).replace(/\b(\d+)\b/g, `<span class="nu">$1</span>`)
    .replace(/([a-zA-Z_]+)(?=\()/g, `<span class="fn">$1</span>`);
  if (comment !== undefined) h += `<span class="cm">//${esc(comment)}</span>`;
  return h || " ";
}

function layout(lesson) {
  const ch = lesson.chapter;
  return `<div class="lesson-layout">
    <aside class="sidebar">${sidebarHTML(lesson.id)}</aside>
    <section class="stage-col"><div class="card stage-card">
      <div class="stage-head">
        <div>
          <div class="crumbs">${ch.id}. ${esc(ch.name)} / Lesson ${lesson.index + 1} of ${lesson.chapterSize}</div>
          <h1>${esc(lesson.title)}</h1>
          <p>${esc(lesson.summary)}</p>
        </div>
        <div class="badges"><span class="badge t">◷ ${lesson.minutes} min</span><span class="badge l">▮ ${lesson.level}</span><span class="badge s">≡ ${lesson.track === "algorithms" ? "Algorithms" : lesson.trackName}</span></div>
      </div>
      <div style="display:flex;align-items:flex-start;padding-right:20px">
        <div class="metrics" id="metrics"></div>
        <div class="stage-tools" style="margin-top:8px"><button class="tool-btn" id="replayBtn" title="Replay (R)">↺ Replay</button><button class="tool-btn" id="playBtn" title="Autoplay (Space)">▶ Play</button></div>
      </div>
      <div class="scene" id="sceneWrap"><div id="scene" style="position:absolute;inset:0"></div><div class="scene-controls" id="controls"></div></div>
      ${lesson.legend ? `<div class="legend">${lesson.legend.map(([c, t]) => `<span><i style="background:${c}"></i>${esc(t)}</span>`).join("")}</div>` : ""}
      <div class="timeline" id="timeline">
        <div class="timeline-head"><span>In this lesson</span><b></b></div>
        <div class="tl-row"><button class="tl-arrow" id="tlPrev" aria-label="Previous step">‹</button><div class="tl-track"></div><button class="tl-arrow" id="tlNext" aria-label="Next step">›</button></div>
      </div>
    </div></section>
    <aside class="right-col">
      <div class="card step-card" id="stepCard"></div>
      ${lesson.code ? `<div class="card code-card"><div class="card-title"><span class="dotc"></span>Pseudocode</div><pre class="code" id="code">${lesson.code.map((l) => `<div><span>${hl(l)}</span></div>`).join("")}</pre></div>` : ""}
      ${lesson.stats ? `<div class="card"><div class="card-title">${esc(lesson.statsTitle || "Live stats")}</div><div class="stats" id="stats"></div></div>` : ""}
      <div class="card"><div class="card-title">You'll learn</div><div class="learn-list" id="learn"></div></div>
    </aside>
  </div>`;
}

function bindStatic(app) {
  app.querySelector("#playBtn").onclick = togglePlay;
  app.querySelector("#replayBtn").onclick = replay;
  app.querySelector("#tlPrev").onclick = () => { stop(); go(cur.i - 1); };
  app.querySelector("#tlNext").onclick = () => { stop(); next(); };
  renderControls();
}

function renderControls() {
  const box = document.querySelector("#controls");
  const ctr = cur.lesson.controls;
  if (!box) return;
  if (!ctr?.length) { box.innerHTML = ""; return; }
  const p = cur.params;
  box.innerHTML = `<div class="ctrl">${ctr.map((c, k) => {
    if (c.type === "button") return `<button data-k="${k}" class="${c.ghost ? "ghost" : ""}">${esc(c.label)}</button>`;
    if (c.type === "select") return `<label>${esc(c.label)} <select data-k="${k}">${c.options.map((o) => `<option ${String(p[c.key]) === String(o) ? "selected" : ""}>${esc(o)}</option>`).join("")}</select></label>`;
    if (c.type === "range") return `<label>${esc(c.label)} <input type="range" data-k="${k}" min="${c.min}" max="${c.max}" step="${c.step || 1}" value="${p[c.key]}"><b data-out="${k}">${p[c.key]}</b></label>`;
    return `<label>${esc(c.label)} <input type="${c.type}" data-k="${k}" value="${esc(p[c.key])}" ${c.min != null ? `min="${c.min}" max="${c.max}"` : ""}></label>`;
  }).join("")}</div>`;
  box.querySelectorAll("[data-k]").forEach((el) => {
    const c = ctr[+el.dataset.k];
    if (c.type === "button") el.onclick = () => rebuild(c.action(structuredClone(cur.params)), true, !!c.toEnd);
    else {
      const apply = () => {
        let v = el.value;
        if (c.type === "number" || c.type === "range") v = Math.max(c.min ?? -Infinity, Math.min(c.max ?? Infinity, Number(v)));
        const out = box.querySelector(`[data-out="${el.dataset.k}"]`);
        if (out) out.textContent = v;
        const np = structuredClone(cur.params); np[c.key] = v;
        rebuild(c.normalize ? c.normalize(np) : np, !!c.redraw, !!c.toEnd, !!c.keepStep);
      };
      el.addEventListener(c.type === "range" ? "input" : "change", apply);
    }
  });
}
