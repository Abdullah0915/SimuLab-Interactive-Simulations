/**
 * Lesson: Proof-of-Work — a live, real SHA-256 miner in the browser.
 * Mining runs in small batches per animation frame so the page stays smooth.
 */
import { sha256 } from "../core/sha256.js";
import { esc } from "../core/iso.js";

const HEADER = "block 812 | prev 000a3f…c91 | Ali pays Sara 5";
const tryNonce = (n) => sha256(`${HEADER} | nonce ${n}`);
function solve(d) {
  const z = "0".repeat(d);
  for (let n = 0; n < 5e6; n++) { const h = tryNonce(n); if (h.startsWith(z)) return { n, h }; }
  return null;
}
let SOLVED;
const solved = () => (SOLVED ||= { 1: solve(1), 2: solve(2), 3: solve(3) });
let job = null; // running miner

export default {
  id: "proof-of-work",
  title: "Proof-of-Work Mining",
  summary: "Guess nonces until the hash falls below a target. Easy to check, expensive to produce.",
  level: "Intermediate",
  minutes: 9,
  autoplayMs: 3800,
  keywords: ["mining", "nonce", "difficulty", "target", "hashrate", "bitcoin", "consensus"],
  learn: ["The mining puzzle: hash below a target", "Why the only strategy is guessing", "How difficulty scales the work 16× per zero", "Verification costs a single hash"],
  learnAt: [0, 2, 4, 5],
  code: [
    "mine(header, difficulty):",
    "  nonce = 0",
    "  repeat:",
    "    h = SHA256(header + nonce)",
    "    if h starts with difficulty zeros: return nonce",
    "    nonce = nonce + 1",
    "verify(header, nonce): one SHA256 — instant",
  ],
  statsTitle: "Expected work",
  stats: (s) => [1, 2, 3, 4, 5, 6].map((d) => ({ label: `${d} zero${d > 1 ? "s" : ""}`, sub: `16^${d}`, value: (16 ** d).toLocaleString(), on: d === s.diff })),
  statsFoot: () => "Each extra hex zero multiplies the expected tries by 16. Bitcoin's target today needs roughly 10²³ hashes per block.",

  build() {
    const S = solved();
    const st = (o) => ({ diff: 3, log: [], ...o, metrics: [{ label: "difficulty", value: `${o.diff ?? 3} zeros` }, { label: "expected tries", value: (16 ** (o.diff ?? 3)).toLocaleString() },
      { label: "nonce", value: o.nonce ?? "—", cls: o.win ? "good" : "" }] });
    const first = Array.from({ length: 6 }, (_, n) => ({ n, h: tryNonce(n) }));
    return [
      st({ nonce: null, label: "The puzzle", tag: "Problem", title: "Find a nonce that makes the hash start with 000", line: [0],
        body: `<p>Miners take the block header and append a number, the <b>nonce</b>. The block is only accepted if <code class="inline">SHA256(header + nonce)</code> starts with enough zeros.</p><p>Here the target is <b>3</b> leading hex zeros.</p>`,
        idea: "Because hashes are unpredictable, there is no shortcut — only trying nonces one after another." }),
      st({ nonce: 0, log: first.slice(0, 1), label: "Try 0", tag: "Step", title: `nonce 0 → ${first[0].h.slice(0, 10)}… ✕`, line: [1, 3, 4],
        body: `<p>Hash with nonce 0. It doesn't start with 000. Rejected.</p>` }),
      st({ nonce: 5, log: first, label: "Keep guessing", tag: "Step", title: "Try 1, 2, 3, 4, 5… all fail", line: [2, 3, 4, 5],
        body: `<p>Each try is a coin flip with very bad odds: a 1 in 16³ = <b>4,096</b> chance of three leading zeros.</p><p>Changing the nonce by 1 changes the hash completely (avalanche), so nearby nonces are no more likely to win.</p>` }),
      st({ nonce: S[3].n, win: true, log: [...first.slice(0, 3), { n: "…", h: "" }, { n: S[3].n, h: S[3].h, win: true }], label: "Found it", tag: "Insight", title: `nonce ${S[3].n.toLocaleString()} → 000… ✓`, line: [4],
        body: `<p>After <b>${(S[3].n + 1).toLocaleString()}</b> tries the hash starts with 000. This nonce is the <b>proof</b> that roughly that much work was done.</p>` }),
      st({ diff: 4, nonce: null, label: "Difficulty", tag: "Tradeoff", title: "Each extra zero = 16× more work", line: [4],
        body: `<p>1 zero: ~16 tries · 2: ~256 · 3: ~4,096 · 4: ~65,536 · 5: ~1 million.</p><p>Bitcoin retunes its target every 2,016 blocks so that, however many machines join, a block is found about every <b>10 minutes</b>.</p>` }),
      st({ nonce: S[3].n, win: true, verify: true, log: [{ n: S[3].n, h: S[3].h, win: true }], label: "Verify", tag: "Insight", title: "Checking the proof takes one hash", line: [6],
        body: `<p>Anyone can verify the block by hashing it <b>once</b> with nonce ${S[3].n.toLocaleString()}. Thousands of tries to make, one try to check.</p>`,
        idea: "That asymmetry lets strangers agree on which chain represents the most work — without trusting each other." }),
      st({ nonce: null, interactive: true, label: "Your turn", tag: "Recap", title: "Your turn: mine a block", line: [0, 1, 2, 3, 4, 5],
        body: `<p>Pick a difficulty and press <b>⛏ Start mining</b>. Watch the hash rate, the attempts and the target bar.</p><p>Try 5 or 6 zeros and feel why miners buy specialised hardware.</p>` }),
    ];
  },

  render(s) {
    const log = (s.log || []).map((r) => `<div class="${r.win ? "win" : ""}"><span>nonce ${r.n}</span><span>${r.h ? fmt(r.h, s.diff) : ""}</span><span>${r.h ? (r.win ? "✓" : "✕") : ""}</span></div>`).join("");
    return `<div class="scene-html"><div class="miner">
      <div class="field full"><label>Block header</label><div class="hex">${esc(HEADER)} | nonce <b id="pnonce">${s.nonce ?? "?"}</b></div></div>
      <div class="field"><label>Nonce</label><div class="big-num" id="pn">${s.nonce != null ? s.nonce.toLocaleString() : "—"}</div><div style="color:var(--muted);font-size:11px" id="prate">${s.interactive ? "ready" : s.verify ? "verified with 1 hash ✓" : ""}</div></div>
      <div class="field"><label>Target</label><div class="big-num">${"0".repeat(s.diff)}<span style="color:var(--muted)">${"x".repeat(Math.max(0, 6 - s.diff))}…</span></div>
        ${s.interactive ? `<div style="display:flex;gap:6px;align-items:center;margin-top:4px"><select id="pdiff">${[1, 2, 3, 4, 5, 6].map((d) => `<option value="${d}" ${d === 4 ? "selected" : ""}>${d} zeros</option>`).join("")}</select><button class="btn primary" id="pgo" style="height:32px;flex:1;justify-content:center">⛏ Start mining</button></div>` : `<div style="color:var(--muted);font-size:11px">${(16 ** s.diff).toLocaleString()} tries expected</div>`}
      </div>
      <div class="field full"><label>Current hash</label><div class="hex" id="ph">${s.log?.length && s.log.at(-1).h ? fmt(s.log.at(-1).h, s.diff) : "—"}</div>
        <div class="target-bar" style="margin-top:8px" title="Where the hash value falls; it must land in the green zone"><i style="width:${Math.max(0.6, 100 / 16 ** s.diff)}%"></i><b id="pbar" style="left:${s.log?.length && s.log.at(-1).h ? (parseInt(s.log.at(-1).h.slice(0, 6), 16) / 0xffffff) * 100 : 50}%"></b></div>
        <div style="display:flex;justify-content:space-between;font-size:10px;color:var(--muted);margin-top:2px"><span>0x000…</span><span>hash value →</span><span>0xfff…</span></div></div>
      <div class="field full"><label>Attempts</label><div class="attempts" id="plog">${log || `<span style="color:var(--muted)">no attempts yet</span>`}</div></div>
    </div></div>`;
  },

  mount(el, s) {
    if (job) { job.stop = true; job = null; }
    if (!s.interactive) return;
    const go = el.querySelector("#pgo");
    go.onclick = () => {
      if (job) { job.stop = true; job = null; go.textContent = "⛏ Start mining"; return; }
      const d = +el.querySelector("#pdiff").value, z = "0".repeat(d);
      const j = (job = { stop: false });
      let n = Math.floor(Math.random() * 1e6), tries = 0, best = "f".repeat(64);
      const t0 = performance.now(), recent = [];
      go.textContent = "■ Stop";
      const frame = () => {
        if (j.stop || !el.isConnected) return;
        const tEnd = performance.now() + 14;
        let h;
        do { h = tryNonce(n); tries++; if (h < best) best = h; if (h.startsWith(z)) break; n++; } while (performance.now() < tEnd);
        const win = h.startsWith(z);
        const rate = tries / ((performance.now() - t0) / 1000);
        recent.unshift({ n, h, win }); recent.length = Math.min(recent.length, 7);
        el.querySelector("#pn").textContent = n.toLocaleString();
        el.querySelector("#pnonce").textContent = n;
        el.querySelector("#prate").textContent = `${Math.round(rate).toLocaleString()} hashes/s · ${tries.toLocaleString()} tries`;
        el.querySelector("#ph").innerHTML = fmt(h, d);
        el.querySelector("#pbar").style.left = (parseInt(h.slice(0, 6), 16) / 0xffffff) * 100 + "%";
        el.querySelector(".target-bar i").style.width = Math.max(0.6, 100 / 16 ** d) + "%";
        el.querySelector("#plog").innerHTML = recent.map((r) => `<div class="${r.win ? "win" : ""}"><span>nonce ${r.n}</span><span>${fmt(r.h, d)}</span><span>${r.win ? "✓" : "✕"}</span></div>`).join("") +
          `<div style="color:var(--muted)">best so far: ${fmt(best, d)}</div>`;
        if (win) {
          job = null; go.textContent = "⛏ Mine again";
          el.querySelector("#prate").innerHTML = `<b style="color:var(--good)">Block mined!</b> ${tries.toLocaleString()} tries in ${((performance.now() - t0) / 1000).toFixed(2)} s`;
          return;
        }
        n++;
        requestAnimationFrame(frame);
      };
      requestAnimationFrame(frame);
    };
  },

  quiz: [
    { q: "What does a miner change to get a new hash?", options: ["The transactions' amounts", "The nonce", "The previous hash", "SHA-256 itself"], answer: 1, explain: "The nonce is a free number in the header that miners iterate over." },
    { q: "Difficulty goes from 4 to 5 leading hex zeros. Expected work…", options: ["+1 try", "×2", "×16", "×256"], answer: 2, explain: "Each hex digit has 16 possible values, so one more required zero is 16× harder." },
    { q: "How expensive is it to verify a mined block's proof-of-work?", options: ["As expensive as mining", "One hash", "Half the mining work", "Impossible"], answer: 1, explain: "Re-hash the header with the given nonce and check the zeros — instant." },
  ],
};

function fmt(h, d) { const z = h.match(/^0*/)[0]; const ok = z.length >= d; return `<span class="${ok ? "z" : ""}" style="${ok ? "" : "color:var(--bad);font-weight:700"}">${z || h[0]}</span>${h.slice(z.length || 1, 40)}…`; }
