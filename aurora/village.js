// Two people under the northern lights. Every bright star holds a photo.
const $ = (s) => document.querySelector(s);
const still = matchMedia("(prefers-reduced-motion: reduce)").matches;

// =====================================================================
//  Sky (WebGL): stars and curtains of light
// =====================================================================
const FRAG = `precision highp float;
uniform vec2 res; uniform float t, bloom, shore;
float hash(float n){ return fract(sin(n) * 43758.5453); }
float hash2(vec2 p){ vec3 q = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973)); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float n1(float x){ float i = floor(x), f = fract(x); f = f*f*(3.-2.*f); return mix(hash(i), hash(i+1.), f); }
float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
  return mix(mix(hash2(i), hash2(i+vec2(1,0)), f.x), mix(hash2(i+vec2(0,1)), hash2(i+vec2(1,1)), f.x), f.y); }

// one curtain: a wandering lower edge, light rising from it in rays
vec3 curtain(vec2 p, float k, float base, float amp, float speed, float tall){
  float s = t * speed;
  float x = p.x + .16 * sin(p.y * 2.3 + s * 1.7 + k) + .07 * sin(p.y * 6. - s * 2.);
  float edge = base + amp * (n1(x * 1.15 + s + k * 7.) - .5) * 2. + amp * .35 * sin(x * 3.1 - s * 1.3 + k);
  float h = p.y - edge;
  float fold = .25 + .75 * smoothstep(.25, .85, n1(x * 1.7 - s * .8 + k * 13.));
  float rays = .5 + .5 * n2(vec2(x * 26. + k * 5., s * 3.)) * (.55 + .9 * n1(x * 8. + s * 2.));
  float reach = tall * (.55 + .8 * n1(x * 2.2 + s * .6 + k * 3.));
  float a = smoothstep(-.035, .03, h) * exp(-max(h, 0.) / reach) * fold * rays;
  float up = clamp(h / (reach * 2.), 0., 1.);
  vec3 c = mix(vec3(.25, 1., .55), vec3(.12, .85, .78), smoothstep(0., .4, up));
  c = mix(c, vec3(.55, .32, .95), smoothstep(.3, .95, up));
  c += vec3(.95, .25, .55) * smoothstep(.02, -.02, h) * .5;
  return c * a;
}

// the bright ribbon in the middle
vec3 river(vec2 p){
  float x = p.x + t * .008;
  float h = p.y - (.61 + .045 * sin(x * 1.9 + t * .22) + .018 * sin(x * 4.3 - t * .31) - .13);
  float rays = .55 + .45 * n2(vec2(x * 34., t * .16)) + .35 * (n1(x * 9. + t * .1) - .5);
  float a = smoothstep(-.05, .03, h) * exp(-max(h, 0.) / (.15 + .09 * n1(x * 2.4 + t * .05))) * rays;
  float up = clamp(h / .42, 0., 1.);
  vec3 c = mix(vec3(.3, 1., .6), vec3(.12, .8, .8), smoothstep(0., .45, up));
  c = mix(c, vec3(.55, .32, .95), smoothstep(.35, 1., up));
  return c * a;
}

// everything the aurora lights up at one point of the sky
vec3 lights(vec2 p){
  vec3 a = curtain(p, 1., .50, .10, .045, .20) * .6
         + curtain(p, 4., .66, .13, .032, .24) * .7
         + river(p) * .95;
  // soft glow the curtains leave in the air
  float haze = exp(-pow((p.y - .56) * 2.7, 2.)) * (.6 + .4 * n1(p.x * 1.3 + t * .05));
  a += vec3(.06, .30, .24) * haze * .55;
  return a / (1. + .3 * max(a.g - .55, 0.)); // the brightest folds keep their colour
}

void main(){
  vec2 uv = gl_FragCoord.xy / res;
  vec2 p = vec2((uv.x - .5) * res.x / res.y, uv.y);
  if (uv.y < shore) { // the water: the sky upside down, stretched and rippling
    float d = shore - uv.y;
    float wave = n2(vec2(p.x * 5. + t * .1, d * 150. - t * .7)) - .5, fine = n2(vec2(p.x * 22., d * 420. + t * 1.1));
    vec3 a = lights(vec2(p.x + wave * (.02 + d * .35), shore + .1 + d * 4.2 + wave * .05));
    gl_FragColor = vec4(vec3(.012, .06, .085) + a * bloom * (.3 + .34 * fine), 1.);
    return;
  }
  vec3 col = mix(vec3(.03, .07, .135), vec3(.008, .02, .06), smoothstep(.2, .95, uv.y));
  vec2 g = gl_FragCoord.xy / (res.y / 260.);
  vec2 id = floor(g); float r = hash2(id);
  if (r > .985) { float d = length(fract(g) - .5 - .25 * (vec2(hash2(id + 3.), hash2(id + 9.)) - .5));
    col += vec3(.85, .92, 1.) * smoothstep(.34, 0., d) * (.45 + .55 * sin(t * (1. + 3. * hash2(id + 5.)) + r * 900.)) * smoothstep(.985, 1., r) * 1.5; }
  col += lights(p) * bloom;
  col += (hash2(gl_FragCoord.xy + t) - .5) / 200.;
  gl_FragColor = vec4(col, 1.);
}`;

