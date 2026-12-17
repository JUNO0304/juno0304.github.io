// =====================================================================
//  Photos: to add one, drop it in assets/img/ and add a line below.
//  "pos" is optional: which part of the photo shows in the frame.
// =====================================================================
const evidence = [
  { src: "lab-selfie.webp",     cap: "Spotted in the engineering building" },
  { src: "goats.webp",          cap: "Known associates (goats)" },
  { src: "bridge-dusk.webp",    cap: "Evening run over the campus bridge" },
  { src: "block-u-seat.webp",   cap: "Claimed the Block U" },
  { src: "virtual-shades.webp", cap: "Testing some virtual shades" },
  { src: "trailhead.webp",      cap: "Trailhead, pre-hike" },
  { src: "block-u-crew.webp",   cap: "The crew, after dark" },
  { src: "conan.webp",          cap: "Weekend reading" },
  { src: "river-night.webp",    cap: "Night walk by the river", pos: "30% 40%" },
  { src: "headband.webp",       cap: "Post-workout check-in" },
  { src: "golden-hour.webp",    cap: "Golden hour in Salt Lake" },
  { src: "army-recon.webp",     cap: "ROK Army recon unit" },
];

const kitchen = [
  { src: "food-tuscan-chicken.webp", cap: "Creamy Tuscan chicken" },
  { src: "food-tofu-stew.webp",      cap: "Spicy tofu stew" },
  { src: "food-shrimp-pasta.webp",   cap: "Shrimp tomato pasta" },
  { src: "food-braised-pork.webp",   cap: "Braised pork belly, egg, rice" },
  { src: "food-cream-pasta.webp",    cap: "Spinach & mushroom cream pasta" },
];

// ---------- Photo boards ----------
const rotations = [-4, 3, -2, 5, -3, 2, -5, 4, -1, 3, -3, 2];

function buildBoard(el, items, label) {
  items.forEach((item, i) => {
    const letter = String.fromCharCode(65 + i);
    const title = `${label} ${letter}`;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "polaroid";
    btn.style.setProperty("--r", rotations[i % rotations.length] + "deg");
    btn.setAttribute("aria-label", `${title}: ${item.cap}. Open larger photo`);

    const pin = document.createElement("span");
    pin.className = "pin";
    const tag = document.createElement("span");
    tag.className = "tag";
    tag.textContent = title;
    const img = document.createElement("img");
    img.src = "assets/img/" + item.src;
    img.alt = item.cap;
    img.loading = "lazy";
    if (item.pos) img.style.objectPosition = item.pos;
    const cap = document.createElement("span");
    cap.className = "cap";
    cap.textContent = item.cap;

    btn.append(pin, img, tag, cap);
    btn.addEventListener("click", () => openLightbox(item.src, `${title}: ${item.cap}`));
    el.appendChild(btn);
  });
}

buildBoard(document.getElementById("board"), evidence, "Exhibit");
buildBoard(document.getElementById("kitchen-board"), kitchen, "Sample");

// ---------- Lightbox ----------
const lightbox = document.getElementById("lightbox");
const lbImg = document.getElementById("lightbox-img");
const lbCap = document.getElementById("lightbox-cap");

function openLightbox(src, caption) {
  lbImg.src = "assets/img/" + src;
  lbImg.alt = caption;
  lbCap.textContent = caption;
  lightbox.showModal();
}
document.querySelectorAll(".thumb").forEach((t) =>
  t.addEventListener("click", () => openLightbox(t.dataset.full, t.dataset.cap))
);
lightbox.querySelector(".lightbox-close").addEventListener("click", () => lightbox.close());
lightbox.addEventListener("click", (e) => { if (e.target === lightbox) lightbox.close(); });

// ---------- Tabs (hash routing) ----------
const views = [...document.querySelectorAll(".view")];
const tabs = [...document.querySelectorAll(".tabs a")];
const baseTitle = "Junho Yun";

