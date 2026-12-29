// =====================================================================
//  Photos: to add one, drop it in assets/img/ and add a line below.
//  "pos" is optional: which part of the photo shows in the frame.
// =====================================================================
const evidence = [
  { src: "lab-selfie.webp",     cap: "Spotted in the engineering building" },
  { src: "goats.webp",          cap: "Made some friends (goats)" },
  { src: "bridge-dusk.webp",    cap: "Evening run over the campus bridge" },
  { src: "block-u-seat.webp",   cap: "Claimed the Block U" },
  { src: "virtual-shades.webp", cap: "Testing some virtual shades" },
  { src: "anechoic-peace.webp", cap: "Inside an anechoic chamber" },
  { src: "conan.webp",          cap: "Weekend reading" },
  { src: "river-night.webp",    cap: "Night walk by the river", pos: "30% 40%" },
  { src: "cafe-glasses.webp",   cap: "Cafe hours", pos: "50% 45%" },
  { src: "golden-hour.webp",    cap: "Golden hour in Salt Lake" },
  { src: "anechoic-thumbs-up.webp", cap: "Zero echo. Approved." },
  { src: "army-recon.webp",     cap: "ROK Army recon unit" },
];

const kitchen = [
  { src: "food-tuscan-chicken.webp", cap: "Creamy Tuscan chicken" },
  { src: "food-tofu-stew.webp",      cap: "Spicy tofu stew" },
  { src: "food-shrimp-pasta.webp",   cap: "Shrimp tomato pasta" },
  { src: "food-braised-pork.webp",   cap: "Braised pork belly, egg, rice" },
  { src: "food-cream-pasta.webp",    cap: "Spinach & mushroom cream pasta" },
  { src: "food-mille-feuille-nabe.webp", cap: "Mille-feuille nabe, before the boil" },
  { src: "food-chicken-sprouts.webp", cap: "Chicken with bean sprouts & carrots" },
  { src: "food-caprese-chicks.webp", cap: "Caprese chicks" },
  { src: "food-garlic-shrimp.webp",  cap: "Gambas al ajillo with tomatoes" },
  { src: "food-mushroom-soup.webp",  cap: "Cream of mushroom soup" },
  { src: "food-dinner-spread.webp",  cap: "All of it on one table" },
  { src: "drink-hot-chocolate.webp", cap: "Hot chocolate (I can't take credit for the cake)" },
];

// =====================================================================
//  The desktop. Every page is a real page with its text in a window; this
//  script lets those windows open side by side without reloading.
// =====================================================================
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const main = $("#main");
const small = matchMedia("(max-width: 820px)");
const ROUTES = new Set($$("#menu li a").map((a) => a.getAttribute("href")));

