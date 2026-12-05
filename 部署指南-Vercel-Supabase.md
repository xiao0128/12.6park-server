# 小猪与蜜蜂的游乐园 · 部署到 Vercel + Supabase（有后端，能收留言、能上传）

> 这套配置部署完，你会得到：
> - 一个 **https 网址**（手机能打开，能发朋友圈）
> - 一个 **在线后台** `/admin`，改文字、传照片、看留言、看访问记录
> - **访客上传**：甜品站底部「你也可以放一张进来」真的能用
> - 数据存在 Supabase（免费额度够用），照片存在 Supabase Storage

---

## 第 0 步：准备（5 分钟）

1. 注册 [GitHub](https://github.com)（你已有）
2. 注册 [Vercel](https://vercel.com)（用 GitHub 登录）
3. 注册 [Supabase](https://supabase.com)（用 GitHub 登录）

---

## 第 1 步：建 Supabase 项目和数据库（5 分钟）

1. Supabase → **New project**
   - Name：`piggy-park`
   - Database Password：随便设一个**记下来**
   - Region：选 `Southeast Asia (Singapore)`
2. 建好后进 **SQL Editor**，把本仓库 `supabase/schema.sql` 的内容整段粘贴，点 **Run**
3. 进 **Project Settings → API**，记下两个值：
   - `Project URL`（形如 `https://abcd1234.supabase.co`）
   - `service_role` 那一串 key（**不是 anon key**，别搞错）

---

## 第 2 步：把源码放到 GitHub（3 分钟）

1. 把你下载的 **游乐园-服务器版源码.zip** 解压
2. 在 GitHub 新建仓库，例如 `park-server`（Private 也可以，Vercel 能读私库）
3. 把解压出来的文件全部上传（同样要带 `.gitignore` 这类隐藏文件）

> 注意：这个仓库和之前那个只放静态文件的 `12.6-` 是**两个不同的仓库**，
> `12.6-` 继续留作静态备份就行。

---

## 第 3 步：把现有照片/视频/音乐搬上 Supabase（关键，5 分钟）

Vercel 没有硬盘，原来的 `/api/uploads/xxx.jpg` 会 404，
所以要把本地 `data/uploads` 里 111 个文件传到 Storage，并把数据里的地址换成 Supabase 的公网地址。

在你的电脑上（源码目录里）：

```powershell
# 1) 装依赖（只需一次）
pnpm install

# 2) 设环境变量（把两个值换成你自己的）
$env:SUPABASE_URL="https://abcd1234.supabase.co"
$env:SUPABASE_SERVICE_KEY="你的 service_role key"

# 3) 跑迁移：上传文件 + 改写数据 + 写入数据库
node scripts/migrate-to-supabase.mjs
```

看到 `完成：111 个文件已上传` 就说明成功了，打开 Supabase → Storage → uploads 能看到文件。

---

## 第 4 步：部署到 Vercel（3 分钟）

1. Vercel → **Add New → Project** → 选中 `park-server` 仓库 → **Import**
2. Framework 会自动识别为 Next.js，不用改 Build 命令
3. 展开 **Environment Variables**，加这几条（Production + Preview 都勾）：

| Key | Value |
| --- | --- |
| `SUPABASE_URL` | 你的 Project URL |
| `SUPABASE_SERVICE_KEY` | 你的 service_role key |
| `SUPABASE_BUCKET` | `uploads` |
| `PARK_SECRET` | 随便一串长随机字符（例如 32 位字母数字） |

4. 点 **Deploy**，等 1–2 分钟
5. 得到网址 `https://park-server-xxx.vercel.app`

---

## 第 5 步：验收

打开网址：

- 输口令 `20041028` 能进 ✅
- 照片、视频、音乐都能显示 ✅
- 打开 `/admin`，用 `20041028bee` 登录：
  - 「照片素材」能看到全部照片，能上传新的
  - 「留言」能看到访客发的信 ✅
  - 「一百件小事」改完自动保存 ✅
- 甜品站底部「你也可以放一张进来」传一张图 → 后台「照片素材」里出现 ✅

---

## 以后改内容

直接打开线上 `/admin` 改就行，**即时生效，不用再打包上传**。
（这才是你最开始想要的效果：有后端，改完网页就变。）

---

## 常见问题

**Q：Vercel 免费版够吗？**
A：个人站点够用：100GB 流量/月。Supabase 免费版：500MB 数据库 + 1GB 存储。
你们的照片如果超过 1GB，Supabase 存储要升到 Pro（$25/月），或者把视频传到别的地方。

**Q：忘记了口令怎么办？**
A：Supabase → Table Editor → park_state → data → 找 `config.password` / `config.admin_password`。

**Q：为什么不能在 Vercel 上直接用 `data/store.json`？**
A：Vercel 的服务器文件是只读的，重启就还原。所以数据必须放 Supabase。

**Q：之前的 GitHub Pages 静态版还要吗？**
A：可以留着当备份，但内容不会再自动同步；以后都以 Vercel 这个为准。
