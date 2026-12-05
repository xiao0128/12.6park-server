"""生成示例回忆图与纸纹资源（原创，可被后台替换）。"""
import math
import os
import random

import numpy as np
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DEMO = os.path.join(ROOT, "public", "demo")
TEX = os.path.join(ROOT, "public", "texture")
os.makedirs(DEMO, exist_ok=True)
os.makedirs(TEX, exist_ok=True)

random.seed(20261206)
np.random.seed(20261206)

PALETTES = [
    ("#FFE9C9", "#FFD0C4", "#E7A99B"),
    ("#F7E9D6", "#E6DBF2", "#B9A6D8"),
    ("#FFE7D8", "#F6C3BA", "#D98E86"),
    ("#EDF2E6", "#D6EEDC", "#9EC4AC"),
    ("#FBEACD", "#EED1B2", "#CFA37A"),
    ("#F0E7F8", "#FFDFD6", "#D8A6A0"),
    ("#FFF3DE", "#FBD9CF", "#E2A8A2"),
    ("#F6EFE2", "#DCE8F0", "#A9BCCB"),
]


def hex2rgb(h):
    h = h.lstrip("#")
    return tuple(int(h[i : i + 2], 16) for i in (0, 2, 4))


def gradient(w, h, c1, c2, angle=115):
    c1, c2 = np.array(hex2rgb(c1), float), np.array(hex2rgb(c2), float)
    yy, xx = np.mgrid[0:h, 0:w]
    t = (xx / max(w - 1, 1)) * math.cos(math.radians(angle)) + (
        yy / max(h - 1, 1)
    ) * math.sin(math.radians(angle))
    t = (t - t.min()) / (t.max() - t.min() + 1e-6)
    t = t ** 0.92
    arr = c1[None, None, :] * (1 - t[..., None]) + c2[None, None, :] * t[..., None]
    return Image.fromarray(arr.astype(np.uint8), "RGB").convert("RGBA")