const sky = $("#sky");
const gl = sky.getContext("webgl", { antialias: false, alpha: false });
let draw = null;
let bloom = 0, bloomGoal = 0, last = 0, clock = 0, dirty = true, shore = 0;
if (gl) {
  const sh = (type, src) => {
    const o = gl.createShader(type);
    gl.shaderSource(o, src);
    gl.compileShader(o);
    if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(o));
    return o;
  };
  const prog = gl.createProgram();
  gl.attachShader(prog, sh(gl.VERTEX_SHADER, "attribute vec2 a; void main(){ gl_Position = vec4(a, 0., 1.); }"));
  gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG));
  gl.linkProgram(prog);
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.bindAttribLocation(prog, 0, "a");
  gl.vertexAttribPointer(gl.getAttribLocation(prog, "a"), 2, gl.FLOAT, false, 0, 0);
  const U = (n) => gl.getUniformLocation(prog, n);
  const uRes = U("res"), uT = U("t"), uB = U("bloom"), uS = U("shore");
  draw = (time) => {
    gl.uniform2f(uRes, sky.width, sky.height);
    gl.uniform1f(uT, time + 40);
    gl.uniform1f(uB, bloom);
    gl.uniform1f(uS, shore);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
} else {
  sky.style.background = "linear-gradient(#030818, #0c2a3c 45%, #14506a 60%, #13204a)";
}

// ---------- falling snow ----------
const snow = $("#snow"), sc = snow.getContext("2d");
let flakes = [];
function size() {
  const q = Math.min(devicePixelRatio || 1, 1.25) * 0.8; // soft light doesn't need every pixel
  sky.width = innerWidth * q;
  sky.height = innerHeight * q;
  if (gl) gl.viewport(0, 0, sky.width, sky.height);
  // where the far shore meets the water, 211 of the picture's 424 rows down
  const land = $("#land").getBoundingClientRect();
  shore = 1 - (land.top + land.height * 211 / 424) / innerHeight;
  snow.width = innerWidth;
  snow.height = innerHeight;
  // many small ones far away, a few big soft ones close by
  const n = Math.round(Math.min(innerWidth * innerHeight / 5500, 260));
  flakes = Array.from({ length: n }, () => ({ x: Math.random(), y: Math.random(), r: 1.2 + Math.random() ** 2.2 * 4, s: Math.random() * 6.3 }));
  dirty = true;
}
addEventListener("resize", size);

