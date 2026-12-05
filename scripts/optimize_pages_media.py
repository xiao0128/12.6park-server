# -*- coding: utf-8 -*-
"""把静态包里的图片/视频压小，方便通过 GitHub 网页上传（单文件 25MB 限制）"""
import io
import os
import subprocess

import imageio_ffmpeg
from PIL import Image

UP = os.path.join("out", "api", "uploads")
IMG_EXT = (".jpg", ".jpeg", ".png", ".webp")
VID_EXT = (".mp4", ".webm", ".mov", ".m4v")

MAX_IMG_SIDE = 2000
IMG_QUALITY = 84
VIDEO_MAX_MB = 12
TARGET_W = 1280

ffmpeg = imageio_ffmpeg.get_ffmpeg_exe()


def shrink_image(path):
    before = os.path.getsize(path)
    if before < 1.2 * 1024 * 1024:
        return 0
    try:
        im = Image.open(path)
        im.load()
    except Exception:
        return 0
    fmt = im.format
    w, h = im.size
    scaled = im
    if max(w, h) > MAX_IMG_SIDE:
        k = MAX_IMG_SIDE / float(max(w, h))
        scaled = im.resize((int(w * k), int(h * k)), Image.LANCZOS)
    if fmt in ("JPEG", "MPO"):
        scaled.convert("RGB").save(path, "JPEG", quality=IMG_QUALITY, optimize=True, progressive=True)
    elif fmt == "PNG":
        scaled.save(path, "PNG", optimize=True)
    elif fmt == "WEBP":
        scaled.save(path, "WEBP", quality=IMG_QUALITY, method=6)
    else:
        return 0
    after = os.path.getsize(path)
    return max(0, before - after)


def shrink_video(path):
    before = os.path.getsize(path)
    if before < VIDEO_MAX_MB * 1024 * 1024:
        return 0
    tmp = path + ".tmp.mp4"
    cmd = [
        ffmpeg, "-y", "-i", path,
        "-vf", f"scale='min({TARGET_W},iw)':-2",
        "-c:v", "libx264", "-preset", "veryfast", "-crf", "30",
        "-c:a", "aac", "-b:a", "96k",
        "-movflags", "+faststart",
        tmp,
    ]
    r = subprocess.run(cmd, capture_output=True)
    if r.returncode != 0 or not os.path.exists(tmp):
        if os.path.exists(tmp):
            os.remove(tmp)
        return 0
    after = os.path.getsize(tmp)
    if after < before:
        os.replace(tmp, path)
        return before - after
    os.remove(tmp)
    return 0


def main():
    if not os.path.isdir(UP):
        print("no uploads dir")
        return
    saved = 0
    files = sorted(os.listdir(UP))
    for name in files:
        p = os.path.join(UP, name)
        if not os.path.isfile(p):
            continue
        ext = os.path.splitext(name)[1].lower()
        try:
            if ext in IMG_EXT:
                got = shrink_image(p)
            elif ext in VID_EXT:
                got = shrink_video(p)
            else:
                got = 0
        except Exception as e:
            print("skip", name, e)
            continue
        if got:
            saved += got
            print(f"  {name}: -{got/1024/1024:.1f}MB")
    total = sum(os.path.getsize(os.path.join(UP, f)) for f in os.listdir(UP) if os.path.isfile(os.path.join(UP, f)))
    biggest = max(os.path.getsize(os.path.join(UP, f)) for f in os.listdir(UP) if os.path.isfile(os.path.join(UP, f)))
    print(f"uploads 现在共 {total/1024/1024:.1f}MB，最大单文件 {biggest/1024/1024:.1f}MB，共省 {saved/1024/1024:.1f}MB")


if __name__ == "__main__":
    main()
