# SimuLab — see how computing really works

[![Live demo](https://img.shields.io/badge/Live%20demo-GitHub%20Pages-0b6e6e?style=for-the-badge)](https://abdullah0915.github.io/SimuLab-Interactive-Simulations/) ![License: MIT](https://img.shields.io/badge/License-MIT-blue?style=for-the-badge) ![Vanilla JS](https://img.shields.io/badge/Vanilla%20JS-no%20build%20step-f7df1e?style=for-the-badge&logo=javascript&logoColor=black) ![Dependencies](https://img.shields.io/badge/dependencies-0-brightgreen?style=for-the-badge)

**SimuLab** is an interactive course in the style of *Algo Lab*, *Designed to Scale* and *Protocol Explorer*: every idea is an animated **isometric simulation** you step through. It covers three tracks: **Algorithms**, **System Design** and **Bitcoin**. You can change the inputs, watch the scene recompute, follow the pseudocode line by line, and finish each lesson with a short quiz.

![SimuLab home](docs/screenshots/home.jpg)

> Pure HTML, CSS and JavaScript (ES modules). There are **no frameworks, no build step and no runtime dependencies**. Every simulation is computed live in the browser, including real SHA-256 hashing and mining.

---

## Highlights

| | |
|---|---|
| **15 step-through lessons** | 204 animated frames across 7 chapters and 3 tracks |
| **Real algorithms, not canned animations** | Steps come from actually running binary search, bubble sort, quick sort, BFS, Dijkstra, LRU and consistent hashing on your inputs |
| **Editable inputs** | Pick a search target, reshuffle arrays, choose graph endpoints, type a cache request sequence, add hash-table keys, tamper with blocks |
| **Isometric SVG engine** | A small hand-written renderer (`src/core/iso.js`) plus a FLIP-style morpher that animates objects between steps |
| **Pseudocode in sync** | The line that runs at each step is highlighted, next to live counters (comparisons, swaps, hit ratio, latency…) |
| **Two live labs** | *Sorting Race*: 6 algorithms head to head. *Load Balancer Lab*: a discrete-event traffic simulation with p95 latency charts |
| **Real cryptography** | SHA-256 avalanche visualiser, a tamper-evident blockchain and a working proof-of-work miner (~150k hashes/s) |
| **Quizzes & progress** | 45 quiz questions with explanations. Progress and scores are saved in `localStorage` |
| **Polish** | Light/dark themes, command palette search (<kbd>Ctrl</kbd>+<kbd>K</kbd>), keyboard controls, responsive layout, reduced-motion support |

## Lessons

| Track | Chapter | Lesson | What you can do |
|---|---|---|---|
| Algorithms | 01 Foundations | **Big-O Notation** | Drag *n* and watch O(1) … O(n²) cube platforms grow |
| | 02 Searching & Sorting | **Binary Search** | Choose a target; watch lo/mid/hi converge |
| | | **Bubble Sort** | Shuffle, resize, try the worst case |
| | | **Quick Sort** | Lomuto partitioning, pivots and recursion ranges |
| | 03 Data Structures | **Stacks & Queues** | Push/pop your own items into LIFO and FIFO side by side |
| | | **Hash Tables** | Add keys, see hashes, collisions and chaining, run lookups |
| | 04 Graphs | **Breadth-First Search** | Pick the start node; follow the queue ring by ring |
| | | **Dijkstra's Shortest Path** | Pick endpoints; watch relaxations and the priority queue |
| System Design | 05 Foundations | **How a Request Travels** | DNS → TCP/TLS → server → DB → CDN, with a live time budget |
| | 06 Scaling | **Load Balancing** | Round robin vs least connections, health checks, failover |
| | | **Caching with LRU** | Type a request sequence and set the cache size |
| | | **Consistent Hashing** | Hash ring, adding/removing servers, virtual nodes |
| Bitcoin | 07 How Bitcoin Works | **Hashing with SHA-256** | Type anything; see the digest and flipped bits |
| | | **The Blockchain** | Edit a block, break the chain, re-mine to repair it |
| | | **Proof-of-Work Mining** | Mine a real block at difficulty 1–6 |

## Screenshots

| | |
|---|---|
| ![Big-O](docs/screenshots/big-o.jpg) | ![Quick sort](docs/screenshots/quick-sort.jpg) |
| ![Dijkstra](docs/screenshots/dijkstra.jpg) | ![Request lifecycle](docs/screenshots/request-lifecycle.jpg) |
| ![Caching](docs/screenshots/caching.jpg) | ![Consistent hashing](docs/screenshots/consistent-hashing.jpg) |
| ![Blockchain](docs/screenshots/blockchain.jpg) | ![Proof of work](docs/screenshots/proof-of-work.jpg) |
| ![Sorting race](docs/screenshots/sorting-race.jpg) | ![Load balancer lab](docs/screenshots/load-balancer.jpg) |

Dark mode:

![Dark mode](docs/screenshots/dark-mode.jpg)

---

## Getting started

### Requirements
- Any modern browser (Chrome, Edge, Firefox, Safari)
- **Node.js 18+** (only for the bundled dev server and tests), *or* Python 3

### Run locally

```bash
git clone https://github.com/Abdullah0915/SimuLab-Interactive-Simulations.git
cd SimuLab-Interactive-Simulations
npm start            # → http://localhost:5173
```

There is nothing to install: `npm start` runs a zero-dependency static server (`scripts/serve.mjs`).

Alternatives:

```bash
python -m http.server 5173     # Python 3
npx serve .                    # any static server works
```

> The app uses ES modules, so open it through a local server rather than by double-clicking `index.html` (`file://` blocks module imports).

### Run the tests

```bash
npm test
```

- `tests/sha256.test.mjs`: checks the SHA-256 implementation against the NIST vectors and 500 random comparisons with Node's `crypto`
- `tests/lessons.test.mjs`: builds and renders every frame of every lesson headlessly and checks the lesson contract (no `NaN`/`undefined`, valid quiz answers…)

### Quick start on Windows
Download or clone the repo and double-click **`START.bat`**. It serves the app with Node.js (or Python if Node is not installed) and opens **http://localhost:5173** in your browser.

### Deploy (GitHub Pages)

The site is fully static, so no build is needed:

1. In the repository go to **Settings → Pages → Build and deployment**.
2. Choose **Deploy from a branch**, then branch **`main`**, folder **`/ (root)`**, and save.
3. After a minute the site is live at `https://abdullah0915.github.io/SimuLab-Interactive-Simulations/`.

It also deploys as-is to Netlify, Vercel or Cloudflare Pages (build command: none; output directory: `/`).

---

## Using the app

| Action | How |
|---|---|
| Next / previous step | <kbd>→</kbd> / <kbd>←</kbd>, the Next/Back buttons, or click a timeline dot |
| Autoplay | <kbd>Space</kbd> or **▶ Play** |
| Replay from the start | <kbd>R</kbd> or **↺ Replay** |
| Search anything | <kbd>Ctrl</kbd>+<kbd>K</kbd> or <kbd>/</kbd> |
| Change inputs | The control bar at the bottom of each scene |
| Finish a lesson | On the last step press **Take the quiz** |
| Toggle theme | ☾ / ☀ button in the top bar |

---

## Project structure

```
simulab/
├── index.html                 # App shell: top bar, search palette, modal host
├── styles/main.css            # Design system (tokens, light/dark, layout, components)
├── assets/                    # Favicon + self-hosted fonts (JetBrains Mono, Space Grotesk, OFL)
├── src/
│   ├── main.js                # Boot: theme, hash router, search palette, shortcuts
│   ├── core/
│   │   ├── iso.js             # Isometric SVG toolkit: projection, boxes, cylinders, labels, wires
│   │   ├── scene.js           # Keyed FLIP morphing between frames + SMIL packet animation
│   │   ├── player.js          # Lesson page: step player, timeline, code highlight, controls
│   │   ├── quiz.js            # Quiz modal + confetti
│   │   ├── store.js           # Progress persistence (localStorage)
│   │   ├── sha256.js          # Synchronous SHA-256 (used for mining)
│   │   ├── arrays.js          # Shared renderer for array lessons
│   │   └── graph.js           # Shared graph data + renderer for BFS / Dijkstra
│   ├── lessons/               # One file per lesson + index.js registry
│   └── pages/                 # Home, cheatsheets, progress, two playgrounds
├── tests/                     # Node smoke tests (no browser needed)
├── scripts/serve.mjs          # Zero-dependency dev server
└── docs/ARCHITECTURE.md       # How the engine works and how to add a lesson
```

## How it works (short version)

1. A lesson's `build(params)` **runs the real algorithm** and records a frame after every meaningful operation: `{ title, body, line, metrics, …state }`.
2. `render(frame)` turns a frame into SVG using the isometric toolkit. Every moving object is wrapped in a group with a stable `data-key`.
3. When you change steps, `scene.js` matches keys between the old and new SVG and animates each object from its old position to its new one (FLIP). New objects drop in, removed ones fade out, and packets travel along wires.
4. The player highlights the pseudocode line, updates the counters, timeline and checklist, and saves your progress.

See **[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)** for the details and a step-by-step guide to adding your own lesson.

## Tech stack

- Vanilla **JavaScript (ES2022 modules)**, **SVG**, **CSS** (custom properties, grid, `color-mix`)
- **Web Animations API** + **SVG SMIL** for motion
- **Canvas 2D** for the sorting race and latency chart
- No frameworks, bundlers or runtime dependencies

## Credits

- Visual language and course format inspired by [Designed to Scale](https://designed-to-scale.vercel.app/) and [Algo Lab](https://byte-sized-algorithms.vercel.app/) by Dilum Sanjaya, and by [Protocol Explorer](https://protocolexplorer.org/learn-bitcoin). SimuLab is an independent re-implementation: all code, lesson text and illustrations are original.
- Fonts: [JetBrains Mono](https://www.jetbrains.com/lp/mono/) and [Space Grotesk](https://floriankarsten.github.io/space-grotesk/) (SIL Open Font License) via Fontsource.

## Author

**Abdullah Bin Saqib**

## License

[MIT](LICENSE)
