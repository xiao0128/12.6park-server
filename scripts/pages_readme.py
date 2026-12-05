# -*- coding: utf-8 -*-
"""生成压缩包里的中文上传说明（脚本用 UTF-8，避免 PowerShell 5.1 读中文出错）"""
import io
import os

README = """小猪与蜜蜂的游乐园 · GitHub Pages 版
=====================================

仓库名：12.6-
上线地址：https://<你的GitHub用户名>.github.io/12.6-/

怎么上传
--------
1. 打开仓库 12.6- 的页面 → Add file → Upload files

2. 把压缩包里**所有文件和文件夹**拖进去：
   index.html、404.html、park/、api/、_next/、demo/、illust/、texture/
   还有隐藏文件 .nojekyll（少了它会白屏，务必一起传）

   注意：要传的是 out 目录里的**内容**，不是 out 这个文件夹本身。

3. 页面底部 Commit changes 提交

4. 仓库 → Settings → Pages
   Source: Deploy from a branch
   Branch: main    目录: /(root)    → Save

5. 等 1-2 分钟，打开：
   https://<你的GitHub用户名>.github.io/12.6-/

注意
----
· 这个包已经按 /12.6-/ 路径做过适配，不要改仓库名，改了路径会错。
  要换名字的话告诉我，我重新打一个包。

· 单文件都小于 25MB，可以直接用网页上传；
  如果 GitHub 提示文件太多，分批传也可以（先传 _next 和 api 这两个大目录）。

· 这是静态版：所有页面、照片、视频、音乐、3D 都能看；
  「后台、投信、勾选清单」需要服务器，静态版点不了。

· 进门口令：20041028
"""

path = os.path.join("out", "上传说明-README.txt")
with io.open(path, "w", encoding="utf-8-sig") as f:
    f.write(README)
print("readme written:", path)
