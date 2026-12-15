/**
 * graph.js — shared graph data + isometric renderer for BFS / Dijkstra.
 */
import { svg, cyl, at, atPx, pill, makeFit, layer, wpath, col, pal, slab, text } from "./iso.js";

export const NODES = {
  A: [0, 5], B: [4.5, 0.5], C: [4, 9.5], D: [8.5, 5], E: [10, 0], F: [13.5, 3.5], G: [9.5, 10.5], H: [14, 9],
};
export const EDGES = [
  ["A", "B", 4], ["A", "C", 2], ["C", "B", 1], ["B", "D", 5], ["C", "D", 8], ["B", "E", 6],
  ["D", "F", 3], ["E", "F", 2], ["C", "G", 9], ["G", "H", 2], ["F", "H", 6], ["D", "H", 9],
];
export function neighbours(u) {
  return EDGES.filter((e) => e[0] === u || e[1] === u).map((e) => ({ v: e[0] === u ? e[1] : e[0], w: e[2], key: edgeKey(e[0], e[1]) }))
    .sort((a, b) => a.v.localeCompare(b.v));
}
export const edgeKey = (a, b) => [a, b].sort().join("");

/**
 * @param {object} o
 * @param {Record<string,string>} o.nodeColor  colour per node id
 * @param {Record<string,string>} [o.edgeColor] colour per edge key ("AB")
 * @param {boolean} [o.weights]
 * @param {Record<string,string|number>} [o.badges] small label above node
 * @param {string} [o.current]
 * @param {Array<{key,text,fill}>} [o.panel]   items for the bottom panel (queue / priority queue)
 * @param {string} [o.panelTitle]
 */
export function graphScene(o) {
  const fit = makeFit([-1.5, -1.5, 15.5, 12, 2.5], { max: 1.1, mx: 40, my: 60, dy: 18 });
  const p = pal();
  let edges = "";
  for (const [a, b, w] of EDGES) {
    const k = edgeKey(a, b);
    const c = o.edgeColor?.[k];
    const [ax, ay] = NODES[a], [bx, by] = NODES[b];
    edges += `<path d="${wpath([[ax, ay, 0.3], [bx, by, 0.3]])}" stroke="${c ? col(c) : p.muted}" stroke-width="${c ? 5 : 2.2}" stroke-linecap="round" fill="none" opacity="${c ? 1 : 0.7}" ${c ? "" : 'stroke-dasharray="1 0"'}/>`;
    if (c) edges += `<path d="${wpath([[ax, ay, 0.3], [bx, by, 0.3]])}" stroke="${p.ink}" stroke-width="1" fill="none" opacity=".5"/>`;
  }
  const items = [];
  for (const [id, [x, y]] of Object.entries(NODES)) {
    const color = o.nodeColor[id] || "paper";
    items.push({ x, y, svg: at("n" + id, x, y, 0, cyl(0.95, id === o.current ? 0.95 : 0.6, color, {})) });
  }
  let labels = "";
  for (const [id, [x, y]] of Object.entries(NODES)) {
    const h = id === o.current ? 0.95 : 0.6;
    const [px, py] = fit.pt(x, y, h);
    labels += atPx("t" + id, px, py, text(id, { size: 16, dy: 5, cls: "svg-title" }));
    if (o.badges?.[id] != null) {
      labels += atPx("bd" + id, px, py - 36 - (id === o.current ? 8 : 0), pill(String(o.badges[id]), { size: 11, fill: o.badgeFill?.[id] || "paper" }));
    }
  }
  if (o.weights) for (const [a, b, w] of EDGES) {
    const [ax, ay] = NODES[a], [bx, by] = NODES[b];
    const [px, py] = fit.pt((ax + bx) / 2, (ay + by) / 2, 0.3);
    const k = edgeKey(a, b);
    labels += atPx("w" + k, px, py, `<circle r="11" fill="${o.edgeColor?.[k] ? col(o.edgeColor[k]) : p.paper}" stroke="${p.ink}" stroke-width="1.3"/>` + text(w, { size: 11, dy: 4 }));
  }
  if (o.panel) {
    let x = -390;
    labels += `<g><text x="${x}" y="228" class="svg-label" font-size="10" letter-spacing="1.5" fill="${p.muted}">${o.panelTitle || "QUEUE"}</text></g>`;
    x += (o.panelTitle || "QUEUE").length * 8.2 + 18;
    if (!o.panel.length) labels += `<text x="${x}" y="228" class="svg-label" font-size="11" fill="${p.muted}">empty</text>`;
    o.panel.forEach((it) => {
      const w = it.text.length * 7.3 + 22;
      labels += atPx("q-" + it.key, x + w / 2, 224, pill(it.text, { size: 11, fill: it.fill || "amber" }));
      x += w + 6;
    });
  }
  const ground = at("ground", -1.5, -1.2, -0.05, `<g opacity=".55">${slab(17, 13.4, "slab", 0.05)}</g>`);
  return svg(fit.wrap(ground + edges + layer(items)) + labels);
}
