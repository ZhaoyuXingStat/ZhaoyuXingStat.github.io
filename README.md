# Zhaoyu Xing · 个人主页 V5

学术主页与摄影画廊共用一个可编辑项目：`/` 和 `/photography/`。V5 延续 V4 的学术内容，更新了画廊和首页精选。滚动可带动网络图与章节标线，开启系统的「减少动态效果」即可关闭。

先看 [更新已上线网站](docs/更新已上线网站.md)，画廊日常上传见 [画廊更新指南](docs/画廊更新指南.md)。2026-11-11 已核实：线上画廊已使用主页仓库中的新版代码，独立 `photography` 仓库未启用 Pages。

| 内容 | 编辑位置 |
| --- | --- |
| 个人介绍、职位、邮箱 | `content/profile.json` |
| 四个研究方向与正文引用 | `content/research.json` |
| 论文信息、摘要原文、配图 | `content/publications.json` |
| 10 门课程与课程内容 | `content/teaching.json` |
| 学术报告 | `content/talks.json` |
| 全部照片 | `content/photos/` |
| 主页精选照片、顺序及可选的 alt 文本 | `content/photography.json` |

完整字段说明见 [内容维护手册](docs/内容维护手册.md)。使用 Node.js 22（至少 22.12）在此目录运行：

```sh
npm ci
npm run dev
```

生产构建及预览：

```sh
npm run build
npm run preview
```

构建自动处理照片尺寸、画廊索引与兼容链接，检查 JSON、论文引用和资源完整性。GitHub Actions 已配置于 `.github/workflows/pages.yml`，向默认分支 `master` 推送后发布 `dist/`。也支持将默认分支改为 `main`。

上传源码时保留现有仓库 `.git`，把本目录里面的项目文件放到仓库根目录，包含 `.github`、`.gitignore` 和 `public/.nojekyll`。不要把 ZIP、外层交付目录、`node_modules`、`dist` 或生成的图片提交成源码。

交付根目录的“启动V5预览.command”可在 Mac 上启动已构建网页，不需要 npm 安装。直接双击网页 `index.html` 无法正确预览 React 网站。
