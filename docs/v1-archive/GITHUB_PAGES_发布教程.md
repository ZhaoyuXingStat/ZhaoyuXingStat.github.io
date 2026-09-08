# GitHub Pages 个人主页：完整逐步发布教程

本教程适用于 `https://zhaoyuxingstat.github.io/`。推荐使用 **GitHub Desktop + 项目源码 + GitHub Actions**：在电脑上复制文件，点击提交和上传，GitHub 自动生成网页。第一次发布不要求安装 Node.js；需要在电脑上预览和修改时再安装。

教程按 2026-09-07 查阅的 GitHub 官方文档编写，界面措辞可能随版本略有变化。文中的英文是需要点击的界面名称。

## 1. 先选对交付文件

| 交付文件 | 作用 | 使用方式 |
| --- | --- | --- |
| `ZhaoyuXingStat.github.io/` 源码目录及其源码 ZIP | 可编辑的网页、内容、图片和自动部署配置 | 推荐路线，按第 2–9 节操作 |
| `static-site.zip` | 已构建的网页文件 | 备用路线，按第 12 节操作 |
| `CONTENT_REVIEW.md` | 文本、链接与来源审核记录 | 发布前阅读，明确迁移范围和保留事项 |

ZIP 是运输包装。**先解压，再复制里面的文件；上传一个 ZIP 不会自动变成网站。**

几个词的意思：repository/repo 是“仓库”；branch 是版本分支；commit 是保存一次修改；push 是把本地提交传到 GitHub；Actions 是自动构建流程；Pages 是对外发布的网站。下文“本地仓库”指 Desktop 克隆到自己电脑的文件夹，不是交付的源码文件夹。

## 2. 确认旧站仓库，记录当前设置

