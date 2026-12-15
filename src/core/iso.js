/**
 * iso.js — tiny isometric SVG toolkit.
 *
 * World space: x runs down-right, y runs down-left, z runs up. One world unit
 * is U screen pixels. Every primitive is drawn at the LOCAL origin; position
 * it with `at()`, which wraps it in a keyed <g> translated with CSS so the
 * scene morpher (scene.js) can animate it smoothly between steps.
 */

export const U = 26;                       // pixels per world unit
const C = Math.cos(Math.PI / 6);           // 0.866
const S = 0.5;

/** Project a world point to screen [x, y]. */
export function P(x, y, z = 0) {
  return [(x - y) * C * U, (x + y) * S * U - z * U];
}
const f = (n) => Math.round(n * 10) / 10;
const pts = (list) => list.map((p) => P(...p).map(f).join(",")).join(" ");

/* ----------------------------- colours ------------------------------ */

const LIGHT = {
  ink: "#2b2622", paper: "#fbf6ec", slab: "#efe5d4", muted: "#8a8076", text: "#2b2622",
  coral: "#f19274", green: "#a5d692", amber: "#f6c872", blue: "#9fc6ee", purple: "#c9b9f2",
  red: "#ee8070", gray: "#ddd3c4", dark: "#4a423b", white: "#ffffff",
};
const DARK = {
  ink: "#efe5d6", paper: "#3b3631", slab: "#2f2b27", muted: "#a1968a", text: "#f1e9dc",
  coral: "#d9775b", green: "#6fa862", amber: "#cf9f45", blue: "#6f9ac4", purple: "#8f7fc4",
  red: "#c95e50", gray: "#57504a", dark: "#cfc4b4", white: "#2b2622",
};
/** Current scene palette (follows the light/dark theme). */
export function pal() {
  return document.documentElement.dataset.theme === "dark" ? DARK : LIGHT;
}
/** Resolve a palette name ("coral") or pass through a hex colour. */
export function col(c) {
  const p = pal();
  return p[c] || c || p.paper;
}
/** Darken a hex colour by `k` (0..1). */
export function shade(hex, k) {
  const h = hex.replace("#", "");
  const n = parseInt(h.length === 3 ? h.split("").map((c) => c + c).join("") : h, 16);
  const r = Math.max(0, Math.round(((n >> 16) & 255) * (1 - k)));
  const g = Math.max(0, Math.round(((n >> 8) & 255) * (1 - k)));
  const b = Math.max(0, Math.round((n & 255) * (1 - k)));
  return "#" + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1);
}
export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

/* ----------------------------- solids ------------------------------- */

/**
 * An isometric box w × d × h with its back-bottom corner at the origin.
 * @returns {string} SVG markup
 */
export function box(w = 1, d = 1, h = 1, color = "paper", o = {}) {
  const c = col(color), ink = o.stroke || pal().ink, sw = o.sw ?? 1.6;
  const top = pts([[0, 0, h], [w, 0, h], [w, d, h], [0, d, h]]);
  const left = pts([[0, d, 0], [w, d, 0], [w, d, h], [0, d, h]]);
  const right = pts([[w, 0, 0], [w, d, 0], [w, d, h], [w, 0, h]]);
  const st = `stroke="${ink}" stroke-width="${sw}" stroke-linejoin="round"`;
  let s = `<polygon points="${left}" fill="${shade(c, 0.1)}" ${st}/>` +
          `<polygon points="${right}" fill="${shade(c, 0.22)}" ${st}/>` +
          `<polygon points="${top}" fill="${c}" ${st}/>`;
  if (o.stripes) {                          // server-rack style slots on the left face
    for (let i = 1; i <= o.stripes; i++) {
      const z = (h * i) / (o.stripes + 1);
      const [a, b] = [P(w * 0.15, d, z), P(w * 0.85, d, z)];
      s += `<line x1="${f(a[0])}" y1="${f(a[1])}" x2="${f(b[0])}" y2="${f(b[1])}" stroke="${ink}" stroke-width="1.2" opacity=".55"/>`;
      const led = P(w * 0.9, d, z + 0.12);
      s += `<circle cx="${f(led[0])}" cy="${f(led[1])}" r="2" fill="${o.led || "#7ccf6a"}" stroke="${ink}" stroke-width=".8"/>`;
    }
  }
  return s;
}

