"""Draw the desktop wallpaper: a rooftop in Salt Lake City with the Wasatch behind it.

    python tools/make_wallpaper.py      (needs Pillow and numpy)

Everything is drawn at 640x360 and scaled 3x with hard pixels. Lights are kept on
their own layer so the same drawing gives a day, a dusk and a night version.
"""
import random
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

W, H = 640, 360
OUT = Path(__file__).resolve().parent.parent / "assets" / "desk"

BAYER = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) / 16.0 - 0.47


def rgb(h):
    h = h.lstrip("#")
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


# ---------- sky: dithered bands ----------
SKIES = {
    "day": ["#4f9bd9", "#69afe3", "#86c1ea", "#a4d2ef", "#c0e0f3", "#d9edf5", "#ebf5f4"],
    "dusk": ["#2b2a5e", "#443a7c", "#6a4a92", "#96599c", "#c56d9c", "#e88b93", "#f7b08c", "#fdd29a"],
    "night": ["#0b1030", "#0f163c", "#141d49", "#1a2656", "#223163", "#2b3d70", "#364a7c"],
}
# light falling on everything that is not itself a lamp
AMBIENT = {"day": (1.12, 1.10, 1.06), "dusk": (1.0, 0.94, 1.0), "night": (0.42, 0.46, 0.72)}


def sky(mode):
    cols = np.array([rgb(c) for c in SKIES[mode]], float)
    n = len(cols)
    arr = np.zeros((H, W, 3), np.uint8)
    horizon = 205
    for y in range(H):
        t = min(y / horizon, 1) * (n - 1)
        for x in range(W):
            i = int(np.clip(np.floor(t + BAYER[y % 4, x % 4] + 0.5), 0, n - 1))
            arr[y, x] = cols[i]
    im = Image.fromarray(arr).convert("RGBA")
    d = ImageDraw.Draw(im)
    rnd = random.Random(5)
    if mode != "day":
        for _ in range(190 if mode == "night" else 46):
            x, y = rnd.randrange(W), rnd.randrange(150 if mode == "night" else 70)
            c = rnd.choice(["#ffffff", "#cdd6ff", "#ffe9c9"]) if mode == "night" else "#d9c8f0"
            d.point((x, y), c)
            if mode == "night" and rnd.random() < 0.07:
                d.line((x - 1, y, x + 1, y), c)
                d.line((x, y - 1, x, y + 1), c)
        mx, my = 455, 52
        d.ellipse((mx - 13, my - 13, mx + 13, my + 13), "#fff3d6")
        for ex, ey, r in [(-5, -4, 3), (4, 3, 4), (5, -7, 2), (-4, 7, 2)]:
            d.ellipse((mx + ex - r, my + ey - r, mx + ex + r, my + ey + r), "#eedcb8")
    return im


def clouds(mode):
    im = Image.new("RGBA", (W, H))
    d = ImageDraw.Draw(im)
    pal = {"day": ["#ffffff", "#e6f1f8", "#cfe3f0"], "dusk": ["#ffc7a8", "#f09a9c", "#b96a9c"],
           "night": ["#33457c", "#2a3a6c", "#22305e"]}[mode]
    rnd = random.Random(11)
    for cx, cy, w in [(90, 62, 84), (250, 38, 64), (345, 88, 104), (560, 96, 84), (180, 112, 70), (606, 40, 56), (30, 128, 60)]:
        puffs = [(cx + rnd.uniform(-.34, .34) * w, rnd.uniform(5, 9)) for _ in range(6)] + [(cx, 11), (cx - w * .2, 9)]
        for col, drop, shrink in ((pal[2], 0, 0), (pal[1], -2, 1), (pal[0], -4, 2.5)):
            for px_, r in puffs:
                r = max(r - shrink, 1)
                d.ellipse((px_ - r * 1.5, cy - r + drop, px_ + r * 1.5, cy + r + drop), col)
            d.rounded_rectangle((cx - w / 2 + shrink * 4, cy - 3 + drop, cx + w / 2 - shrink * 4, cy + 1 + drop), 2, col)
        d.rectangle((cx - w, cy + 2, cx + w, cy + 16), (0, 0, 0, 0))
    return im