// The site used to be one page with #section links. Keep those working.
const oldRoute = "/" + decodeURIComponent(location.hash.replace(/^#\/?/, "")) + "/";
if (location.pathname === "/" && ROUTES.has(oldRoute)) location.replace(oldRoute);

// ---------- Windows ----------
let zTop = 10;
let opened = 0;
const wins = () => $$(".win", main);
const shown = () => wins().filter((w) => !w.classList.contains("minned"));
const topWin = () => shown().sort((a, b) => b.style.zIndex - a.style.zIndex)[0];
const nameOf = (w) => $(".bar span", w).textContent;

function setUrl(path, title, push) {
  if (location.pathname !== path) history[push ? "pushState" : "replaceState"]({}, "", path);
  if (title) document.title = title;
}

function focusWin(w, push = false) {
  if (!w) {
    drawTasks();
    return setUrl("/", "Junho Yun | Computer Engineering Student at the University of Utah", false);
  }
  w.classList.remove("minned");
  if (+w.style.zIndex !== zTop) w.style.zIndex = ++zTop;
  wins().forEach((o) => o.classList.toggle("active", o === w));
  // the 404 window belongs to no address
  if (ROUTES.has(w.dataset.path)) setUrl(w.dataset.path, w.dataset.title, push);
  drawTasks();
}

function hideWin(w, remove) {
  $$("video", w).forEach((v) => v.pause());
  if (remove) w.remove(); else w.classList.add("minned");
  w.classList.remove("active");
  focusWin(topWin());
}

function drawTasks() {
  const current = topWin();
  $("#tasks").replaceChildren(...wins().sort((a, b) => a.dataset.n - b.dataset.n).map((w) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "task" + (w === current ? " active" : "");
    const img = new Image(24, 24);
    img.src = `/assets/desk/i-${w.dataset.icon}.png`;
    img.alt = "";
    const label = document.createElement("span");
    label.textContent = nameOf(w);
    b.append(img, label);
    b.addEventListener("click", () => (w === topWin() ? hideWin(w) : focusWin(w)));
    return b;
  }));
}

async function openPath(path, { push = true } = {}) {
  let w = wins().find((x) => x.dataset.path === path);
  if (!w) {
    let doc;
    try {
      const r = await fetch(path);
      if (!r.ok) throw r.status;
      doc = new DOMParser().parseFromString(await r.text(), "text/html");
    } catch (e) {
      location.href = path;       // offline or odd server: fall back to a normal visit
      return null;
    }
    w = wins().find((x) => x.dataset.path === path); // a double click may have opened it meanwhile
    if (!w) {
      w = document.adoptNode($(".win", doc));
      w.dataset.title = doc.title;
      const step = (opened % 5) * 30;
      w.style.left = Math.min(236 + step, Math.max(innerWidth - 420, 0)) + "px";
      w.style.top = 24 + step + "px";
      w.style.maxHeight = `calc(100vh - var(--taskbar) - ${32 + step}px)`;
      w.classList.add("opening");
      main.append(w);
      setup(w);
    }
  }
  focusWin(w, push);
  $(".win-body", w).focus({ preventScroll: true });
  return w;
}

function drag(w, bar) {
  bar.addEventListener("pointerdown", (e) => {
    if (small.matches || w.classList.contains("maxed") || e.button || e.target.closest(".ctl")) return;
    const r = w.getBoundingClientRect();
    const dx = e.clientX - r.left, dy = e.clientY - r.top;
    bar.setPointerCapture(e.pointerId);
    const move = (m) => {
      w.style.maxHeight = "";
      w.style.height = r.height + "px";
      w.style.left = Math.min(Math.max(m.clientX - dx, 80 - r.width), innerWidth - 80) + "px";
      w.style.top = Math.min(Math.max(m.clientY - dy, 0), innerHeight - 90) + "px";
    };
    bar.addEventListener("pointermove", move);
    const stop = () => bar.removeEventListener("pointermove", move);
    bar.addEventListener("pointerup", stop, { once: true });
    bar.addEventListener("pointercancel", stop, { once: true });
  });
}

function setup(w) {
  w.dataset.n = opened++;
  const bar = $(".bar", w);
  w.addEventListener("pointerdown", (e) => { if (!e.target.closest(".ctl, a")) focusWin(w); });
  $(".min", w).addEventListener("click", () => hideWin(w));
  $(".x", w).addEventListener("click", () => hideWin(w, true));
  const max = () => { w.classList.toggle("maxed"); focusWin(w); };
  $(".max", w).addEventListener("click", max);
  bar.addEventListener("dblclick", (e) => { if (!small.matches && !e.target.closest(".ctl")) max(); });
  drag(w, bar);
  fill(w);
}

// ---------- What goes inside a window ----------
function fill(w) {
  addPrints($("#board", w), evidence);
  addPrints($("#kitchen-board", w), kitchen);
  $$(".thumb", w).forEach((t) => t.addEventListener("click", () => openLightbox(t.dataset.full, t.dataset.cap)));
  $$("code.verilog", w).forEach((el) => { el.innerHTML = highlightVerilog(el.textContent); });
  loadRepos($("#gh-list", w));
  const puzzle = $("#puzzle-btn", w);
  if (puzzle) puzzle.addEventListener("click", () => { $("#puzzle-answer", w).hidden = false; puzzle.hidden = true; });
}

function addPrints(el, items) {
  if (!el) return;
  items.forEach((item) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "print";
    const img = new Image();
    img.loading = "lazy";
    img.src = "/assets/img/" + item.src;
    img.alt = "";
    if (item.pos) img.style.objectPosition = item.pos;
    const cap = document.createElement("span");
    cap.className = "cap";
    cap.textContent = item.cap;
    btn.append(img, cap);
    btn.addEventListener("click", () => openLightbox(item.src, item.cap));
    el.append(btn);
  });
}

