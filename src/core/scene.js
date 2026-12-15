/**
 * scene.js — swaps scene markup and animates the difference (FLIP).
 *
 * Any element carrying data-key is matched between the old and the new markup:
 *   • kept   → animated from its old CSS transform to its new one
 *   • new    → pops in (fade + small drop)
 *   • gone   → a ghost copy fades out
 * SMIL animations marked data-auto are started after insertion, so packets
 * travel along their wires every time a step is shown.
 */

const EASE = "cubic-bezier(.2,.8,.2,1)";

export function morph(container, html, opts = {}) {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const old = new Map();
  container.querySelectorAll("[data-key]").forEach((el) => {
    old.set(el.dataset.key, { t: getComputedStyle(el).transform, el, opacity: getComputedStyle(el).opacity });
  });

  container.innerHTML = html;
  if (reduce || opts.instant) return startAuto(container);

  const seen = new Set();
  container.querySelectorAll("[data-key]").forEach((el, i) => {
    const k = el.dataset.key;
    seen.add(k);
    const now = getComputedStyle(el).transform;
    const prev = old.get(k);
    if (prev) {
      if (prev.t !== now && prev.t !== "none") {
        el.animate([{ transform: prev.t }, { transform: now }], { duration: opts.duration || 520, easing: EASE });
      }
    } else {
      const base = now === "none" ? "" : now;
      el.animate(
        [{ opacity: 0, transform: `${base} translateY(-14px)` }, { opacity: 1, transform: base || "none" }],
        { duration: 420, delay: Math.min(i * 18, 260), easing: EASE, fill: "backwards" }
      );
    }
  });

  // ghosts for removed elements
  const root = container.querySelector("svg");
  if (root) {
    old.forEach((v, k) => {
      if (seen.has(k) || !(v.el instanceof SVGElement)) return;
      const ghost = v.el.cloneNode(true);
      ghost.removeAttribute("data-key");
      ghost.style.pointerEvents = "none";
      root.appendChild(ghost);
      ghost.animate([{ opacity: 1 }, { opacity: 0, transform: `${v.t === "none" ? "" : v.t} translateY(10px)` }], { duration: 320, easing: "ease-in", fill: "forwards" })
        .onfinish = () => ghost.remove();
    });
  }
  startAuto(container);
}

function startAuto(container) {
  container.querySelectorAll("[data-auto]").forEach((a, i) => {
    try {
      const delay = parseFloat(a.dataset.delay || 0);
      if (delay) setTimeout(() => a.isConnected && a.beginElement(), delay * 1000);
      else a.beginElement();
    } catch (_) { /* element without SMIL support */ }
  });
}
