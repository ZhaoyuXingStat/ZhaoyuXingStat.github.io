# Zhaoyu Xing · 个人主页项目

这是用于 `https://zhaoyuxingstat.github.io/` 的可编辑源码项目，采用 React、TypeScript 和 Vite，构建后为 GitHub Pages 可发布的静态网站。主页面位于 `/`，摄影页面位于 `/photography/`。

**第一次发布请直接阅读：[GitHub Pages 完整中文发布教程](docs/GITHUB_PAGES_发布教程.md)。** 教程包含旧网站备份、GitHub Desktop 图形界面操作、上传、故障排查、回滚以及静态成品包备用路线。

## 交付和内容维护

- 本目录是源码包；将本目录里面的文件放入现有 `ZhaoyuXingStat.github.io` 仓库的根目录。保留克隆仓库已有的 `.git`，包含本项目的 `.github` 和 `.gitignore`，不要再套一层同名文件夹。
- 与源码包同时交付的 `static-site.zip` 是已经构建的网页文件，按教程中的备用路线使用；不要把它提交到源码仓库根目录。
- 学术文本和超链接维护入口是 [`content/site.json`](content/site.json)，`src/data/site.ts` 加载这份数据。本次迁移冻结旧网站文字及链接；审核结论和保留事项见 [`CONTENT_REVIEW.md`](CONTENT_REVIEW.md)，旧源文件归档位于 [`content/legacy/`](content/legacy/)。后续主动更新学术内容时，需要核对来源并同步经本人确认的内容基线，保留旧归档，不要删除校验来跳过差异。
- [`content/research/`](content/research/) 存放研究主题装饰图。概念图不是论文中的结果图，不作为研究发现的证据。
- [`content/photos/originals/`](content/photos/originals/) 存放摄影源图，[`content/photos.json`](content/photos.json) 存放标题、说明和排序等信息。
- [`content/profile/`](content/profile/) 存放头像；[`public/`](public/) 中的其他静态文件会直接进入发布结果。

## 在电脑上预览

安装 Node.js 22 的最新维护版本（至少 22.12）。在本目录打开终端，依次执行：

```bash
npm ci
npm run dev
```

在浏览器打开终端显示的本地网址。停止服务按 `Control + C`。不要通过双击 `index.html` 预览源码。

发布前查看构建结果：

```bash
npm run build
npm run preview
```

`npm run build` 自动生成图片衍生文件、运行 `content:check` 核对冻结的旧站内容、执行 TypeScript 检查、构建到 `dist/` 并执行构建校验。构建成功不等于每个外部网站都可访问，外链保留事项见内容审核记录。

## 自动发布

[`.github/workflows/pages.yml`](.github/workflows/pages.yml) 使用 Node.js 22 执行 `npm ci` 与 `npm run build`，上传 `dist/`，再部署到 GitHub Pages。它监听 `main` 和 `master`，只允许其中的仓库默认分支实际部署，也支持在 Actions 页面手动启动。

仓库的 **Settings → Pages → Source** 必须设为 **GitHub Actions**。已有 workflow，无须另建 Jekyll 或 Static HTML 模板。项目 `base: '/'` 及站内路径对应当前账号的根站点；不要直接改成普通项目仓库名后发布到子路径。

提交 `package-lock.json`、`content/`、`scripts/` 和全部源码。`.gitignore` 已排除 `node_modules/`、`dist/`、`public/generated/`、`public/photography/assets/images/`、`public/images/profile.jpg`、`artifacts/`。图片产物会在构建时重新生成，包括保留旧图片 URL 所需的 JPEG 副本。

## 添加一张摄影作品

本次审核版冻结旧站的 35 条摄影记录，新增或修改会触发内容校验。后续请提供准备公开的新图片、确认后的标题与说明；由维护者处理源图、完整链接与元数据，并同步新增内容的校验基线，同时保留旧站归档。仅拖入图片不会完成发布所需的内容更新。

维护脚本 `npm run photo:add -- "/absolute/path/to/new-photo.jpg"` 可处理方向、去除 EXIF/XMP/IPTC 等嵌入元数据并导入源图；它只负责图像导入，不能代替上述内容核对。确认新基线后再运行 `npm run build` 和 `npm run preview`。

构建自动生成不同尺寸的 WebP/AVIF 及兼容旧 URL 的图片，不要手工编辑生成目录。公开源码仓库中的源图文件本身也会公开，应只加入准备公开的作品。

## 出现问题

先按 [中文教程中的排查表](docs/GITHUB_PAGES_发布教程.md) 找到失败步骤。需要协助时提供失败步骤的报错文字、仓库地址和出问题的网页地址；不需要提供密码、验证码或 token。
