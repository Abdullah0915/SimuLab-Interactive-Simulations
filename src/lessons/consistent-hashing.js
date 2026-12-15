/**
 * Lesson: Consistent Hashing — place servers and keys on a ring so adding or
 * removing a server only moves a small slice of the keys.
 */
import { svg, at, atPx, pill, box, cyl, makeFit, layer, P, pal, col, text } from "../core/iso.js";

const R = 6.2, CX = 7, CY = 7;
const SCOL = { S1: "coral", S2: "blue", S3: "green", S4: "amber", S5: "purple" };
const KEYS = ["ali", "sara", "omar", "zain", "hina", "bilal", "ayesha", "usman", "fatima", "hamza", "maryam", "danish", "noor", "saad"];

/** FNV-1a → position on the ring in [0, 1). */
function h(s) {
  let x = 0x811c9dc5;
  for (const c of s) { x ^= c.charCodeAt(0); x = Math.imul(x, 0x01000193); }
  x ^= x >>> 13; x = Math.imul(x, 0x5bd1e995); x ^= x >>> 15;
  return (x >>> 0) / 4294967296;
}
const pos = (u, r = R) => [CX + r * Math.cos(u * 2 * Math.PI - Math.PI / 2), CY + r * Math.sin(u * 2 * Math.PI - Math.PI / 2)];

function assign(servers, vnodes) {
  const points = [];
  for (const sv of servers) for (let v = 0; v < vnodes; v++) points.push({ sv, u: h(vnodes > 1 ? `${sv}#${v}` : sv + "!") });
  points.sort((a, b) => a.u - b.u);
  const owner = {};
  for (const k of KEYS) {
    const u = h(k);
    owner[k] = (points.find((p) => p.u >= u) || points[0]).sv;
  }
  return { points, owner };
}

