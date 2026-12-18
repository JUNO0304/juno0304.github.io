"""Make the 1200x630 link-preview cards in assets/og/ (needs Pillow; uses Windows fonts).

    python tools/make_og.py
"""
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parent.parent
IMG = ROOT / "assets" / "img"
OUT = ROOT / "assets" / "og"
FONTS = Path("C:/Windows/Fonts")

DESK, MANILA, MANILA_DARK = "#231c17", "#e8d5a8", "#d6bf8a"
INK, INK_SOFT, RED = "#2a2118", "#5b4a39", "#b03a2e"

CARDS = {
    "og-home": ("portrait.jpg", "Confidential · personnel dossier", "Junho Yun",
                "Computer engineering student at the University of Utah. FPGA systems, analog circuits, "
                "and the software that talks to them.", True),
    "og-profile": ("portrait.jpg", "Exhibit 01 · Profile", "Junho Yun",
                   "Engineer by training, cook by choice. Former ROK Army recon soldier.", False),
    "og-projects": ("arcade-fighters.webp", "Exhibit 02 · Case files", "Projects",
                    "Utah Arcade, an FPGA-driven arcade machine, and the Recon Alert System.", False),
    "og-utah-arcade": ("arcade-trailer-poster.jpg", "Case ECE 3700 · Final project", "Utah Arcade",
                       "A two-game arcade machine driven by an FPGA. I wrote the fighting game "
                       "and all of the Verilog.", False),
    "og-recon-alert": ("recon-test-3.webp", "Case ECE 2280 / 2285 · Final project", "Recon Alert System",
                       "An analog alarm that detects shade, body heat, or sound and lights an LED.", False),
    "og-experience": ("lab-selfie.webp", "Exhibit 03 · Experience", "Experience",
                      "Lab assistant, ECE/CE peer advisor, hackathon, and ROK Army reconnaissance.", False),
    "og-resume": ("portrait.jpg", "Exhibit 04 · The official record", "Resume",
                  "B.S. Electrical and Computer Engineering, University of Utah. PDF inside.", False),
    "og-photos": ("golden-hour.webp", "Exhibit 05 · Photos", "Photos",
                  "Evidence collected in the field: campus, hikes, goats.", False),
    "og-kitchen": ("food-tuscan-chicken.webp", "Exhibit 06 · Kitchen", "Kitchen",
                   "Things Junho cooked. All of them were eaten.", False),
    "og-contact": ("portrait.jpg", "Exhibit 07 · Contact", "Got a case for me?",
                   "Email, LinkedIn, and GitHub.", False),
}


def font(name, size):
    return ImageFont.truetype(str(FONTS / name), size)


def wrap(draw, text, fnt, width):
    lines, line = [], ""
    for word in text.split():
        trial = (line + " " + word).strip()
        if draw.textlength(trial, font=fnt) <= width:
            line = trial
        else:
            lines.append(line)
            line = word
    return lines + [line]


def mounted_photo(src, box_w, box_h, angle):
    photo = Image.open(IMG / src).convert("RGB")
    scale = min(box_w / photo.width, box_h / photo.height)
    photo = photo.resize((round(photo.width * scale), round(photo.height * scale)), Image.LANCZOS)
    pad, bottom = 12, 12
    frame = Image.new("RGBA", (photo.width + 2 * pad, photo.height + pad + bottom), "#ffffff")
    frame.paste(photo, (pad, pad))
    frame = frame.rotate(angle, resample=Image.BICUBIC, expand=True)
    shadow = Image.new("RGBA", frame.size, (0, 0, 0, 0))
    shadow.paste((0, 0, 0, 110), mask=frame.split()[3])
    return frame, shadow.filter(ImageFilter.GaussianBlur(10))


def card(name, src, kicker, title, sub, stamp):
    im = Image.new("RGBA", (1200, 630), DESK)
    d = ImageDraw.Draw(im)
    # folder: tab + body
    d.rounded_rectangle((70, 40, 400, 100), 14, fill=MANILA)
    d.rounded_rectangle((40, 76, 1160, 600), 16, fill=MANILA)
    for y in range(84, 596, 7):  # faint paper texture
        d.line((48, y, 1152, y), fill="#e3cf9f")
    d.text((96, 54), "CASE FILE NO. 0304", font=font("courbd.ttf", 24), fill=INK)

    photo = Image.open(IMG / src)
    portrait = photo.height > photo.width
    frame, shadow = mounted_photo(src, 330 if portrait else 470, 410 if portrait else 330, -3)
    x, y = 80, 110 if portrait else 150
    im.alpha_composite(shadow, (x + 6, y + 10))
    im.alpha_composite(frame, (x, y))
    text_x = x + frame.width + 50

    width = 1120 - text_x
    d.text((text_x, 150), kicker.upper(), font=font("courbd.ttf", 22), fill=RED)
    size = 84
    while d.textlength(title, font=font("courbd.ttf", size)) > width and size > 44:
        size -= 4
    title_font = font("courbd.ttf", size)
    lines = wrap(d, title, title_font, width) if d.textlength(title, font=title_font) > width else [title]
    ty = 190
    for line in lines:
        d.text((text_x, ty), line, font=title_font, fill=INK)
        ty += int(size * 1.1)
    d.line((text_x, ty + 18, text_x + min(width, 560), ty + 18), fill=INK_SOFT, width=2)
    body = font("georgia.ttf", 28)
    sy = ty + 40
    for line in wrap(d, sub, body, width):
        d.text((text_x, sy), line, font=body, fill=INK)
        sy += 40
    d.text((text_x, 540), "juno0304.github.io", font=font("courbd.ttf", 26), fill=INK_SOFT)

    if stamp:
        st = Image.new("RGBA", (330, 110), (0, 0, 0, 0))
        sd = ImageDraw.Draw(st)
        sd.rounded_rectangle((4, 4, 326, 106), 8, outline=RED, width=5)
        f = font("courbd.ttf", 30)
        for i, t in enumerate(("OPEN TO", "OPPORTUNITIES")):
            sd.text((165 - sd.textlength(t, font=f) / 2, 16 + i * 40), t, font=f, fill=RED)
        st = st.rotate(8, resample=Image.BICUBIC, expand=True)
        im.alpha_composite(st, (1160 - st.width - 10, 420))

    OUT.mkdir(parents=True, exist_ok=True)
    im.convert("RGB").save(OUT / f"{name}.png", optimize=True)


for key, args in CARDS.items():
    card(key, *args)
    print("made", key)
