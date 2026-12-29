"""Draw the 24x24 desktop icons (saved 4x with hard pixels) into assets/desk/.

    python tools/make_icons.py      (needs Pillow)
"""
from pathlib import Path

from PIL import Image, ImageDraw

OUT = Path(__file__).resolve().parent.parent / "assets" / "desk"
O = "#241b36"
ICONS = {}


def icon(fn):
    ICONS[fn.__name__] = fn
    return fn


@icon
def home(d):
    d.rectangle((2, 2, 21, 16), "#e9e3f2", O)
    d.rectangle((4, 4, 19, 13), "#4b3f8f", O)
    d.rectangle((5, 9, 18, 12), "#f08a63")
    d.polygon([(5, 9), (9, 6), (12, 9), (15, 5), (18, 9)], "#8f77c0")
    d.point((7, 5), "#fff"); d.point((12, 6), "#fff")
    d.rectangle((15, 15, 17, 15), "#58c98b")
    d.rectangle((9, 17, 14, 18), "#bdb5d2", O)
    d.rectangle((4, 19, 19, 22), "#e9e3f2", O)
    for x in range(6, 18, 2):
        d.point((x, 20), "#8371ad")


@icon
def profile(d):
    d.rectangle((3, 3, 20, 22), "#fff6ec", O)
    d.rectangle((9, 1, 14, 4), "#d4583f", O)
    d.rectangle((6, 6, 17, 16), "#9fc9ee", O)
    d.rectangle((7, 14, 16, 15), "#241b36")
    d.rectangle((9, 8, 14, 13), "#ffd9b8")
    d.rectangle((8, 7, 15, 9), "#2f2433"); d.point((8, 10), "#2f2433"); d.point((15, 10), "#2f2433")
    d.point((10, 11), O); d.point((13, 11), O)
    d.line((6, 19, 17, 19), "#8371ad"); d.line((8, 20, 15, 20), "#cfc4e0")


@icon
def projects(d):
    d.polygon([(2, 5), (9, 5), (11, 7), (21, 7), (21, 20), (2, 20)], "#e0913a", O)
    d.rectangle((5, 4, 18, 12), "#fff6ec", O)
    d.line((7, 6, 16, 6), "#8371ad"); d.line((7, 8, 13, 8), "#cfc4e0")
    d.polygon([(1, 10), (22, 10), (21, 21), (2, 21)], "#ffc04d", O)
    d.line((3, 11, 20, 11), "#ffe39a")
    d.rectangle((9, 14, 14, 18), "#5a6fd0", O)
    for y in (15, 17):
        d.point((8, y), O); d.point((15, y), O)


@icon
def experience(d):
    d.rectangle((8, 3, 15, 7), None, O); d.rectangle((9, 4, 14, 7), "#8a5a3a")
    d.rectangle((10, 5, 13, 7), (0, 0, 0, 0))
    d.rectangle((1, 7, 22, 20), "#b5713f", O)
    d.line((2, 8, 21, 8), "#e3a56b"); d.line((2, 19, 21, 19), "#8a5230")
    d.line((2, 13, 21, 13), O)
    d.rectangle((9, 11, 14, 16), "#ffd166", O)
    d.rectangle((3, 9, 4, 11), "#e3a56b")


@icon
def resume(d):
    d.polygon([(4, 1), (15, 1), (20, 6), (20, 22), (4, 22)], "#ffffff", O)
    d.polygon([(15, 1), (15, 6), (20, 6)], "#cfc4e0", O)
    d.rectangle((6, 4, 10, 8), "#58c98b", O)
    for y, x1, c in ((10, 17, "#4b3f8f"), (12, 14, "#bdb5d2"), (14, 17, "#bdb5d2"), (16, 16, "#bdb5d2"), (18, 12, "#bdb5d2")):
        d.line((7, y, x1, y), c)
    d.rectangle((14, 17, 21, 21), "#d4583f", O)
    d.line((17, 18, 17, 19), "#fff"); d.line((18, 18, 18, 19), "#fff"); d.line((16, 19, 19, 19), "#fff")


@icon
def photos(d):
    d.rectangle((7, 3, 15, 7), "#6b5a96", O)
    d.rectangle((1, 6, 22, 20), "#4a3d69", O)
    d.line((2, 7, 21, 7), "#8371ad")
    d.rectangle((2, 11, 21, 14), "#d4583f")
    d.ellipse((6, 7, 17, 18), "#e9e3f2", O)
    d.ellipse((8, 9, 15, 16), "#2b3a78", O)
    d.rectangle((10, 11, 11, 12), "#cfe3ff")
    d.rectangle((18, 8, 20, 10), "#ffd166")
    d.rectangle((3, 4, 5, 6), "#ff6d5e", O)