# ---------- mountains ----------
def ridge(seed, base, amp, rough, n=W):
    rnd = random.Random(seed)
    pts = {0: base + rnd.uniform(-amp, amp) * .4, n: base + rnd.uniform(-amp, amp) * .4}

    def split(a, b, s):
        if b - a < 2:
            return
        m = (a + b) // 2
        pts[m] = (pts[a] + pts[b]) / 2 + rnd.uniform(-s, s)
        split(a, m, s * rough)
        split(m, b, s * rough)
    split(0, n, amp)
    return [pts[x] for x in range(n)]


def mountains(im):
    px = im.load()
    rnd = random.Random(3)
    # the big snowy range
    top = ridge(29, 128, 46, 0.56)
    lo, hi = min(top), max(top)
    top = [78 + (t - lo) / (hi - lo) * 74 for t in top]
    lit, lit2, shade, shade2 = map(rgb, ("#ffd9cf", "#f2b3b8", "#8f77ae", "#75639c"))
    rock, rock2 = rgb("#7a5d92"), rgb("#5f4b80")
    for x in range(W):
        slope = top[min(x + 4, W - 1)] - top[max(x - 4, 0)]
        snow = 30 + 13 * np.sin(x * .21) + 9 * np.sin(x * .57 + 1) + rnd.randrange(5)
        for y in range(int(top[x]), 232):
            dep = y - top[x]
            # gullies running down the face flip light and shade
            face = slope + 5.5 * np.sin(x * .16 + dep * .10) + 3 * np.sin(x * .37 - dep * .17)
            sunny = face < BAYER[y % 4, x % 4] * 7
            if dep < snow * (1.15 - (top[x] - 78) / 130):
                c = (lit if dep < 9 or (x + y) % 3 else lit2) if sunny else (shade if (x * 3 + y) % 4 else shade2)
            else:
                c = rock if sunny else rock2
            px[x, y] = c + (255,)
    # foothills
    for seed, base, amp, c1, c2 in [(8, 192, 20, "#5d4a7c", "#54426f"), (15, 208, 14, "#4a3d69", "#42365f")]:
        r = ridge(seed, base, amp, 0.45)
        a, b = rgb(c1), rgb(c2)
        for x in range(W):
            for y in range(int(r[x]), 292):
                v = np.sin(x * .13 + y * .3) + BAYER[y % 4, x % 4] * 2
                px[x, y] = (a if v > 0 else b) + (255,)
            if rnd.random() < .5:  # scrub oak along the ridge
                for k in range(rnd.randrange(1, 4)):
                    px[x, int(r[x]) - k] = b + (255,)


def hillside_u(d):
    x, y = 311, 184
    c = "#f6e9ea"
    d.polygon([(x, y), (x + 5, y), (x + 5, y + 11), (x + 8, y + 14), (x + 12, y + 14), (x + 15, y + 11), (x + 15, y),
               (x + 20, y), (x + 20, y + 13), (x + 15, y + 19), (x + 5, y + 19), (x, y + 13)], c)


