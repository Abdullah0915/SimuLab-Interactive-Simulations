# SimuLab architecture

This document explains how the simulation engine works and how to add a new lesson.

## 1. Frames, not animations

A lesson never animates anything by hand. Instead it describes the simulation as a **list of frames** (steps), and the engine animates between consecutive frames.

```
params ──build()──▶ [frame0, frame1, …, frameN] ──render(frame)──▶ SVG/HTML ──morph()──▶ screen
```

Because `build()` runs the real algorithm, every frame is true by construction. If you change the inputs, the engine simply calls `build()` again.

## 2. The isometric toolkit — `src/core/iso.js`

World coordinates: **x** runs down-right, **y** runs down-left, **z** runs up. One world unit is `U = 26` px.

```js
P(x, y, z)   →  [(x − y)·cos30°·U,  (x + y)·sin30°·U − z·U]
```

| Helper | Draws |
|---|---|
| `box(w, d, h, colour, {stripes})` | Shaded isometric box. Top face uses the colour, side faces get 10 % / 22 % darker shades |
| `slab`, `tile` | Platforms and ground tiles |
| `cyl(r, h, colour)` | Cylinders: databases, graph nodes, coins. A ground circle of radius *r* projects to an ellipse with rx = √2·cos30°·U·r and ry = √2·sin30°·U·r |
| `laptop`, `server`, `database`, `puck` | Composite props |
| `pill`, `text`, `topText` | Upright labels, plus text laid flat on a top face using a shear matrix |
| `wire(id, points, {packets})` | Paths on the ground with optional travelling packets (SMIL `animateMotion`) |
| `at(key, x, y, z, svg)` | Wraps markup in `<g data-key style="transform:translate(...)">`. This is what makes objects animatable |
| `makeFit(bounds)` | Fits a world-space box into the viewBox and returns `wrap()` for solids and `pt()` to place screen-space labels that stay the same size at any zoom |
| `layer(items)` | Painter's algorithm: sorts drawables back-to-front by `x + y` |

Colours come from `pal()`, which follows the light/dark theme. The scene is redrawn when the theme changes.

## 3. The morpher — `src/core/scene.js`

`morph(container, newMarkup)` performs a keyed FLIP transition:

1. Record the computed `transform` of every `[data-key]` element currently on screen.
2. Swap in the new markup.
3. For each keyed element in the new markup:
   - **existed before** → animate `transform` from the old value to the new one (Web Animations API, 520 ms ease-out)
   - **new** → fade and drop in, staggered slightly
4. Keyed elements that disappeared get a ghost copy that fades out.
5. SMIL animations marked `data-auto` (packets on wires) are started with `beginElement()`, honouring `data-delay`.

This is why a swapped array cell slides into place, a request cube flies from the load balancer to a server, and an evicted cache entry falls away: the same key just has a different position in the next frame.

`prefers-reduced-motion` disables all of this.

## 4. The player — `src/core/player.js`

The player builds the three-column lesson layout once per lesson and then patches only what changes on each step:

- scene (via `morph`) and optional `mount()` for interactive HTML widgets
- metrics strip, step card (tag, title, body, key idea, "what changed")
- pseudocode highlight (`frame.line` can be a number or an array)
- stats panel (`lesson.stats(frame)`)
- timeline (compact mode above 14 steps), "You'll learn" checklist
- URL (`#/lesson/:id/:step`, via `history.replaceState`), so every step is linkable

Controls declared in `lesson.controls` render as a floating bar over the scene. Editing one rebuilds the frames:

```js
controls: [
  { type: "range",  key: "n", label: "items", min: 4, max: 10 },
  { type: "number", key: "target", label: "Target", min: 1, max: 99 },
  { type: "select", key: "start", label: "Start at", options: ["A", "B"] },
  { type: "text",   key: "seq", label: "Requests" },
  { type: "button", label: "Shuffle", action: (p) => { p.seed++; return p; } },
]
```

Options: `toEnd: true` jumps to the last frame after a rebuild (used for push/pop). `keepStep: true` stays on the current frame (used for the Big-O slider). `redraw: true` re-renders the controls (used when a value is consumed). `normalize(p)` cleans the params.

## 5. Adding a lesson

1. Create `src/lessons/my-lesson.js`:

```js
import { svg, box, at, makeFit, layer } from "../core/iso.js";

export default {
  id: "my-lesson",
  title: "My Lesson",
  summary: "One sentence shown under the title.",
  level: "Beginner",
  minutes: 5,
  learn: ["First idea", "Second idea"],
  learnAt: [0, 2],                      // step index that ticks each item
  code: ["doThing(x):", "  return x * 2"],
  params: { n: 3 },
  controls: [{ type: "range", key: "n", label: "n", min: 1, max: 6 }],

  build({ n }) {
    const steps = [];
    for (let i = 0; i <= n; i++) {
      steps.push({ label: `Step ${i}`, tag: "Step", title: `Show ${i} boxes`, count: i, line: [1],
        body: `<p>Now there are <b>${i}</b> boxes.</p>`,
        metrics: [{ label: "boxes", value: i }] });
    }
    return steps;
  },

  render(s) {
    const fit = makeFit([0, 0, 8, 2, 2]);
    const items = Array.from({ length: s.count }, (_, i) =>
      ({ x: i * 1.5, y: 0, svg: at("b" + i, i * 1.5, 0, 0, box(1, 1, 1, "coral")) }));
    return svg(fit.wrap(layer(items)));
  },

  quiz: [
    { q: "Question?", options: ["A", "B", "C"], answer: 1, explain: "Why B is right." },
  ],
};
```

2. Register it in a chapter in `src/lessons/index.js`.
3. Run `npm test`. The smoke test renders every frame and checks the contract.

That's all: the sidebar, search palette, progress page, home page and quiz pick it up automatically.

## 6. Interactive HTML scenes

`render()` may return HTML instead of SVG (wrap it in `<div class="scene-html">`). Add a `mount(el, frame, params, api)` hook to bind events. The Bitcoin lessons use this for live hashing, block editing and mining. Long-running work, like the miner, runs in small slices on `requestAnimationFrame` and stops itself when its element leaves the DOM.

## 7. Playgrounds

- **Sorting race** (`src/pages/playground-sorting.js`): each algorithm is a generator yielding `["cmp", i, j]`, `["swap", i, j]` or `["set", i, v]`. The runner applies the same number of operations to every lane per frame and draws them on canvas.
- **Load balancer lab** (`src/pages/playground-lb.js`): a discrete-time simulation. It uses Poisson arrivals (rate λ), exponential service times, a fixed number of workers per server, bounded queues (overflow is dropped), four routing strategies and one-second health checks. Latency percentiles come from a sliding 5-second window.

## 8. Persistence

`src/core/store.js` keeps `{ lessons: { [id]: { step, last, done, score, total } }, theme }` in `localStorage` under `simulab.v1`. All access is wrapped in `try/catch`, so private browsing still works without saving.
