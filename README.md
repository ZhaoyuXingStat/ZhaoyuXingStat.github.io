# Zhaoyu Xing · 个人主页 V2

用于现有 `https://zhaoyuxingstat.github.io/` 的可编辑网站项目。学术主页在 `/`，摄影页面在 `/photography/`；通过 GitHub Actions 构建并发布到 GitHub Pages。

**你已经发布过上一版，请从 [更新已上线网站](docs/更新已上线网站.md) 开始，继续使用现有仓库，不用重新创建。** 日常操作见 [内容维护手册](docs/内容维护手册.md) 和 [摄影维护](docs/摄影维护.md)。

本次核对现有主页仓库默认分支为 **`master`**。旧的独立摄影站仍在发布 `/photography/`；更新教程包含将该网址切换到 V2 图库的完整步骤，并保留独立摄影仓库文件。

## 平时只需要维护这些内容

| 要改什么 | 改哪里 |
| --- | --- |
| 个人介绍、职位、邮箱和链接 | [`content/profile.json`](content/profile.json) |
| 研究分组和关联论文 | [`content/research.json`](content/research.json) |
| 全部论文、预印本、作者、年份和链接 | [`content/publications.json`](content/publications.json) |
| 课程、竞赛指导和教材助教经历 | [`content/teaching.json`](content/teaching.json) |
| 学术报告 | [`content/talks.json`](content/talks.json) |
| 摄影作品 | [`content/photos/`](content/photos/) 中一张命名好的图片 |
| 头像 | [`content/profile/zhaoyu-xing.jpg`](content/profile/zhaoyu-xing.jpg) |
| 研究装饰图（PNG） | [`content/research/`](content/research/) |

照片命名示例：`2025-12__Los-Angeles__01.jpg`。文件名中填写日期、地点和编号，上传到 `content/photos/` 后自动生成图片尺寸和图库。只知道年份时用 `2025__Tibet__01.jpg`，不需要为了上传补猜月份，也不需要另填照片 JSON。

JSON 可在 GitHub 网页点击铅笔直接编辑，照片可在 `content/photos/` 页面使用 **Add file → Upload files**。提交到默认分支后自动发布。字段含义、完整示例和按钮步骤见 [内容维护手册](docs/内容维护手册.md)。

V2 检查数据结构、链接、条目关联和图片资源，允许正常更新内容。`content/legacy/` 是旧站归档，`content/photos-legacy-links.json` 只用于兼容旧图片地址；日常维护不用修改归档、哈希或校验代码。

## 在电脑预览

使用 Node.js 22（至少 22.12），在包含 `package.json` 的目录运行：

```bash
npm ci
npm run dev
```

浏览器打开终端给出的本地网址。停止按 `Control + C`，不要双击源码 `index.html` 预览。

发布前查看构建结果：

```bash
npm run build
npm run preview
```

## 更新到 GitHub

克隆或同步现有仓库，保存上一版备份，保留原 `.git`，把本源码目录**里面的文件**放入仓库根目录，Commit 并 Push。源码包解压后不能直接 Push，也不要把 ZIP 本身上传成网站。

Pages Source 使用 **GitHub Actions**。项目已有 [部署 workflow](.github/workflows/pages.yml)，不要再添加另一份 Pages/Jekyll 模板。默认分支为 `main` 或 `master` 时，Push 会执行 `npm ci` 和 `npm run build`，然后发布 `dist/`；无需手工提交 `dist/`、`node_modules/` 或生成的图片目录。

如果上一版使用 `static-pages` 直接发布，需要切回 Actions 并启用 workflow。备份、完整替换、切换发布来源和回滚步骤均已写入 [更新教程](docs/更新已上线网站.md)。

研究装饰图用于表达主题，不代表论文实验结果。教学经历中的角色按本人确认填写；未提供的信息保留为空，课程链接目前留空。
