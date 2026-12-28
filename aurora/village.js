// A snowy village under the northern lights. Every bright star holds a photo.
const $ = (s) => document.querySelector(s);
const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
let seed = 7;
const rnd = (a = 1, b = 0) => { seed = (seed * 16807) % 2147483647; return b + (seed / 2147483647) * (a - b); };

// =====================================================================
//  Village (SVG)
// =====================================================================
const windowsAt = [];

function win(x, y, w = 24, h = 30) {
  const i = windowsAt.push({ x, y }) - 1;
  return `<g class="w" data-i="${i}">
    <ellipse class="halo" cx="${x + w / 2}" cy="${y + h / 2}" rx="${w * 2.5}" ry="${h * 2.1}" fill="url(#halo)"/>
    <rect class="pane" x="${x - 2.5}" y="${y - 2.5}" width="${w + 5}" height="${h + 5}" rx="2.5" fill="#2a1d2b"/>
    <rect class="glass" x="${x}" y="${y}" width="${w}" height="${h}" rx="1"/>
    <path d="M${x + w / 2} ${y}v${h}M${x} ${y + h * 0.45}h${w}" stroke="#3a2530" stroke-width="2.2"/>
    <path d="M${x - 5} ${y + h + 5}q0 -5 6 -5h${w - 2}q6 0 6 5z" fill="#dfe9ff"/>
    <rect x="${x + w / 2 - 22}" y="${y + h / 2 - 24}" width="44" height="48" fill="transparent"/>
  </g>`;
}

const smoke = (x, y) => [0, 3, 6].map((d) => `<circle class="smoke" cx="${x}" cy="${y}" r="15" fill="url(#puff)" style="--d:${d + rnd(2)}s;transform-origin:${x}px ${y}px"/>`).join("");
const chimney = (x, y, h = 40) => `${smoke(x + 8, y - 6)}<rect x="${x}" y="${y}" width="17" height="${h}" fill="#54394a"/><path d="M${x - 3} ${y + 3}q0 -9 11.500 -9t11.500 9z" fill="#eef4ff"/>`;

// roof edge with a thick, slightly lumpy layer of snow
function gable(x, base, w, h, wall, inner, o = {}) {
  const top = base - h, peak = top - w * (o.pitch || 0.52), m = x + w / 2, e = 15;
  return `${o.chimney ? chimney(x + w * 0.72, peak - w * 0.02, w * 0.42) : ""}
    <path d="M${x} ${base}V${top}L${m} ${peak}L${x + w} ${top}V${base}z" fill="${wall}"/>
    <path d="M${x} ${base}V${top}L${m} ${peak}V${base}z" fill="#0b1238" opacity=".17"/>
    <g stroke="#0b1238" opacity=".16">${Array.from({ length: Math.floor(h / 11) }, (_, i) => `<path d="M${x} ${top + 8 + i * 11}h${w}"/>`).join("")}</g>
    <path d="M${x - e} ${top + 13}L${m} ${peak + 8}L${x + w + e} ${top + 13}" fill="none" stroke="#33233c" stroke-width="9" stroke-linejoin="round"/>
    <path d="M${x - e - 3} ${top + 9}Q${x + w * 0.2} ${top - w * 0.2 - 9} ${m} ${peak - 9}Q${x + w * 0.8} ${top - w * 0.2 - 9} ${x + w + e + 3} ${top + 9}" fill="none" stroke="url(#snowtop)" stroke-width="19" stroke-linecap="round" stroke-linejoin="round"/>
    ${inner}`;
}

function longhouse(x, base, w, h, wall, inner, o = {}) {
  const top = base - h, rh = o.roof || h * 0.75, k = 24;
  const ice = Array.from({ length: Math.floor(w / 17) }, (_, i) => { const l = rnd(13, 4); const ix = x - 6 + i * 17 + rnd(6); return `M${ix} ${top + 5}l2.500 ${l}l2.500 -${l}z`; }).join("");
  return `${o.chimney ? chimney(x + w * o.chimney, top - rh - 20, 34) : ""}
    <rect x="${x}" y="${top}" width="${w}" height="${h}" fill="${wall}"/>
    <g stroke="#0b1238" opacity=".16">${Array.from({ length: Math.floor(h / 11) }, (_, i) => `<path d="M${x} ${top + 8 + i * 11}h${w}"/>`).join("")}</g>
    <rect x="${x}" y="${top}" width="${w}" height="13" fill="#0b1238" opacity=".3"/>
    <path d="${ice}" fill="#dfeaff" opacity=".85"/>
    <path d="M${x - 15} ${top + 6}Q${x - 17} ${top - 4} ${x - 6} ${top - 12}L${x + k} ${top - rh}Q${x + k + 5} ${top - rh - 9} ${x + k + 18} ${top - rh - 7}H${x + w - k - 18}Q${x + w - k - 5} ${top - rh - 9} ${x + w - k} ${top - rh}L${x + w + 6} ${top - 12}Q${x + w + 17} ${top - 4} ${x + w + 15} ${top + 6}Q${x + w / 2} ${top + 13} ${x - 15} ${top + 6}z" fill="url(#snowroof)"/>
    ${inner}`;
}