# ---------- city ----------
def city(d, L):
    rnd = random.Random(21)
    x = -4
    while x < W:
        w = rnd.randrange(12, 27)
        h = rnd.randrange(16, 40) + (26 if 250 < x < 440 else 0) * rnd.random()
        col = rnd.choice(["#3a3159", "#443a66", "#352c52", "#4d4070"])
        y = int(262 - h)
        d.rectangle((x, y, x + w, 290), col)
        d.line((x, y, x + w, y), "#6a5a8e")
        d.line((x + w, y, x + w, 290), "#2b2445")
        if rnd.random() < .3:
            d.line((x + w // 2, y - 7, x + w // 2, y), "#352c52")
            L.point((x + w // 2, y - 7), "#ff6d5e")
        for wy in range(y + 4, 286, 5):
            for wx in range(int(x) + 3, int(x + w) - 2, 4):
                if rnd.random() < .42:
                    L.rectangle((wx, wy, wx + 1, wy + 1), rnd.choice(["#ffd98a", "#ffc46b", "#ffe9b8", "#ffb35c"]))
                else:
                    d.rectangle((wx, wy, wx + 1, wy + 1), "#2f2749")
        x += w + rnd.randrange(1, 5)
    # capitol dome on its hill
    cx = 118
    L.rectangle((cx - 28, 212, cx + 28, 264), (0, 0, 0, 0))
    d.rectangle((cx - 28, 236, cx + 28, 264), "#b9a4c4")
    for k in range(-26, 28, 5):
        d.line((cx + k, 240, cx + k, 262), "#8d7aa2")
    d.rectangle((cx - 28, 235, cx + 28, 237), "#dccbdc")
    d.rectangle((cx - 9, 226, cx + 9, 235), "#c9b6d0")
    d.pieslice((cx - 10, 212, cx + 10, 236), 180, 360, "#dccbdc")
    d.pieslice((cx - 1, 212, cx + 10, 236), 270, 360, "#a893b8")
    d.rectangle((cx - 2, 207, cx + 2, 213), "#dccbdc")
    d.line((cx, 201, cx, 207), "#dccbdc")
    for k in range(-24, 26, 10):
        L.rectangle((cx + k, 250, cx + k + 1, 254), "#ffd98a")


# ---------- rooftop ----------
def box(d, x0, y0, x1, y1, fill, light, dark, line="#241b36"):
    d.rectangle((x0, y0, x1, y1), fill, line)
    d.line((x0 + 1, y0 + 1, x1 - 1, y0 + 1), light)
    d.line((x0 + 1, y0 + 1, x0 + 1, y1 - 1), light)
    d.line((x1 - 1, y0 + 2, x1 - 1, y1 - 1), dark)
    d.line((x0 + 2, y1 - 1, x1 - 1, y1 - 1), dark)


def glow(L, cx, cy, r, col, strength=70):
    """soft lamp glow, dithered so it stays pixel art"""
    c = rgb(col)
    img = L._image
    px = img.load()
    for y in range(max(0, cy - r), min(H, cy + r)):
        for x in range(max(0, cx - r), min(W, cx + r)):
            f = 1 - ((x - cx) ** 2 + (y - cy) ** 2) ** .5 / r
            if f > 0 and px[x, y][3] < 255:
                a = int(max(0, (f + BAYER[y % 4, x % 4] * .22)) * strength)
                if a > px[x, y][3]:
                    px[x, y] = c + (a,)


def roof(d):
    rnd = random.Random(2)
    # parapet
    d.rectangle((0, 276, W, 296), "#8a4f5e")
    for row, y in enumerate(range(279, 296, 6)):
        for x in range(-8 + (row % 2) * 8, W, 16):
            d.rectangle((x, y, x + 14, y + 4), rnd.choice(["#a5606a", "#9b5866", "#ae6a70", "#95536a"]))
    d.rectangle((0, 272, W, 277), "#d9a79a")
    d.line((0, 272, W, 272), "#f3cdb8")
    d.line((0, 277, W, 277), "#5c3350")
    # floor boards
    d.rectangle((0, 297, W, H), "#7b5468")
    for i, y in enumerate(range(297, H, 9)):
        d.rectangle((0, y, W, y + 7), ["#86596b", "#7e5267"][i % 2])
        d.line((0, y + 8, W, y + 8), "#5c3a55")
        for x in range((i * 53) % 90, W, 90):
            d.line((x, y, x, y + 7), "#5c3a55")
        for _ in range(26):
            x = rnd.randrange(W)
            d.line((x, y + rnd.randrange(1, 7), x + rnd.randrange(3, 12), y + 3), "#744b61")


def shadow(d, x0, x1, y):
    d.rectangle((x0, y, x1, y + 2), "#553450")
    d.rectangle((x0 + 3, y + 3, x1 + 4, y + 4), "#643f5a")


def arcade(d, L, x=470, y=232):
    shadow(d, x - 2, x + 50, y + 92)
    d.polygon([(x, y), (x + 40, y), (x + 40, y + 12), (x + 36, y + 16), (x + 36, y + 42), (x + 44, y + 50), (x + 44, y + 92),
               (x, y + 92)], "#3b57c4", "#241b36")
    d.polygon([(x + 41, y + 2), (x + 47, y + 5), (x + 47, y + 15), (x + 42, y + 18), (x + 42, y + 41), (x + 50, y + 51),
               (x + 50, y + 92), (x + 45, y + 92), (x + 45, y + 50), (x + 37, y + 42), (x + 37, y + 16), (x + 41, y + 12)],
              "#263a8c", "#241b36")
    d.rectangle((x + 3, y + 56, x + 41, y + 89), "#334db0")
    d.polygon([(x + 5, y + 88), (x + 5, y + 74), (x + 40, y + 60), (x + 40, y + 68)], "#ff8a4c")
    d.polygon([(x + 5, y + 72), (x + 5, y + 67), (x + 34, y + 57), (x + 40, y + 57)], "#ffd166")
    d.rectangle((x + 15, y + 73, x + 28, y + 86), "#241b36")
    d.rectangle((x + 17, y + 75, x + 20, y + 78), "#ff5a5a")
    d.rectangle((x + 23, y + 75, x + 26, y + 78), "#ff5a5a")
    L.rectangle((x + 2, y + 2, x + 38, y + 11), "#ffe08a")
    # ARCADE in 3x5 letters
    letters = {"A": "010101111101101", "R": "110101110101101", "C": "011100100100011", "D": "110101101101110",
               "E": "111100110100111"}
    cx = x + 9
    for ch in "ARCADE":
        for i, b in enumerate(letters[ch]):
            if b == "1":
                L.point((cx + i % 3, y + 4 + i // 3), "#b2283c")
        cx += 4
    d.rectangle((x + 3, y + 16, x + 34, y + 41), "#17122a")
    L.rectangle((x + 5, y + 18, x + 32, y + 39), "#23306f")
    L.rectangle((x + 5, y + 34, x + 32, y + 39), "#c95b3f")
    L.polygon([(x + 5, y + 33), (x + 12, y + 25), (x + 18, y + 31), (x + 24, y + 23), (x + 32, y + 33)], "#5a6fd0")
    L.rectangle((x + 6, y + 20, x + 16, y + 21), "#7cf29a")
    L.rectangle((x + 21, y + 20, x + 31, y + 21), "#ffcf4d")
    for fx, c in ((x + 11, "#ffffff"), (x + 24, "#ff7a7a")):
        L.rectangle((fx, y + 27, fx + 2, y + 29), "#ffd9b8")
        L.rectangle((fx - 1, y + 30, fx + 3, y + 33), c)
        L.rectangle((fx - 1, y + 34, fx, y + 36), c)
        L.rectangle((fx + 2, y + 34, fx + 3, y + 36), c)
    d.polygon([(x + 1, y + 43), (x + 36, y + 43), (x + 44, y + 51), (x + 1, y + 51)], "#e9e3f2", "#241b36")
    d.line((x + 9, y + 41, x + 9, y + 47), "#241b36")
    d.ellipse((x + 7, y + 38, x + 11, y + 42), "#ff5a5a", "#241b36")
    for k, c in enumerate(("#ffcf4d", "#58c98b", "#5ab7f0")):
        d.rectangle((x + 20 + k * 6, y + 46, x + 22 + k * 6, y + 47), c)
    glow(L, x + 20, y + 26, 40, "#ffd98a", 70)


def bench(d, L, x=330, y=292):
    shadow(d, x - 2, x + 108, y + 41)
    for lx in (x + 4, x + 96):
        d.rectangle((lx, y + 6, lx + 5, y + 41), "#6a4030", "#241b36")
    d.rectangle((x + 10, y + 28, x + 95, y + 32), "#80503a", "#241b36")
    box(d, x + 18, y + 14, x + 44, y + 27, "#d4583f", "#f08a63", "#9c3a30")
    d.rectangle((x + 27, y + 11, x + 35, y + 14), "#241b36")
    d.rectangle((x + 28, y + 19, x + 34, y + 21), "#ffd166")
    box(d, x, y, x + 105, y + 7, "#c98a54", "#eab57a", "#93603c")
    # oscilloscope
    box(d, x + 6, y - 28, x + 48, y, "#d8d3e6", "#ffffff", "#a49dbb")
    d.rectangle((x + 9, y - 25, x + 32, y - 6), "#10231d", "#241b36")
    prev = None
    for k in range(21):
        yy = int(y - 15 - 6 * np.sin(k * .62))
        if prev is not None:
            L.line((x + 10 + k, prev, x + 11 + k, yy), "#6dffa0")
        prev = yy
    for kx, ky, c in [(37, -22, "#ff8a4c"), (43, -22, "#5a6fd0"), (37, -15, "#5b4f7a"), (43, -15, "#5b4f7a"), (37, -8, "#58c98b"),
                      (43, -8, "#ffcf4d")]:
        d.rectangle((x + kx, y + ky, x + kx + 2, y + ky + 2), c)
    # breadboard with chips and a lit LED
    box(d, x + 55, y - 6, x + 86, y, "#fbf6ec", "#ffffff", "#c9c0b4")
    for k in range(58, 85, 3):
        d.point((x + k, y - 4), "#8f86a0")
        d.point((x + k, y - 2), "#8f86a0")
    d.rectangle((x + 60, y - 5, x + 67, y - 3), "#241b36")
    d.line((x + 48, y - 4, x + 53, y - 11), "#e0453f")
    d.line((x + 53, y - 11, x + 58, y - 6), "#e0453f")
    d.line((x + 70, y - 6, x + 74, y - 10), "#3a9b62")
    d.line((x + 74, y - 10, x + 77, y - 6), "#3a9b62")
    d.line((x + 81, y - 8, x + 81, y - 6), "#a49dbb")
    L.rectangle((x + 80, y - 12, x + 82, y - 9), "#ff5a4a")
    L.point((x + 80, y - 12), "#ffd0c0")
    glow(L, x + 81, y - 11, 14, "#ff6a4a", 130)
    # soldering iron stand and lamp
    d.line((x + 92, y - 1, x + 97, y - 13), "#5a6fd0", 2)
    d.rectangle((x + 90, y - 3, x + 96, y - 1), "#5b4f7a")
    glow(L, x + 21, y - 15, 24, "#6dffa0", 45)


def stove(d, L, x=206, y=298):
    shadow(d, x - 2, x + 76, y + 36)
    # cart
    box(d, x, y, x + 72, y + 30, "#2f8f83", "#5cc2b0", "#1f665f")
    d.rectangle((x + 7, y + 8, x + 33, y + 25), "#1c4c49", "#241b36")
    L.rectangle((x + 10, y + 11, x + 30, y + 22), "#ff9d4a")
    L.rectangle((x + 12, y + 17, x + 28, y + 22), "#ffc76a")
    d.line((x + 9, y + 6, x + 31, y + 6), "#d8d3e6")
    for k in range(3):
        d.ellipse((x + 41 + k * 9, y + 6, x + 46 + k * 9, y + 11), "#fbf1ec", "#241b36")
    box(d, x + 40, y + 15, x + 67, y + 25, "#277a70", "#4fb3a3", "#1f665f")
    d.line((x + 48, y + 19, x + 59, y + 19), "#d8d3e6")
    for k in (6, 63):
        d.ellipse((x + k, y + 30, x + k + 6, y + 36), "#4a3d69", "#241b36")
    d.rectangle((x - 2, y - 3, x + 74, y), "#e9e3f2", "#241b36")
    # flames + stock pot
    for k in range(12, 31, 4):
        L.line((x + k, y - 6, x + k, y - 4), "#69b7ff")
    box(d, x + 8, y - 26, x + 35, y - 6, "#e0563f", "#ff9a74", "#a83834")
    d.rectangle((x + 6, y - 28, x + 37, y - 25), "#c4473a", "#241b36")
    d.rectangle((x + 19, y - 32, x + 24, y - 29), "#ffd166", "#241b36")
    d.rectangle((x + 4, y - 21, x + 7, y - 18), "#a83834", "#241b36")
    d.rectangle((x + 36, y - 21, x + 39, y - 18), "#a83834", "#241b36")
    # frying pan with an egg
    d.rectangle((x + 43, y - 9, x + 64, y - 4), "#3a3159", "#241b36")
    d.line((x + 65, y - 8, x + 78, y - 12), "#8a5a3a", 2)
    d.rectangle((x + 48, y - 11, x + 58, y - 10), "#ffffff")
    d.rectangle((x + 52, y - 12, x + 54, y - 11), "#ffb52e")
    glow(L, x + 20, y + 17, 26, "#ffb05a", 80)


def tripod(d, x=150, y=332):
    shadow(d, x - 14, x + 16, y)
    for dx in (-13, 0, 13):
        d.line((x, y - 44, x + dx, y), "#241b36", 2)
        d.line((x, y - 44, x + dx, y - 1), "#6a5a8e")
    d.rectangle((x - 3, y - 48, x + 3, y - 43), "#5b4f7a", "#241b36")
    box(d, x - 14, y - 66, x + 13, y - 48, "#4a3d69", "#8371ad", "#2f2749")
    d.rectangle((x - 5, y - 70, x + 5, y - 66), "#4a3d69", "#241b36")
    d.rectangle((x - 14, y - 60, x + 13, y - 56), "#d4583f")
    d.ellipse((x - 8, y - 65, x + 7, y - 50), "#d8d3e6", "#241b36")
    d.ellipse((x - 5, y - 62, x + 4, y - 53), "#2b3a78", "#241b36")
    d.rectangle((x - 3, y - 60, x - 2, y - 59), "#cfe3ff")
    d.rectangle((x + 9, y - 64, x + 11, y - 62), "#ffd166")


def goat(d, x, y, flip=False, body="#f7efe6", dark="#cdbccb"):
    """a small mountain goat, 26px long"""
    im = Image.new("RGBA", (34, 34))
    g = ImageDraw.Draw(im)
    o = "#241b36"
    g.rectangle((8, 13, 26, 23), body, o)
    g.rectangle((9, 20, 25, 22), dark)
    for lx in (9, 13, 21, 24):
        g.rectangle((lx, 23, lx + 2, 31), body, o)
        g.line((lx, 31, lx + 2, 31), o)
    g.rectangle((23, 6, 31, 15), body, o)
    g.rectangle((30, 10, 33, 15), "#f0cfc6", o)
    g.point((28, 9), o)
    g.point((32, 12), o)
    g.line((25, 6, 23, 1), "#6a5a8e", 2)
    g.line((28, 6, 26, 1), "#6a5a8e", 2)
    g.rectangle((20, 8, 23, 9), dark, o)
    g.line((29, 16, 29, 19), dark, 2)
    g.rectangle((5, 11, 8, 14), body, o)
    if flip:
        im = im.transpose(Image.FLIP_LEFT_RIGHT)
    d._image.alpha_composite(im, (x, y))


def mailbox(d, x=556, y=333):
    shadow(d, x - 5, x + 12, y)
    d.rectangle((x, y - 34, x + 4, y), "#8a5a3a", "#241b36")
    d.pieslice((x - 13, y - 54, x + 3, y - 38), 180, 360, "#d8d3e6", "#241b36")
    d.rectangle((x - 13, y - 46, x + 20, y - 33), "#d8d3e6", "#241b36")
    d.rectangle((x - 5, y - 54, x + 16, y - 47), "#d8d3e6")
    d.line((x - 5, y - 54, x + 16, y - 54), "#241b36")
    d.pieslice((x + 7, y - 54, x + 20, y - 38), 270, 360, "#d8d3e6", "#241b36")
    d.rectangle((x - 12, y - 46, x + 3, y - 34), "#bdb5d2")
    d.line((x + 3, y - 46, x + 3, y - 33), "#241b36")
    d.rectangle((x + 10, y - 62, x + 12, y - 45), "#d4583f", "#241b36")
    d.rectangle((x + 12, y - 62, x + 18, y - 57), "#ff6d5e", "#241b36")
    d.rectangle((x - 9, y - 42, x, y - 37), "#fff6ec", "#241b36")


def plant(d, x, y, kind=0):
    box(d, x, y - 14, x + 16, y, "#d4704a", "#f09a6c", "#9c4a3a")
    d.rectangle((x - 1, y - 17, x + 17, y - 13), "#e08256", "#241b36")
    rnd = random.Random(x)
    if kind == 0:
        for _ in range(26):
            a, r = rnd.uniform(3.5, 5.9), rnd.uniform(6, 20)
            px_, py_ = x + 8 + np.cos(a) * r, y - 17 + np.sin(a) * r
            d.line((x + 8, y - 17, px_, py_), rnd.choice(["#2f7a5c", "#3f9a6c", "#256650"]))
            d.rectangle((px_ - 1, py_ - 1, px_ + 1, py_ + 1), rnd.choice(["#58c98b", "#3f9a6c"]))
    else:
        d.rounded_rectangle((x + 4, y - 38, x + 12, y - 17), 3, "#3f9a6c", "#241b36")
        d.rounded_rectangle((x - 2, y - 31, x + 4, y - 24), 2, "#3f9a6c", "#241b36")
        d.rounded_rectangle((x + 12, y - 35, x + 18, y - 27), 2, "#3f9a6c", "#241b36")
        for k in range(y - 35, y - 18, 4):
            d.point((x + 7, k), "#c9f2d8")
            d.point((x + 10, k + 2), "#c9f2d8")
        d.rectangle((x + 6, y - 41, x + 10, y - 38), "#ff7da6", "#241b36")


BULBS = []


def string_lights(d, L):
    posts = [(-6, 196), (196, 186), (442, 186), (646, 196)]
    for px_, py_ in posts[1:3]:
        d.rectangle((px_ - 1, py_, px_ + 2, 298), "#4a3040", "#241b36")
    cols = ["#ffe08a", "#ffb35c", "#ff9a8a", "#ffe9b8"]
    n = 0
    for (x0, y0), (x1, y1) in zip(posts, posts[1:]):
        prev = None
        for x in range(x0, x1 + 1):
            t = (x - x0) / (x1 - x0)
            y = y0 + (y1 - y0) * t + 27 * 4 * t * (1 - t)
            if prev is not None:
                d.line((x - 1, prev, x, y), "#241b36")
            prev = y
            if (x - x0) % 19 == 10:
                BULBS.append((x, int(y) + 3))
                L.rectangle((x - 1, y + 2, x + 1, y + 5), cols[n % 4])
                L.point((x, y + 3), "#fffaf0")
                d.point((x, int(y) + 1), "#241b36")
                glow(L, x, int(y) + 4, 13, cols[n % 4], 95)
                n += 1


def draw(cls_mode):
    base = sky(cls_mode)
    base.alpha_composite(clouds(cls_mode))
    scene = Image.new("RGBA", (W, H))
    lights = Image.new("RGBA", (W, H))
    d, L = ImageDraw.Draw(scene), ImageDraw.Draw(lights)
    mountains(scene)
    hillside_u(d)
    city(d, L)
    back, back_lights = scene, lights
    scene, lights = Image.new("RGBA", (W, H)), Image.new("RGBA", (W, H))
    d, L = ImageDraw.Draw(scene), ImageDraw.Draw(lights)
    roof(d)
    string_lights(d, L)
    plant(d, 20, 318)
    plant(d, 612, 322, 1)
    plant(d, 292, 316, 1)
    tripod(d)
    stove(d, L)
    bench(d, L)
    arcade(d, L)
    mailbox(d)
    goat(d, 70, 305)
    goat(d, 586, 240, flip=True)

    # city lights only show where nothing on the roof stands in front of them
    bl = np.asarray(back_lights).copy()
    bl[np.asarray(scene)[..., 3] > 0] = 0
    lights = Image.alpha_composite(Image.fromarray(bl), lights)
    scene = Image.alpha_composite(back, scene)

    arr = np.asarray(scene).astype(float)
    arr[..., :3] = np.clip(arr[..., :3] * np.array(AMBIENT[cls_mode]), 0, 255)
    base.alpha_composite(Image.fromarray(arr.astype(np.uint8)))
    if cls_mode == "day":  # lamps are off outdoors, glows barely show
        la = np.asarray(lights).copy()
        la[..., 3] = np.where(la[..., 3] < 255, la[..., 3] // 5, 255)
        lights = Image.fromarray(la)
    base.alpha_composite(lights)
    return base.convert("RGB")


if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    for mode in sys.argv[1:] or ("day", "dusk", "night"):
        im = draw(mode).quantize(256, dither=Image.Dither.NONE)
        im.resize((W * 3, H * 3), Image.NEAREST).save(OUT / f"roof-{mode}.png", optimize=True)
        print(mode, (OUT / f"roof-{mode}.png").stat().st_size // 1024, "KB")