/** A flat slab (low box) — used as platforms under objects. */
export const slab = (w, d, color = "slab", h = 0.35) => box(w, d, h, color, { sw: 1.4 });

/** A ground tile (top face only). */
export function tile(w, d, color = "slab", o = {}) {
  return `<polygon points="${pts([[0, 0, 0], [w, 0, 0], [w, d, 0], [0, d, 0]])}" fill="${col(color)}" stroke="${o.stroke || pal().ink}" stroke-width="${o.sw ?? 1.2}" ${o.dash ? 'stroke-dasharray="5 4"' : ""} opacity="${o.opacity ?? 1}"/>`;
}

/** An isometric cylinder (database / coin) of radius r and height h, centred at origin. */
export function cyl(r = 1, h = 1, color = "blue", o = {}) {
  const c = col(color), ink = o.stroke || pal().ink;
  const rx = Math.SQRT2 * C * U * r, ry = Math.SQRT2 * S * U * r, hh = h * U;
  let s = `<path d="M${f(-rx)},0 L${f(-rx)},${f(-hh)} A${f(rx)},${f(ry)} 0 0 0 ${f(rx)},${f(-hh)} L${f(rx)},0 A${f(rx)},${f(ry)} 0 0 1 ${f(-rx)},0Z" fill="${shade(c, 0.15)}" stroke="${ink}" stroke-width="1.6"/>`;
  const bands = o.bands ?? 0;
  for (let i = 1; i <= bands; i++) {
    const y = -hh * (i / (bands + 1));
    s += `<path d="M${f(-rx)},${f(y)} A${f(rx)},${f(ry)} 0 0 0 ${f(rx)},${f(y)}" fill="none" stroke="${ink}" stroke-width="1.1" opacity=".6"/>`;
  }
  s += `<ellipse cx="0" cy="${f(-hh)}" rx="${f(rx)}" ry="${f(ry)}" fill="${c}" stroke="${ink}" stroke-width="1.6"/>`;
  return s;
}

/* ----------------------------- labels ------------------------------- */

/** Rough text width for the mono font at a given size. */
export const tw = (t, size = 12) => String(t).length * size * 0.61;

/**
 * Upright rounded label centred on (0, 0).
 * @param {string} text
 * @param {{fill?:string,color?:string,size?:number,bold?:boolean,icon?:string,dy?:number}} o
 */
export function pill(text, o = {}) {
  const size = o.size || 12, padX = 10, h = size + 12;
  const label = (o.icon ? o.icon + " " : "") + text;
  const w = tw(label, size) + padX * 2;
  const p = pal(), dy = o.dy || 0;
  const dx = o.anchor === "end" ? -w / 2 : o.anchor === "start" ? w / 2 : 0;
  const fill = o.fill ? col(o.fill) : p.paper;
  return `<g transform="translate(${f(dx)},${dy})"><rect x="${f(-w / 2)}" y="${f(-h / 2)}" width="${f(w)}" height="${h}" rx="${h / 2}" fill="${fill}" stroke="${p.ink}" stroke-width="1.5"/>` +
    `<rect x="${f(-w / 2)}" y="${f(-h / 2)}" width="${f(w)}" height="${h}" rx="${h / 2}" fill="none" stroke="${p.ink}" stroke-width="1.5" transform="translate(0,2)" opacity=".25"/>` +
    `<text x="0" y="${f(size * 0.36)}" text-anchor="middle" class="svg-label" font-size="${size}" font-weight="${o.bold === false ? 400 : 700}" fill="${o.color ? col(o.color) : p.text}">${esc(label)}</text></g>`;
}

/** Plain text centred at origin. */
export function text(t, o = {}) {
  const p = pal();
  return `<text x="0" y="${o.dy || 0}" text-anchor="${o.anchor || "middle"}" class="${o.cls || "svg-label"}" font-size="${o.size || 12}" font-weight="${o.weight || 700}" fill="${o.color ? col(o.color) : p.text}" ${o.extra || ""}>${esc(t)}</text>`;
}

/** Text laid flat on the top face of a box of height h (reads along the x-axis). */
export function topText(t, w, d, h, o = {}) {
  const [cx, cy] = P(w / 2, d / 2, h);
  return `<text transform="matrix(${C},${S},${-C},${S},${f(cx)},${f(cy)})" text-anchor="middle" dominant-baseline="central" class="svg-label" font-size="${o.size || 14}" font-weight="700" fill="${o.color ? col(o.color) : pal().text}">${esc(t)}</text>`;
}

