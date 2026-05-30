#!/usr/bin/env python3
"""Generate on-brand fallback cover images for blog posts (no API / network needed).
Saves 1200x600 PNGs to public/images/blogs/<slug>.png matching the site's terminal theme.
Used as the last-resort cover when AI image generation is unavailable.

Usage:
  python3 tools/auto-blog/generate-fallback-covers.py              # every post in src/content/posts
  python3 tools/auto-blog/generate-fallback-covers.py <slug> ...   # specific posts
"""
import os
import sys
import glob
from PIL import Image, ImageDraw, ImageFont, ImageFilter

W, H = 1200, 600
POSTS_DIR = "src/content/posts"
OUT = "public/images/blogs"
os.makedirs(OUT, exist_ok=True)

GREEN = (52, 211, 153)
CYAN = (34, 211, 238)
TEXT = (231, 241, 239)
MUTED = (130, 145, 141)
TOP = (9, 13, 12)
BOT = (11, 27, 23)


def find_post(slug):
    """Find a post's .md by slug — posts may be flat or nested in date folders.
    The drafts/ workspace is skipped (unpublished)."""
    for root, dirs, files in os.walk(POSTS_DIR):
        dirs[:] = [d for d in dirs if d != "drafts"]
        if f"{slug}.md" in files:
            return os.path.join(root, f"{slug}.md")
    raise FileNotFoundError(slug)


def read_frontmatter(slug):
    """Minimal YAML-ish frontmatter reader: returns dict of top-level key: value."""
    path = find_post(slug)
    data = {}
    with open(path, encoding="utf-8") as f:
        raw = f.read()
    if raw.startswith("---"):
        end = raw.find("\n---", 3)
        block = raw[3:end] if end != -1 else ""
        for line in block.splitlines():
            if ":" in line:
                k, _, v = line.partition(":")
                data[k.strip()] = v.strip().strip("\"'")
    return data


def find_font(bold=False):
    cands = (
        [
            "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
            "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf",
        ]
        if bold
        else [
            "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
            "/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf",
        ]
    )
    for c in cands:
        if os.path.exists(c):
            return c
    return None


def font(size, bold=False):
    p = find_font(bold)
    if p:
        return ImageFont.truetype(p, size)
    try:
        return ImageFont.truetype("DejaVuSans-Bold.ttf" if bold else "DejaVuSans.ttf", size)
    except Exception:
        return ImageFont.load_default()


def lerp(a, b, t):
    return tuple(int(a[i] + (b[i] - a[i]) * t) for i in range(3))


def base_gradient():
    img = Image.new("RGB", (W, H), TOP)
    d = ImageDraw.Draw(img)
    for y in range(H):
        d.line([(0, y), (W, y)], fill=lerp(TOP, BOT, y / H))
    return img


def add_glows(img):
    glow = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow)
    gd.ellipse([W - 360, -240, W + 240, 360], fill=(16, 185, 129, 70))
    gd.ellipse([-260, H - 320, 320, H + 240], fill=(34, 211, 238, 45))
    glow = glow.filter(ImageFilter.GaussianBlur(130))
    return Image.alpha_composite(img.convert("RGBA"), glow).convert("RGB")


def add_grid(d):
    for x in range(0, W, 44):
        d.line([(x, 0), (x, H)], fill=(52, 211, 153, 12))
    for y in range(0, H, 44):
        d.line([(0, y), (W, y)], fill=(52, 211, 153, 12))


def wrap(d, text, fnt, maxw):
    lines, cur = [], ""
    for w in text.split():
        t = (cur + " " + w).strip()
        if d.textlength(t, font=fnt) <= maxw:
            cur = t
        else:
            if cur:
                lines.append(cur)
            cur = w
    if cur:
        lines.append(cur)
    return lines


def make(slug, title, category):
    img = add_glows(base_gradient())
    d = ImageDraw.Draw(img, "RGBA")
    add_grid(d)

    pad = 80
    fmono = font(30)
    px = pad
    d.text((px, 70), "~/blog", font=fmono, fill=GREEN)
    px += d.textlength("~/blog", font=fmono) + 16
    d.text((px, 70), f"$ cat {slug}.md", font=fmono, fill=MUTED)

    ftitle = font(76, bold=True)
    lines = wrap(d, title, ftitle, W - pad * 2)
    while len(lines) > 3 and ftitle.size > 46:
        ftitle = font(ftitle.size - 6, bold=True)
        lines = wrap(d, title, ftitle, W - pad * 2)
    line_h = ftitle.size + 14
    y0 = (H - line_h * len(lines)) // 2 + 6
    for i, ln in enumerate(lines):
        d.text((pad, y0 + i * line_h), ln, font=ftitle, fill=TEXT)

    if category:
        fcat = font(26, bold=True)
        cat = category.upper()
        cw = d.textlength(cat, font=fcat)
        bx, by = pad, H - 96
        d.rounded_rectangle([bx, by, bx + cw + 44, by + 50], radius=25,
                            fill=(52, 211, 153, 28), outline=(52, 211, 153, 130), width=2)
        d.text((bx + 22, by + 11), cat, font=fcat, fill=GREEN)

    # remove any stale cover with a different extension, then save .png
    for ext in ("png", "jpg", "jpeg", "webp"):
        stale = os.path.join(OUT, f"{slug}.{ext}")
        if os.path.exists(stale):
            os.remove(stale)
    path = os.path.join(OUT, f"{slug}.png")
    img.save(path, "PNG")
    print(f"  fallback saved {path} ({img.size[0]}x{img.size[1]})")


def main():
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    if args:
        slugs = args
    else:
        slugs = [os.path.splitext(os.path.basename(p))[0]
                 for p in glob.glob(os.path.join(POSTS_DIR, "**", "*.md"), recursive=True)
                 if os.path.sep + "drafts" + os.path.sep not in p]
    for slug in slugs:
        try:
            fm = read_frontmatter(slug)
        except FileNotFoundError:
            print(f"  skip {slug}: no post file")
            continue
        make(slug, fm.get("title", slug), fm.get("category", ""))
    print("done")


if __name__ == "__main__":
    main()