function currentRoute() {
  const r = decodeURIComponent(location.hash.replace(/^#\/?/, ""));
  return r || "home";
}

function showView(route) {
  let view = views.find((v) => v.dataset.view === route) || views.find((v) => v.dataset.view === "404");
  views.forEach((v) => (v.hidden = v !== view));
  const tabName = view.dataset.parent || view.dataset.view;
  tabs.forEach((t) => {
    const on = t.dataset.tab === tabName;
    t.classList.toggle("active", on);
    if (on) t.setAttribute("aria-current", "page"); else t.removeAttribute("aria-current");
  });
  document.title = route === "home"
    ? "Junho Yun | Computer Engineering Student at the University of Utah"
    : `${view.dataset.label} | ${baseTitle}`;
  // stop any video playing in a view we just left
  document.querySelectorAll(".view[hidden] video").forEach((v) => v.pause());
  return view;
}

function route() {
  showView(currentRoute());
  window.scrollTo({ top: 0, behavior: "instant" });
}
window.addEventListener("hashchange", route);
showView(currentRoute());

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
document.querySelectorAll("code.verilog").forEach((el) => { el.innerHTML = highlightVerilog(el.textContent); });

// ---------- Search ----------
const searchInput = document.getElementById("search-input");
const resultsEl = document.getElementById("search-results");
let index = [];
let active = -1;

function buildIndex() {
  index = [];
  views.forEach((view) => {
    if ("nosearch" in view.dataset) return;
    const selector = "h1, h2, h3, h4, p, li, dd, dt, td, th, figcaption, .cap, .code-name, pre code, .index-card, .resume-row";
    view.querySelectorAll(selector).forEach((el) => {
      if (el.querySelector(selector) || el.closest(".tags")) return; // innermost blocks only; skip tag chips
      const text = el.textContent.replace(/\s+/g, " ").trim();
      if (text.length < 3) return;
      index.push({ view, el, text, heading: el.matches("h1, h2, h3") });
    });
  });
}

function snippet(text, q) {
  const i = text.toLowerCase().indexOf(q);
  const start = Math.max(0, i - 40);
  const end = Math.min(text.length, i + q.length + 70);
  const pre = (start > 0 ? "…" : "") + text.slice(start, i);
  const post = text.slice(i + q.length, end) + (end < text.length ? "…" : "");
  return `${escapeHtml(pre)}<mark>${escapeHtml(text.slice(i, i + q.length))}</mark>${escapeHtml(post)}`;
}

function runSearch() {
  const q = searchInput.value.trim().toLowerCase();
  resultsEl.innerHTML = "";
  active = -1;
  if (q.length < 2) return closeResults();

  const seen = new Set();
  const hits = index
    .filter((e) => e.text.toLowerCase().includes(q))
    .sort((a, b) => b.heading - a.heading)
    .filter((e) => {
      const key = e.view.dataset.view + "|" + e.text.slice(0, 60);
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .slice(0, 8);

  if (!hits.length) {
    resultsEl.innerHTML = `<li class="empty">No clues found for “${escapeHtml(q)}”</li>`;
  } else {
    hits.forEach((hit, i) => {
      const li = document.createElement("li");
      li.setAttribute("role", "option");
      li.id = "sr-" + i;
      li.innerHTML = `<span class="sr-view">${escapeHtml(hit.view.dataset.label)}</span><span class="sr-text">${snippet(hit.text, q)}</span>`;
      li.addEventListener("mousedown", (e) => { e.preventDefault(); goTo(hit); });
      li._hit = hit;
      resultsEl.appendChild(li);
    });
  }
  resultsEl.hidden = false;
  searchInput.setAttribute("aria-expanded", "true");
}

function closeResults() {
  resultsEl.hidden = true;
  searchInput.setAttribute("aria-expanded", "false");
  searchInput.removeAttribute("aria-activedescendant");
}

function goTo(hit) {
  const target = hit.view.dataset.view;
  if (currentRoute() !== target) {
    history.pushState(null, "", "#" + target);
    showView(target);
  }
  closeResults();
  searchInput.blur();
  requestAnimationFrame(() => {
    hit.el.scrollIntoView({ behavior: "smooth", block: "center" });
    hit.el.classList.remove("flash");
    void hit.el.offsetWidth;
    hit.el.classList.add("flash");
  });
}

function setActive(i) {
  const items = [...resultsEl.querySelectorAll("li[role=option]")];
  if (!items.length) return;
  active = (i + items.length) % items.length;
  items.forEach((el, j) => el.classList.toggle("active", j === active));
  searchInput.setAttribute("aria-activedescendant", items[active].id);
  items[active].scrollIntoView({ block: "nearest" });
}

searchInput.addEventListener("input", runSearch);
searchInput.addEventListener("focus", () => { if (searchInput.value.trim().length >= 2) runSearch(); });
searchInput.addEventListener("blur", () => setTimeout(closeResults, 100));
searchInput.addEventListener("keydown", (e) => {
  const items = resultsEl.querySelectorAll("li[role=option]");
  if (e.key === "ArrowDown") { e.preventDefault(); setActive(active + 1); }
  else if (e.key === "ArrowUp") { e.preventDefault(); setActive(active - 1); }
  else if (e.key === "Enter") {
    const pick = items[active >= 0 ? active : 0];
    if (pick) { e.preventDefault(); goTo(pick._hit); }
  } else if (e.key === "Escape") { searchInput.value = ""; closeResults(); searchInput.blur(); }
});
document.addEventListener("keydown", (e) => {
  if (e.key === "/" && document.activeElement !== searchInput && !/input|textarea/i.test(document.activeElement.tagName)) {
    e.preventDefault();
    searchInput.focus();
  }
});

// ---------- GitHub repos ----------
const ghList = document.getElementById("gh-list");
fetch("https://api.github.com/users/JUNO0304/repos?sort=updated&per_page=20")
  .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
  .then((repos) => {
    // skip forks, GitHub tutorial repos, and this website itself
    const shown = repos.filter((r) => !r.fork && !r.name.startsWith("skills-") && !r.name.endsWith(".github.io")).slice(0, 6);
    ghList.textContent = "";
    if (!shown.length) {
      ghList.innerHTML = '<p class="muted">No public records yet.</p>';
      return;
    }
    shown.forEach((r) => {
      const a = document.createElement("a");
      a.className = "gh-card";
      a.href = r.html_url;
      a.target = "_blank";
      a.rel = "noopener";
      const name = document.createElement("strong");
      name.textContent = r.name;
      const desc = document.createElement("p");
      desc.textContent = r.description || "No description on file.";
      const meta = document.createElement("small");
      const updated = new Date(r.updated_at).toLocaleDateString("en-US", { year: "numeric", month: "short" });
      meta.textContent = [r.language, "updated " + updated].filter(Boolean).join(" · ");
      a.append(name, desc, meta);
      ghList.appendChild(a);
    });
  })
  .catch(() => {
    ghList.innerHTML = '<p class="muted">Records are sealed for now. See them on GitHub.</p>';
  })
  .finally(buildIndex);

// ---------- Puzzle ----------
document.getElementById("puzzle-btn").addEventListener("click", (e) => {
  document.getElementById("puzzle-answer").hidden = false;
  e.currentTarget.hidden = true;
});

document.getElementById("year").textContent = new Date().getFullYear();
buildIndex();
