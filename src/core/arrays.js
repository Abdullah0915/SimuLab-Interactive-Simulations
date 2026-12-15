/**
 * arrays.js — shared helpers for array-based lessons (search & sort).
 */
import { svg, box, at, atPx, pill, topText, makeFit, layer, slab, text } from "./iso.js";

/** Deterministic PRNG so a "New array" seed always gives the same array. */
export function rng(seed) {
  let a = seed >>> 0 || 1;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function randomArray(n, seed, max = 99, distinct = true) {
  const r = rng(seed), out = [];
  while (out.length < n) {
    const v = 1 + Math.floor(r() * max);
    if (!distinct || !out.includes(v)) out.push(v);
  }
  return out;
}

const PITCH = 1.2;

/**
 * Render a row of cells.
 * @param {object} o
 * @param {Array<{id:string|number, v:number}>} o.cells   items in display order (id keeps identity while sorting)
 * @param {(i:number)=>string} [o.color]  colour per index
 * @param {(i:number)=>number} [o.lift]   z offset per index (sink discarded cells, raise compared ones)
 * @param {boolean} [o.bars]              draw value as column height
 * @param {Array<{key:string, at:number, text:string, fill?:string, row?:number}>} [o.pointers]
 * @param {Array<{key:string, text:string, fill?:string}>} [o.tags]  pills at the left of the row
 * @param {number} [o.maxV]
 */
export function arrayScene(o) {
  const n = o.cells.length;
  const maxV = o.maxV || Math.max(...o.cells.map((c) => c.v));
  const H = (v) => (o.bars ? 0.5 + (v / maxV) * 4.2 : 1);
  const fit = makeFit([-0.6, -0.6, n * PITCH + 0.4, 1.8, o.bars ? 5.2 : 2.6], { max: 1.4, mx: 50, my: 90, dy: o.bars ? -10 : 0 });
  const items = [{ x: -1, y: -1, svg: at("base", -0.4, -0.35, 0, slab(n * PITCH + 0.6, 1.7, "slab", 0.3)) }];
  o.cells.forEach((c, i) => {
    const h = H(c.v), color = o.color ? o.color(i) : "paper", z = 0.3 + (o.lift ? o.lift(i) : 0);
    const inner = box(1, 1, h, color, { sw: 1.4 }) + (o.bars ? "" : topText(c.v, 1, 1, h, { size: 15 }));
    items.push({ x: i * PITCH, y: 0, svg: at("c" + c.id, i * PITCH, 0, z, inner) });
  });
  let labels = "";
  o.cells.forEach((c, i) => {
    const [px, py] = fit.pt(i * PITCH + 0.5, 1.35, 0);
    labels += atPx("ix" + i, px - 6, py + 16, text(i, { size: 10, weight: 400, color: "muted" }));
    if (o.bars) {
      const z = 0.3 + (o.lift ? o.lift(i) : 0) + H(c.v);
      const [vx, vy] = fit.pt(i * PITCH + 0.5, 0.5, z);
      labels += atPx("v" + c.id, vx, vy - 9, text(c.v, { size: 11 }));
    }
  });
  (o.pointers || []).forEach((p) => {
    const c = o.cells[p.at];
    const top = c ? 0.3 + (o.lift ? o.lift(p.at) : 0) + H(c.v) : 1.3;
    const [px, py] = fit.pt(p.at * PITCH + 0.5, 0.5, top + (o.bars ? 1.6 : 1.2) + (p.row || 0) * 0.9);
    labels += atPx("p-" + p.key, px, py, pill(p.text, { fill: p.fill || "paper", size: 11 }) +
      `<line x1="0" y1="12" x2="0" y2="${22 + (p.row || 0) * 6}" stroke="currentColor" stroke-width="1.4" style="color:var(--ink)"/>`);
  });
  (o.tags || []).forEach((t, k) => {
    const [px, py] = fit.pt(-0.6, 0.3 + k * 1.2, 0.6);
    labels += atPx("t-" + t.key, px - 18, py - 20 + k * 6, pill(t.text, { fill: t.fill || "paper", anchor: "end" }));
  });
  return svg(fit.wrap(layer(items)) + labels);
}