const flake = document.createElement("canvas");
flake.width = flake.height = 32;
{
  const x = flake.getContext("2d"), g = x.createRadialGradient(16, 16, 0, 16, 16, 16);
  [[0, 1], [0.45, 0.95], [0.7, 0.4], [1, 0]].forEach(([k, a]) => g.addColorStop(k, `rgba(247, 250, 255, ${a})`));
  x.fillStyle = g;
  x.fillRect(0, 0, 32, 32);
}

function snowfall(time) {
  sc.clearRect(0, 0, snow.width, snow.height);
  for (const f of flakes) {
    const y = ((f.y + time * (0.014 + f.r * 0.01)) % 1.04) * snow.height - 14;
    const x = ((f.x + Math.sin(time * 0.35 + f.s) * 0.012 + time * 0.0022 * f.r + 1) % 1) * snow.width;
    sc.globalAlpha = Math.min(0.62 + f.r * 0.12, 0.92);
    sc.drawImage(flake, x - f.r * 1.4, y - f.r * 1.4, f.r * 2.8, f.r * 2.8);
  }
}

function frame(ms) {
  requestAnimationFrame(frame);
  const dt = Math.min(ms / 1000 - last, 0.1);
  last = ms / 1000;
  if (still) { // no drifting: draw only when something was moved
    if (!dirty) return;
    dirty = false;
    bloom = bloomGoal;
  } else {
    clock = last;
    bloom += (bloomGoal - bloom) * (1 - Math.exp(-dt / 1.8));
  }
  if (draw) draw(clock);
  snowfall(clock);
}

// =====================================================================
//  Moments: photos that belong together
// =====================================================================
let memories = [], moments = [], albumId = "", word = "";
const view = $("#view"), grid = $("#grid"), ask = $("#ask"), sky2 = $("#stars");
const isFilm = (m) => m.blob.type.startsWith("video/");
const when = (date) => {
  const d = /^\d{4}-\d{2}-\d{2}$/.test(date) ? date.split("-").map(Number) : null;
  return d ? `${d[0]}년 ${d[1]}월 ${d[2]}일` : date;
};

// =====================================================================
//  One star for every moment, oldest first
// =====================================================================
let stars = [];

function lay() {
  const W = innerWidth, H = innerHeight, n = stars.length;
  stars.forEach((el, i) => {
    const along = (i + 0.5) / n, across = (0.31 + i * 0.618) % 1; // spread out, never in a row
    const x = W > H ? 0.06 + 0.88 * along : 0.12 + 0.76 * across;
    const y = W > H ? 0.17 + 0.3 * across : 0.17 + 0.36 * along;
    el.style.left = x * W + "px";
    el.style.top = y * H + "px";
  });
}
addEventListener("resize", lay);

function fillSky() {
  moments = [];
  memories.forEach((m, i) => {
    if (i && m.group === memories[i - 1].group) moments[moments.length - 1].push(i);
    else moments.push([i]);
  });
  stars = moments.map((o, k) => {
    const el = document.createElement("button"), n = o.length;
    el.type = "button";
    el.className = "star";
    el.style.setProperty("--k", k);
    // a burst of photos is a little cluster, one point of light for each
    for (let j = 0; j < Math.min(n, 9); j++) {
      const s = document.createElement("i"), far = j ? 9 + j * 2.6 : 0, turn = j * 2.4 + k;
      s.style.cssText = `--x:${(Math.cos(turn) * far).toFixed(1)}px;--y:${(Math.sin(turn) * far).toFixed(1)}px;--s:${n > 1 ? (j ? 18 : 27) : 34}px;--t:${(2.6 + ((k * 7 + j * 5) % 9) * 0.35).toFixed(2)}s;--d:${(-((k * 3 + j) % 7) * 0.8).toFixed(1)}s`;
      el.append(s);
    }
    el.addEventListener("click", () => {
      hush();
      const r = el.getBoundingClientRect();
      show(o[0], [r.left + r.width / 2, r.top + r.height / 2]);
    });
    return el;
  });
  sky2.replaceChildren(...stars);
  lay();
  nameStars();
}

