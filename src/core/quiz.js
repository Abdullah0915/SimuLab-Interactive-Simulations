/**
 * quiz.js — end-of-lesson "check yourself" modal with instant feedback.
 */
import { esc } from "./iso.js";

/**
 * @param {object} lesson   lesson with a quiz array
 * @param {(score:number,total:number)=>object|undefined} onDone  returns next lesson
 */
export function openQuiz(lesson, onDone) {
  const modal = document.getElementById("modal");
  const qs = lesson.quiz || [];
  let k = 0, score = 0, answered = false;

  const close = () => { modal.hidden = true; modal.innerHTML = ""; document.removeEventListener("keydown", onKey); };
  const onKey = (e) => { if (e.key === "Escape") close(); };
  document.addEventListener("keydown", onKey);
  modal.onclick = (e) => { if (e.target === modal) close(); };

  function render() {
    if (k >= qs.length) return finish();
    const q = qs[k];
    answered = false;
    modal.innerHTML = `<div class="modal-box">
      <div style="display:flex;justify-content:space-between;align-items:center">
        <span class="tag recap">Check yourself</span>
        <div class="dots">${qs.map((_, i) => `<i class="${i <= k ? "on" : ""}"></i>`).join("")}</div>
      </div>
      <h2 style="margin-top:12px">${esc(lesson.title)}</h2>
      <div class="quiz-q">${k + 1}. ${q.q}</div>
      ${q.options.map((o, i) => `<button class="quiz-opt" data-i="${i}">${String.fromCharCode(65 + i)}. ${o}</button>`).join("")}
      <div id="explain"></div>
      <div class="quiz-foot"><button class="btn" id="qClose">Close</button><button class="btn primary" id="qNext" disabled style="flex:0 0 auto;min-width:140px"><span>${k === qs.length - 1 ? "Finish" : "Next question"}</span><span>→</span></button></div>
    </div>`;
    modal.hidden = false;
    modal.querySelectorAll(".quiz-opt").forEach((b) => (b.onclick = () => pick(+b.dataset.i)));
    modal.querySelector("#qClose").onclick = close;
    modal.querySelector("#qNext").onclick = () => { k++; render(); };
  }

  function pick(i) {
    if (answered) return;
    answered = true;
    const q = qs[k];
    const right = i === q.answer;
    if (right) score++;
    modal.querySelectorAll(".quiz-opt").forEach((b, j) => {
      if (j === q.answer) b.classList.add("right");
      else if (j === i) b.classList.add("wrong");
    });
    modal.querySelector("#explain").innerHTML = `<div class="quiz-explain"><b>${right ? "Correct!" : "Not quite."}</b> ${q.explain}</div>`;
    modal.querySelector("#qNext").disabled = false;
  }

  function finish() {
    const nxt = onDone(score, qs.length);
    const perfect = score === qs.length;
    modal.innerHTML = `<div class="modal-box" style="text-align:center">
      <div style="font-size:46px">${perfect ? "🏆" : score ? "🎉" : "📘"}</div>
      <h2>Lesson complete!</h2>
      <p style="color:var(--muted)">You scored <b style="color:var(--ink)">${score} / ${qs.length}</b> on <b style="color:var(--ink)">${esc(lesson.title)}</b>.</p>
      <div class="quiz-foot" style="justify-content:center;gap:10px">
        <button class="btn" id="qRetry">↺ Retake quiz</button>
        ${nxt ? `<a class="btn primary" style="flex:0 0 auto;min-width:220px" href="#/lesson/${nxt.id}/1" id="qNextLesson"><span>Next: ${esc(nxt.title)}</span><span>→</span></a>` : `<a class="btn primary" href="#/progress" style="flex:0 0 auto"><span>See your progress</span><span>→</span></a>`}
      </div></div>`;
    modal.querySelector("#qRetry").onclick = () => { k = 0; score = 0; render(); };
    modal.querySelectorAll("a").forEach((a) => (a.onclick = close));
    confetti();
  }
  render();
}

/** Small canvas confetti burst. */
export function confetti() {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const c = document.createElement("canvas");
  c.className = "confetti";
  c.width = innerWidth; c.height = innerHeight;
  document.body.appendChild(c);
  const g = c.getContext("2d");
  const colors = ["#e2694f", "#f6c872", "#a5d692", "#9fc6ee", "#c9b9f2", "#2b2622"];
  const ps = Array.from({ length: 140 }, () => ({
    x: innerWidth / 2, y: innerHeight / 2.4, vx: (Math.random() - 0.5) * 16, vy: -Math.random() * 15 - 4,
    s: 5 + Math.random() * 6, r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.4, c: colors[(Math.random() * colors.length) | 0],
  }));
  let t = 0;
  (function frame() {
    g.clearRect(0, 0, c.width, c.height);
    for (const p of ps) {
      p.vy += 0.42; p.x += p.vx; p.y += p.vy; p.r += p.vr; p.vx *= 0.99;
      g.save(); g.translate(p.x, p.y); g.rotate(p.r); g.fillStyle = p.c; g.fillRect(-p.s / 2, -p.s / 3, p.s, p.s * 0.66); g.restore();
    }
    if (++t < 150) requestAnimationFrame(frame); else c.remove();
  })();
}