def bokeh(w, h, color, count=26, rmin=40, rmax=190, alpha=42):
    layer = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    base = hex2rgb(color)
    for _ in range(count):
        r = random.randint(rmin, rmax)
        cx = random.randint(-r // 2, w + r // 2)
        cy = random.randint(-r // 2, h + r // 2)
        disc = Image.new("RGBA", (r * 2, r * 2), (0, 0, 0, 0))
        d = ImageDraw.Draw(disc)
        for i in range(10, 0, -1):
            rr = r * i / 10
            a = int(alpha * (1 - i / 12) ** 1.6)
            d.ellipse(
                [r - rr, r - rr, r + rr, r + rr],
                fill=(base[0], base[1], base[2], max(a, 0)),
            )
        disc = disc.filter(ImageFilter.GaussianBlur(r * 0.16))
        layer.alpha_composite(disc, (cx - r, cy - r))
    return layer


def light_leak(w, h, corner=(1, 0), strength=120):
    layer = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    cx = w * (0.94 if corner[0] else 0.06)
    cy = h * (0.06 if corner[1] else 0.94)
    for i in range(16, 0, -1):
        rr = max(w, h) * 0.55 * i / 16
        a = int(strength * (1 - i / 17) ** 2.2)
        d.ellipse(
            [cx - rr, cy - rr * 0.8, cx + rr, cy + rr * 0.8],
            fill=(255, 240, 205, a),
        )
    return layer.filter(ImageFilter.GaussianBlur(max(w, h) * 0.05))


def vignette(w, h, strength=58):
    yy, xx = np.mgrid[0:h, 0:w]
    nx = (xx - w / 2) / (w / 2)
    ny = (yy - h / 2) / (h / 2)
    r = np.sqrt(nx**2 + ny**2) / 1.42
    a = (r**2.1) * strength
    arr = np.zeros((h, w, 4), np.uint8)
    arr[..., 0] = 96
    arr[..., 1] = 74
    arr[..., 2] = 58
    arr[..., 3] = np.clip(a, 0, 255).astype(np.uint8)
    return Image.fromarray(arr, "RGBA")


def fiber(w, h, amount=7):
    noise = np.random.normal(0, amount, (h, w, 1)).repeat(3, axis=2)
    arr = np.clip(128 + noise, 0, 255).astype(np.uint8)
    return Image.fromarray(arr, "RGB").convert("RGBA").point(
        lambda v: v
    ) if False else Image.fromarray(arr, "RGB")


MOTIF_COLOR = (255, 255, 255)


def motif(layer_size, kind, color=(255, 250, 240), alpha=70, scale=1.0):
    w, h = layer_size
    img = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    cx, cy = w / 2, h / 2
    s = min(w, h) * 0.34 * scale
    col = color + (alpha,)
    lw = max(3, int(s * 0.045))

    if kind == "ferris":
        d.ellipse([cx - s, cy - s, cx + s, cy + s], outline=col, width=lw)
        d.ellipse(
            [cx - s * 0.36, cy - s * 0.36, cx + s * 0.36, cy + s * 0.36],
            outline=col,
            width=lw,
        )
        for i in range(12):
            a = i * math.pi / 6
            d.line(
                [cx, cy, cx + math.cos(a) * s, cy + math.sin(a) * s],
                fill=col,
                width=max(2, lw - 2),
            )
        for i in range(12):
            a = i * math.pi / 6
            px, py = cx + math.cos(a) * s, cy + math.sin(a) * s
            d.rounded_rectangle(
                [px - s * 0.1, py - s * 0.08, px + s * 0.1, py + s * 0.1],
                radius=int(s * 0.05),
                outline=col,
                width=max(2, lw - 1),
            )
        d.line([cx - s * 0.5, cy + s * 1.35, cx, cy], fill=col, width=lw)
        d.line([cx + s * 0.5, cy + s * 1.35, cx, cy], fill=col, width=lw)
    elif kind == "cake":
        d.rounded_rectangle(
            [cx - s, cy, cx + s, cy + s * 1.15],
            radius=int(s * 0.2),
            outline=col,
            width=lw,
        )
        d.arc([cx - s, cy - s * 0.35, cx + s, cy + s * 0.45], 180, 360, fill=col, width=lw)
        for i in (-0.55, 0, 0.55):
            bx = cx + i * s
            d.line([bx, cy - s * 0.2, bx, cy - s * 0.7], fill=col, width=max(2, lw - 1))
            d.ellipse([bx - lw, cy - s * 0.95, bx + lw, cy - s * 0.7], fill=col)
    elif kind == "two":
        for dx in (-0.34, 0.34):
            hx = cx + dx * s * 1.6
            d.ellipse(
                [hx - s * 0.17, cy - s * 0.55, hx + s * 0.17, cy - s * 0.15],
                outline=col,
                width=lw,
            )
            d.arc(
                [hx - s * 0.42, cy - s * 0.1, hx + s * 0.42, cy + s * 0.95],
                180,
                360,
                fill=col,
                width=lw,
            )
        d.arc(
            [cx - s * 1.05, cy - s * 0.75, cx + s * 1.05, cy + s * 0.7],
            200,
            340,
            fill=col,
            width=max(2, lw - 1),
        )
    elif kind == "flower":
        for i in range(6):
            a = i * math.pi / 3
            px, py = cx + math.cos(a) * s * 0.5, cy + math.sin(a) * s * 0.5
            d.ellipse(
                [px - s * 0.3, py - s * 0.3, px + s * 0.3, py + s * 0.3],
                outline=col,
                width=max(2, lw - 1),
            )
        d.ellipse(
            [cx - s * 0.16, cy - s * 0.16, cx + s * 0.16, cy + s * 0.16],
            fill=col,
        )
        d.line([cx, cy + s * 0.7, cx, cy + s * 1.6], fill=col, width=max(2, lw - 1))
    elif kind == "lantern":
        for dx, dy in ((-0.6, 0.15), (0.55, -0.1), (0.02, -0.55)):
            px, py = cx + dx * s, cy + dy * s
            d.ellipse(
                [px - s * 0.22, py - s * 0.28, px + s * 0.22, py + s * 0.28],
                outline=col,
                width=max(2, lw - 1),
            )
            d.line([px, py - s * 0.42, px, py - s * 0.6], fill=col, width=2)
    elif kind == "cup":
        d.arc([cx - s, cy - s * 0.5, cx + s * 0.7, cy + s * 1.1], 0, 180, fill=col, width=lw)
        d.line([cx - s, cy - s * 0.35, cx - s, cy + s * 0.35], fill=col, width=lw)
        d.line([cx + s * 0.7, cy - s * 0.35, cx + s * 0.7, cy + s * 0.35], fill=col, width=lw)
        d.ellipse([cx - s, cy - s * 0.5, cx + s * 0.7, cy - s * 0.1], outline=col, width=max(2, lw - 1))
        d.arc([cx + s * 0.6, cy - s * 0.2, cx + s * 1.25, cy + s * 0.5], 300, 60, fill=col, width=max(2, lw - 1))
        for i in (-0.25, 0.1, 0.45):
            px = cx + i * s
            d.arc([px - s * 0.12, cy - s * 0.95, px + s * 0.12, cy - s * 0.55], 100, 260, fill=col, width=2)
    elif kind == "letter":
        d.rounded_rectangle([cx - s, cy - s * 0.62, cx + s, cy + s * 0.62], radius=int(s * 0.08), outline=col, width=lw)
        d.line([cx - s, cy - s * 0.55, cx, cy + s * 0.12], fill=col, width=max(2, lw - 1))
        d.line([cx + s, cy - s * 0.55, cx, cy + s * 0.12], fill=col, width=max(2, lw - 1))
    elif kind == "balloon":
        for dx, dy, r in ((-0.5, -0.25, 0.34), (0.15, -0.6, 0.28), (0.55, 0.05, 0.24)):
            px, py = cx + dx * s, cy + dy * s
            d.ellipse(
                [px - s * r, py - s * r * 1.12, px + s * r, py + s * r * 1.12],
                outline=col,
                width=max(2, lw - 1),
            )
            d.line([px, py + s * r * 1.1, px + s * 0.12, py + s * r * 1.9], fill=col, width=2)
    return img.filter(ImageFilter.GaussianBlur(max(1.4, s * 0.012)))


KINDS = ["ferris", "cake", "two", "flower", "lantern", "cup", "letter", "balloon"]


def darken(rgb, k=0.62):
    return tuple(int(max(0, min(255, c * k))) for c in rgb)


def wash_blob(w, h, rgb, cx, cy, rx, ry, alpha):
    layer = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    steps = 12
    for i in range(steps, 0, -1):
        k = i / steps
        a = int(alpha * (1 - k) ** 1.4)
        d.ellipse(
            [cx - rx * k, cy - ry * k, cx + rx * k, cy + ry * k],
            fill=(rgb[0], rgb[1], rgb[2], max(0, a)),
        )
    return layer.filter(ImageFilter.GaussianBlur(min(w, h) * 0.055))


def blob_polygon(cx, cy, rx, ry, points=None, noise=0.12):
    points = points or random.randint(26, 34)
    pts = []
    phase = random.uniform(0, math.tau)
    wob = [(random.uniform(-1, 1), random.uniform(-1, 1)) for _ in range(3)]
    for i in range(points):
        a = phase + math.tau * i / points
        # 低频起伏 + 高频毛边，接近手撕纸
        r = (
            1
            + noise * math.sin(a * 3 + wob[0][0] * 3)
            + noise * 0.55 * math.sin(a * 5 + wob[1][0] * 3)
            + random.uniform(-noise * 0.35, noise * 0.35)
        )
        pts.append((cx + math.cos(a) * rx * r, cy + math.sin(a) * ry * r))
    return pts


COLLAGE_COLORS = [
    "#F7BDB2", "#FFD9D2", "#E6DCF5", "#C9B6E4", "#D8EEDD",
    "#FFE9B8", "#F2C9A8", "#E8A48F", "#BFDCE6", "#F5DCC0",
]


def make_photo(path, w, h, pal, kind, seed_shift=0):
    img = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    # 米白纸底：轻微倾斜的色温
    top = hex2rgb(pal[0]) if random.random() > 0.5 else hex2rgb("#FFFBF1")
    img = gradient(w, h, "#FFFCF4", "#FDF2E2", angle=random.choice([90, 120]))
    d = ImageDraw.Draw(img)

    # 底层大色块（半透明）
    for _ in range(random.randint(2, 3)):
        cx = random.uniform(0.1, 0.9) * w
        cy = random.uniform(0.1, 0.9) * h
        rx = random.uniform(0.30, 0.55) * w
        ry = rx * random.uniform(0.55, 1.1)
        c = hex2rgb(random.choice(COLLAGE_COLORS))
        d.polygon(blob_polygon(cx, cy, rx, ry, noise=0.26), fill=c + (random.randint(70, 110),))

    # 实色块面
    layers = random.randint(3, 5)
    for i in range(layers):
        cx = random.uniform(0.08, 0.92) * w
        cy = random.uniform(0.08, 0.92) * h
        rx = random.uniform(0.13, 0.34) * w
        ry = rx * random.uniform(0.5, 1.35)
        c = hex2rgb(random.choice(COLLAGE_COLORS))
        shape_layer = Image.new("RGBA", (w, h), (0, 0, 0, 0))
        sd = ImageDraw.Draw(shape_layer)
        sd.polygon(blob_polygon(cx, cy, rx, ry, noise=0.2), fill=c + (random.randint(190, 235),))
        img.alpha_composite(shape_layer.filter(ImageFilter.GaussianBlur(random.uniform(0.6, 1.8))))

    # 细线与圆点（笔触细节）
    detail = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    dd = ImageDraw.Draw(detail)
    ink = darken(hex2rgb("#6B5545"), 1.0)
    for _ in range(random.randint(2, 4)):
        x0 = random.uniform(0.1, 0.85) * w
        y0 = random.uniform(0.1, 0.85) * h
        r = random.uniform(0.06, 0.18) * w
        start = random.uniform(0, 360)
        dd.arc([x0 - r, y0 - r, x0 + r, y0 + r], start, start + random.uniform(60, 200),
               fill=ink + (random.randint(50, 90),), width=max(2, int(w * 0.003)))
    for _ in range(random.randint(5, 11)):
        cx = random.uniform(0.05, 0.95) * w
        cy = random.uniform(0.05, 0.95) * h
        r = random.uniform(0.004, 0.011) * w
        dd.ellipse([cx - r, cy - r, cx + r, cy + r], fill=ink + (random.randint(40, 85),))
    img.alpha_composite(detail)

    # 纸纤维 + 轻微做旧
    f = fiber(w, h, amount=random.uniform(4, 6))
    img = Image.blend(img.convert("RGB"), f, 0.055)
    img = img.convert("RGBA")
    img.alpha_composite(vignette(w, h, strength=random.randint(18, 34)))
    out = img.convert("RGB")
    out = ImageEnhance.Color(out).enhance(1.12)
    out = ImageEnhance.Contrast(out).enhance(1.03)
    out.save(path, "JPEG", quality=88, optimize=True, progressive=True)


def main():
    sizes = [(1200, 1500), (1200, 1500), (1400, 1050), (1080, 1080)]
    count = 0
    idx = 0
    while count < 34:
        pal = PALETTES[idx % len(PALETTES)]
        kind = KINDS[idx % len(KINDS)]
        w, h = sizes[idx % len(sizes)]
        name = "m%02d.jpg" % (count + 1)
        make_photo(os.path.join(DEMO, name), w, h, pal, kind, idx)
        count += 1
        idx += 1
        if idx % len(KINDS) == 0:
            random.shuffle(KINDS)

    # 纸纹（可平铺）
    size = 512
    base = np.zeros((size, size, 3), float)
    base[..., 0] = 255
    base[..., 1] = 248
    base[..., 2] = 237
    grain = np.random.normal(0, 4.2, (size, size, 1))
    base += grain
    for _ in range(900):
        x, y = random.randrange(size), random.randrange(size)
        length = random.randint(4, 26)
        ang = random.uniform(0, math.pi)
        for t in range(length):
            xx = int(x + math.cos(ang) * t) % size
            yy = int(y + math.sin(ang) * t) % size
            base[yy, xx] -= random.uniform(1.5, 5.5)
    paper = Image.fromarray(np.clip(base, 0, 255).astype(np.uint8), "RGB")
    paper.save(os.path.join(TEX, "paper.png"), optimize=True)

    # 柔和光斑（装饰用）
    g = Image.new("RGBA", (600, 600), (0, 0, 0, 0))
    dd = ImageDraw.Draw(g)
    for i in range(20, 0, -1):
        rr = 300 * i / 20
        dd.ellipse([300 - rr, 300 - rr, 300 + rr, 300 + rr],
                   fill=(255, 236, 200, int(2.4 * (20 - i))))
    g.filter(ImageFilter.GaussianBlur(40)).save(os.path.join(TEX, "glow.png"))
    print("assets ok:", count, "photos")


if __name__ == "__main__":
    main()

