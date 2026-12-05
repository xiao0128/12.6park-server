# -*- coding: utf-8 -*-
"""把导出目录里写死的绝对路径加上 basePath（GitHub 项目页需要）

Next 只会给 _next 资源和自己生成的链接加前缀，
我们数据里写死的 /api/uploads/...、/illust/...、/demo/...、/texture/... 不会自动加，
这里统一处理 html / css / txt。
"""
import os
import sys

PREFIXES = ["/api/", "/demo/", "/illust/", "/texture/"]


def fix_text(s: str, base: str) -> str:
    for p in PREFIXES:
        for q in ('"', "'", "("):
            s = s.replace(q + p, q + base + p)
    # 源码里手写的 <a href="/park/...">
    s = s.replace('href="/park', 'href="' + base + '/park')
    return s


def main():
    base = (sys.argv[1] if len(sys.argv) > 1 else "/12.6-").rstrip("/")
    if not base:
        print("no base path")
        return
    root = "out"
    changed = 0
    for dirpath, _dirs, files in os.walk(root):
        for name in files:
            if not name.lower().endswith((".html", ".css", ".txt", ".js")):
                continue
            path = os.path.join(dirpath, name)
            try:
                with open(path, "r", encoding="utf-8") as f:
                    old = f.read()
            except (UnicodeDecodeError, OSError):
                continue
            new = fix_text(old, base)
            if new != old:
                with open(path, "w", encoding="utf-8") as f:
                    f.write(new)
                changed += 1
    print(f"prefix {base} applied to {changed} files")


if __name__ == "__main__":
    main()