const lightbox = $("#lightbox");
function openLightbox(src, caption) {
  $("#lightbox-img").src = "/assets/img/" + src;
  $("#lightbox-img").alt = caption;
  $("#lightbox-cap").textContent = caption;
  lightbox.showModal();
}
lightbox.addEventListener("click", (e) => { if (e.target === lightbox || e.target.closest(".x")) lightbox.close(); });

function loadRepos(el) {
  if (!el) return;
  fetch("https://api.github.com/users/JUNO0304/repos?sort=updated&per_page=20")
    .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
    .then((repos) => {
      // skip forks, GitHub tutorial repos, and this website itself
      const list = repos.filter((r) => !r.fork && !r.name.startsWith("skills-") && !r.name.endsWith(".github.io")).slice(0, 6);
      el.replaceChildren(...list.map((r) => {
        const a = document.createElement("a");
        a.className = "gh-card";
        a.href = r.html_url;
        a.target = "_blank";
        a.rel = "noopener";
        const name = document.createElement("strong");
        name.textContent = r.name;
        const desc = document.createElement("p");
        desc.textContent = r.description || "No description yet.";
        const meta = document.createElement("small");
        const updated = new Date(r.updated_at).toLocaleDateString("en-US", { year: "numeric", month: "short" });
        meta.textContent = [r.language, "updated " + updated].filter(Boolean).join(", ");
        a.append(name, desc, meta);
        return a;
      }));
      if (!list.length) el.innerHTML = '<p class="muted">No public repositories yet.</p>';
    })
    .catch(() => { el.innerHTML = '<p class="muted">GitHub didn\'t answer. The button below still works.</p>'; });
}

// ---------- Verilog syntax highlighting ----------
const VERILOG_KEYWORDS = new Set(("module endmodule input output inout wire reg integer parameter localparam " +
  "always posedge negedge if else begin end case endcase default assign function endfunction").split(" "));

function escapeHtml(s) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}
function highlightVerilog(code) {
  const tokens = /(\/\/[^\n]*)|(\b\d+'[bdhBDH][0-9a-fA-F_]+\b|\b\d+\b)|(\b[A-Za-z_][A-Za-z0-9_]*\b)/g;
  let out = "", last = 0, m;
  while ((m = tokens.exec(code))) {
    out += escapeHtml(code.slice(last, m.index));
    if (m[1]) out += `<span class="c">${escapeHtml(m[1])}</span>`;
    else if (m[2]) out += `<span class="n">${m[2]}</span>`;
    else out += VERILOG_KEYWORDS.has(m[3]) ? `<span class="k">${m[3]}</span>` : m[3];
    last = tokens.lastIndex;
  }
  return out + escapeHtml(code.slice(last));
}
// ---------- Links open windows ----------
document.addEventListener("click", (e) => {
  const a = e.target.closest("a[href]");
  if (!a || e.defaultPrevented || e.ctrlKey || e.metaKey || e.shiftKey || e.button || a.target || a.hasAttribute("download")) return;
  const path = a.getAttribute("href");
  if (!ROUTES.has(path)) return;
  e.preventDefault();
  toggleMenu(false);
  openPath(path);
});
addEventListener("popstate", () => { if (ROUTES.has(location.pathname)) openPath(location.pathname, { push: false }); });

// ---------- Menu, wallpaper, clocks ----------
const menu = $("#menu"), start = $("#start");
function toggleMenu(on = menu.hidden) {
  menu.hidden = !on;
  start.setAttribute("aria-expanded", String(on));
}
start.addEventListener("click", () => { toggleMenu(); if (!menu.hidden) $("a", menu).focus(); });
document.addEventListener("pointerdown", (e) => { if (!e.target.closest("#menu, #start")) toggleMenu(false); });
document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !menu.hidden) { toggleMenu(false); start.focus(); } });