// Nothing is written on a star: the comment waits until the photo is open. Screen readers get the date.
function nameStars() {
  moments.forEach((o, k) => {
    const m = memories[o[0]];
    stars[k].setAttribute("aria-label", `${when(m.date)} ${isFilm(m) ? "영상" : "사진"}${o.length > 1 ? ` ${o.length}장` : ""}`);
  });
}
const hush = () => $("#title").classList.add("away");

// =====================================================================
//  One photo at a time
// =====================================================================
let at = 0;
const stopFilm = () => { const v = $("#v-vid"); if (v.src) { v.pause(); v.removeAttribute("src"); v.load(); } };
const settled = (el) => (el.tagName === "VIDEO"
  ? new Promise((ok) => { if (el.readyState) ok(); else { el.onloadedmetadata = el.onerror = ok; setTimeout(ok, 3000); } })
  : el.decode().catch(() => {}));

// from = where the star is, so the photo can grow out of it
async function show(i, from) {
  keep();
  at = (i + memories.length) % memories.length;
  const m = memories[at], img = $("#v-img"), vid = $("#v-vid"), film = isFilm(m);
  img.hidden = film;
  vid.hidden = !film;
  if (film) {
    vid.src = m.url;
    vid.setAttribute("aria-label", m.text || "영상");
    if (!still) vid.play().catch(() => {});
  } else {
    stopFilm();
    img.src = m.url;
    img.alt = m.text || "사진";
  }
  caption();
  if (from) await settled(film ? vid : img);
  if (!view.open) { view.showModal(); view.focus(); } // so the arrow keys work at once
  if (still) return;
  const f = $("#view figure"), r = f.getBoundingClientRect();
  if (from) f.animate([
    { transform: `translate(${from[0] - r.left - r.width / 2}px, ${from[1] - r.top - r.height / 2}px) scale(.03)`, opacity: 0 },
    { opacity: 1, offset: 0.3 },
    { transform: "none", opacity: 1 },
  ], { duration: 720, easing: "cubic-bezier(.2,.8,.2,1)" });
}

function caption() {
  const m = memories[at], set = moments.find((o) => o.includes(at));
  $("#v-date").textContent = when(m.date);
  $("#v-count").textContent = set.length > 1 ? `${set.indexOf(at) + 1} / ${set.length}` : "";
  $("#v-text").textContent = m.text;
  $("#n-text").value = m.text;
  $("#n-date").value = m.date;
}

// =====================================================================
//  Changing the comments, right under the photo
// =====================================================================
let pin = "";              // set once the store has said the password is right
const mine = new Set();    // photos changed here and not saved yet
const tell = (t) => { $("#n-say").textContent = t; };

function editing(on) {
  if (!on) keep();
  document.body.classList.toggle("editing", on);
  $("#note").hidden = !on;
  $("#v-text").hidden = $("#v-date").hidden = on;
  document.querySelectorAll(".pen").forEach((b) => { b.textContent = on ? "고치기 끝내기" : "코멘트 고치기"; });
  tell("");
  if (memories.length) caption();
}

document.querySelectorAll(".pen").forEach((b) => b.addEventListener("click", () => {
  if (document.body.classList.contains("editing")) return editing(false);
  if (pin) { editing(true); return view.open ? $("#n-text").focus() : show(at); }
  $("#a-say").textContent = "";
  ask.showModal();
}));

$("#ask form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const b = $("#ask form button"), say = $("#a-say"), typed = $("#a-pin").value.trim();
  b.disabled = true;
  say.textContent = "확인하는 중…";
  try {
    const r = await Words.check(typed);
    if (r.ok) {
      pin = typed;
      $("#a-pin").value = "";
      ask.close();
      hush();
      editing(true);
      if (!view.open) show(at);
      $("#n-text").focus();
    } else {
      say.textContent = r.wait ? `너무 많이 틀렸어. ${r.wait}분 뒤에 다시 해봐.` : `비밀번호가 아니야. ${r.left}번 더 틀리면 잠깐 잠겨.`;
      $("#a-pin").select();
    }
  } catch (err) { say.textContent = "확인하지 못했어. 인터넷 연결을 보고 다시 눌러줘."; }
  finally { b.disabled = false; }
});