const door = (x, base, w = 27, h = 46, c = "#7a3b34") => `<rect x="${x - 3}" y="${base - h - 3}" width="${w + 6}" height="${h + 3}" fill="#2a1d2b"/><rect x="${x}" y="${base - h}" width="${w}" height="${h}" fill="${c}"/><circle cx="${x + w / 2}" cy="${base - h * 0.64}" r="6.500" fill="none" stroke="#3f7a5a" stroke-width="4"/><circle cx="${x + w / 2}" cy="${base - h * 0.64 + 6}" r="2.200" fill="#e0564a"/><circle cx="${x + w - 5}" cy="${base - h * 0.4}" r="1.800" fill="#ffd488"/>`;

function pine(x, base, s, dark) {
  const g = dark ? ["#142147", "#5f76ae"] : ["#16303f", "#a9bce4"];
  let out = `<rect x="${x - 4 * s}" y="${base - 14 * s}" width="${8 * s}" height="${14 * s}" fill="#2c2238"/>`;
  [[46, 0], [37, 32], [28, 62], [18, 88]].forEach(([r, up]) => {
    const y = base - (12 + up) * s, w = r * s, t = y - 46 * s;
    out += `<path d="M${x} ${t}L${x + w} ${y}Q${x + w * 0.5} ${y + 7 * s} ${x} ${y + 2 * s}Q${x - w * 0.5} ${y + 7 * s} ${x - w} ${y}z" fill="${g[0]}"/>
      <path d="M${x} ${t - 2 * s}L${x + w * 0.8} ${y - 8 * s}Q${x + w * 0.52} ${y - 14 * s} ${x + w * 0.36} ${y - 6 * s}Q${x + w * 0.1} ${y - 18 * s} ${x - w * 0.12} ${y - 7 * s}Q${x - w * 0.4} ${y - 16 * s} ${x - w * 0.76} ${y - 7 * s}z" fill="${g[1]}"/>`;
  });
  return out;
}

const lamp = (x, base) => `<g class="lamp-glow"><circle cx="${x}" cy="${base - 78}" r="60" fill="url(#halo)"/><ellipse cx="${x}" cy="${base + 3}" rx="66" ry="13" fill="url(#halo)"/></g>
  <path d="M${x} ${base}V${base - 66}" stroke="#241c33" stroke-width="5"/><path d="M${x - 8} ${base - 66}h16l3 -20h-22z" fill="#ffe2a0"/><path d="M${x - 14} ${base - 85}q14 -18 28 0z" fill="#eaf2ff"/>`;
const pool = (x, y, rx, ry) => `<ellipse class="pool" cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="url(#pool)"/>`;