/* ----------------------------- layout ------------------------------- */

/**
 * Wrap markup in a keyed group positioned at world (x, y, z).
 * The key lets scene.js animate the group from its old position.
 */
export function at(key, x, y, z, inner, attrs = "") {
  const [px, py] = P(x, y, z);
  return `<g data-key="${key}" style="transform:translate(${f(px)}px,${f(py)}px)" ${attrs}>${inner}</g>`;
}
/** Same as at(), but positioned in plain screen pixels. */
export function atPx(key, px, py, inner, attrs = "") {
  return `<g data-key="${key}" style="transform:translate(${f(px)}px,${f(py)}px)" ${attrs}>${inner}</g>`;
}

/** Sort drawables back-to-front. Each item: {x, y, z?, svg}. */
export function layer(items) {
  return items.slice().sort((a, b) => (a.x + a.y + (a.z || 0) * 0.01) - (b.x + b.y + (b.z || 0) * 0.01)).map((i) => i.svg).join("");
}

/**
 * Fit a world-space box [x0, y0, x1, y1, zTop] into the default viewBox.
 * Returns { k, wrap(inner), pt(x,y,z) } — draw solids inside wrap(), and put
 * labels at pt() outside it so text keeps its size whatever the zoom.
 */
export function makeFit(b, o = {}) {
  const [x0, y0, x1, y1, z1 = 1] = b;
  const ps = [];
  for (const x of [x0, x1]) for (const y of [y0, y1]) for (const z of [0, z1]) ps.push(P(x, y, z));
  const xs = ps.map((p) => p[0]), ys = ps.map((p) => p[1]);
  const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
  const W = (o.w || 840) - (o.mx ?? 90) * 2, H = (o.h || 500) - (o.my ?? 70) * 2;
  const k = Math.min(W / (maxX - minX), H / (maxY - minY), o.max || 1.25);
  const cx = (minX + maxX) / 2, cy = (minY + maxY) / 2 + (o.dy || 0);
  return {
    k,
    wrap: (inner) => `<g transform="scale(${f(k * 1000) / 1000}) translate(${f(-cx)},${f(-cy)})">${inner}</g>`,
    pt: (x, y, z = 0) => { const [px, py] = P(x, y, z); return [(px - cx) * k, (py - cy) * k]; },
  };
}

/** Path string through world points. */
export function wpath(points) {
  return points.map((p, i) => (i ? "L" : "M") + P(...p).map(f).join(",")).join(" ");
}

/**
 * A line on the ground between world points with an optional arrow head and
 * travelling packet animation.
 */
export function wire(id, points, o = {}) {
  const p = pal();
  const d = wpath(points);
  const color = o.color ? col(o.color) : p.ink;
  let s = `<path id="${id}" d="${d}" fill="none" stroke="${color}" stroke-width="${o.width || 2}" ${o.dash ? `stroke-dasharray="${o.dash}"` : ""} class="${o.flow ? "flow" : ""}" stroke-linecap="round" stroke-linejoin="round" opacity="${o.opacity ?? 1}" ${o.arrow ? `marker-end="url(#arrow)"` : ""}/>`;
  if (o.packets) {
    const n = o.packets, dur = o.dur || 1.4;
    for (let i = 0; i < n; i++) {
      const dl = f((o.delay || 0) + (i * dur) / n);
      s += `<circle r="${o.r || 5}" fill="${col(o.packetColor || "coral")}" stroke="${p.ink}" stroke-width="1.3" opacity="0"><animateMotion data-auto data-delay="${dl}" dur="${dur}s" begin="indefinite" repeatCount="${o.once ? 1 : "indefinite"}" fill="freeze" keyPoints="0;1" keyTimes="0;1" calcMode="linear"><mpath href="#${id}"/></animateMotion><animate data-auto data-delay="${dl}" attributeName="opacity" values="0;1;1;0" keyTimes="0;.1;.85;1" dur="${dur}s" begin="indefinite" repeatCount="${o.once ? 1 : "indefinite"}" fill="freeze"/></circle>`;
    }
  }
  return s;
}

/** Shared <defs> (arrow markers). */
export function defs() {
  const p = pal();
  return `<defs><marker id="arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="${p.ink}"/></marker></defs>`;
}