// take what is typed under the photo; moving on or closing saves it too
function keep() {
  if (!document.body.classList.contains("editing") || !view.open) return;
  const m = memories[at], text = $("#n-text").value.trim(), date = $("#n-date").value || m.date;
  if (text === m.text && date === m.date) return;
  Object.assign(m, { text, date });
  mine.add(at);
  nameStars();
  save();
}

let saving = null;
function save() {
  if (!saving) saving = push().finally(() => { saving = null; });
  return saving;
}
async function push() {
  while (mine.size) {
    const sent = new Map([...mine].map((i) => [i, memories[i].text + "\n" + memories[i].date]));
    tell("저장하는 중…");
    try {
      const all = await Words.save(memories, mine, albumId, word, pin);
      sent.forEach((was, i) => { if (memories[i].text + "\n" + memories[i].date === was) mine.delete(i); });
      take(all);
      tell("저장했어");
    } catch (err) {
      tell(err.wait ? `지금은 잠겨 있어. ${err.wait}분 뒤에 다시 저장해줘.` : err.big ? "글이 너무 길어서 저장하지 못했어. 조금 줄여줘." : "저장하지 못했어. 저장을 다시 눌러줘. 적은 글은 그대로 있어.");
      return;
    }
  }
}
// words from the store, except where something newer is being written here
function take(all) {
  if (!all || all.length !== memories.length) return;
  all.forEach((w, i) => { if (!mine.has(i)) Object.assign(memories[i], w); });
  nameStars();
  if (view.open && !document.body.classList.contains("editing")) caption();
}

$("#note").addEventListener("submit", (e) => {
  e.preventDefault();
  keep();
  if (mine.size) save(); else if (!saving) tell("저장했어");
});
$("#note").addEventListener("input", () => tell(""));
addEventListener("beforeunload", (e) => { keep(); if (mine.size) e.preventDefault(); });

// =====================================================================
//  Waking up
// =====================================================================
function fillGrid() {
  $("#grid-items").replaceChildren(...memories.map((m, i) => {
    const b = document.createElement("button");
    b.type = "button";
    const el = document.createElement(isFilm(m) ? "video" : "img");
    if (isFilm(m)) { el.muted = true; el.playsInline = true; el.preload = "metadata"; el.src = m.url + "#t=0.1"; b.setAttribute("aria-label", m.text || `영상 ${i + 1}`); }
    else { el.src = m.url; el.alt = m.text || `사진 ${i + 1}`; }
    b.append(el);
    b.addEventListener("click", () => show(i));
    return b;
  }));
}

function wake(items) {
  memories = Words.tie(items).map((m) => ({ ...m, url: URL.createObjectURL(m.blob) }));
  $("#gate").hidden = true;
  $("#title").hidden = false;
  $("#all").hidden = false;
  document.querySelectorAll(".pen").forEach((b) => { b.hidden = !Words.home; });
  sky2.hidden = false;
  document.body.className = "awake";
  bloomGoal = 1;
  dirty = true;
  fillSky();
  fillGrid();
  setTimeout(hush, 9000);
  $("#tune").hidden = false;
  if (wantsMusic()) Music.play("evening", 4); else Music.changed();
}

// =====================================================================
//  Music: comes up with the light; the corner button is remembered
// =====================================================================
function wantsMusic(set) {
  try {
    if (set !== undefined) localStorage.setItem("evening", set ? "on" : "off");
    return localStorage.getItem("evening") !== "off";
  } catch (e) { return set !== false; }
}
Music.changed = () => { $("#tune").textContent = Music.state() === "on" ? "음악 끄기" : "음악 켜기"; };
$("#tune").addEventListener("click", () => {
  const on = Music.state() !== "on";
  wantsMusic(on);
  if (on) Music.play("evening"); else Music.stop();
});