function build() {
  const far = "#4b4568", mid = "#7d5560", red = "#8d4a48", teal = "#4c6377", sand = "#93705f";
  let s = `<defs>
    <linearGradient id="lit" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffeab8"/><stop offset=".6" stop-color="#ffc766"/><stop offset="1" stop-color="#ff9f45"/></linearGradient>
    <radialGradient id="halo"><stop offset="0" stop-color="#ffcf7d" stop-opacity=".95"/><stop offset=".4" stop-color="#ffab4d" stop-opacity=".36"/><stop offset="1" stop-color="#ff9a3c" stop-opacity="0"/></radialGradient>
    <radialGradient id="puff"><stop offset="0" stop-color="#d5dff5"/><stop offset="1" stop-color="#d5dff5" stop-opacity="0"/></radialGradient>
    <radialGradient id="pool"><stop offset="0" stop-color="#ffc877" stop-opacity=".75"/><stop offset="1" stop-color="#ffb35a" stop-opacity="0"/></radialGradient>
    <linearGradient id="snowtop" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#dfe8fa"/><stop offset="1" stop-color="#93a7d8"/></linearGradient>
    <linearGradient id="snowroof" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#dde7fa"/><stop offset=".75" stop-color="#a5b7e2"/><stop offset="1" stop-color="#7d92c9"/></linearGradient>
    <linearGradient id="g1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3f558f"/><stop offset="1" stop-color="#26376b"/></linearGradient>
    <linearGradient id="g2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#647cb8"/><stop offset="1" stop-color="#3d538f"/></linearGradient>
    <linearGradient id="g3" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#869cd0"/><stop offset="1" stop-color="#5068a6"/></linearGradient>
    <linearGradient id="g4" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a3b6e0"/><stop offset="1" stop-color="#586fab"/></linearGradient>
    <linearGradient id="green" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5dffc0" stop-opacity=".42"/><stop offset="1" stop-color="#5dffc0" stop-opacity="0"/></linearGradient>
  </defs>`;
  // mountains
  s += `<path d="M0 250L90 178L160 214L268 108L352 186L420 148L520 226L640 138L742 214L838 156L930 222L1048 98L1150 196L1230 152L1330 224L1440 128L1530 196L1600 162V620H0z" fill="#22315f"/>
    <path d="M268 108l84 78l-34 -8l-18 20l-24 -26l-26 34l-22 -20l-22 10zM640 138l56 42l-22 -2l-20 18l-18 -20l-26 14l-30 -8zM1048 98l72 69l-28 -5l-18 26l-28 -32l-26 32l-20 -20l-20 8zM1440 128l54 41l-26 -3l-16 18l-20 -20l-26 12l-22 -9zM90 178l38 20l-24 4l-16 12l-22 -14z" fill="#6f87c2" opacity=".75"/>`;
  // far ridge with a dark tree line
  s += `<path d="M0 300Q170 236 360 282T760 262T1160 278T1600 250V620H0z" fill="url(#g1)"/><path class="aurora-snow" d="M0 300Q170 236 360 282T760 262T1160 278T1600 250V350H0z" fill="url(#green)"/>`;
  for (let x = -10; x < 1610; x += rnd(24, 11)) s += pine(x, 296 + Math.sin(x / 170) * 15 + rnd(9), rnd(0.42, 0.26), true);

  // back row
  s += `<path d="M0 372Q240 306 520 344T1040 330T1600 352V620H0z" fill="url(#g2)"/><path class="aurora-snow" d="M0 372Q240 306 520 344T1040 330T1600 352V430H0z" fill="url(#green)"/>`;
  s += longhouse(120, 368, 118, 44, far, win(138, 334, 17, 21) + win(171, 334, 17, 21) + win(204, 334, 17, 21), { chimney: 0.6 });
  s += gable(330, 362, 66, 44, "#5a4a63", win(353, 326, 19, 23), { chimney: true });
  s += longhouse(500, 366, 104, 42, "#56506f", win(520, 334, 17, 21) + win(565, 334, 17, 21), { chimney: 0.25 });
  // clock tower
  s += `<path d="M752 374V244h54v130z" fill="#5c5470"/><path d="M752 374V244h20v130z" fill="#0b1238" opacity=".15"/><path d="M742 248L779 172L816 248z" fill="url(#snowroof)"/><path d="M779 172v-20" stroke="#e8c27a" stroke-width="3"/><circle cx="779" cy="150" r="4" fill="#ffd488"/>
    <circle cx="779" cy="274" r="17" fill="#fff0cf"/><circle cx="779" cy="274" r="17" fill="none" stroke="#33233c" stroke-width="3"/><path d="M779 274v-11M779 274l8 5" stroke="#33233c" stroke-width="2.500"/>` + win(770, 312, 18, 26);
  s += gable(894, 362, 72, 42, "#614b5c", win(921, 325, 19, 23), {});
  s += longhouse(1050, 362, 122, 44, far, win(1070, 328, 17, 21) + win(1104, 328, 17, 21) + win(1138, 328, 17, 21), { chimney: 0.7 });
  s += gable(1290, 366, 68, 46, "#5a4a63", win(1314, 328, 19, 23), { chimney: true });
  s += longhouse(1430, 370, 112, 42, "#56506f", win(1452, 338, 17, 21) + win(1500, 338, 17, 21), {});

  // middle row
  s += `<path d="M0 452Q210 392 470 428T900 408T1290 430T1600 404V620H0z" fill="url(#g3)"/><path class="aurora-snow" d="M0 452Q210 392 470 428T900 408T1290 430T1600 404V520H0z" fill="url(#green)" opacity=".7"/>`;
  s += pool(140, 462, 130, 20) + pool(390, 458, 120, 18) + pool(660, 450, 130, 18) + pool(1010, 446, 130, 18) + pool(1250, 456, 120, 18) + pool(1490, 452, 130, 20);
  s += pine(24, 452, 0.95) + pine(262, 446, 0.8) + pine(508, 446, 0.88) + pine(858, 432, 0.78) + pine(1130, 446, 0.92) + pine(1384, 448, 0.86);
  s += gable(76, 456, 116, 72, mid, win(94, 396) + win(148, 396) + win(122, 350, 22, 25) + door(120, 456, 25, 38), { chimney: true });
  s += longhouse(302, 452, 172, 62, teal, win(320, 404) + win(364, 404) + win(440, 404, 22) + door(402, 452, 25, 42, "#8a4a3a"), { chimney: 0.28, roof: 52 });
  s += gable(584, 446, 124, 78, red, win(602, 382) + win(666, 382) + win(634, 336, 24, 27) + door(633, 446, 27, 44, "#4c5f52"), { chimney: true });
  s += longhouse(920, 442, 176, 64, sand, win(938, 392) + win(1010, 392) + win(1056, 392) + door(973, 442, 25, 42, "#5a3f5c"), { chimney: 0.74, roof: 54 });
  s += gable(1194, 450, 114, 74, teal, win(1211, 388) + win(1266, 388) + win(1240, 344, 22, 25) + door(1238, 450, 25, 40, "#8d4a48"), { chimney: true });
  s += longhouse(1424, 448, 142, 62, mid, win(1441, 400) + win(1484, 400) + win(1527, 400), { chimney: 0.3, roof: 52 });

  // front: lamps, two people, and snow
  s += `<path d="M0 532Q240 462 540 506T1080 498T1600 516V620H0z" fill="url(#g4)"/><path class="aurora-snow" d="M0 532Q240 462 540 506T1080 498T1600 516V600H0z" fill="url(#green)" opacity=".45"/>`;
  s += lamp(232, 520) + lamp(560, 522) + lamp(1090, 516) + lamp(1392, 524);
  for (let i = 0; i < 26; i++) { // two sets of footprints, walking up to where they stand
    const t = i / 26, x = 800 + Math.sin(t * 2.6) * 150 * (1 - t) - 60 * (1 - t), y = 616 - t * 62;
    s += `<g fill="#42588f" opacity="${0.35 + t * 0.4}"><ellipse cx="${x - 13 + (i % 2) * 8}" cy="${y}" rx="${5 - t * 2}" ry="${3 - t}"/><ellipse cx="${x + 11 + (i % 2) * 8}" cy="${y + 2}" rx="${4.4 - t * 2}" ry="${2.8 - t}"/></g>`;
  }
  s += `<g transform="translate(800 556)"><ellipse cx="0" cy="1" rx="36" ry="5" fill="#2f437a" opacity=".6"/>
    <path d="M-20 0v-20h5v20zM-11 0v-20h5v20z" fill="#1a2140"/><path d="M-24 -18Q-25 -47 -13 -47T-2 -18z" fill="#2f4470"/><circle cx="-13" cy="-55" r="8.500" fill="#2a1f2c"/><path d="M-22 -48q9 6 18 0l-1 6q-8 5 -16 0z" fill="#d9574a"/><path d="M-18 -44l-3 16h6l1 -15z" fill="#c44a40"/>
    <path d="M6 0v-17h4.500v17zM14 0v-17h4.500v17z" fill="#1a2140"/><path d="M1 -14Q1 -41 12 -41T24 -14z" fill="#e9dccb"/><path d="M4 -47Q3 -30 6 -27h13q3 -4 1 -20z" fill="#3a2430"/><circle cx="12" cy="-48" r="8" fill="#3a2430"/><path d="M4 -51q8 -13 16 0z" fill="#f2b94f"/><circle cx="12" cy="-59" r="3.200" fill="#fff3d6"/>
    <path d="M-5 -32L0 -21L4 -30" stroke="#2f4470" stroke-width="4.500" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g>`;
  s += pine(52, 610, 1.5) + pine(1552, 612, 1.55) + pine(146, 622, 1.1) + pine(1462, 624, 1.15);
  $("#village").innerHTML = s;
}
build();
const glassEls = [...document.querySelectorAll(".w")];