$("#sky").addEventListener("click", () => {
  const order = ["day", "dusk", "night"];
  const next = order[(order.indexOf(document.documentElement.dataset.sky) + 1) % 3];
  document.documentElement.dataset.sky = next;
  try { localStorage.setItem("sky", next); } catch (e) { /* private mode */ }
});

function tick() {
  const now = new Date();
  const t = (tz) => now.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", timeZone: tz });
  $$("[data-tz]").forEach((el) => { el.textContent = t(el.dataset.tz); });
  $("#tray-clock").textContent = t();
}
tick();
setInterval(tick, 10000);

const pick = evidence[Math.floor(Math.random() * evidence.length)];
$("#roll-img").src = "/assets/img/" + pick.src;
$("#roll-cap").textContent = pick.cap;
$("#roll").hidden = false;

// ---------- Widgets ----------
// Drag one by its title, X closes it, its taskbar icon brings it back. The browser remembers.
let places = {};
try { places = JSON.parse(localStorage.getItem("widgets")) || {}; } catch (e) { /* private mode */ }

$$(".widget").forEach((w) => {
  const bar = $("header", w), icon = $(`.toggle[aria-controls="${w.id}"]`);
  const at = places[w.id] = { x: 0, y: 0, off: false, ...places[w.id] };   // x, y: how far from its spot in the column
  const save = () => { try { localStorage.setItem("widgets", JSON.stringify(places)); } catch (e) { /* private mode */ } };
  const raise = () => { if (+w.style.zIndex !== zTop) w.style.zIndex = ++zTop; };

  function place() {
    let { x, y } = at;
    if (w.offsetParent && (x || y)) {                     // moved: keep the title on the screen
      const r = w.getBoundingClientRect();
      const left = r.left - (parseFloat(w.style.left) || 0), top = r.top - (parseFloat(w.style.top) || 0);
      x = Math.max(Math.min(x, innerWidth - r.width - left), -left);
      y = Math.max(Math.min(y, innerHeight - 90 - top), -top);
    }
    w.style.left = x + "px";
    w.style.top = y + "px";
    return { x, y };
  }
  function toggle(on) {
    at.off = !on;
    w.classList.toggle("off", !on);
    icon.setAttribute("aria-pressed", String(on));
    place();
  }
  const covered = () => {
    const a = w.getBoundingClientRect();
    return [...shown(), ...$$(".widget:not(.off)")].some((o) => {
      const b = o.getBoundingClientRect();
      return o !== w && +o.style.zIndex > +w.style.zIndex && a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
    });
  };

  toggle(!at.off);
  addEventListener("resize", place);
  document.fonts.ready.then(place);                       // the column shifts a little when the fonts arrive
  w.addEventListener("pointerdown", raise);
  $(".x", w).addEventListener("click", () => {
    toggle(false);
    save();
    icon.focus();
    icon.classList.remove("flash");
    void icon.offsetWidth;
    icon.classList.add("flash");                          // shows where it went
  });
  icon.addEventListener("click", () => {
    if (small.matches) return;                            // no widgets on a phone
    icon.classList.remove("flash");
    if (at.off || covered()) { toggle(true); raise(); } else toggle(false);
    save();
  });
  bar.addEventListener("pointerdown", (e) => {
    if (e.button || e.target.closest(".ctl")) return;
    const from = place(), x = e.clientX, y = e.clientY;
    bar.setPointerCapture(e.pointerId);
    const move = (m) => {
      at.x = from.x + m.clientX - x;
      at.y = from.y + m.clientY - y;
      Object.assign(at, place());
    };
    const stop = () => { bar.removeEventListener("pointermove", move); save(); };
    bar.addEventListener("pointermove", move);
    bar.addEventListener("pointerup", stop, { once: true });
    bar.addEventListener("pointercancel", stop, { once: true });
  });
});

