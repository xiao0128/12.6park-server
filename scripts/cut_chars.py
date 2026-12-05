"""从设定图抠出干净的透明角色图（第二版）。

思路：
1. 先按"离白色的距离"做软键控，得到自然抗锯齿的边；
2. 用较硬阈值取最大连通块作为身体，保证主体不透明；
3. 底部"中性且亮"的地面投影直接抹零（角色是粉/黄/黑，不受影响）；
4. 翅膀这类半透明白色保留为半透明，符合真实观感。
"""
import os
from collections import deque

import numpy as np
from PIL import Image, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "public", "illust")

SRC = {
    "pig": r"C:\Users\21439\.dsh\attachments\v1\objects\c5\c56147b1905b1a49ce7eb4decb4491a35509c7718123aad67368978fbf7be4a0",
    "bee": r"C:\Users\21439\.dsh\attachments\v1\objects\22\2223d588c3d6783ace83789846633b6a0fa9373c1f9c6a224e445f926e182fae",
}


def flood(mask: np.ndarray, seeds):
    H, W = mask.shape
    seen = np.zeros((H, W), bool)
    q = deque()
    for y, x in seeds:
        if 0 <= y < H and 0 <= x < W and mask[y, x]:
            q.append((y, x))
    while q:
        y, x = q.popleft()
        if seen[y, x] or not mask[y, x]:
            continue
        seen[y, x] = True
        if y: q.append((y - 1, x))
        if y < H - 1: q.append((y + 1, x))
        if x: q.append((y, x - 1))
        if x < W - 1: q.append((y, x + 1))
    return seen


def largest_component(mask: np.ndarray):
    H, W = mask.shape
    seen = np.zeros((H, W), bool)
    best, best_area = None, 0
    for y in range(0, H, 2):
        for x in range(0, W, 2):
            if mask[y, x] and not seen[y, x]:
                comp = flood(mask, [(y, x)])
                seen |= comp
                area = int(comp.sum())
                if area > best_area:
                    best_area, best = area, comp
    return best if best is not None else mask


def cut(name: str, src: str):
    im = Image.open(src).convert("RGB")
    w, h = im.size
    crop = im.crop((0, 0, int(w * (0.352 if name == "bee" else 0.325)), h))

    rgb = np.asarray(crop).astype(np.int16)
    H, W = rgb.shape[:2]
    mn = rgb.min(axis=2)
    sat = rgb.max(axis=2) - mn
    d = 255 - mn  # 离白色多远

    # 0) 逐行估计背景色（左右边缘取样），消除白色渐变与噪点
    edge = rgb[:, :30]
    bg_row = np.median(edge, axis=1)  # (H, 3)
    diff = np.abs(rgb - bg_row[:, None, :]).max(axis=2)

    # 1) 软键：边缘自然过渡
    alpha = np.clip((diff - 4) / 11.0, 0, 1)

    # 2) 地面投影：底部的中性亮像素直接抹掉
    band = np.zeros((H, W), bool)
    band[int(H * 0.78):] = True
    floor_shadow = band & (sat <= 55) & (mn >= 172)
    alpha[floor_shadow] = 0

    # 3) 主体不透明（硬阈值最大连通块，内部空洞填实）
    solid = largest_component(diff > 18)
    inner = ~solid
    outside = flood(inner, [(0, 0), (H - 1, 0), (0, W - 1), (H - 1, W - 1)])
    solid = solid | (inner & ~outside)
    alpha[solid & ~floor_shadow] = 1

    # 5) 清掉与主体不相连的零星残块
    blobs = diff > 4
    seen = np.zeros((H, W), bool)
    keep = np.zeros((H, W), bool)
    for y in range(0, H, 2):
        for x in range(0, W, 2):
            if blobs[y, x] and not seen[y, x]:
                comp = flood(blobs, [(y, x)])
                seen |= comp
                if comp.sum() >= 420:
                    keep |= comp
    alpha = np.where(keep, alpha, 0)

    # 6) 只在主体的包围盒内保留，彻底清掉游离碎屑
    main = largest_component(keep)
    ys, xs = np.where(main)
    if len(ys):
        pad = 8
        y1, y2 = max(0, ys.min() - pad), min(H, ys.max() + pad)
        x1, x2 = max(0, xs.min() - pad), min(W, xs.max() + pad)
        box = np.zeros((H, W), bool)
        box[y1:y2, x1:x2] = True
        alpha = np.where(box, alpha, 0)

    a = (alpha * 255).astype(np.uint8)
    a = np.asarray(Image.fromarray(a, "L").filter(ImageFilter.GaussianBlur(0.6)))

    rgba = np.dstack([rgb.astype(np.uint8), a])
    out = Image.fromarray(rgba, "RGBA")

    bbox = out.split()[3].getbbox()
    out = out.crop(bbox)
    scale = 760 / out.height
    out = out.resize((max(1, int(out.width * scale)), 760), Image.LANCZOS)

    path = os.path.join(OUT, f"{name}.png")
    out.save(path)
    print(name, out.size)


for n, p in SRC.items():
    cut(n, p)