1. 登录拥有旧网站的 GitHub 账号。
2. 打开 [现有主页仓库](https://github.com/ZhaoyuXingStat/ZhaoyuXingStat.github.io)，确认所有者是自己的账号。
3. 在 **Code** 页面左上角查看当前默认打开的分支，记下是 `master` 还是 `main`；必要时打开分支列表确认哪个带有 **default** 标记。下文统称“默认分支”。不需要为了套教程而改名。
4. 打开 **Settings → Pages**，保存截图，记下 **Source**、原发布分支、目录（`/(root)` 或 `/docs`）和自定义域名。若原来使用 GitHub Actions，还要记下旧部署 workflow 名称。
5. 若另有独立的 `photography` 仓库，也记录它的 Pages 设置，暂时保持现状。

现有主页能打开时，优先更新现有仓库。只有确认仓库不存在时才用第 10 节新建。个人站点使用 `<用户名>.github.io` 仓库，网站位于域名根目录；普通项目站点位于仓库名子路径。本项目按个人根站点编写。[官方：GitHub Pages 网站类型](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages)

## 3. 备份旧站，再用 Desktop 克隆

在旧仓库 **Code** 页面选择刚才记下的默认分支，点绿色 **Code → Download ZIP**。把下载文件改名为 `old-homepage-before-redesign-2026-09-07.zip`，放在项目目录之外。ZIP 保存当时的文件，不包含提交历史；完整历史仍保存在原仓库。[官方：下载源码归档](https://docs.github.com/en/repositories/working-with-files/using-files/downloading-source-code-archives)

然后建立一个 GitHub 备份分支：

1. 从 [GitHub Desktop 官网](https://desktop.github.com/) 安装软件。
2. 打开软件，用拥有旧网站的同一 GitHub 账号登录，按浏览器提示授权。
3. 点 **File → Clone Repository… → URL**，填入 `https://github.com/ZhaoyuXingStat/ZhaoyuXingStat.github.io.git`。
4. **Local Path** 选择电脑上的新目录，例如 `Documents/GitHub/` 下的新文件夹。不要覆盖已有工作目录，也不要选交付源码目录。点 **Clone**。[官方：Desktop 克隆仓库](https://docs.github.com/en/desktop/adding-and-cloning-repositories/cloning-and-forking-repositories-from-github-desktop)
5. Desktop 顶部 **Current Repository** 应为主页仓库。**Current Branch** 选择原默认分支，点 **Fetch origin**；若出现 **Pull origin**，再点它以同步。
6. 确认 **Changes** 没有个人未保存的修改。点 **Current Branch → New Branch**，命名为 `backup-before-redesign-2026-09-07`，基于当前默认分支创建。
7. 点 **Publish branch**，把备份分支保存到 GitHub。
8. 点 **Current Branch**，切回原 `master` 或 `main`。之后在默认分支修改，不要改备份分支。[官方：Desktop 创建、发布和切换分支](https://docs.github.com/en/desktop/making-changes-in-a-branch/managing-branches-in-github-desktop)

到这里，应有旧站 ZIP、GitHub 备份分支、Pages 设置截图、默认分支名称。第 9 节回滚会用到它们。

## 4. 把源码放到本地仓库根目录

1. Desktop 菜单点 **Repository → Show in Finder**，打开刚克隆的仓库。
2. Finder 按 **Command + Shift + .** 显示隐藏文件，应能看到 `.git`。它保存仓库连接和历史，必须保留。
3. 另开窗口，打开交付源码目录。里面应直接有 `package.json`、`src`、`content`、`public`、`scripts`、`.github` 等。
4. 确认第 3 节备份完成后，将本地克隆仓库里的旧文件移到仓库外的临时备份目录，**保留原 `.git`**。不要仅合并新旧文件夹，否则旧 Jekyll 文件和部署 workflow 可能残留。旧仓库若还放着其他独立项目或研究数据，先另行保存，确认它们是否仍需对外提供。
5. 把交付源码目录**里面的全部项目文件**复制到这个仓库根目录。包含隐藏的 `.github`、`.gitignore` 和 `public/.nojekyll`。不要复制其他来源的 `.git`。
6. 检查 `.github/workflows/`：本次部署保留交付的 `pages.yml`。旧站其他部署 workflow 应已移出，避免多个流程同时覆盖网站。
7. 若旧站有自定义域名，保留 Pages 设置中的正确域名，并将原 `CNAME` 文件内容放入本项目 `public/CNAME`。没有自定义域名则跳过。

正确结构如下：`package.json` 与 `.git` 在同一层。

```text
本地克隆仓库/
├── .git/                     ← 保留克隆生成的原目录
├── .github/workflows/pages.yml
├── .gitignore
├── package.json
├── package-lock.json
├── index.html
├── photography/index.html
├── src/
├── content/
├── public/
├── scripts/
├── docs/
└── README.md
```

如果变成 `本地克隆仓库/ZhaoyuXingStat.github.io/package.json`，就是多套了一层。把内层内容移到仓库根目录。

源码路线中**不要提交** `node_modules/`、`dist/`、`public/generated/`、`public/photography/assets/images/`、`public/images/profile.jpg`、`artifacts/` 或交付 ZIP。图片产物（包括兼容旧 URL 的 JPEG）由构建自动生成。必须提交 `package-lock.json`、`content/` 中的数据与图片源文件、`scripts/` 和隐藏的 `.github`。项目已有 `.gitignore`；Desktop Changes 不应列出上述排除目录。

## 5. 提交和上传

1. 回到 Desktop，确认顶部仍是主页仓库与原默认分支。
2. 打开 **Changes**。首次迁移会有很多新增、修改和删除。检查 `package.json`、`package-lock.json`、`.github/workflows/pages.yml`、`src/`、`content/`、`scripts/` 已包含，没有多套一层和依赖目录。
3. 左下角 **Summary** 填 `Replace homepage with audited redesign`，Description 可填 `Preserve legacy text and links; update layout and interactions.`。
4. 点 **Commit to master** 或 **Commit to main**，记住这次提交名。
5. 点顶部 **Push origin**。Commit 只保存在电脑，Push 才传到 GitHub。
6. 浏览器刷新仓库 Code 页面，确认根目录直接看到 `package.json`，打开 `.github/workflows/pages.yml` 确认文件存在。

若提示先 Pull，先同步远程；如出现看不懂的冲突，保留文件和报错，不要使用 Force push。若分支保护规则阻止直接 Push，在新分支提交后从 Desktop **Create Pull Request** 创建 PR，按仓库要求完成检查并合并到默认分支。

## 6. 设置 Pages，等待部署成功

1. 浏览器打开主页仓库 **Settings → Pages**。
2. **Build and deployment → Source** 选择 **GitHub Actions**。
3. 项目已提供 workflow，跳过页面建议的 Jekyll/Static HTML 模板，不要再生成第二份部署文件。[官方：设置 Pages 发布来源](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)
4. 打开 **Actions** 标签，左侧选 **Deploy to GitHub Pages**。
5. 查看最新运行。若第一次 Push 时 Pages 尚未设置好而失败，完成设置后进入失败运行，选 **Re-run all jobs**；也可在 workflow 首页点 **Run workflow**，选择默认分支并运行。
6. 等待 `build` 和 `deploy` 都显示绿色勾。前者安装依赖、生成图片、检查和构建，后者发布 `dist/` 内容。
7. 回到 **Settings → Pages**，点 **Visit site**，应打开 `https://zhaoyuxingstat.github.io/`。

workflow 监听 `main`、`master`，但只部署仓库默认分支。在其他分支手动运行会跳过，防止实验分支覆盖网站。若默认分支名不同，需要同步修改 `pages.yml` 中 `on.push.branches`。

本项目已配置 Pages 所需权限、`github-pages` 环境、产物上传及任务依赖；无需自己创建密钥或粘贴 token。[官方：自定义 Pages 工作流](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages)

## 7. 上线后检查

1. 在普通窗口和无痕窗口分别打开主页，排除旧缓存。
2. 缩窄电脑浏览器窗口，并在手机打开，检查菜单、文字和横向溢出。
3. 点击导航项，核对个人介绍、论文、经历、教学、报告的文字。
4. 打开论文、学术账号和邮件链接，核对完整地址。旧站本身失效的外链不会因重新部署自动恢复，处理时以内容审核记录为准。
5. 检查主题切换、列表交互、图片放大，以及放大时键盘左右键和 Esc。
6. 直接输入 `https://zhaoyuxingstat.github.io/photography/` 并刷新，确认能独立加载。

Push 后网站变更可能需要约 10 分钟才显示。持续不更新时，先检查最新部署是否成功、访问地址是否正确。[官方：查看已发布站点](https://docs.github.com/en/pages/getting-started-with-github-pages/creating-a-github-pages-site)

## 8. 仅在摄影页面仍是旧版时：处理独立摄影仓库

本项目将摄影页面放入主页构建产物。若账号下另有名为 `photography` 的仓库且仍发布 Pages，它的项目网址也可能是 `/photography/`，形成路径重叠。以实际页面判断，不要预先删除仓库。

若主页已更新，摄影页却仍是旧 UI：

1. 确认主页最新 `build`、`deploy` 都成功，本地预览或静态包中有 `photography/index.html`。
2. 打开**独立摄影仓库**的 **Settings → Pages**，保存其原 Source、分支、目录截图。注意不是主页仓库。
3. 若摄影仓库使用自定义 Actions，在它的 **Actions** 选中旧部署 workflow，右上角菜单点 **Disable workflow**，防止将来 Push 再次发布旧版。[官方：停用和启用 workflow](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/disable-and-enable-workflows)
4. 在摄影仓库 **Settings → Pages** 把 Source 设为 **Deploy from a branch**，Branch 选 **None**，点 **Save**。这会关闭该仓库的 Pages，仓库文件和历史仍保留。[官方：通过发布来源关闭 Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/deleting-a-github-pages-site)
5. 等待生效，再用无痕窗口开摄影网址。必要时重新运行**主页仓库**的部署。

这是依据两份部署可能占用同一路径作出的判断；本地文件无法确认账号上最终实际路由。若关闭后持续 404，记录两个仓库的地址和 Pages 设置，先按第 9 节恢复摄影旧设置，再针对实际配置排查。

## 9. 如何回滚到旧网站

### 撤回本次迁移提交

1. Desktop 选主页仓库和默认分支，确认没有未保存修改。
2. 点 **History**，找到 `Replace homepage with audited redesign`。
3. 右键该提交，点 **Revert Changes in Commit**，新增一次反向提交。
4. 点 **Push origin**。若迁移后另有几次关联修改，从最新开始依次撤回。[官方：Desktop 撤回提交](https://docs.github.com/en/desktop/managing-commits/reverting-a-commit-in-github-desktop)
5. **代码恢复后还必须恢复 Pages 设置**：按第 2 节截图恢复原 Source、发布分支、目录；若旧站用 Actions，确认旧 workflow 已恢复并触发部署。
6. 等旧站部署成功，用无痕窗口检查。

### 无法顺利撤回时，使用备份文件恢复

1. 将当前工作目录另外复制一份，保留尚未处理的修改。
2. 从 GitHub 分支选择器打开 `backup-before-redesign-2026-09-07`，下载它的 ZIP，或使用第 3 节的旧站 ZIP。
3. Desktop 回到原默认分支，打开本地仓库。保留 `.git`，把当前项目文件移到仓库外，将旧站 ZIP 解压后**里面的内容**复制到根目录，包括旧 `.github` 等隐藏文件。
4. Desktop 提交 `Restore previous homepage`，点 **Push origin**。
5. 按截图恢复旧 Pages 发布设置和 workflow，等部署完成后检查。

切换到备份分支并不等于回滚上线；正式网站由发布来源和部署流程决定。简单 Merge 备份分支到新版也未必撤销修改，因为旧提交通常已包含在新版历史中。

### 恢复独立摄影旧站

若执行过第 8 节，到**摄影仓库**按截图恢复原 Source、分支和目录。旧站使用 Actions 时重新启用对应 workflow 并运行；从分支发布时，可做一个小的有效提交触发新部署。已有文件不必再上传。[官方：重新启用 Pages 部署](https://docs.github.com/en/pages/getting-started-with-github-pages/unpublishing-a-github-pages-site)

## 10. 只有在主页仓库不存在时才新建

1. GitHub 右上角 **+ → New repository**。
2. Owner 选 `ZhaoyuXingStat`，Repository name 填小写 `zhaoyuxingstat.github.io`。若提示已存在，回第 2 节更新现有仓库。
3. 选择 **Public**，打开 **Add README**，点 **Create repository**。GitHub Free 发布 Pages 时仓库需为 Public。[官方：创建 Pages 仓库](https://docs.github.com/en/pages/getting-started-with-github-pages/creating-a-github-pages-site)
4. 用第 3 节的方法在 Desktop 克隆新仓库，记下默认分支，通常是 `main`。
5. 新仓库没有旧站，不需要旧站备份。其余按第 4–7 节：保留 `.git`，放源码，Commit、Push，设置 GitHub Actions，再检查。

当前项目路径及部分原站链接固定对应现有账号和根站点。换用户名或普通仓库名需要调整域名、路径和内容，不能只改仓库名。

## 11. 常见问题排查

| 现象 | 检查与处理 |
| --- | --- |
| Actions 没有 workflow | 检查根目录 `.github/workflows/pages.yml` 已 Push；显示隐藏文件，补齐 `.github`，消除套层目录 |
| 运行显示 `Skipped` | 选择仓库默认分支运行；其他分支不会部署 |
| 找不到 `package.json` 或 lock 文件 | 修正多套一层，并上传 `package-lock.json` |
| `npm ci` 提示 lock 不一致 | 若自己修改了依赖，在本地运行 `npm install`，检查构建，再将 `package.json` 和 lock 一起提交；首次使用原交付 lock |
| TypeScript 检查失败 | 查看报错文件与行号，修复修改，不要删除检查来跳过 |
| `content:check` 报内容或链接差异 | 本次交付冻结旧站内容；先查看报错差异，若是主动更新需核对来源并同步本人确认的基线，按下方维护说明处理 |
| 图片构建报 `ENOENT` | 补齐 `content/` 与 `scripts/`，检查文件名大小写与引用一致 |
| Configure Pages 报不存在或权限错误 | 在 Settings → Pages 选择 GitHub Actions，确认账号有设置权限，再重新运行 |
| Deploy 等待审批或分支被拒 | 查看 Settings → Environments → github-pages 的审批/分支规则，按仓库要求批准或允许默认分支 |
| 网站显示 README、旧 Jekyll 页或白屏 | 源码路线选择 GitHub Actions；查看最新绿色部署的 URL |
| 最新主页没有显示 | 看 Actions 是否成功，使用无痕窗口，等待发布完成 |
| 首页正常、摄影页仍旧版 | 按第 8 节检查独立摄影仓库是否占用同一路径 |
| CSS/图片 404 | 确认使用根站点仓库；静态路线中 `index.html`、`assets/` 位于发布根目录 |
| `npm: command not found` | 按第 13 节安装 Node.js，再重新打开终端 |

日志位置：**Actions → 对应运行 → 红色 job → 红色步骤**。需要协助时提供第一段明确报错、仓库地址和出问题的网页地址，不需要密码、验证码或 token。

## 12. 备用路线：上传已经构建的静态网页

这条路线使用 `static-site.zip`，GitHub 不需要运行 npm。以后修改内容需要重新构建并替换静态文件。两条发布路线一次选择一种。

已有旧站时仍先做第 2–3 节备份。推荐用独立的 `static-pages` 分支存放成品，默认分支保留源码：

1. Desktop 主页仓库中，确认修改都已提交，**Current Branch → New Branch** 创建 `static-pages`，基于当前默认分支。
2. 解压 `static-site.zip`，找到直接包含 `index.html`、`assets/`、`generated/`、`photography/` 的那一层。
3. Desktop **Repository → Show in Finder**。保留 `.git`，将当前工作目录其他内容移到仓库外临时文件夹，再复制上一步静态文件那一层的**全部内容**。显示隐藏文件，包含根目录 `.nojekyll`。
4. 当前分支根目录应直接有 `index.html`；不应保留源码 `.github/workflows/pages.yml`。不要放成 `dist/index.html`、`static-site/index.html`，不要上传 ZIP 本身。
5. Desktop 提交 `Publish prebuilt static homepage`，点 **Publish branch**，浏览器应能选择 `static-pages` 分支。
6. 若默认分支先前启用了 **Deploy to GitHub Pages** 自定义 workflow，在 **Actions** 选中它，右上角菜单点 **Disable workflow**，防止以后推送源码误覆盖静态部署。
7. **Settings → Pages → Source** 选择 **Deploy from a branch**，Branch 选 `static-pages`，目录选 **/(root)**，点击 **Save**。
8. Actions 中查看自动出现的 **pages build and deployment** 是否成功。这是 GitHub 的部署记录，无需另写 YAML。
9. 按第 7–8 节检查页面。使用自定义域名时，静态根目录还应有正确的 `CNAME`。

`.nojekyll` 跳过 Jekyll 处理，入口文件应位于所选发布目录顶层。[官方：入口与静态站点文件](https://docs.github.com/en/pages/getting-started-with-github-pages/creating-a-github-pages-site)

回到源码路线时：Desktop 切回默认分支，确认源码和 `pages.yml` 存在；Pages Source 改回 **GitHub Actions**；重新启用 **Deploy to GitHub Pages** 并在默认分支运行。`static-pages` 可保留作成品备份。

不建议在网页上批量上传本项目：图片较多，容易漏文件或隐藏文件；Desktop 更便于检查全部实际修改。

## 13. 以后修改、加照片和本地预览

推荐保留独立的源码工作目录。每次修改前 Desktop **Fetch origin → Pull origin**，确认在默认分支；修改并预览后，再 Commit 和 Push。

### 安装本地预览环境

1. 打开 [Node.js 官方下载页](https://nodejs.org/en/download)，选择 **22.x 最新维护版本**，安装适合 Mac 的版本。本项目至少需要 22.12；自动部署也使用 Node.js 22。
2. 重新打开终端，输入 `node --version`、`npm --version`，应显示版本号。
3. 输入 `cd `（末尾有空格），将包含 `package.json` 的**源码文件夹**从 Finder 拖入终端，再按回车。拖放可以避免中文和空格路径输入错误。
4. 依次运行：

```bash
npm ci
npm run dev
```

浏览器打开终端提供的网址，例如 `http://localhost:5173/`。保持终端运行；停止按 **Control + C**。不能双击源码 `index.html` 代替预览。

### 修改文字和链接

主要内容文件是 `content/site.json`，`src/data/site.ts` 加载它。用代码编辑器打开，修改时保留 JSON 的双引号、逗号和括号。论文完整文本存放在相应条目的 `citationHtml`，超链接也在原有 HTML 或 URL 字段中；不要只改屏幕上能看到的一部分而漏掉地址。

本次交付要求旧文和链接保持一致，`npm run content:check` 会把内容与保存的基线及旧源归档核对。以后本人决定新增论文、更新经历或修改照片说明时，这是一次新的内容修订：先整理确认后的文字和完整链接、记录来源，再同步更新维护数据及经本人确认的校验基线，保留 `content/legacy/` 中本次迁移的原始归档。不同类型的修订可能还需要调整 `scripts/validate-content.mjs` 的比较范围；可以把确认的修改交给维护者完成并检查。不要只改哈希、删除内容校验或让脚本自动接受全部差异。

首次发布无需改动这些数据或基线。装饰图、论文简称和图像推测均不能作为新增学术事实的来源。

改完执行：

```bash
npm run build
npm run preview
```

打开 preview 提供的网址检查构建结果，修复报错后再上传。Desktop 提交修改、**Push origin**，源码路线会自动重新发布。

### 加入摄影作品

本次审核版冻结旧站的 35 条摄影记录；新增、删除或更改旧说明都会触发内容校验。**仅拖入新图不会自动完成发布**。后续请准备新图片及确认后的标题、说明，交给维护者同步照片数据、完整链接和校验基线，保留旧源归档，不需要自己手动修改归档或编造元数据。地点和日期只填写自己确认的信息。

项目保留图像导入工具供维护时使用：`npm run photo:add -- "/absolute/path/to/new-photo.jpg"`。它处理方向、去除嵌入元数据并创建源图，后续仍要完成内容和基线更新。源图会进入公开仓库，只添加准备公开的作品。构建自动生成不同尺寸，不必自行制作缩略图。

获得确认后的更新版本，再运行 `npm run build`、`npm run preview` 检查新作品与完整链接，通过后 Commit、Push。不要为了让构建通过而删除内容校验。

研究装饰图放在 `content/research/`，替换时保留代码引用的文件名，或同步修改引用。装饰图用于视觉表达，不表示真实实验结果。

静态路线更新时，在独立的源码目录运行 `npm ci`、`npm run build`，然后将新 `dist/` **里面的内容**按第 12 节替换到 `static-pages` 分支根目录，再提交上传。不要直接编辑压缩后的 `assets/*.js`。