// ---------- Radio ----------
// The tunes are in music.js. It starts by itself, or at the first click where the browser insists on one.
// Turning it off is remembered.
const STATIONS = ["lofi", "canon", "chip"];
const radio = { on: true, station: "lofi", volume: 0.6 };
try { Object.assign(radio, JSON.parse(localStorage.getItem("radio"))); } catch (e) { /* private mode */ }
if (!STATIONS.includes(radio.station)) radio.station = "lofi";

function tuneIn(on, station = radio.station) {
  Object.assign(radio, { on, station });
  try { localStorage.setItem("radio", JSON.stringify(radio)); } catch (e) { /* private mode */ }
  if (on) Music.play(station); else Music.stop();
}
Music.changed = () => {
  const state = Music.state(), icon = $("#radio-icon");
  $("#station").textContent = state === "waiting" ? "Click to play" : state === "off" ? "Off" : Music.TUNES[radio.station].name;
  $("#radio").classList.toggle("on", state === "on");
  $("#play").setAttribute("aria-label", state === "on" ? "Pause" : "Play");
  if (small.matches) icon.setAttribute("aria-pressed", String(state === "on")); // on a phone the icon is the switch
};
$("#play").addEventListener("click", () => tuneIn(Music.state() !== "on"));
$("#next").addEventListener("click", () => tuneIn(true, STATIONS[(STATIONS.indexOf(radio.station) + 1) % STATIONS.length]));
$("#radio .x").addEventListener("click", () => tuneIn(false));
$("#radio-icon").addEventListener("click", () => { if (small.matches) tuneIn(Music.state() !== "on"); });
$("#volume").value = radio.volume;
Music.volume(radio.volume);
$("#volume").addEventListener("input", (e) => {
  radio.volume = +e.target.value;
  Music.volume(radio.volume);
  try { localStorage.setItem("radio", JSON.stringify(radio)); } catch (err) { /* private mode */ }
});
if (radio.on) Music.play(radio.station); else Music.changed();

// ---------- Search ----------
// search-index.json is written by tools/build.py and covers every page.
const searchInput = $("#search-input");
const resultsEl = $("#search-results");
const BLOCKS = "h1, h2, h3, h4, p, li, dd, dt, td, th, figcaption, .cap, .code-name, pre code, .resume-row";
const DOOR = "585579aed1c5241bcec5569704f0863f09f42a230a3329daf11e8314025a0e28";
let index = [];
let indexLoad = null;
let active = -1;

function loadIndex() {
  indexLoad = indexLoad || fetch("/search-index.json")
    .then((r) => (r.ok ? r.json() : []))
    .then((entries) => {
      const caps = (items, u, l) => items.map((i) => ({ u, l, t: i.cap, h: 0 }));
      index = [...entries, ...caps(evidence, "/photos/", "Photos"), ...caps(kitchen, "/kitchen/", "Kitchen")];
    })
    .catch(() => {});
  return indexLoad;
}

async function isDoor(q) {
  if (!/^\d{4}$/.test(q) || !window.crypto || !crypto.subtle) return false;
  const bytes = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(q)));
  return [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("") === DOOR;
}

function snippet(text, q) {
  const i = text.toLowerCase().indexOf(q);
  const start = Math.max(0, i - 40);
  const end = Math.min(text.length, i + q.length + 70);
  const pre = (start > 0 ? "…" : "") + text.slice(start, i);
  const post = text.slice(i + q.length, end) + (end < text.length ? "…" : "");
  return `${escapeHtml(pre)}<mark>${escapeHtml(text.slice(i, i + q.length))}</mark>${escapeHtml(post)}`;
}