/** Wrap scene content in an <svg>. */
export function svg(content, vb = "-420 -250 840 500") {
  return `<svg viewBox="${vb}" preserveAspectRatio="xMidYMid meet" xmlns="http://www.w3.org/2000/svg">${defs()}${content}</svg>`;
}

/* ----------------------------- props -------------------------------- */

/** Laptop on a slab. Origin = slab back corner. */
export function laptop(screen = "purple") {
  const p = pal();
  let s = slab(3.2, 3.2, "slab", 0.45);
  // base
  const base = (x, y, z) => P(x + 0.6, y + 0.7, z + 0.45);
  const quad = (a) => a.map((q) => base(...q).map(f).join(",")).join(" ");
  s += `<polygon points="${quad([[0, 0, 0.15], [2, 0, 0.15], [2, 1.7, 0.15], [0, 1.7, 0.15]])}" fill="${p.paper}" stroke="${p.ink}" stroke-width="1.6" stroke-linejoin="round"/>`;
  s += `<polygon points="${quad([[0, 1.7, 0], [2, 1.7, 0], [2, 1.7, 0.15], [0, 1.7, 0.15]])}" fill="${shade(p.paper, 0.12)}" stroke="${p.ink}" stroke-width="1.4"/>`;
  s += `<polygon points="${quad([[2, 0, 0], [2, 1.7, 0], [2, 1.7, 0.15], [2, 0, 0.15]])}" fill="${shade(p.paper, 0.25)}" stroke="${p.ink}" stroke-width="1.4"/>`;
  // keyboard dots
  for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) {
    const k = base(0.35 + i * 0.4, 0.5 + j * 0.3, 0.16);
    s += `<circle cx="${f(k[0])}" cy="${f(k[1])}" r="1.6" fill="${p.muted}"/>`;
  }
  // screen (standing on the back edge)
  s += `<polygon points="${quad([[0, -0.05, 0.15], [2, -0.05, 0.15], [2, -0.05, 1.6], [0, -0.05, 1.6]])}" fill="${p.dark}" stroke="${p.ink}" stroke-width="1.6" stroke-linejoin="round"/>`;
  s += `<polygon points="${quad([[0.12, 0, 0.3], [1.88, 0, 0.3], [1.88, 0, 1.48], [0.12, 0, 1.48]])}" fill="${col(screen)}" opacity=".9"/>`;
  s += `<polygon points="${quad([[0.3, 0, 1.15], [1.4, 0, 1.15], [1.4, 0, 1.3], [0.3, 0, 1.3]])}" fill="${p.white}" opacity=".8"/>`;
  s += `<polygon points="${quad([[0.3, 0, 0.6], [1.7, 0, 0.6], [1.7, 0, 1.0], [0.3, 0, 1.0]])}" fill="${p.white}" opacity=".45"/>`;
  return s;
}

/** Server tower on a slab. */
export function server(color = "blue", o = {}) {
  return slab(2.4, 2.4, "slab", 0.3) + `<g style="transform:translate(${f(P(0.5, 0.5, 0.3)[0])}px,${f(P(0.5, 0.5, 0.3)[1])}px)">${box(1.4, 1.4, o.h || 2.2, color, { stripes: o.stripes ?? 3, led: o.led })}</g>`;
}

/** Database cylinder on a slab. */
export function database(color = "amber") {
  const c = P(1.2, 1.2, 0.3);
  return slab(2.4, 2.4, "slab", 0.3) + `<g style="transform:translate(${f(c[0])}px,${f(c[1])}px)">${cyl(0.75, 1.6, color, { bands: 2 })}</g>`;
}

/** Hexagonal "service" puck (DNS, cache, LB) with a title. */
export function puck(title, sub, color = "amber", o = {}) {
  const w = o.w || 2.6;
  const c = P(w / 2, w / 2, 1.3);
  return box(w, w, 1.3, color, { sw: 1.8 }) +
    `<text x="${f(c[0])}" y="${f(c[1] - 2)}" text-anchor="middle" class="svg-title" font-size="15" fill="${pal().text}">${esc(title)}</text>` +
    (sub ? `<text x="${f(c[0])}" y="${f(c[1] + 13)}" text-anchor="middle" class="svg-label" font-size="10" fill="${pal().text}" opacity=".8">${esc(sub)}</text>` : "");
}
