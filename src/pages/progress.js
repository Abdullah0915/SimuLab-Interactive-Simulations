/**
 * Progress dashboard — per-track rings and a lesson table with quiz scores.
 */
import { TRACKS, LESSONS } from "../lessons/index.js";
import { store } from "../core/store.js";
import { esc } from "../core/iso.js";

function ring(pct, color) {
  const r = 48, c = 2 * Math.PI * r;
  return `<svg class="ring" viewBox="0 0 120 120"><circle cx="60" cy="60" r="${r}" fill="none" stroke="var(--line)" stroke-width="12"/>
    <circle cx="60" cy="60" r="${r}" fill="none" stroke="${color}" stroke-width="12" stroke-linecap="round" stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - pct)}" transform="rotate(-90 60 60)" style="transition:stroke-dashoffset 1s"/>
    <text x="60" y="66" text-anchor="middle" font-family="var(--sans)" font-weight="700" font-size="22" fill="var(--ink)">${Math.round(pct * 100)}%</text></svg>`;
}

export function renderProgress(app, refresh) {
  const st = store.get().lessons;
  const done = LESSONS.filter((l) => st[l.id]?.done);
  const correct = done.reduce((n, l) => n + (st[l.id].score || 0), 0);
  const asked = done.reduce((n, l) => n + (st[l.id].total || 0), 0);
  app.innerHTML = `<div class="page">
    <div class="section-title" style="margin-top:6px"><h2 style="font-size:34px">Your progress</h2>
      <span>${done.length}/${LESSONS.length} lessons · quiz accuracy ${asked ? Math.round((correct / asked) * 100) : 0}%</span>
      <button class="btn" id="resetBtn" style="margin-left:auto;height:32px">↺ Reset progress</button></div>
    <div class="prog-grid">
      ${TRACKS.map((t) => {
        const ls = t.chapters.flatMap((c) => c.lessons);
        const d = ls.filter((l) => st[l.id]?.done).length;
        const nxt = ls.find((l) => !st[l.id]?.done);
        return `<div class="card prog-card">${ring(d / ls.length, t.color)}<div><h3 style="font-size:20px">${esc(t.name)}</h3>
          <p style="margin:4px 0 10px;color:var(--muted)">${d} of ${ls.length} lessons done</p>
          ${nxt ? `<a class="btn" href="#/lesson/${nxt.id}/1">Next: ${esc(nxt.title)} →</a>` : `<span class="pill ok">Track complete ✓</span>`}</div></div>`;
      }).join("")}
    </div>
    <div class="section-title"><h2>All lessons</h2></div>
    <div class="card prog-list">
      ${LESSONS.map((l, i) => {
        const s = st[l.id] || {};
        const steps = l.build(structuredClone(l.params || {})).length;
        return `<div class="row"><span style="color:var(--muted)">${String(i + 1).padStart(2, "0")}</span>
          <a href="#/lesson/${l.id}/1"><b>${esc(l.title)}</b> <small style="color:var(--muted)">· ${esc(l.trackName)}</small></a>
          <div class="bar"><i style="width:${s.done ? 100 : s.step != null ? ((s.step + 1) / steps) * 100 : 0}%;background:${TRACKS.find((t) => t.id === l.track).color}"></i></div>
          <span class="pill ${s.done ? "ok" : ""}">${s.done ? "done" : s.step != null ? "in progress" : "not started"}</span>
          <span class="pill">${s.done ? `quiz ${s.score}/${s.total}` : "—"}</span></div>`;
      }).join("")}
    </div>
  </div>`;
  const rb = app.querySelector("#resetBtn");
  rb.onclick = () => {   // two-click confirm (native confirm() is blocked in sandboxed frames)
    if (rb.dataset.armed) { store.reset(); refresh(); return; }
    rb.dataset.armed = "1"; rb.textContent = "Click again to reset"; rb.style.background = "var(--bad-bg)";
    setTimeout(() => { if (rb.isConnected) { delete rb.dataset.armed; rb.textContent = "↺ Reset progress"; rb.style.background = ""; } }, 3000);
  };
  return null;
}
