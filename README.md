# 观狐手帐

在手机上看狐狸的网页：赤狐、白狐（北极狐）、耳廓狐的照片画册，三种狐狸的档案，几篇小知识。

- iPhone：用 Safari 打开 → 分享 → 添加到主屏幕。
- 收藏只存在本机 localStorage，可在“我的”里导出 / 导入 JSON。
- “我的 → 保存全部照片”把所有照片存进浏览器缓存，没有网络时也能看。

纯静态，无构建步骤：改完页面后运行一次本机脚本 `reading/wenkai/refresh.py`，它按内容更新 `fonts/` 和 `sw.js` 里的版本号（照片缓存 `fox-album-img` 不随版本删除）；推送到 `main` 后 GitHub Actions 自动发布。

## 换照片

1. 改 `tools/picks.json`（每条：编号、种类、Commons 文件名、标签、说明）。
2. `python3 tools/photos.py`：下载缺的照片，缩小到长边 1280 px 和 400 px 缩略图，并把清单写进 `index.html` 与 `photos.json`。需要 Pillow。
3. 删掉的照片要手动从 `img/` 里删除。

`tools/` 只在本机用，不发布。

## 来源与许可

- 照片：Wikimedia Commons，各自按 CC BY / CC BY-SA / CC0 / 公有领域使用，仅缩小尺寸。作者、许可和原图链接见 `photos.json` 与页面“我的 → 照片、资料与字体来源”。
- 资料：英文维基百科 Red fox、Arctic fox、Fennec fox 条目（2026-12-15 查阅）；2021 年《国家重点保护野生动物名录》。
- 字体：霞鹜文楷 GB 屏幕阅读版（`lxgw-wenkai-screen-web` 拆分版），SIL OFL 1.1，见 `licenses/`。