// phones: start in the middle, where the two of them are standing
const pan = $("#pan");
const centre = () => { pan.scrollLeft = (pan.scrollWidth - pan.clientWidth) / 2; };
centre();
addEventListener("resize", centre);

// =====================================================================
//  Sky (WebGL): stars and curtains of light
// =====================================================================
const FRAG = `precision highp float;
uniform vec2 res; uniform float t, bloom;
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

void main(){
  vec2 uv = gl_FragCoord.xy / res;
  vec2 p = vec2((uv.x - .5) * res.x / res.y, uv.y);
  vec3 col = mix(vec3(.075, .13, .28), vec3(.012, .03, .095), smoothstep(.25, 1., uv.y));
  vec2 g = gl_FragCoord.xy / (res.y / 260.);
  vec2 id = floor(g); float r = hash2(id);
  if (r > .985) { float d = length(fract(g) - .5 - .25 * (vec2(hash2(id + 3.), hash2(id + 9.)) - .5));
    col += vec3(.85, .92, 1.) * smoothstep(.34, 0., d) * (.45 + .55 * sin(t * (1. + 3. * hash2(id + 5.)) + r * 900.)) * smoothstep(.985, 1., r) * 1.5; }
  vec3 a = curtain(p, 1., .50, .10, .045, .20) * .6
         + curtain(p, 4., .66, .13, .032, .24) * .7
         + river(p) * .95;
  // soft glow the curtains leave in the air
  float haze = exp(-pow((uv.y - .56) * 2.7, 2.)) * (.6 + .4 * n1(p.x * 1.3 + t * .05));
  a += vec3(.06, .30, .24) * haze * .55;
  col += a * bloom;
  col += (hash2(gl_FragCoord.xy + t) - .5) / 200.;
  gl_FragColor = vec4(col, 1.);
}`;

