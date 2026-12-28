"""Turns assets/img/portrait.jpg into the pixel portrait on the front page."""
from pathlib import Path
from PIL import Image, ImageEnhance, ImageFilter

IMG = Path(__file__).resolve().parent.parent / "assets" / "img"
W, COLOURS = 84, 20

src = Image.open(IMG / "portrait.jpg").convert("RGB")
h = round(W * src.height / src.width)
soft = src.filter(ImageFilter.MedianFilter(5))
soft = ImageEnhance.Contrast(ImageEnhance.Color(soft).enhance(1.25)).enhance(1.12)
small = soft.resize((W, h), Image.BOX).filter(ImageFilter.UnsharpMask(1, 90, 0))
px = small.quantize(COLOURS, method=Image.MEDIANCUT, dither=Image.Dither.NONE, kmeans=3).convert("RGB")


def skin(c):
    return c[0] > 130 and c[0] - c[2] > 35


def grey(c):
    return max(c) - min(c) < 40 and 90 < sum(c) / 3 < 236


# grey specks on skin come from sharing one small palette with the hair: paint them over (eyes and brows keep theirs)
old = px.copy()
eyes = range(round(h * 0.34), round(h * 0.47))
for y in range(1, h - 1):
    for x in range(1, W - 1):
        if y in eyes and W * 0.27 < x < W * 0.74:
            continue
        near = [old.getpixel((x + i, y + j)) for i in (-1, 0, 1) for j in (-1, 0, 1) if i or j]
        warm = [c for c in near if skin(c)]
        if grey(old.getpixel((x, y))) and len(warm) >= 3:
            px.putpixel((x, y), max(set(warm), key=warm.count))
px.resize((W * 5, h * 5), Image.NEAREST).quantize(COLOURS + 4).save(IMG / "portrait-pixel.png", optimize=True)
print(px.size, (IMG / "portrait-pixel.png").stat().st_size)
