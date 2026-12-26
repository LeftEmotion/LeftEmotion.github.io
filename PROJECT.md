# yutsingleen.com 协作入口

网站由 Hexo 7.3.0 和 Fluid 1.9.7 构建，腾讯云 Nginx 提供服务。代码源是 [LeftEmotion/LeftEmotion.github.io](https://github.com/LeftEmotion/LeftEmotion.github.io/tree/hexo-source)。使用 GitHub 传递代码、提交和任务状态，无需发送补丁。没有跨工具聊天同步。

## 首次启动

独立目录分别检出 gpt 和 gemini。首次使用 Gemini 时，在希望保存项目的上级目录执行以下命令。目录已存在时先检查 git remote -v 和 git status，复用正确的仓库，不覆盖其他项目。GPT 在 GitHub 连接器上可直接读取并更新 gpt 分支。

```sh
git clone --branch gemini https://github.com/LeftEmotion/LeftEmotion.github.io.git yutsingleen-gemini
cd yutsingleen-gemini
git fetch origin
```

推荐与云端相同的 Node 22.22.0、pnpm 10.32.1。在仓库根目录执行以下命令，Windows 环境可用 pnpm.cmd。

```sh
pnpm install --frozen-lockfile --ignore-scripts
pnpm test
pnpm run clean
pnpm run build
pnpm run preview
```

访问 http://127.0.0.1:4000/ 。预览只读取网站已公开的五个 JSON 接口，没有 IBKR 或 GitHub 私人凭证。断网时动态数据可能不可用。改动后重新执行 build，删除或移动页面后先 clean。public 是生成目录，不能直接编辑。改依赖时同时审查锁文件。

## 谁改哪里

| 内容 | 路径 |
| --- | --- |
| 文章、图片、关于页 | source/_posts、source/images、source/about |
| 主题、站点配置 | _config.fluid.yml、_config.yml |
| 额外导航和页面结构 | site/nav.html、site/portfolio.html、site/moments.html、site/activity.html |
| 页面生成及首页注入 | scripts/recent-x.js、lib/recent-x.cjs |
| 投资组合及 QQQ | source/js/portfolio.js、source/css/portfolio.css |
| 近期动态和时间线 | source/js/moments.js、source/css/recent-x.css、source/css/extras.css |
| GitHub 动态 | source/js/activity.js、source/css/extras.css |
| 站内搜索、RSS 和页脚 | scripts/site-details.js、source/js/site-search.js、source/css/site-details.css |
| 首页昼夜、节日及季节接入 | HARBOR.md、scripts/harbor.js、site/harbor.html、source/js/harbor.js、source/css/harbor.css、source/js/seasons.js、scripts/site-details.js、source/css/site-details.css |
| 自定义光标 | source/mouse-1222、scripts/pointer.js |
| 前端测试及产物检查 | test、deploy/extras/test.cjs、tools/verify.cjs |
| 数据采集程序 | deploy/sync/update.py、deploy/extras/feeds.py |
| 操作员安装的生产构建与发布程序 | deploy/production |

source/js/recent-x.js 仅兼容历史缓存页面。新版首页和归档共用 moments.js。css/moments.css 从 recent-x.css 自动生成。source/_data/recent-x.json 是首页离线回退快照。生产的鼠标效果库以固定版本和校验值随构建下载，本地预览使用同一版本的 CDN。

## 协作

- 每次从 origin 拉取。gpt、gemini 为独立开发分支，hexo-source 为正式分支，main 是历史 GitHub Pages 版本。开发分支不会自动发布到腾讯云。
- 接手工作时检查另一分支的 TASKS.md、CHANGELOG.md 和相对生产的差异。长任务先提交范围，短任务完成后推送代码并报告测试。对方只能读取已经推送的内容。
- 一个改动对应一个逻辑提交或 PR。优先以常规合并保留各自历史，避免长期分支反复出现已合并的 diff。发生冲突先读双方提交，手工整合并重新测试。
- 不向仓库提交构建缓存、私人数据、票据、密钥或原始券商报表。公开内容限制见 DESIGN.md。发布及回退见 PUBLISHING.md。
