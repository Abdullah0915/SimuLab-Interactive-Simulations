/**
 * Lesson: The Blockchain — blocks linked by hashes. Tamper with one and watch
 * every later block break; re-mine to repair. Hashes and mining are real
 * (SHA-256, difficulty "000" = 3 leading hex zeros).
 */
import { sha256 } from "../core/sha256.js";
import { esc } from "../core/iso.js";

const DIFF = "000";
const GENESIS_PREV = "0".repeat(64);
const DATA = ["Genesis: 50 coins to Ali", "Ali pays Sara 5", "Sara pays Omar 2", "Omar pays Zain 1"];

const hashOf = (b) => sha256(`${b.n}|${b.prev}|${b.data}|${b.nonce}`);
function mine(b) {
  for (let nonce = 0; nonce < 2e6; nonce++) {
    const h = sha256(`${b.n}|${b.prev}|${b.data}|${nonce}`);
    if (h.startsWith(DIFF)) return { nonce, hash: h, tries: nonce + 1 };
  }
  return { nonce: 0, hash: hashOf(b), tries: 2e6 };
}
/** Recompute links: each prev is the previous block's current hash. */
function relink(blocks) {
  blocks.forEach((b, i) => { b.prev = i ? blocks[i - 1].hash : GENESIS_PREV; b.hash = hashOf(b); });
  return blocks;
}
function mineChain(datas) {
  const out = [];
  datas.forEach((data, i) => {
    const b = { n: i + 1, data, prev: i ? out[i - 1].hash : GENESIS_PREV, nonce: 0 };
    const r = mine(b);
    out.push({ ...b, nonce: r.nonce, hash: r.hash });
  });
  return out;
}
const valid = (b) => b.hash.startsWith(DIFF);

let CHAIN; // mined once, lazily
const chain = () => (CHAIN ||= mineChain(DATA));

