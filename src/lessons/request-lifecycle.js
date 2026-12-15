/**
 * Lesson: How a Request Travels — follow one page load hop by hop and add
 * up where the milliseconds go.
 */
import { svg, at, atPx, pill, laptop, server, database, puck, wire, makeFit, layer } from "../core/iso.js";

// world positions
const POS = { you: [0, 7], dns: [4.2, 0.6], web: [10, 6.4], db: [14.6, 2.2], cdn: [7.6, 12.6] };
const C = { you: [1.6, 8.6, 0.5], dns: [5.5, 1.9, 0.2], web: [11.2, 7.6, 0.3], db: [15.8, 3.4, 0.3], cdn: [8.8, 13.8, 0.2] };

const T = { dns: 20, connect: 60, server: 80, download: 40 };

export default {
  id: "request-lifecycle",
  title: "How a Request Travels",
  summary: "Follow one page load hop by hop — and find out where the time really goes.",
  level: "Beginner",
  minutes: 10,
  autoplayMs: 3200,
  keywords: ["dns", "tcp", "tls", "http", "latency", "round trip", "rtt", "cdn"],
  learn: ["What DNS does and why it's cached", "Why a connection costs round trips", "The path: browser → server → database → back", "Where page-load time actually goes", "Cases: a slow query and a distant user"],
  learnAt: [1, 2, 4, 6, 8],
  code: [
    "GET https://shop.example/",
    "1  DNS:     shop.example → 203.0.113.7",
    "2  TCP:     SYN → SYN-ACK → ACK",
    "3  TLS:     ClientHello → ServerHello → keys",
    "4  HTTP:    GET / HTTP/1.1",
    "5  Server:  SELECT * FROM products …",
    "6  HTTP:    200 OK  (24 KB html)",
    "7  Browser: fetch css, js, images …",
  ],
  legend: [["#f19274", "request"], ["#a5d692", "response"], ["#9fc6ee", "handshake"]],
  statsTitle: "Time budget (ms)",
  stats: (s) => [
    { label: "DNS lookup", value: s.m.dns ?? "–", on: s.focus === "dns" },
    { label: "Connect", sub: "TCP + TLS", value: s.m.connect ?? "–", on: s.focus === "connect" },
    { label: "Request + server", value: s.m.server ?? "–", on: s.focus === "server" },
    { label: "Download", value: s.m.download ?? "–", on: s.focus === "download" },
    { label: "Total", value: total(s.m) || "–", on: true },
  ],

  build() {
    const m0 = {};
    const step = (o) => ({ show: ["you"], wires: [], m: {}, ...o, metrics: metrics(o.m || {}, o.focus) });
    return [
      step({ label: "Hit Enter", tag: "Problem", title: "Users say the shop feels slow", m: m0,
        body: `<p>Before you can make something faster, you need to know where the time goes. So let's follow a single page load.</p><p>You type <code class="inline">shop.example</code> and press Enter. About a sixth of a second later the page appears. A lot happens in between.</p>`,
        idea: "Every web request is a conversation between machines. Each step costs time, and the costs add up." }),
      step({ label: "Find address", tag: "Technique", title: "Ask DNS: where is shop.example?", focus: "dns", show: ["you", "dns"], line: [1],
        wires: [["you", "dns", "coral"], ["dns", "you", "green"]], m: { dns: T.dns },
        body: `<p>Computers route by number, not name. The browser asks a <b>DNS resolver</b> to translate the name into an IP address: <code class="inline">203.0.113.7</code>.</p><p>That costs one round trip: <b>${T.dns} ms</b>.</p>`,
        changed: [["add", "DNS resolver"], ["add", "Answer cached · 5 min"]] }),
      step({ label: "Connect", tag: "Technique", title: "Open a connection", focus: "connect", show: ["you", "dns", "web"], line: [2, 3],
        wires: [["you", "web", "blue", 3]], dnsCached: true, m: { dns: T.dns, connect: T.connect },
        body: `<p>Now the browser opens a connection to 203.0.113.7. A TCP handshake agrees to talk; a TLS handshake sets up encryption. Each needs a <span class="hl">round trip</span> — there and back.</p><p>Here a round trip takes 30 ms, so connecting costs <b>${T.connect} ms</b> before a single byte of the page is requested.</p>`,
        idea: "Round-trip time (RTT) is set by distance and the network, not by how fast your server is.",
        changed: [["add", "Web server"], ["mod", "DNS answer cached"], ["add", "Handshake: 2 round trips = 60 ms"]] }),
      step({ label: "Request", tag: "Step", title: "Send the request", focus: "server", show: ["you", "dns", "web"], line: [4],
        wires: [["you", "web", "coral"]], m: { dns: T.dns, connect: T.connect, server: 30 },
        body: `<p>The browser sends <code class="inline">GET /</code>. The web server parses it, checks the session, and starts building the page.</p><p>Network + app code so far: <b>30 ms</b>.</p>` }),
      step({ label: "Fetch data", tag: "Step", title: "The server asks the database", focus: "server", show: ["you", "dns", "web", "db"], line: [5],
        wires: [["web", "db", "coral"], ["db", "web", "green"]], m: { dns: T.dns, connect: T.connect, server: T.server },
        body: `<p>Product names and prices live in a <b>database</b>. The query and its answer add <b>50 ms</b>, bringing server time to <b>${T.server} ms</b>.</p>`,
        changed: [["add", "Database"]] }),
      step({ label: "Response", tag: "Step", title: "HTML comes back", focus: "download", show: ["you", "dns", "web", "db"], line: [6],
        wires: [["web", "you", "green"]], m: { dns: T.dns, connect: T.connect, server: T.server, download: T.download },
        body: `<p>The server replies <code class="inline">200 OK</code> with 24 KB of HTML. Downloading it takes <b>${T.download} ms</b>.</p><p>Total: <b>${T.dns + T.connect + T.server + T.download} ms</b>. Notice that only ${T.server} ms of it was “our code”.</p>` }),
      step({ label: "More files", tag: "Insight", title: "Then it does it all again — for every file", focus: "download", show: ["you", "dns", "web", "db", "cdn"], line: [7],
        wires: [["cdn", "you", "green", 0, 4], ["you", "cdn", "coral", 0, 3]], m: { dns: T.dns, connect: T.connect, server: T.server, download: T.download + 60 },
        body: `<p>The HTML references CSS, JavaScript and images. A <b>CDN</b> serves these from a nearby edge location, in parallel, over an existing connection.</p><p>Without the CDN those files would cross the ocean too.</p>`,
        changed: [["add", "CDN edge"], ["mod", "Download +60 ms"]] }),
      step({ label: "Slow query", tag: "Problem", title: "Case: one slow query", focus: "server", show: ["you", "dns", "web", "db", "cdn"], slowDb: true, line: [5],
        wires: [["web", "db", "red"], ["db", "web", "red"]], m: { dns: T.dns, connect: T.connect, server: 430, download: T.download + 60 },
        body: `<p>A missing index makes the product query scan every row: <b>400 ms</b> instead of 50. Server time jumps to 430 ms and dominates the whole page load.</p><p>No CDN or faster network can fix this — the fix is an <b>index</b> or a <b>cache</b>.</p>` }),
      step({ label: "Far away", tag: "Tradeoff", title: "Case: a user on another continent", focus: "connect", show: ["you", "dns", "web", "db", "cdn"], far: true, line: [2, 3],
        wires: [["you", "web", "blue", 3]], m: { dns: 120, connect: 300, server: T.server + 150, download: 190 },
        body: `<p>Now the round trip is <b>150 ms</b>. Every handshake and request pays it: DNS, TCP, TLS, HTTP. The same page takes ~<b>0.8 s</b>.</p><p>Distance is physics — the fix is to move servers or caches <b>closer to users</b>.</p>` }),
      step({ label: "Recap", tag: "Recap", title: "Where the time went", show: ["you", "dns", "web", "db", "cdn"], line: [],
        m: { dns: T.dns, connect: T.connect, server: T.server, download: T.download + 60 },
        body: `<p><b>DNS</b> → cache answers. <b>Connections</b> → reuse them (keep-alive, HTTP/2). <b>Server + DB</b> → indexes and caches. <b>Distance</b> → CDNs and regions.</p><p>Measure first, then fix the biggest bar.</p>`,
        idea: "Latency adds up along the path. The slowest hop — not the average one — decides how fast the page feels." }),
    ];
  },

  render(s) {
    const fit = makeFit([-0.5, -0.5, 17.5, 15.4, 3], { max: 1.3, mx: 10, my: 30 });
    const items = [];
    const has = (k) => s.show.includes(k);
    if (has("you")) items.push({ x: 0, y: 7, svg: at("you", ...POS.you, 0, laptop(s.far ? "red" : "purple")) });
    if (has("dns")) items.push({ x: 4, y: 0, svg: at("dns", ...POS.dns, 0, puck("DNS", "resolver", "amber")) });
    if (has("web")) items.push({ x: 10, y: 6, svg: at("web", ...POS.web, 0, server("blue", { h: 2.4 })) });
    if (has("db")) items.push({ x: 14, y: 2, svg: at("db", ...POS.db, 0, database(s.slowDb ? "red" : "amber")) });
    if (has("cdn")) items.push({ x: 7.6, y: 12.6, svg: at("cdn", ...POS.cdn, 0, puck("CDN", "edge cache", "green", { w: 2.4 })) });

    let wires = "";
    s.wires.forEach(([a, b, c, n, pk], k) => {
      const handshake = c === "blue";
      wires += wire(`w${k}-${a}-${b}`, [C[a], C[b]], { color: c, width: 2.5, dash: "7 6", flow: true, packets: pk || (handshake ? 0 : 2), packetColor: c, dur: 1.5, delay: k * 0.6 });
      if (handshake) {
        wires += wire(`h${k}a`, [C[a], C[b]], { opacity: 0, packets: 2, packetColor: "blue", dur: 1.2 });
        wires += wire(`h${k}b`, [C[b], C[a]], { opacity: 0, packets: 2, packetColor: "blue", dur: 1.2, delay: 0.6 });
      }
    });
    // faint permanent links
    const base = [];
    if (has("dns")) base.push(["you", "dns"]);
    if (has("web")) base.push(["you", "web"]);
    if (has("db")) base.push(["web", "db"]);
    if (has("cdn")) base.push(["you", "cdn"]);
    const faint = base.map(([a, b], k) => wire(`f${k}`, [C[a], C[b]], { opacity: 0.25, dash: "2 6" })).join("");

    let labels = "";
    const L = (key, x, y, z, inner) => { const [px, py] = fit.pt(x, y, z); labels += atPx(key, px, py, inner); };
    L("url", 1.6, 7.6, 2.4, pill("https://shop.example", { icon: "⊕", dy: -12 }));
    L("youl", 0, 9.6, 0, pill(s.far ? "you · Sydney" : "you", { icon: "◉", anchor: "end", dy: 6, fill: s.far ? "red" : "paper" }));
    if (has("dns") && s.focus === "dns") L("dnsl", 5.5, 1.9, 1.4, pill("shop.example → 203.0.113.7", { size: 11, dy: -22, fill: "amber" }));
    if (has("dns") && s.dnsCached) L("cache", 7.8, 4.2, 0, pill("cached · 5 min", { size: 11 }));
    if (has("web")) L("webl", 12.6, 8.2, 0, pill("web server", { size: 11, anchor: "start", dy: 6 }));
    if (has("db")) L("dbl", 17, 4.8, 0, pill(s.slowDb ? "400 ms query!" : "database", { size: 11, dy: 16, fill: s.slowDb ? "red" : "paper" }));
    if (s.focus === "connect" && has("web")) L("hs", 6.4, 8.1, 0.3, pill(s.far ? "TCP + TLS · 150 ms RTT" : "TCP + TLS handshake", { size: 11, fill: "blue", dy: -16 }));
    return svg(fit.wrap(faint + wires + layer(items)) + labels);
  },

  quiz: [
    { q: "What does DNS do?", options: ["Encrypts the connection", "Turns a domain name into an IP address", "Stores the web page", "Balances load"], answer: 1, explain: "DNS is the internet's phone book: name in, address out — and the answer is cached." },
    { q: "A user is 150 ms away. Which fix helps most?", options: ["A faster CPU", "More RAM on the database", "Serving content from a closer location (CDN / region)", "Minifying CSS"], answer: 2, explain: "Round-trip time is distance. Only moving content closer reduces it." },
    { q: "The product query takes 400 ms. The best fix is…", options: ["A CDN", "An index or a cache", "HTTP/2", "A shorter domain name"], answer: 1, explain: "The time is spent inside the database, so make the query cheaper or avoid it." },
  ],
};

function total(m) { return Object.values(m).reduce((a, b) => a + b, 0); }
function metrics(m, focus) {
  const cell = (k, label) => ({ label, value: m[k] != null ? `${m[k]} ms` : "—", cls: focus === k ? "hot" : "" });
  return [cell("dns", "DNS lookup"), cell("connect", "Connect"), cell("server", "Request + server"), cell("download", "Download"),
    { label: "Total", value: total(m) ? `${total(m)} ms` : "—", cls: total(m) > 500 ? "bad" : total(m) ? "good" : "" }];
}
