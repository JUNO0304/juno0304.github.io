"""Build the site: one real page per section of src/site.html, each in a desktop window.

Edit src/site.html (every section lives there), then run:
    python tools/build.py
It writes index.html, <section>/index.html, 404.html, sitemap.xml and
search-index.json at the site root. Standard library only.
"""
import datetime
import hashlib
import html
import json
import re
from html.parser import HTMLParser
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SITE = "https://juno0304.github.io"
SRC = (ROOT / "src" / "site.html").read_text(encoding="utf-8")

# route -> (page title, description, preview image in assets/og/)
PAGES = {
    "home": ("Junho Yun | Computer Engineering Student at the University of Utah",
             "Junho Yun is a computer engineering student at the University of Utah who builds digital hardware: "
             "an FPGA-driven arcade machine, an analog sensor alarm, and more.",
             "og-home.png"),
    "profile": ("Profile | Junho Yun",
                "About Junho Yun: computer engineering student at the University of Utah, former ROK Army recon soldier, "
                "and home cook.",
                "og-profile.png"),
    "projects": ("Projects | Junho Yun",
                 "Engineering projects by Junho Yun: Utah Arcade, an FPGA-driven two-game arcade machine, and the "
                 "Recon Alert System, a three-sensor analog alarm circuit.",
                 "og-projects.png"),
    "projects/utah-arcade": ("Utah Arcade: an FPGA Arcade Machine | Junho Yun",
                             "ECE 3700 final project: a two-game arcade machine with a real joystick, driven by an FPGA. "
                             "Junho wrote the fighting game and all of the Verilog.",
                             "og-utah-arcade.png"),
    "projects/recon-alert": ("Recon Alert System: a Three-Sensor Alarm Circuit | Junho Yun",
                             "ECE 2280/2285 final project: an analog alarm that detects shade, body heat, or sound with "
                             "BJT amplifiers, an op-amp comparator, and NAND logic.",
                             "og-recon-alert.png"),
    "experience": ("Experience | Junho Yun",
                   "Junho Yun's experience: CS 1400/1410 lab assistant, ECE/CE peer advisor at the University of Utah "
                   "Asia Campus, a hackathon, and ROK Army reconnaissance.",
                   "og-experience.png"),
    "resume": ("Resume | Junho Yun",
               "Junho Yun's resume: B.S. Electrical and Computer Engineering at the University of Utah, skills, "
               "projects, and coursework. PDF available to download.",
               "og-resume.png"),
    "photos": ("Photos | Junho Yun", "Photos from campus, hikes, and around Salt Lake City.", "og-photos.png"),
    "kitchen": ("Kitchen | Junho Yun", "Dishes Junho Yun has cooked.", "og-kitchen.png"),
    "contact": ("Contact | Junho Yun", "How to reach Junho Yun: email, LinkedIn, and GitHub.", "og-contact.png"),
    "404": ("Not found | Junho Yun", "This page could not be found.", "og-home.png"),
}


def url_for(route):
    return "/" if route == "home" else f"/{route}/"


# ---------- split the source ----------
head_m = re.search(r"<head>(.*?)</head>", SRC, re.S)
head = head_m.group(1)
before_main = SRC[SRC.index("<body>") + len("<body>"):SRC.index('<main id="main">')]
after_main = SRC[SRC.index("</main>") + len("</main>"):SRC.index("</body>")]
sections = {}
for m in re.finditer(r'(  <!-- =+ [^>]*-->\n)?  <section class="view" data-view="([^"]+)"[^>]*>.*?\n  </section>\n', SRC, re.S):
    sections[m.group(2)] = m.group(0)
assert set(sections) == set(PAGES), set(sections) ^ set(PAGES)

# head: drop page-specific tags; they are written per page below
for pat in [r"  <title>.*?</title>\n", r'  <meta name="description"[^>]*>\n', r'  <link rel="canonical"[^>]*>\n',
            r'  <meta property="og:[^>]*>\n', r'  <meta name="twitter:[^>]*>\n',
            r'  <script type="application/ld\+json">.*?</script>\n']:
    head = re.sub(pat, "", head, flags=re.S)
head = re.sub(r"\n{3,}", "\n\n", head)
ld_json = re.search(r'<script type="application/ld\+json">.*?</script>', SRC, re.S).group(0)


def fix_links(s):
    s = re.sub(r'href="#home"', 'href="/"', s)
    s = re.sub(r'href="#([a-z0-9/-]+)"', lambda m: f'href="/{m.group(1)}/"' if m.group(1) in PAGES else m.group(0), s)
    s = re.sub(r'((?:src|href|poster)=")(assets/|style\.css|script\.js|music\.js)', r"\1/\2", s)
    return s


def stamped(s, folder=ROOT):
    """add ?v=<hash> to scripts and styles, so a browser never runs an old copy with a new page"""
    def one(m):
        text = (folder / m.group(2).lstrip("/")).read_text(encoding="utf-8")
        return f'{m.group(1)}{m.group(2)}?v={hashlib.sha256(text.encode()).hexdigest()[:8]}"'
    return re.sub(r'((?:src|href)=")((?:/|\.\./)?(?:script|music|village|lock|words|style)\.(?:js|css))(?:\?v=\w+)?"', one, s)


def attr(route, name):
    return re.search(rf'data-{name}="([^"]+)"', sections[route]).group(1)