const sky = $("#sky");
const gl = sky.getContext("webgl", { antialias: false, alpha: false });
let draw = null;
let bloom = 0, bloomGoal = 0, last = 0, clock = 0, dirty = true;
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
  const uRes = U("res"), uT = U("t"), uB = U("bloom");
  draw = (time) => {
    gl.uniform2f(uRes, sky.width, sky.height);
    gl.uniform1f(uT, time + 40);
    gl.uniform1f(uB, bloom);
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
  snow.width = innerWidth;
  snow.height = innerHeight;
  const n = Math.round(Math.min(innerWidth * innerHeight / 9000, 150));
  flakes = Array.from({ length: n }, () => ({ x: Math.random(), y: Math.random(), r: 0.7 + Math.random() ** 3 * 2.6, s: Math.random() * 6.3 }));
  dirty = true;
}
addEventListener("resize", size);

function snowfall(time) {
  sc.clearRect(0, 0, snow.width, snow.height);
  sc.fillStyle = "#f3f7ff";
  for (const f of flakes) {
    const y = ((f.y + time * (0.012 + f.r * 0.009)) % 1.04) * snow.height - 10;
    const x = ((f.x + Math.sin(time * 0.35 + f.s) * 0.012 + time * 0.0022 * f.r) % 1) * snow.width;
    sc.globalAlpha = 0.35 + f.r * 0.16;
    sc.beginPath();
    sc.arc(x, y, f.r, 0, 6.3);
    sc.fill();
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
const view = $("#view"), strip = $("#strip"), grid = $("#grid"), edit = $("#edit"), ribbon = $("#stars");
const isFilm = (m) => m.blob.type.startsWith("video/");
const when = (date) => {
  const d = /^\d{4}-\d{2}-\d{2}$/.test(date) ? date.split("-").map(Number) : null;
  return d ? `${d[0]}년 ${d[1]}월 ${d[2]}일` : date;
};

// Neighbours with the same group number are one moment. Until someone has chosen,
// photos of the same day whose words start the same way (three words) go together.
const opening = (m) => (m.text || "").replace(/[^\p{L}\p{N}\s]/gu, "").trim().split(/\s+/).slice(0, 3).join(" ");
function together(a, b) {
  if (!a) return false;
  if (a.group != null || b.group != null) return a.group === b.group;
  return !!opening(a) && opening(a) === opening(b) && a.date === b.date;
}
function gather() {
  moments = [];
  memories.forEach((m, i) => {
    if (together(memories[i - 1], m)) moments[moments.length - 1].items.push(i);
    else moments.push({ items: [i] });
  });
  for (const o of moments) {
    const all = o.items.map((i) => memories[i]);
    o.date = all[0].date;
    o.same = all.every((m) => m.text === all[0].text);
    o.text = o.same ? all[0].text : all.every((m) => opening(m) === opening(all[0])) ? opening(all[0]) : "";
  }
}

// =====================================================================
//  One star for every moment, oldest first
// =====================================================================
let stars = [];

function lay() {
  const W = innerWidth, H = innerHeight, n = stars.length;
  stars.forEach((el, i) => {
    const along = (i + 0.5) / n, across = (0.31 + i * 0.618) % 1; // spread out, never in a row
    const x = W > H ? 0.06 + 0.88 * along : 0.12 + 0.76 * across;
    const y = W > H ? 0.21 + 0.33 * across : 0.2 + 0.37 * along;
    el.style.left = x * W + "px";
    el.style.top = y * H + "px";
    el.dataset.side = x < 0.2 ? "left" : x > 0.8 ? "right" : "";
  });
}
addEventListener("resize", lay);

function fillSky() {
  gather();
  stars = moments.map((o, k) => {
    const el = document.createElement("button"), n = o.items.length;
    el.type = "button";
    el.className = "star";
    el.style.setProperty("--k", k);
    // a burst of photos is a little cluster, one point of light for each
    for (let j = 0; j < Math.min(n, 9); j++) {
      const s = document.createElement("i"), far = j ? 9 + j * 2.6 : 0, turn = j * 2.4 + k;
      s.style.cssText = `--x:${(Math.cos(turn) * far).toFixed(1)}px;--y:${(Math.sin(turn) * far).toFixed(1)}px;--s:${n > 1 ? (j ? 18 : 27) : 34}px;--t:${(2.6 + ((k * 7 + j * 5) % 9) * 0.35).toFixed(2)}s;--d:${(-((k * 3 + j) % 7) * 0.8).toFixed(1)}s`;
      el.append(s);
    }
    const cap = document.createElement("span"), day = document.createElement("time");
    day.textContent = when(o.date) + (n > 1 ? ` (${n}장)` : "");
    cap.append(o.text || memories[o.items[0]].text || (isFilm(memories[o.items[0]]) ? "영상" : "사진"), day);
    el.append(cap);
    el.addEventListener("click", () => {
      hush();
      const r = el.getBoundingClientRect();
      visit(k, [r.left + r.width / 2, r.top + r.height / 2]);
    });
    return el;
  });
  ribbon.replaceChildren(...stars);
  lay();
}
const hush = () => $("#title").classList.add("away");

// go to a moment; from = where its star is, so the photo can grow out of it
function visit(k, from) {
  k = (k + moments.length) % moments.length;
  const o = moments[k], next = (d) => visit(k + d);
  if (o.items.length > 1) unfold(o, next, from);
  else {
    if (strip.open) strip.close();
    show(o.items[0], next, from);
  }
}

const settled = (el) => (el.tagName === "VIDEO"
  ? new Promise((ok) => { if (el.readyState) ok(); else { el.onloadedmetadata = el.onerror = ok; setTimeout(ok, 3000); } })
  : el.decode().catch(() => {}));
const ratioOf = (el) => (el.videoWidth || el.naturalWidth || 3) / (el.videoHeight || el.naturalHeight || 4);

// =====================================================================
//  A moment, unfolded like a comic strip
// =====================================================================
let open = null, beat = 0, turn = () => {};

// the row split that shows the photos largest
function rows(ratios, W, H, gap) {
  let best = null;
  for (let r = 1; r <= ratios.length; r++) {
    const per = Math.ceil(ratios.length / r), lines = [];
    for (let i = 0; i < ratios.length; i += per) lines.push(ratios.slice(i, i + per));
    const hs = lines.map((l) => (W - gap * (l.length - 1)) / l.reduce((a, b) => a + b, 0));
    const k = Math.min(1, (H - gap * (lines.length - 1)) / hs.reduce((a, b) => a + b, 0));
    const area = hs.reduce((a, h, i) => a + (h * k) ** 2 * lines[i].reduce((x, y) => x + y, 0), 0);
    if (!best || area > best.area) best = { area, lines, hs: hs.map((h) => h * k) };
  }
  const out = [];
  let y = (H - best.hs.reduce((a, b) => a + b, 0) - gap * (best.hs.length - 1)) / 2;
  best.lines.forEach((l, i) => {
    const h = best.hs[i];
    let x = (W - l.reduce((a, r) => a + r * h, 0) - gap * (l.length - 1)) / 2;
    l.forEach((r) => { out.push([x, y, r * h, h]); x += r * h + gap; });
    y += h + gap;
  });
  return out;
}

function arrange(from) {
  if (!open || !strip.open) return;
  const box = $("#s-row"), W = box.clientWidth, H = box.clientHeight, corner = box.getBoundingClientRect();
  const at = beat
    ? open.ratios.map((r) => { const h = Math.min(H, W / r); return [(W - r * h) / 2, (H - h) / 2, r * h, h]; })
    : rows(open.ratios, W, H, 12);
  [...box.children].forEach((p, k) => {
    const [x, y, w, h] = at[k];
    Object.assign(p.style, { left: x + "px", top: y + "px", width: w + "px", height: h + "px" });
    if (from && !still) {
      const dx = from[0] - corner.left - x - w / 2, dy = from[1] - corner.top - y - h / 2;
      p.animate([
        { transform: `translate(${dx}px, ${dy}px) rotate(${(k % 2 ? 1 : -1) * 14}deg) scale(.04)`, opacity: 0 },
        { opacity: 1, offset: 0.3 },
        { transform: "none", opacity: 1 },
      ], { duration: 760, delay: k * 120, easing: "cubic-bezier(.2,.8,.2,1)", fill: "backwards" });
    }
  });
}
addEventListener("resize", () => arrange());

async function unfold(o, next, from) {
  stopMoving();
  const panels = o.items.map((i, k) => {
    const b = document.createElement("button"), m = memories[i], el = document.createElement(isFilm(m) ? "video" : "img");
    b.type = "button";
    b.style.zIndex = o.items.length - k;
    if (isFilm(m)) { el.muted = el.loop = el.playsInline = el.autoplay = true; b.setAttribute("aria-label", m.text || "영상"); }
    else el.alt = `${m.text || "사진"} ${k + 1}`;
    el.src = m.url;
    b.append(el);
    if (!o.same && m.text) { const s = document.createElement("span"); s.textContent = m.text; b.append(s); }
    const n = o.items.length;
    const near = (j) => show(o.items[(j + n) % n], (d) => near(((j + n) % n) + d));
    b.addEventListener("click", () => { if (beat) stopMoving(); else near(k); });
    return b;
  });
  await Promise.all(panels.map((b) => settled(b.firstChild)));
  open = { ratios: panels.map((b) => ratioOf(b.firstChild)) };
  turn = next;
  $("#s-text").textContent = o.text;
  $("#s-date").textContent = when(o.date);
  $("#s-row").replaceChildren(...panels);
  if (view.open) view.close();
  if (!strip.open) strip.showModal();
  arrange(from || [innerWidth / 2, innerHeight / 2]);
}

function stopMoving() {
  if (!beat) return;
  clearTimeout(beat);
  beat = 0;
  strip.classList.remove("moving");
  $("#s-play").textContent = "움직여 보기";
  arrange();
}

function move() {
  const panels = [...$("#s-row").children];
  let k = 0;
  strip.classList.add("moving");
  $("#s-play").textContent = "펼쳐 보기";
  const step = () => {
    panels.forEach((p, i) => p.classList.toggle("now", i === k));
    const end = k === panels.length - 1;
    k = (k + 1) % panels.length;
    beat = setTimeout(step, end ? 1000 : 430);
  };
  step();
  arrange();
}
$("#s-play").addEventListener("click", () => (beat ? stopMoving() : move()));
strip.addEventListener("close", () => { if (!strip.open) { stopMoving(); $("#s-row").replaceChildren(); open = null; } });

// =====================================================================
//  One photo, up close
// =====================================================================
let at = 0, step = () => {};
const stopFilm = () => { const v = $("#v-vid"); if (v.src) { v.pause(); v.removeAttribute("src"); v.load(); } };

// next(±1) says what comes before and after; without it, the whole album does
async function show(i, next, from) {
  at = (i + memories.length) % memories.length;
  step = next || ((d) => show(at + d));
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
  $("#v-text").textContent = m.text;
  $("#v-date").textContent = when(m.date);
  if (from) await settled(film ? vid : img);
  if (!view.open) view.showModal();
  if (from && !still) {
    const f = $("#view figure"), r = f.getBoundingClientRect();
    f.animate([
      { transform: `translate(${from[0] - r.left - r.width / 2}px, ${from[1] - r.top - r.height / 2}px) scale(.03)`, opacity: 0 },
      { opacity: 1, offset: 0.3 },
      { transform: "none", opacity: 1 },
    ], { duration: 720, easing: "cubic-bezier(.2,.8,.2,1)" });
  }
}

// =====================================================================
//  Changing the words (only where the owner's key is)
// =====================================================================
let unsaved = false;

function listWords() {
  $("#e-list").replaceChildren(...memories.map((m, i) => {
    const li = document.createElement("li"), pic = document.createElement(isFilm(m) ? "video" : "img");
    if (isFilm(m)) { pic.muted = true; pic.preload = "metadata"; pic.src = m.url + "#t=0.1"; } else { pic.src = m.url; pic.alt = ""; }
    const field = (type, value, label) => {
      const f = document.createElement("input");
      f.type = type;
      f.value = value || "";
      f.setAttribute("aria-label", `${i + 1}번째 사진 ${label}`);
      f.addEventListener("input", () => { unsaved = true; });
      return f;
    };
    const text = field("text", m.text, "글"), date = field("date", m.date, "날짜");
    text.placeholder = "사진 아래에 보일 글";
    const box = document.createElement("div");
    box.append(text, date);
    if (i) {
      const tie = document.createElement("label"), c = document.createElement("input");
      c.type = "checkbox";
      c.checked = together(memories[i - 1], m);
      c.addEventListener("change", () => { unsaved = true; });
      tie.append(c, "위 사진이랑 한 묶음");
      box.append(tie);
    }
    li.append(pic, box);
    return li;
  }));
}

function openWords(i) {
  if (!unsaved) listWords();
  $("#e-say").textContent = "";
  if (view.open) view.close();
  if (strip.open) strip.close();
  edit.showModal();
  const row = $("#e-list").children[i || 0];
  row.scrollIntoView({ block: i ? "center" : "start" });
  row.querySelector("input").focus({ preventScroll: true });
}
$("#pen").addEventListener("click", () => openWords());
$("#v-pen").addEventListener("click", () => openWords(at));

$("#edit form").addEventListener("submit", async (e) => {
  e.preventDefault();
  let group = 0;
  const fresh = memories.map((m, i) => {
    const row = $("#e-list").children[i], tie = row.querySelector("[type=checkbox]");
    if (!tie || !tie.checked) group++;
    return { ...m, text: row.querySelector("[type=text]").value.trim(), date: row.querySelector("[type=date]").value, group };
  });
  const save = $("#e-save"), tell = (t) => { $("#e-say").textContent = t; };
  save.disabled = true;
  tell("저장하는 중…");
  try {
    await Words.save(fresh, albumId, word);
    memories = fresh;
    unsaved = false;
    fillSky();
    fillGrid();
    tell("저장했어. 다른 사람 화면에는 1~2분 뒤에 바뀌어.");
  } catch (err) {
    tell({ 401: "열쇠가 만료됐거나 틀렸어. 앨범 만들기 페이지에서 새 열쇠를 넣어줘.",
      403: "이 열쇠로는 저장할 수 없어. 열쇠를 만들 때 juno0304.github.io 저장소를 골랐는지, Contents가 Read and write인지 확인해줘.",
      404: "이 열쇠로는 저장할 수 없어. 열쇠를 만들 때 juno0304.github.io 저장소를 골랐는지, Contents가 Read and write인지 확인해줘.",
      409: "다른 곳에서 먼저 저장했어. 저장을 한 번 더 눌러줘." }[err.status] || "저장하지 못했어. 인터넷 연결을 확인하고 다시 눌러줘. 적은 글은 그대로 있어.");
  } finally { save.disabled = false; }
});
addEventListener("beforeunload", (e) => { if (unsaved) e.preventDefault(); });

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
  memories = items.map((m) => ({ ...m, url: URL.createObjectURL(m.blob) }));
  $("#gate").hidden = true;
  $("#title").hidden = false;
  $("#all").hidden = false;
  $("#pen").hidden = $("#v-pen").hidden = !(Words.key() && word);
  ribbon.hidden = false;
  document.body.className = "awake";
  bloomGoal = 1;
  dirty = true;
  fillSky();
  fillGrid();
  setTimeout(hush, 9000);

  // the houses light up too, starting around the two of them
  glassEls.map((_, i) => i).sort((a, b) => Math.abs(windowsAt[a].x - 800) - Math.abs(windowsAt[b].x - 800))
    .forEach((w, k) => setTimeout(() => glassEls[w].classList.add("on"), 300 + k * 90));
}

$("#all").addEventListener("click", () => grid.showModal());
document.querySelectorAll("dialog").forEach((d) => {
  d.querySelector(".close").addEventListener("click", () => d.close());
  d.addEventListener("click", (e) => { if (e.target === d || e.target.id === "grid-items" || e.target.id === "s-row") d.close(); });
});
view.addEventListener("close", () => { if (!view.open) stopFilm(); });

// arrows, arrow keys and swipes all do the same thing
for (const [d, go] of [[view, (n) => step(n)], [strip, (n) => turn(n)]]) {
  let touchX = null;
  d.querySelector(".prev").addEventListener("click", () => go(-1));
  d.querySelector(".next").addEventListener("click", () => go(1));
  d.addEventListener("keydown", (e) => {
    if (e.target.id === "v-vid") return; // the arrows move through the film there
    if (e.key === "ArrowLeft") go(-1);
    if (e.key === "ArrowRight") go(1);
  });
  d.addEventListener("touchstart", (e) => { touchX = e.target.id === "v-vid" ? null : e.touches[0].clientX; }, { passive: true });
  d.addEventListener("touchend", (e) => {
    if (touchX === null) return;
    const dx = e.changedTouches[0].clientX - touchX;
    if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1);
  });
}

$("#gate").addEventListener("submit", async (e) => {
  e.preventDefault();
  const button = $("#gate button"), msg = $("#msg");
  button.disabled = true;
  msg.textContent = "불씨를 살리는 중…";
  try {
    const r = await fetch("album.bin", { cache: "no-cache" });
    if (!r.ok) { msg.textContent = "아직 사진이 없어. 앨범을 먼저 만들어줘."; return; }
    let items;
    const album = await r.arrayBuffer(), pass = $("#pass").value;
    try { items = await Lock.open(album, pass); }
    catch (err) { msg.textContent = "그 말이 아니야. 다시 한번 떠올려봐."; $("#pass").select(); return; }
    $("#pass").value = "";
    [albumId, word] = [Lock.id(album), pass];
    wake(await Words.apply(items, albumId, pass));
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
