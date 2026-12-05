# -*- coding: utf-8 -*-
"""对比上次发布的文件，只把「新建 / 改过」的文件放进更新包。

清单存在 data/published-manifest.json（路径 -> 指纹）。
第一次运行只建立基线，不生成更新包。
"""
import hashlib
import io
import json
import os
import shutil
import zipfile
from datetime import datetime

OUT = "out"
MANIFEST = os.path.join("data", "published-manifest.json")
PKG_DIR = "update_pkg"


def digest(path: str) -> str:
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def walk(root):
    result = {}
    for dirpath, _dirs, names in os.walk(root):
        for n in names:
            full = os.path.join(dirpath, n)
            rel = os.path.relpath(full, root).replace("\\", "/")
            result[rel] = full
    return result


def main():
    if not os.path.isdir(OUT):
        print("没有 out 目录，先跑 build-pages.ps1")
        return

    files = walk(OUT)
    current = {rel: digest(full) for rel, full in files.items()}

    if not os.path.exists(MANIFEST):
        io.open(MANIFEST, "w", encoding="utf-8").write(json.dumps(current, ensure_ascii=False, indent=1))
        print(f"已建立发布基线（{len(current)} 个文件）。")
        print("之后每次改动，再运行本脚本就只会生成差异更新包。")
        return

    try:
        old = json.load(io.open(MANIFEST, encoding="utf-8"))
    except Exception:
        old = {}

    changed = [rel for rel, h in current.items() if old.get(rel) != h]
    removed = [rel for rel in old if rel not in current]

    if not changed and not removed:
        print("没有检测到变化，不用更新。")
        return

    shutil.rmtree(PKG_DIR, ignore_errors=True)
    for rel in changed:
        dst = os.path.join(PKG_DIR, rel)
        os.makedirs(os.path.dirname(dst), exist_ok=True)
        shutil.copy2(files[rel], dst)

    stamp = datetime.now().strftime("%Y%m%d-%H%M")
    zip_name = f"更新包-{stamp}.zip"
    with zipfile.ZipFile(zip_name, "w", zipfile.ZIP_DEFLATED) as z:
        for rel in changed:
            z.write(os.path.join(PKG_DIR, rel), rel)

    note = (
        "这个更新包只包含改动过的文件，文件夹结构和线上保持一致。\n\n"
        "用法：\n"
        "1. 解压，得到若干文件和文件夹\n"
        "2. 打开仓库 → Add file → Upload files\n"
        "3. 把这些文件和文件夹拖进去（同名文件会被覆盖）→ Commit changes\n"
        "4. 等 1-2 分钟，Pages 自动重新部署\n"
    )
    with zipfile.ZipFile(zip_name, "a", zipfile.ZIP_DEFLATED) as z:
        z.writestr("更新说明.txt", note)

    io.open(MANIFEST, "w", encoding="utf-8").write(json.dumps(current, ensure_ascii=False, indent=1))

    print(f"更新包：{zip_name}")
    print(f"改动 {len(changed)} 个文件：")
    for rel in changed[:20]:
        print("   ", rel)
    if len(changed) > 20:
        print(f"    …… 还有 {len(changed) - 20} 个")
    if removed:
        print("以下文件线上还在，但本地已删除（需要手动去仓库删）：")
        for rel in removed[:10]:
            print("   ", rel)


if __name__ == "__main__":
    main()