export default {
  id: "consistent-hashing",
  title: "Consistent Hashing",
  summary: "Spread keys across servers so that resizing the cluster moves as little data as possible.",
  level: "Advanced",
  minutes: 10,
  autoplayMs: 3000,
  keywords: ["sharding", "partitioning", "hash ring", "virtual nodes", "dynamo", "cassandra", "distributed cache"],
  learn: ["Why hash mod N breaks when N changes", "Servers and keys on a hash ring", "Adding or removing a node moves ~1/N of keys", "Virtual nodes for an even spread"],
  learnAt: [1, 3, 5, 7],
  code: [
    "ring = sorted(hash(server) for each server)",
    "lookup(key):",
    "  u = hash(key)",
    "  return first server clockwise from u",
    "",
    "// with virtual nodes:",
    "for each server, for v in 0..V: ring.add(hash(server#v))",
  ],
  legend: [["#f19274", "S1"], ["#9fc6ee", "S2"], ["#a5d692", "S3"], ["#f6c872", "S4"], ["#c9b9f2", "S5 (new)"]],
  statsTitle: "Keys per server",
  stats: (s) => Object.keys(SCOL).filter((k) => s.servers.includes(k)).map((k) => ({ label: k, value: KEYS.filter((x) => s.owner[x] === k).length, on: s.focus === k }))
    .concat([{ label: "Keys moved", sub: "this step", value: s.moved?.length ?? "–", on: !!s.moved?.length }]),
  statsFoot: () => `${KEYS.length} keys in total.`,

  build() {
    const steps = [];
    const S4 = ["S1", "S2", "S3", "S4"], S5 = [...S4, "S5"], S3 = ["S1", "S2", "S4", "S5"];
    const a4 = assign(S4, 1), a5 = assign(S5, 1), a3 = assign(S3, 1), v4 = assign(S4, 6);
    const modMoved = KEYS.filter((k) => Math.floor(h(k) * 1e6) % 4 !== Math.floor(h(k) * 1e6) % 5).length;
    const moved = (a, b) => KEYS.filter((k) => a.owner[k] !== b.owner[k]);
    const m = (a, servers, extra = []) => [...extra, { label: "servers", value: servers.length }, { label: "biggest share", value: Math.max(...servers.map((sv) => KEYS.filter((k) => a.owner[k] === sv).length)) + " keys" }];

    steps.push({ servers: S4, ...a4, showKeys: false, mod: true, label: "hash mod N", tag: "Problem", title: "Sharding with hash(key) mod N",
      body: `<p>You have 4 cache servers and pick one per key with <code class="inline">hash(key) mod 4</code>. Simple — until you add a 5th server.</p><p>Switching to <code class="inline">mod 5</code> sends <b>${modMoved} of ${KEYS.length}</b> keys to a different server. Almost the whole cache goes cold at once.</p>`,
      idea: "We want a scheme where adding one server moves only the keys that server should now own.",
      metrics: [{ label: "keys moved by mod", value: `${modMoved}/${KEYS.length}`, cls: "bad" }] });
    steps.push({ servers: S4, ...a4, showKeys: false, label: "The ring", tag: "Technique", title: "Hash the servers onto a ring", line: [0],
      body: `<p>Bend the hash range 0…2³² into a circle. Each server is hashed to a point on it.</p>`, metrics: m(a4, S4) });
    steps.push({ servers: S4, ...a4, showKeys: true, label: "Place keys", tag: "Technique", title: "Each key walks clockwise to a server", line: [1, 2, 3],
      body: `<p>Hash a key onto the same ring and walk <b>clockwise</b>: the first server you meet owns it. Key colours show their owner.</p>`, metrics: m(a4, S4) });
    const mv = moved(a4, a5);
    steps.push({ servers: S5, ...a5, showKeys: true, moved: mv, focus: "S5", label: "Add S5", tag: "Insight", title: `Add S5: only ${mv.length} key${mv.length === 1 ? "" : "s"} move`, line: [3],
      body: `<p>S5 lands on the ring and takes over just the arc between it and the previous server. Every other key stays put.</p><p>Moved: <b>${mv.length}</b> of ${KEYS.length} (vs ${modMoved} with mod N).</p>`,
      changed: [["add", "S5 on the ring"], ["mod", `${mv.length} keys → S5`]], metrics: m(a5, S5, [{ label: "keys moved", value: `${mv.length}/${KEYS.length}`, cls: "good" }]) });
    const mv2 = moved(a5, a3);
    steps.push({ servers: S3, ...a3, showKeys: true, moved: mv2, removed: "S3", label: "Remove S3", tag: "Insight", title: `S3 fails: its ${mv2.length} key${mv2.length === 1 ? "" : "s"} go to the next server`, line: [3],
      body: `<p>When a server leaves, only <b>its</b> keys move — to the next server clockwise. Nobody else is disturbed.</p>`,
      changed: [["rem", "S3 left the ring"], ["mod", `${mv2.length} keys reassigned`]], metrics: m(a3, S3, [{ label: "keys moved", value: `${mv2.length}/${KEYS.length}`, cls: "good" }]) });
    steps.push({ servers: S4, ...a4, showKeys: true, uneven: true, label: "Uneven arcs", tag: "Tradeoff", title: "Problem: random arcs are uneven",
      body: `<p>Back to 4 servers. With one point each, the gaps between them are random — some servers own a huge arc, others a sliver.</p><p>Look at the keys-per-server table: the load is lopsided.</p>`, metrics: m(a4, S4) });
    steps.push({ servers: S4, ...v4, showKeys: true, vnodes: true, label: "Virtual nodes", tag: "Technique", title: "Virtual nodes: many small arcs per server", line: [5, 6],
      body: `<p>Hash each server <b>6 times</b> (S1#0 … S1#5). Every server now owns many small arcs spread around the ring, so the shares even out.</p><p>Bonus: when a server leaves, its load spreads over <b>all</b> the others instead of one neighbour.</p>`,
      changed: [["add", "24 virtual nodes"]], metrics: m(v4, S4) });
    steps.push({ servers: S4, ...v4, showKeys: true, vnodes: true, label: "Recap", tag: "Recap", title: "Used by Dynamo, Cassandra, and CDNs", line: [],
      body: `<p>Consistent hashing moves only <b>~1/N</b> of keys when the cluster changes, and virtual nodes keep the load balanced.</p><p>It powers Amazon Dynamo, Cassandra, Discord's and many caching clusters.</p>`,
      idea: "Resize without reshuffling: that's what makes elastic, auto-scaling storage practical.", metrics: m(v4, S4) });
    return steps;
  },

  render(s) {
    const fit = makeFit([0, 0, 14, 14, 1.5], { max: 1.15, mx: 60, my: 40 });
    const p = pal();
    // ring path on the ground
    let ring = "";
    const N = 96;
    const d = Array.from({ length: N + 1 }, (_, i) => { const [x, y] = pos(i / N); const [px, py] = P(x, y, 0.05); return (i ? "L" : "M") + px.toFixed(1) + "," + py.toFixed(1); }).join(" ");
    const [cx, cy] = P(CX, CY, 0);
    const rx = Math.SQRT2 * Math.cos(Math.PI / 6) * 26 * (R + 1.2), ry = Math.SQRT2 * 0.5 * 26 * (R + 1.2);
    ring += `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${p.slab}" stroke="${p.ink}" stroke-width="1.5"/>`;
    ring += `<ellipse cx="${cx}" cy="${cy + 6}" rx="${rx}" ry="${ry}" fill="none" stroke="${p.ink}" stroke-width="1.5" opacity=".3"/>`;
    // owned arcs coloured
    if (s.showKeys && !s.mod) {
      const pts = s.points;
      pts.forEach((pt, i) => {
        const prev = pts[(i - 1 + pts.length) % pts.length];
        let u0 = prev.u, u1 = pt.u; if (u1 < u0) u1 += 1;
        const seg = [];
        for (let k = 0; k <= 24; k++) { const [x, y] = pos(u0 + ((u1 - u0) * k) / 24); const [px, py] = P(x, y, 0.06); seg.push((k ? "L" : "M") + px.toFixed(1) + "," + py.toFixed(1)); }
        ring += `<path d="${seg.join(" ")}" stroke="${col(SCOL[pt.sv])}" stroke-width="9" fill="none" stroke-linecap="butt" opacity=".85"/>`;
      });
    }
    ring += `<path d="${d}" stroke="${p.ink}" stroke-width="1.6" fill="none" opacity=".8"/>`;

    const items = [];
    if (!s.mod) {
      s.points.forEach((pt, i) => {
        const [x, y] = pos(pt.u);
        const sz = s.vnodes ? 0.8 : 1.3;
        items.push({ x, y, svg: at(s.vnodes ? `v${pt.sv}${i}` : "s" + pt.sv, x - sz / 2, y - sz / 2, 0, box(sz, sz, s.vnodes ? 0.8 : 1.5, SCOL[pt.sv], { sw: 1.4 })) });
      });
    }
    if (s.showKeys) KEYS.forEach((k) => {
      const [x, y] = pos(h(k), R - 1.6);
      const mv = s.moved?.includes(k);
      items.push({ x, y, svg: at("k" + k, x, y, mv ? 0.6 : 0, cyl(0.32, 0.35, SCOL[s.owner[k]] || "gray")) });
    });

    let labels = "";
    const L = (key, x, y, z, inner) => { const [px, py] = fit.pt(x, y, z); labels += atPx(key, px, py, inner); };
    if (s.mod) {
      ["S1", "S2", "S3", "S4"].forEach((sv, i) => L("mod" + sv, CX - 4.5 + i * 3, CY + 1.2, 1, pill(`${sv} = mod ${i}`, { fill: SCOL[sv], size: 12 })));
      L("modq", CX, CY - 2, 1.5, pill("hash(key) mod N", { size: 13 }));
    } else if (!s.vnodes) {
      s.points.forEach((pt) => { const [x, y] = pos(pt.u, R + 2.1); L("sl" + pt.sv, x, y, 0.2, pill(pt.sv, { fill: SCOL[pt.sv], size: 11 })); });
    }
    if (s.moved?.length) L("mv", CX, CY, 0.4, pill(`${s.moved.length} keys moved`, { fill: "paper" }));
    if (s.removed) L("rm", CX, CY + 1.2, 0.4, text(`${s.removed} removed`, { color: "red", size: 12, dy: 16 }));
    L("zero", CX, CY - R - 0.2, 0, text("0 / 2³²", { size: 10, color: "muted", dy: -6 }));
    return svg(fit.wrap(ring + layer(items)) + labels);
  },

  quiz: [
    { q: "With hash(key) mod N, adding one server moves roughly…", options: ["1/N of keys", "Almost all keys", "No keys", "Exactly half"], answer: 1, explain: "Changing N changes nearly every key's remainder." },
    { q: "On a hash ring, a key belongs to…", options: ["The closest server in either direction", "The first server clockwise", "Server 0", "A random server"], answer: 1, explain: "Walk clockwise from the key's hash to the next server point." },
    { q: "Why use virtual nodes?", options: ["To store more keys", "To even out load and spread a failed node's keys", "To encrypt keys", "To reduce memory"], answer: 1, explain: "Many small arcs per server average out the randomness of positions." },
  ],
};