async function runSearch() {
  const q = searchInput.value.trim().toLowerCase();
  const door = await isDoor(q);
  if (q !== searchInput.value.trim().toLowerCase()) return; // typed on while we were checking
  resultsEl.replaceChildren();
  active = -1;
  if (q.length < 2) return closeResults();

  const seen = new Set();
  const hits = door ? [{ u: "/aurora/", l: "\u2726", t: "A light in the snow", away: true }] : index
    .filter((e) => e.t.toLowerCase().includes(q))
    .sort((a, b) => b.h - a.h)
    .filter((e) => {
      const key = e.u + "|" + e.t.slice(0, 60);
      return !seen.has(key) && seen.add(key);
    })
    .slice(0, 8);

  if (!hits.length) resultsEl.innerHTML = `<li class="empty">Nothing here matches “${escapeHtml(q)}”</li>`;
  hits.forEach((hit, i) => {
    const li = document.createElement("li");
    li.setAttribute("role", "option");
    li.id = "sr-" + i;
    li.innerHTML = `<span class="sr-view">${escapeHtml(hit.l)}</span>${hit.away ? escapeHtml(hit.t) : snippet(hit.t, q)}`;
    li.addEventListener("mousedown", (e) => { e.preventDefault(); goTo(hit); });
    li._hit = hit;
    resultsEl.append(li);
  });
  resultsEl.hidden = false;
  searchInput.setAttribute("aria-expanded", "true");
}

function closeResults() {
  resultsEl.hidden = true;
  searchInput.setAttribute("aria-expanded", "false");
  searchInput.removeAttribute("aria-activedescendant");
}

async function goTo(hit) {
  closeResults();
  searchInput.value = "";
  searchInput.blur();
  if (hit.away) { location.href = hit.u; return; }
  const w = await openPath(hit.u);
  if (!w) return;
  const el = $$(BLOCKS, $(".win-body", w)).find((x) => x.textContent.replace(/\s+/g, " ").trim() === hit.t);
  if (!el) return;
  el.scrollIntoView({ block: "center" });
  el.classList.remove("flash");
  void el.offsetWidth;
  el.classList.add("flash");
}

function setActive(i) {
  const items = $$("li[role=option]", resultsEl);
  if (!items.length) return;
  active = (i + items.length) % items.length;
  items.forEach((el, j) => el.classList.toggle("active", j === active));
  searchInput.setAttribute("aria-activedescendant", items[active].id);
  items[active].scrollIntoView({ block: "nearest" });
}

searchInput.addEventListener("input", () => loadIndex().then(runSearch));
searchInput.addEventListener("focus", loadIndex);
searchInput.addEventListener("blur", () => setTimeout(closeResults, 100));
searchInput.addEventListener("keydown", (e) => {
  if (e.key === "ArrowDown") { e.preventDefault(); setActive(active + 1); }
  else if (e.key === "ArrowUp") { e.preventDefault(); setActive(active - 1); }
  else if (e.key === "Enter") {
    e.preventDefault();
    const picked = active;
    const ready = picked < 0 ? loadIndex().then(runSearch) : Promise.resolve(); // the list may still be a letter behind
    ready.then(() => {
      const pick = $$("li[role=option]", resultsEl)[Math.max(active, 0)];
      if (pick) goTo(pick._hit);
    });
  } else if (e.key === "Escape") { searchInput.value = ""; closeResults(); searchInput.blur(); }
});
document.addEventListener("keydown", (e) => {
  if (e.key === "/" && !/input|textarea/i.test(document.activeElement.tagName)) { e.preventDefault(); searchInput.focus(); }
});

// ---------- Start ----------
const first = $(".win", main);
first.dataset.title = document.title;
setup(first);
focusWin(first);
