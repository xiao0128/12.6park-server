# -*- coding: utf-8 -*-
"""把 out/ 拍平：所有文件放同一层，不要任何文件夹（方便 GitHub 网页上传）

用「已知路径全量替换」的做法，不用正则，避免把路径替换坏。
"""
import io
import os
import re

BASE = "/12.6-"
OUT = "out"
TEXT_EXT = (".html", ".txt", ".js", ".css", ".json", ".svg", ".webmanifest")

INJECT = """<script>(function(){var B="%s";document.addEventListener("click",function(e){var t=e.target;while(t&&t!==document){if(t.tagName==="A"){var h=t.getAttribute("href")||"";if(h.indexOf(B+"/")===0&&(h.slice(-5)===".html"||h.indexOf(".html?")>0||h===B+"/")){e.preventDefault();e.stopPropagation();window.location.href=h;}return;}t=t.parentNode;}},true);})();</script>"""



def target_name(rel: str) -> str:
    parts = rel.split("/")
    if len(parts) == 1:
        return parts[0]
    if parts[-1] == "index.html":
        return "-".join(parts[:-1]) + ".html"
    return "-".join(parts)


def main(out_dir=OUT):
    files = []
    for dirpath, _dirs, names in os.walk(out_dir):
        for n in names:
            full = os.path.join(dirpath, n)
            rel = os.path.relpath(full, out_dir).replace("\\", "/")
            files.append(rel)

    # 旧绝对路径 -> 新绝对路径
    repl = {}
    for rel in files:
        new = target_name(rel)
        if new == rel:
            continue
        repl[BASE + "/" + rel] = BASE + "/" + new
        # 有些地方存的是不含 base 的绝对路径（如音乐、RSC 里的 JSON）
        repl["/" + rel] = BASE + "/" + new
        # 目录形式（页面）
        if rel.endswith("/index.html"):
            dir_rel = rel[: -len("index.html")]  # park/ferris/
            repl[BASE + "/" + dir_rel] = BASE + "/" + new
            repl[BASE + "/" + dir_rel.rstrip("/")] = BASE + "/" + new
    # 根路径保持 /12.6-/ 不动（GitHub Pages 会自动给 index.html）

    # 长的先匹配；并要求替换点右侧是引号/括号/空白/结尾，避免 "park" 吃掉 "park-ferris"
    keys = sorted(repl.keys(), key=len, reverse=True)
    boundary = r"""(?=["'\\?#)\s]|$)"""
    pattern = re.compile("(" + "|".join(re.escape(k) for k in keys) + ")" + boundary)

    changed = 0
    for rel in files:
        if not rel.lower().endswith(TEXT_EXT):
            continue
        path = os.path.join(out_dir, rel)
        try:
            s = io.open(path, encoding="utf-8").read()
        except (UnicodeDecodeError, OSError):
            continue
        old = s
        s = pattern.sub(lambda m: repl[m.group(1)], s)
        # webpack runtime 里拼接的相对路径
        s = s.replace('"static/chunks/"', '"_next-static-chunks-"')
        s = s.replace("'static/chunks/'", "'_next-static-chunks-'")
        s = s.replace('"static/css/"', '"_next-static-css-"')
        s = s.replace("'static/css/'", "'_next-static-css-'")
        s = s.replace(BASE + '/_next/"', BASE + '/"')
        if rel.lower().endswith(".html") and "</body>" in s:
            s = s.replace("</body>", (INJECT % BASE) + "</body>", 1)
        if s != old:
            io.open(path, "w", encoding="utf-8").write(s)
            changed += 1

    # 搬文件
    for rel in files:
        new = target_name(rel)
        if new == rel:
            continue
        src = os.path.join(out_dir, rel)
        dst = os.path.join(out_dir, new)
        if os.path.abspath(src) != os.path.abspath(dst):
            os.replace(src, dst)

    # 删空目录
    for dirpath, _dirs, _names in os.walk(out_dir, topdown=False):
        if os.path.abspath(dirpath) == os.path.abspath(out_dir):
            continue
        try:
            os.rmdir(dirpath)
        except OSError:
            pass

    left = [d for d in os.listdir(out_dir) if os.path.isdir(os.path.join(out_dir, d))]
    print(f"改写了 {changed} 个文本文件")
    print("剩余文件夹:", left)
    print("文件数:", len([f for f in os.listdir(out_dir) if os.path.isfile(os.path.join(out_dir, f))]))


if __name__ == "__main__":
    main()
