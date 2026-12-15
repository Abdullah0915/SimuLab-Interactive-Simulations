/**
 * main.js — boots SimuLab: theme, hash router, search palette, shortcuts.
 *
 * Routes
 *   #/                         home
 *   #/learn                    resume the first unfinished lesson
 *   #/lesson/:id/:step         lesson player
 *   #/playground/sorting       sorting race
 *   #/playground/load-balancer live load balancer simulator
 *   #/cheatsheets              reference tables
 *   #/progress                 progress dashboard
 */
import { LESSONS } from "./lessons/index.js";
import { showLesson, leaveLesson, lessonKey } from "./core/player.js";
import { store } from "./core/store.js";
import { renderHome } from "./pages/home.js";
import { renderCheatsheets } from "./pages/cheatsheets.js";
import { renderProgress } from "./pages/progress.js";
import { renderSortingRace } from "./pages/playground-sorting.js";
import { renderLoadBalancer } from "./pages/playground-lb.js";

const app = document.getElementById("app");
let cleanup = null;

/* ---------------- theme ---------------- */
const saved = store.get().theme;
const initial = saved || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
setTheme(initial, false);
function setTheme(t, persist = true) {
  document.documentElement.dataset.theme = t;
  document.getElementById("themeBtn").textContent = t === "dark" ? "☀" : "☾";
  document.querySelector('meta[name="theme-color"]').content = t === "dark" ? "#1b1916" : "#f4ede2";
  if (persist) store.setTheme(t);
}
document.getElementById("themeBtn").onclick = () => {
  setTheme(document.documentElement.dataset.theme === "dark" ? "light" : "dark");
  route(true); // scenes are drawn with theme colours — repaint
};

/* ---------------- router ---------------- */
function route(force = false) {
  const parts = location.hash.replace(/^#\/?/, "").split("/").filter(Boolean);
  const [page, a, b] = parts;
  document.body.classList.remove("menu-open");
  document.querySelectorAll("[data-nav]").forEach((n) => n.classList.toggle("active",
    n.dataset.nav === (page === "lesson" ? "learn" : page || "home")));

  if (page === "lesson") {
    if (cleanup) { cleanup(); cleanup = null; }
    if (force) leaveLesson();
    showLesson(app, a, +b || 1);
    return;
  }
  leaveLesson();
  if (cleanup) { cleanup(); cleanup = null; }
  document.body.dataset.track = page === "playground" && a === "load-balancer" ? "systems" : "algorithms";
  window.scrollTo(0, 0);

  if (!page) cleanup = renderHome(app);
  else if (page === "learn") {
    const st = store.get().lessons;
    const l = LESSONS.find((x) => !st[x.id]?.done) || LESSONS[0];
    location.replace(`#/lesson/${l.id}/${(st[l.id]?.last ?? 0) + 1}`);
  }
  else if (page === "playground") cleanup = a === "load-balancer" ? renderLoadBalancer(app) : renderSortingRace(app);
  else if (page === "cheatsheets") cleanup = renderCheatsheets(app);
  else if (page === "progress") cleanup = renderProgress(app, () => route(true));
  else location.replace("#/");
}
addEventListener("hashchange", () => route());

/* ---------------- search palette ---------------- */
const palette = document.getElementById("palette");
const pInput = document.getElementById("paletteInput");
const pList = document.getElementById("paletteList");
const ENTRIES = [
  ...LESSONS.map((l) => ({ title: l.title, sub: `${l.trackName} · ${l.chapter.name}`, href: `#/lesson/${l.id}/1`, color: l.chapter.color,
    text: [l.title, l.summary, ...(l.learn || []), ...(l.keywords || [])].join(" ").toLowerCase() })),
  { title: "Sorting Race", sub: "Playground", href: "#/playground/sorting", color: "#f6c872", text: "sorting race playground bubble quick merge insertion compare" },
  { title: "Load Balancer Simulator", sub: "Playground", href: "#/playground/load-balancer", color: "#a5d692", text: "load balancer simulator traffic servers latency round robin least connections" },
  { title: "Cheatsheets", sub: "Reference", href: "#/cheatsheets", color: "#9fc6ee", text: "cheatsheet big-o complexity latency numbers glossary" },
  { title: "Progress", sub: "Your learning", href: "#/progress", color: "#c9b9f2", text: "progress score quiz completed" },
];
let sel = 0, results = ENTRIES;
function openPalette() { palette.hidden = false; pInput.value = ""; filter(); pInput.focus(); }
function closePalette() { palette.hidden = true; }
function filter() {
  const q = pInput.value.trim().toLowerCase();
  results = !q ? ENTRIES : ENTRIES.filter((e) => q.split(/\s+/).every((w) => e.text.includes(w) || e.title.toLowerCase().includes(w)))
    .sort((a, b) => b.title.toLowerCase().includes(q) - a.title.toLowerCase().includes(q));
  sel = 0;
  drawList();
}
function drawList() {
  pList.innerHTML = results.length ? results.map((e, i) => `<li class="${i === sel ? "sel" : ""}" data-i="${i}"><i style="background:${e.color}"></i>${e.title}<small>${e.sub}</small></li>`).join("")
    : `<li style="color:var(--muted)">No matches — try “hash”, “cache” or “graph”.</li>`;
  pList.querySelectorAll("li[data-i]").forEach((li) => (li.onclick = () => pick(+li.dataset.i)));
  pList.querySelector(".sel")?.scrollIntoView({ block: "nearest" });
}
function pick(i) { const e = results[i]; if (!e) return; closePalette(); location.hash = e.href; }
pInput.addEventListener("input", filter);
pInput.addEventListener("keydown", (e) => {
  if (e.key === "ArrowDown") { sel = Math.min(sel + 1, results.length - 1); drawList(); e.preventDefault(); }
  else if (e.key === "ArrowUp") { sel = Math.max(sel - 1, 0); drawList(); e.preventDefault(); }
  else if (e.key === "Enter") pick(sel);
  else if (e.key === "Escape") closePalette();
});
palette.addEventListener("click", (e) => { if (e.target === palette) closePalette(); });
document.getElementById("searchBtn").onclick = openPalette;

/* ---------------- global keys ---------------- */
addEventListener("keydown", (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); palette.hidden ? openPalette() : closePalette(); return; }
  if (!palette.hidden || !document.getElementById("modal").hidden) return;
  if (e.key === "/" && !e.target.closest("input, textarea")) { e.preventDefault(); openPalette(); return; }
  if (lessonKey(e)) e.preventDefault();
});
document.getElementById("menuBtn").onclick = () => document.body.classList.toggle("menu-open");

route();