@icon
def kitchen(d):
    for x in (8, 12, 16):
        d.line((x, 1, x, 2), "#cfc4e0"); d.line((x + 1, 3, x + 1, 4), "#cfc4e0")
    d.rectangle((3, 9, 20, 21), "#e0563f", O)
    d.line((4, 12, 4, 20), "#ff9a74"); d.line((5, 20, 19, 20), "#a83834"); d.line((19, 12, 19, 19), "#a83834")
    d.rectangle((2, 8, 21, 11), "#c4473a", O)
    d.line((3, 9, 20, 9), "#ff9a74")
    d.rectangle((10, 5, 13, 8), "#ffd166", O)
    d.rectangle((0, 13, 3, 16), "#a83834", O); d.rectangle((20, 13, 23, 16), "#a83834", O)


@icon
def contact(d):
    d.rectangle((1, 5, 22, 19), "#fff6ec", O)
    d.line((2, 18, 9, 12), "#cfc4e0"); d.line((21, 18, 14, 12), "#cfc4e0")
    d.line((2, 6, 11, 14), O); d.line((21, 6, 12, 14), O)
    d.rectangle((9, 11, 14, 16), "#ff6f7d", O)
    d.point((9, 11), O); d.point((11, 13), "#ffd0d0")


@icon
def arcade(d):
    d.polygon([(5, 1), (18, 1), (18, 5), (16, 6), (16, 13), (19, 16), (19, 22), (5, 22)], "#3b57c4", O)
    d.rectangle((7, 2, 16, 4), "#ffe08a")
    d.rectangle((6, 6, 14, 12), "#17122a", O)
    d.rectangle((8, 9, 9, 11), "#fff"); d.rectangle((11, 9, 12, 11), "#ff7a7a"); d.line((7, 7, 9, 7), "#7cf29a")
    d.polygon([(6, 14), (15, 14), (18, 17), (6, 17)], "#e9e3f2", O)
    d.point((8, 15), "#ff5a5a"); d.point((12, 15), "#58c98b"); d.point((14, 15), "#ffcf4d")
    d.polygon([(6, 21), (6, 19), (17, 18), (17, 21)], "#ff8a4c")


@icon
def recon(d):
    d.rectangle((2, 13, 21, 21), "#fbf6ec", O)
    for x in range(4, 20, 2):
        d.point((x, 15), "#8f86a0"); d.point((x, 19), "#8f86a0")
    d.line((3, 17, 20, 17), "#cfc4e0")
    d.pieslice((8, 3, 15, 12), 180, 360, "#ff5a4a", O); d.rectangle((8, 7, 15, 11), "#ff5a4a", O)
    d.rectangle((9, 7, 14, 10), "#ff5a4a"); d.rectangle((10, 5, 10, 8), "#ffd0c0")
    d.line((10, 12, 10, 14), "#8371ad"); d.line((13, 12, 13, 14), "#8371ad")
    for a, b in (((4, 4), (5, 5)), ((19, 4), (18, 5)), ((3, 9), (5, 9)), ((18, 9), (20, 9)), ((11, 0), (11, 1))):
        d.line((*a, *b), "#ffb35c")


@icon
def search(d):
    d.line((14, 14, 20, 20), O, 5); d.line((15, 15, 20, 20), "#e0913a", 2)
    d.ellipse((2, 2, 16, 16), "#9fc9ee", O); d.ellipse((3, 3, 15, 15), None, "#e9e3f2")
    d.ellipse((4, 4, 14, 14), "#9fc9ee", O); d.line((7, 7, 9, 6), "#ffffff")


@icon
def sky(d):
    d.ellipse((2, 2, 15, 15), "#ffd166", O)
    d.ellipse((9, 6, 21, 20), "#fff6ec", O); d.ellipse((13, 5, 23, 17), (0, 0, 0, 0))
    d.point((20, 5), "#ff8a4c"); d.point((21, 10), "#8371ad")


@icon
def clock(d):
    d.ellipse((2, 2, 21, 21), "#d4583f", O); d.ellipse((4, 4, 19, 19), "#fff6ec", O)
    d.line((12, 7, 12, 12), O); d.line((12, 12, 15, 14), O); d.point((12, 12), "#d4583f")
    for p in ((12, 5), (12, 18), (5, 12), (18, 12)):
        d.point(p, "#8371ad")


@icon
def radio(d):
    d.line((6, 7, 17, 1), O); d.point((18, 1), "#d4583f")
    d.rectangle((1, 7, 22, 20), "#d4583f", O); d.line((2, 8, 21, 8), "#f08a63")
    d.ellipse((3, 10, 10, 17), "#fff6ec", O); d.ellipse((5, 12, 8, 15), "#8371ad")
    d.rectangle((13, 10, 20, 13), "#ffd166", O); d.line((17, 11, 17, 12), "#d4583f")
    d.point((14, 16), "#fff6ec"); d.point((17, 16), "#fff6ec"); d.point((20, 16), "#fff6ec")
    d.rectangle((4, 21, 6, 21), O); d.rectangle((17, 21, 19, 21), O)


if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    for name, fn in ICONS.items():
        im = Image.new("RGBA", (24, 24))
        fn(ImageDraw.Draw(im))
        im.resize((96, 96), Image.NEAREST).save(OUT / f"i-{name}.png", optimize=True)
    print(len(ICONS), "icons")
