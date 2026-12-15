/**
 * Lesson: Hashing with SHA-256 — real hashes computed in the browser.
 * The scene is an HTML widget: edit the input and the digest and its 256-bit
 * map update live, with flipped bits highlighted against a reference input.
 */
import { sha256, hexBits } from "../core/sha256.js";
import { esc } from "../core/iso.js";

const BASE = "Hello, SimuLab!";
const LONG = "Ledger page 42: Ali sends 0.5 BTC to Sara. Sara sends 0.2 BTC to Omar. Omar sends 0.1 BTC to Zain. Zain sends 0.05 BTC back to Ali. Every line of this page, every space and every digit, feeds into the same 256-bit fingerprint, and changing any one of them would produce a completely different digest.";

const flips = (a, b) => { const x = hexBits(a), y = hexBits(b); return x.reduce((n, v, i) => n + (v !== y[i]), 0); };

export default {
  id: "hashing",
  title: "Hashing with SHA-256",
  summary: "A fingerprint for any data: same input, same hash — change one character and everything changes.",
  level: "Beginner",
  minutes: 7,
  autoplayMs: 3600,
  keywords: ["sha256", "hash function", "avalanche", "fingerprint", "digest", "crypto"],
  learn: ["What a hash function outputs", "Deterministic: same input, same hash", "The avalanche effect", "Fixed size and one-way"],
  learnAt: [0, 1, 2, 4],
  code: [
    "digest = SHA256(input)       // 256 bits = 64 hex chars",
    "SHA256(x) == SHA256(x)       // always",
    "SHA256(x) vs SHA256(x')      // ~128 of 256 bits differ",
    "len(SHA256(anything)) == 256 bits",
    "input = ?  given only digest // infeasible: 2^256 tries",
  ],
  statsTitle: "Hash facts",
  stats: (s) => [
    { label: "Input size", value: new TextEncoder().encode(s.text).length + " B" },
    { label: "Output size", value: "256 bits" },
    { label: "Bits flipped", sub: "vs reference", value: s.compare != null ? flips(sha256(s.text), sha256(s.compare)) : "–", on: s.compare != null },
    { label: "Possible outputs", value: "2²⁵⁶" },
  ],

  build() {
    const m = (t, c) => [{ label: "input", value: `${new TextEncoder().encode(t).length} bytes` }, { label: "digest", value: "256 bits" },
      { label: "bits flipped", value: c != null ? `${flips(sha256(t), sha256(c))} / 256` : "—", cls: c != null && c !== t ? "hot" : "" }];
    const st = (o) => ({ ...o, metrics: m(o.text, o.compare) });
    return [
      st({ text: BASE, label: "Fingerprint", tag: "Technique", title: "Any data in, 64 hex characters out", line: [0],
        body: `<p>SHA-256 takes input of any length and produces a <b>256-bit</b> digest, written as 64 hexadecimal characters.</p><p>This is a <b>real</b> SHA-256 computed in your browser — type in the box and watch it change.</p>`,
        idea: "A hash is a fingerprint: tiny, fixed-size, and unique in practice to its input." }),
      st({ text: BASE, compare: BASE, label: "Deterministic", tag: "Insight", title: "Same input → same hash, every time", line: [1],
        body: `<p>Hash “${esc(BASE)}” on any computer, today or in ten years, and you get exactly this digest. <b>0</b> bits differ from the reference.</p><p>That's what lets thousands of nodes agree on data without trusting each other.</p>` }),
      st({ text: "Hello, SimuLab.", compare: BASE, label: "Avalanche", tag: "Insight", title: "Change one character — half the bits flip", line: [2],
        body: `<p>Only the last character changed (<b>!</b> → <b>.</b>). Highlighted squares are bits that flipped: about <b>half</b> of all 256.</p><p>There's no way to tell that the inputs were nearly identical. This is the <span class="hl">avalanche effect</span>.</p>` }),
      st({ text: LONG, label: "Any size", tag: "Technique", title: "A whole paragraph → still 256 bits", line: [3],
        body: `<p>${LONG.length} characters in, the same 64 hex characters out. A 4 GB movie file would also hash to 256 bits.</p><p>So a hash can stand in for a file, a block of transactions, or a whole history.</p>` }),
      st({ text: BASE, label: "One-way", tag: "Tradeoff", title: "Easy forwards, impossible backwards", line: [4],
        body: `<p>Computing the hash takes microseconds. But given only a digest, the sole way to find an input is to guess: about <b>2²⁵⁶</b> tries — more than the atoms in the observable universe.</p><p>Proof-of-work (lesson 3) is built on exactly this asymmetry.</p>` }),
      st({ text: "Type anything here…", compare: BASE, label: "Your turn", tag: "Recap", title: "Your turn: try to make two similar hashes", line: [0, 2],
        body: `<p>Edit the input. The bit map compares your digest with the hash of “${esc(BASE)}”.</p><p>Try to get fewer than 100 bits flipped by changing the text. (Hint: you can't — except by typing the same text.)</p>`,
        idea: "Deterministic, fixed-size, avalanche, one-way: the four properties every blockchain relies on." }),
    ];
  },

  render(s) {
    return `<div class="scene-html"><div class="hashbox">
      <div class="field"><label>Input <span id="hlen"></span></label><textarea id="hin" rows="${s.text.length > 60 ? 4 : 2}" spellcheck="false">${esc(s.text)}</textarea></div>
      <div style="display:flex;align-items:center;gap:10px;justify-content:center">
        <span style="height:2px;flex:1;background:var(--line-2)"></span>
        <span class="ctrl" style="font-weight:700;font-family:var(--sans);font-size:14px;background:var(--accent);color:#fff">⬡ SHA-256</span>
        <span style="height:2px;flex:1;background:var(--line-2)"></span>
      </div>
      <div class="field"><label>Digest · 64 hex characters</label><div class="hex" id="hout"></div></div>
      <div class="field"><label id="hbl">256-bit map</label><div class="bits" id="hbits"></div></div>
      ${s.compare != null ? `<div class="field" style="box-shadow:none;border-style:dashed;opacity:.85"><label>Reference: “${esc(s.compare)}”</label><div class="hex" style="font-size:11.5px">${sha256(s.compare)}</div></div>` : ""}
    </div></div>`;
  },

  mount(el, s) {
    const inp = el.querySelector("#hin");
    const ref = s.compare != null ? sha256(s.compare) : null;
    const refBits = ref ? hexBits(ref) : null;
    const update = () => {
      const d = sha256(inp.value);
      const bits = hexBits(d);
      el.querySelector("#hlen").textContent = `· ${new TextEncoder().encode(inp.value).length} bytes`;
      el.querySelector("#hout").innerHTML = ref ? [...d].map((c, i) => (c !== ref[i] ? `<span class="d">${c}</span>` : c)).join("") : d;
      el.querySelector("#hbits").innerHTML = bits.map((b, i) => `<i class="${refBits && b !== refBits[i] ? "flip" : b ? "on" : ""}"></i>`).join("");
      if (refBits) {
        const n = bits.reduce((a, b, i) => a + (b !== refBits[i]), 0);
        el.querySelector("#hbl").innerHTML = `256-bit map · <b style="color:var(--accent)">${n} bits differ</b> from the reference`;
        const met = [...document.querySelectorAll("#metrics .metric")].find((m) => m.textContent.includes("bits flipped"));
        if (met) met.querySelector("b").textContent = `${n} / 256`;
        const row = [...document.querySelectorAll("#stats .stat-row")].find((r) => r.textContent.includes("Bits flipped"));
        if (row) row.querySelector("b").textContent = n;
      }
    };
    inp.addEventListener("input", update);
    update();
  },

  quiz: [
    { q: "How long is a SHA-256 digest?", options: ["Depends on the input", "256 bits (64 hex characters)", "1 KB", "32 bits"], answer: 1, explain: "Every input, from one byte to a terabyte, produces exactly 256 bits." },
    { q: "You change one letter of the input. The hash…", options: ["Changes by one character", "Stays the same", "Changes completely — about half the bits flip", "Gets longer"], answer: 2, explain: "The avalanche effect makes similar inputs produce unrelated-looking digests." },
    { q: "Why can't you recover the input from a hash?", options: ["It's encrypted with a key", "Hashing is one-way: the only route is guessing", "The hash is deleted", "You can, easily"], answer: 1, explain: "There is no inverse function; brute force over 2²⁵⁶ possibilities is infeasible." },
  ],
};