def window(route):
    """wrap a section in a desktop window"""
    label, icon = attr(route, "label"), attr(route, "icon")
    inner = re.sub(r"^  <section[^>]*>\n|  </section>\n$", "", sections[route])
    return f'''  <article class="win" data-path="{url_for(route)}" data-icon="{icon}" aria-label="{label}">
    <header class="bar">
      <img src="assets/desk/i-{icon}.png" alt="" width="20" height="20"><span>{label}</span>
      <button class="ctl min" type="button" aria-label="Minimize"></button>
      <button class="ctl max" type="button" aria-label="Maximize"></button>
      <button class="ctl x" type="button" aria-label="Close"></button>
    </header>
    <div class="win-body" tabindex="0">
{inner}    </div>
  </article>
'''


def page(route):
    title, desc, og = PAGES[route]
    canonical = SITE + url_for(route)
    meta = [
        f"  <title>{html.escape(title)}</title>",
        f'  <meta name="description" content="{html.escape(desc)}">',
    ]
    if route == "404":
        meta.append('  <meta name="robots" content="noindex">')
    else:
        meta.append(f'  <link rel="canonical" href="{canonical}">')
    meta += [
        "",
        f'  <meta property="og:type" content="{"profile" if route == "home" else "website"}">',
        f'  <meta property="og:site_name" content="Junho Yun">',
        f'  <meta property="og:title" content="{html.escape(title.replace(" | Junho Yun", ""))}">',
        f'  <meta property="og:description" content="{html.escape(desc)}">',
        f'  <meta property="og:url" content="{canonical}">',
        f'  <meta property="og:image" content="{SITE}/assets/og/{og}">',
        '  <meta property="og:image:width" content="1200">',
        '  <meta property="og:image:height" content="630">',
        '  <meta name="twitter:card" content="summary_large_image">',
    ]
    if route == "home":
        meta += ["", "  " + ld_json]
    head_out = head.replace('  <meta name="author"', "\n".join(meta) + '\n  <meta name="author"', 1)
    body = before_main + '<main id="main">\n' + window(route) + "</main>" + after_main
    out = f'<!DOCTYPE html>\n<html lang="en">\n<head>{head_out}</head>\n<body>{body}</body>\n</html>\n'
    return "<!-- Built by tools/build.py from src/site.html: edit that file, not this one. -->\n" + stamped(fix_links(out))


# ---------- search index (same rules the old in-page search used) ----------
VOID = {"area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "source", "track", "wbr"}
TAGS = {"h1", "h2", "h3", "h4", "p", "li", "dd", "dt", "td", "th", "figcaption"}
CLASSES = {"cap", "code-name", "resume-row"}


class Node:
    def __init__(self, tag, attrs, parent):
        self.tag, self.attrs, self.parent, self.kids = tag, dict(attrs), parent, []

    def classes(self):
        return set((self.attrs.get("class") or "").split())

    def matches(self):
        if self.tag in TAGS or self.classes() & CLASSES:
            return True
        return self.tag == "code" and self.parent is not None and self.parent.tag == "pre"

    def text(self):
        return "".join(k if isinstance(k, str) else k.text() for k in self.kids)

    def walk(self):
        for k in self.kids:
            if isinstance(k, Node):
                yield k
                yield from k.walk()


class Tree(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.root = self.cur = Node("root", [], None)

    def handle_starttag(self, tag, attrs):
        n = Node(tag, attrs, self.cur)
        self.cur.kids.append(n)
        if tag not in VOID:
            self.cur = n

    def handle_startendtag(self, tag, attrs):
        self.cur.kids.append(Node(tag, attrs, self.cur))

    def handle_endtag(self, tag):
        n = self.cur
        while n is not None and n.tag != tag:
            n = n.parent
        if n is not None and n.parent is not None:
            self.cur = n.parent

    def handle_data(self, data):
        self.cur.kids.append(data)


def index_entries(route):
    if route == "404":
        return []
    t = Tree()
    t.feed(sections[route])
    out = []
    for n in t.root.walk():
        if not n.matches():
            continue
        if any(d.matches() for d in n.walk()):
            continue  # innermost blocks only
        a, inside_tags = n, False
        while a is not None:
            if "tags" in a.classes():
                inside_tags = True
            a = a.parent
        if inside_tags:
            continue
        text = re.sub(r"\s+", " ", n.text()).strip()
        if len(text) >= 3:
            out.append({"u": url_for(route), "l": attr(route, "label"), "t": text,
                        "h": 1 if n.tag in ("h1", "h2", "h3") else 0})
    return out


# ---------- write ----------
written = []
for route in PAGES:
    target = ROOT / ("404.html" if route == "404" else "index.html" if route == "home" else f"{route}/index.html")
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_text(page(route), encoding="utf-8", newline="\n")
    written.append(target.relative_to(ROOT).as_posix())

for p in (ROOT / "aurora" / "index.html", ROOT / "aurora" / "make" / "index.html"):
    p.write_text(stamped(p.read_text(encoding="utf-8"), p.parent), encoding="utf-8", newline="\n")

index = [e for r in PAGES for e in index_entries(r)]
(ROOT / "search-index.json").write_text(json.dumps(index, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")

today = datetime.date.today().isoformat()
urls = "".join(f"  <url>\n    <loc>{SITE}{url_for(r)}</loc>\n    <lastmod>{today}</lastmod>\n  </url>\n"
               for r in PAGES if r != "404")
(ROOT / "sitemap.xml").write_text('<?xml version="1.0" encoding="UTF-8"?>\n'
                                  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + urls + "</urlset>\n",
                                  encoding="utf-8", newline="\n")
print("pages:", ", ".join(written))
print("search entries:", len(index))
