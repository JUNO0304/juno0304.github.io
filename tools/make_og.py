"""Make the 1200x630 link-preview cards in assets/og/ (needs Pillow; uses Windows fonts).

    python tools/make_og.py [og-home og-photos ...]
"""
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
IMG = ROOT / "assets" / "img"
DESK = ROOT / "assets" / "desk"
OUT = ROOT / "assets" / "og"
FONTS = Path("C:/Windows/Fonts")

INK, SOFT, PAPER, BAR, GOLD = "#241b36", "#65577c", "#fff8f0", "#4b3f8f", "#ffc04d"

# file: photo, icon, window title, headline, text
CARDS = {
    "og-home": ("portrait.jpg", "home", "Welcome", "Junho Yun",
                "Computer engineering student at the University of Utah. FPGA systems, analog circuits, "
                "and the software that talks to them."),
    "og-profile": ("portrait.jpg", "profile", "About me", "About me",
                   "Engineer by training, cook by choice. Former ROK Army recon soldier."),
    "og-projects": ("arcade-fighters.webp", "projects", "Projects", "Projects",
                    "Utah Arcade, an FPGA-driven arcade machine, and the Recon Alert System."),
    "og-utah-arcade": ("arcade-trailer-poster.jpg", "arcade", "ECE 3700 final project", "Utah Arcade",
                       "A two-game arcade machine driven by an FPGA. I wrote the fighting game "
                       "and all of the Verilog."),
    "og-recon-alert": ("recon-test-3.webp", "recon", "ECE 2280 / 2285 final project", "Recon Alert System",
                       "An analog alarm that detects shade, body heat, or sound and lights an LED."),
    "og-experience": ("lab-selfie.webp", "experience", "Experience", "Experience",
                      "Lab assistant, ECE/CE peer advisor, hackathon, and ROK Army reconnaissance."),
    "og-resume": ("portrait.jpg", "resume", "Resume", "Resume",
                  "B.S. in Electrical and Computer Engineering, University of Utah. PDF inside."),
    "og-photos": ("golden-hour.webp", "photos", "Photos", "Photos", "Campus, hikes, and a few goats."),
    "og-kitchen": ("food-tuscan-chicken.webp", "kitchen", "Kitchen", "Kitchen",
                   "Things I cooked. All of them were eaten."),
    "og-contact": ("portrait.jpg", "contact", "Contact", "Say hello", "Email, LinkedIn, and GitHub."),
}


def font(name, size):
    return ImageFont.truetype(str(FONTS / name), size)


def wrap(text, fnt, width):
    lines, line = [], ""
    for word in text.split():
        trial = (line + " " + word).strip()
        if fnt.getlength(trial) <= width:
            line = trial
        else:
            lines.append(line)
            line = word
    return lines + [line]


def pixel_text(im, xy, text, size, scale, color):
    """Draw small text without smoothing, then blow it up so it looks like pixel art."""
    f = font("bahnschrift.ttf", size)
    f.set_variation_by_name("Bold")
    m = Image.new("1", (int(f.getlength(text)) + 4, size + 8))
    ImageDraw.Draw(m).text((1, 1), text, font=f, fill=1)
    m = m.resize((m.width * scale, m.height * scale), Image.NEAREST).convert("L")
    im.paste(color, xy, m)
    return m.width


def fits(text, size, scale, width):
    f = font("bahnschrift.ttf", size)
    f.set_variation_by_name("Bold")
    return f.getlength(text) * scale <= width


def card(name, src, icon, bar, title, sub):
    bg = Image.open(DESK / "roof-dusk.png").convert("RGB")
    bg = bg.resize((1280, 720), Image.NEAREST if bg.width <= 640 else Image.BOX)
    im = bg.crop((40, 90, 1240, 720))
    d = ImageDraw.Draw(im)

    x0, y0, x1, y1 = 90, 60, 1110, 505
    d.rectangle((x0 + 12, y0 + 12, x1 + 12, y1 + 12), fill=INK)
    d.rectangle((x0, y0, x1, y1), fill=PAPER, outline=INK, width=4)
    d.rectangle((x0, y0, x1, y0 + 58), fill=BAR, outline=INK, width=4)
    ic = Image.open(DESK / f"i-{icon}.png").convert("RGBA").resize((40, 40), Image.BOX)
    im.paste(ic, (x0 + 14, y0 + 9), ic)
    pixel_text(im, (x0 + 64, y0 + 12), bar, 13, 2, PAPER)
    for i in range(3):
        bx = x1 - 48 - i * 44
        d.rectangle((bx, y0 + 13, bx + 32, y0 + 45), fill=PAPER, outline=INK, width=3)
        if i == 0:
            d.line((bx + 9, y0 + 22, bx + 23, y0 + 36), fill=INK, width=4)
            d.line((bx + 23, y0 + 22, bx + 9, y0 + 36), fill=INK, width=4)
        elif i == 1:
            d.rectangle((bx + 8, y0 + 21, bx + 24, y0 + 37), outline=INK, width=3)
        else:
            d.line((bx + 8, y0 + 36, bx + 24, y0 + 36), fill=INK, width=4)

    photo = Image.open(IMG / src).convert("RGB")
    k = min((300 if photo.height > photo.width else 430) / photo.width, 340 / photo.height)
    photo = photo.resize((round(photo.width * k), round(photo.height * k)), Image.LANCZOS)
    px, py = x0 + 36, y0 + 58 + (y1 - y0 - 58 - photo.height) // 2
    d.rectangle((px + 4, py + 4, px + photo.width + 9, py + photo.height + 9), fill="#d9c8d6")
    d.rectangle((px - 4, py - 4, px + photo.width + 3, py + photo.height + 3), fill=INK)
    im.paste(photo, (px, py))

    tx = px + photo.width + 44
    width = x1 - 36 - tx
    lines = [title] if fits(title, 18, 4, width) else wrap(title, font("bahnschrift.ttf", 17), width // 4 - 6)
    body = font("segoeui.ttf", 29)
    text = wrap(sub, body, width)
    ty = y0 + 58 + (y1 - y0 - 58 - (len(lines) * 76 + 20 + len(text) * 41)) // 2
    for line in lines:
        pixel_text(im, (tx - 4, ty), line, 18, 4, INK)
        ty += 76
    ty += 20
    for line in text:
        d.text((tx, ty), line, font=body, fill=SOFT)
        ty += 41

    d.rectangle((0, 566, 1200, 630), fill="#2a2048")
    d.rectangle((20, 576, 366, 620), fill=GOLD, outline=INK, width=3)
    pixel_text(im, (36, 581), "juno0304.github.io", 14, 2, INK)
    OUT.mkdir(parents=True, exist_ok=True)
    im.save(OUT / f"{name}.png", optimize=True)


for key in sys.argv[1:] or CARDS:
    card(key, *CARDS[key])
    print("made", key)