$("#all").addEventListener("click", () => grid.showModal());
document.querySelectorAll("dialog").forEach((d) => {
  d.querySelector(".close").addEventListener("click", () => d.close());
  d.addEventListener("click", (e) => { if (e.target === d || e.target.id === "grid-items") d.close(); });
});
view.addEventListener("close", () => { if (!view.open) stopFilm(); });
// the photo is still "open" for keep() while the dialog is on its way out
for (const how of ["cancel", "click"]) view.addEventListener(how, (e) => { if (how === "cancel" || e.target === view || e.target.closest(".close")) keep(); }, true);

$("#view .prev").addEventListener("click", () => show(at - 1));
$("#view .next").addEventListener("click", () => show(at + 1));
const busy = (e) => e.target.id === "v-vid" || e.target.closest("#note"); // the film and the writing keep their own keys
view.addEventListener("keydown", (e) => {
  if (busy(e)) return;
  if (e.key === "ArrowLeft") show(at - 1);
  if (e.key === "ArrowRight") show(at + 1);
});
let touchX = null;
view.addEventListener("touchstart", (e) => { touchX = busy(e) ? null : e.touches[0].clientX; }, { passive: true });
view.addEventListener("touchend", (e) => {
  if (touchX === null) return;
  const dx = e.changedTouches[0].clientX - touchX;
  if (Math.abs(dx) > 50) show(at + (dx < 0 ? 1 : -1));
});

$("#gate").addEventListener("submit", async (e) => {
  e.preventDefault();
  const button = $("#gate button"), msg = $("#msg");
  button.disabled = true;
  if (wantsMusic()) Music.ready(); // browsers allow sound only from a press like this one
  msg.textContent = "하늘을 깨우는 중…";
  try {
    const r = await fetch("album.bin", { cache: "no-cache" });
    if (!r.ok) { msg.textContent = "아직 사진이 없어. 앨범을 먼저 만들어줘."; return; }
    let items;
    const album = await r.arrayBuffer(), pass = $("#pass").value;
    try { items = await Lock.open(album, pass); }
    catch (err) { msg.textContent = "그 말이 아니야. 다시 한번 떠올려봐."; $("#pass").select(); return; }
    $("#pass").value = "";
    [albumId, word] = [Lock.id(album), pass];
    wake(items);
    Words.load(albumId, pass).then(take).catch(() => {}); // the photos don't wait for the comments
  } catch (err) {
    msg.textContent = "사진을 불러오지 못했어. 인터넷 연결을 확인하고 다시 눌러줘.";
  } finally {
    button.disabled = false;
  }
});

size();
requestAnimationFrame(frame);

// On my own computer only: open the village with drawn placeholders (/aurora/?demo)
if (location.hostname === "localhost" && location.search === "?demo") {
  const words = ["첫 번째 사진", "두 번째 사진", "같이 간 바다", "눈 온 날", "눈 온 날", "눈 온 날", "저녁 산책", "우리 동네"];
  Promise.all(words.map((text, i) => new Promise((done) => {
    const c = document.createElement("canvas");
    c.width = 900;
    c.height = i % 3 === 1 ? 1200 : 675;
    const x = c.getContext("2d"), g = x.createLinearGradient(0, 0, 0, c.height);
    [["#ffb88a", "#8a5a9c"], ["#9fd3ff", "#e9f3ff"], ["#ffd98f", "#e0705a"], ["#7be0c0", "#274b7a"]][i % 4].forEach((col, k) => g.addColorStop(k, col));
    x.fillStyle = g;
    x.fillRect(0, 0, c.width, c.height);
    x.fillStyle = "rgba(255,255,255,.85)";
    x.font = "60px serif";
    x.textAlign = "center";
    x.fillText("여기에 사진", c.width / 2, c.height / 2);
    c.toBlob((blob) => done({ date: `2026-0${i > 2 && i < 6 ? 4 : i + 1}-14`, text, blob }), "image/webp", 0.8);
  }))).then(wake);
}