export default {
  id: "blockchain",
  title: "The Blockchain",
  summary: "Link blocks by their hashes so that changing the past breaks everything after it.",
  level: "Intermediate",
  minutes: 9,
  autoplayMs: 3800,
  keywords: ["block", "chain", "immutability", "tamper", "ledger", "prev hash", "nonce"],
  learn: ["What's inside a block", "How the previous hash links blocks", "Why tampering breaks every later block", "Why rewriting history is expensive"],
  learnAt: [0, 1, 3, 5],
  code: [
    "block.hash = SHA256(n | prev | data | nonce)",
    "block.prev = previousBlock.hash",
    "valid(block): block.hash starts with \"000\"",
    "chainValid: every block valid and every prev matches",
  ],
  legend: [["#a5d692", "valid block"], ["#ee8070", "broken block"]],
  statsTitle: "Chain status",
  stats: (s) => {
    const bs = s.blocks;
    const ok = bs.filter(valid).length;
    return [
      { label: "Blocks", value: bs.length },
      { label: "Valid", value: ok, on: ok === bs.length },
      { label: "Broken", value: bs.length - ok, on: ok !== bs.length },
      { label: "Difficulty", sub: "leading zeros", value: DIFF.length },
    ];
  },

  build() {
    const base = chain();
    const cp = () => base.map((b) => ({ ...b }));
    const st = (o) => ({ ...o, metrics: [{ label: "blocks", value: o.blocks.length }, { label: "valid", value: o.blocks.filter(valid).length, cls: o.blocks.every(valid) ? "good" : "bad" },
      { label: "target", value: "hash < 000…" }] });
    const tampered = relink(cp().map((b, i) => (i === 1 ? { ...b, data: "Ali pays Sara 500" } : b)));
    const remined1 = (() => { const t = tampered.map((b) => ({ ...b })); const r = mine(t[1]); t[1].nonce = r.nonce; return relink(t); })();
    const reminedAll = (() => { const t = tampered.map((b) => ({ ...b })); for (let i = 1; i < t.length; i++) { t[i].prev = t[i - 1].hash; const r = mine(t[i]); t[i].nonce = r.nonce; t[i].hash = r.hash; } return t; })();
    return [
      st({ blocks: cp().slice(0, 1), focus: 0, label: "A block", tag: "Technique", title: "A block: data + a few numbers, hashed", line: [0],
        body: `<p>A block holds some data (transactions), its number, the previous block's hash and a <b>nonce</b>. All of it is fed into SHA-256.</p><p>A block only counts if its hash starts with <b>${DIFF}</b>. The miner found nonce <b>${base[0].nonce}</b> to make that happen.</p>`,
        idea: "The block's hash is its identity: change anything inside and it gets a different hash." }),
      st({ blocks: cp(), label: "Chain them", tag: "Technique", title: "Each block stores the previous block's hash", line: [1],
        body: `<p>Block 2's <b>prev</b> field equals block 1's hash, block 3 points to block 2, and so on. Each link is a fingerprint of everything before it.</p><p>All four blocks are valid: green.</p>` }),
      st({ blocks: cp(), focus: 1, label: "The ledger", tag: "Step", title: "The chain is a shared history", line: [3],
        body: `<p>Thousands of computers keep a copy of this chain. Anyone can check it: recompute each hash, check the zeros, check each prev matches.</p><p>Checking is cheap. Forging, as we'll see, is not.</p>` }),
      st({ blocks: tampered, focus: 1, label: "Tamper!", tag: "Problem", title: "Change block 2: 5 coins → 500", line: [0, 2],
        body: `<p>Someone edits block 2 to read “Ali pays Sara <b>500</b>”. Its hash changes completely and no longer starts with ${DIFF}: <b>invalid</b>.</p><p>Worse, block 3's prev now points to the new hash — so block 3's hash changes too, and block 4's. <b>Everything after the edit breaks.</b></p>`,
        changed: [["mod", "block 2 data"], ["rem", "blocks 2–4 invalid"]] }),
      st({ blocks: remined1, focus: 1, label: "Re-mine 2", tag: "Tradeoff", title: "Re-mine block 2… and 3 and 4 are still broken", line: [2, 3],
        body: `<p>The attacker searches for a new nonce for block 2 (${remined1[1].nonce} tries). Block 2 is green again.</p><p>But blocks 3 and 4 were built on the old hash. They're still red.</p>` }),
      st({ blocks: reminedAll, label: "Rewrite all", tag: "Insight", title: "To fake the past, redo all the work after it", line: [3],
        body: `<p>Re-mining every later block fixes the forgery — on this toy chain. On Bitcoin, each block needs ~10²³ hashes, and the honest network keeps adding new blocks faster than one attacker can redo old ones.</p>`,
        idea: "Immutability isn't a rule; it's economics. Changing history costs more than the whole network's work since that point." }),
      st({ blocks: cp(), interactive: true, label: "Your turn", tag: "Recap", title: "Your turn: break it, then fix it", line: [0, 1, 2, 3],
        body: `<p>Edit any block's data and watch the chain turn red. Then press <b>⛏ Mine</b> on each red block, left to right, to repair it.</p><p>Every hash here is a real SHA-256.</p>` }),
    ];
  },

  render(s) {
    return `<div class="scene-html" style="place-items:center stretch"><div class="chain">${s.blocks.map((b, i) => blockHTML(b, i, s)).join("")}</div></div>`;
  },

  mount(el, s) {
    const blocks = s.blocks.map((b) => ({ ...b }));
    const paint = () => {
      relinkKeepNonce(blocks);
      el.querySelector(".chain").innerHTML = blocks.map((b, i) => blockHTML(b, i, s, true)).join("");
      bind();
      const met = [...document.querySelectorAll("#metrics .metric")].find((m) => m.textContent.includes("valid"));
      if (met) { met.querySelector("b").textContent = blocks.filter(valid).length; met.className = "metric " + (blocks.every(valid) ? "good" : "bad"); }
    };
    const bind = () => {
      el.querySelectorAll("input[data-i]").forEach((inp) => inp.addEventListener("change", () => { blocks[+inp.dataset.i].data = inp.value; paint(); }));
      el.querySelectorAll("input[data-i]").forEach((inp) => inp.addEventListener("input", () => {
        const i = +inp.dataset.i; blocks[i].data = inp.value; relinkKeepNonce(blocks);
        blocks.forEach((b, k) => {
          const card = el.querySelector(`.block[data-b="${k}"]`);
          if (!card) return;
          card.classList.toggle("bad", !valid(b)); card.classList.toggle("good", valid(b));
          card.querySelector(".h").innerHTML = fmtHash(b.hash);
          card.querySelector(".pv").textContent = short(b.prev);
          card.querySelector(".st").textContent = valid(b) ? "✓" : "✕";
        });
      }));
      el.querySelectorAll("button[data-mine]").forEach((btn) => (btn.onclick = () => {
        const i = +btn.dataset.mine;
        btn.textContent = "mining…";
        setTimeout(() => { const r = mine(blocks[i]); blocks[i].nonce = r.nonce; paint(); }, 20);
      }));
    };
    bind();
  },

  quiz: [
    { q: "What links block N+1 to block N?", options: ["A timestamp", "Block N+1 stores block N's hash", "The same nonce", "A shared password"], answer: 1, explain: "The prev-hash field chains each block to the exact content of the one before." },
    { q: "Someone edits an old block. What happens?", options: ["Only that block changes", "That block and every block after it become invalid", "Nothing", "The whole network shuts down"], answer: 1, explain: "Its hash changes, which breaks the next block's prev link, and so on down the chain." },
    { q: "What makes rewriting history impractical on Bitcoin?", options: ["It's illegal", "You must redo the proof-of-work for every later block, faster than the honest network", "Blocks are encrypted", "Hashes can't be computed"], answer: 1, explain: "The cost of rewriting grows with every block added after the one you change." },
  ],
};

function relinkKeepNonce(blocks) { blocks.forEach((b, i) => { b.prev = i ? blocks[i - 1].hash : GENESIS_PREV; b.hash = hashOf(b); }); }
const short = (h) => h.slice(0, 10) + "…" + h.slice(-6);
function fmtHash(h) { const z = h.match(/^0*/)[0]; return `<span class="z">${z}</span>${h.slice(z.length, 24)}…`; }
function blockHTML(b, i, s, live) {
  const ok = valid(b);
  const editable = s.interactive || live;
  return `${i ? `<div class="link ${b.prev === s.blocks[i - 1]?.hash || live ? "" : "broken"}">⟶</div>` : ""}
  <div class="block ${ok ? "good" : "bad"}" data-b="${i}" style="${s.focus === i ? "outline:3px solid var(--accent);outline-offset:2px" : ""}">
    <h4><span>Block #${b.n}</span><span class="st">${ok ? "✓" : "✕"}</span></h4>
    <div class="row"><small>data</small>${editable ? `<input data-i="${i}" value="${esc(b.data)}">` : `<b>${esc(b.data)}</b>`}</div>
    <div class="row"><small>prev</small><span class="pv">${short(b.prev)}</span></div>
    <div class="row"><small>nonce</small>${b.nonce}</div>
    <div class="row"><small>hash</small><span class="h hex">${fmtHash(b.hash)}</span></div>
    ${s.interactive ? `<button class="tool-btn" data-mine="${i}" style="margin-top:6px;width:100%;justify-content:center">⛏ Mine</button>` : ""}
  </div>`;
}
