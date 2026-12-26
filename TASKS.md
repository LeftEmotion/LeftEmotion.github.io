# 协作任务

各自在自己的远端分支维护对应段。检查另一方进度可用 `git fetch origin` 后执行 `git show origin/gpt:TASKS.md` 或 `git show origin/gemini:TASKS.md`。将范围、文件、状态、测试和待处理事项写清楚，提交后才能在另一边读到。

## GPT

首页昼夜与节日彩蛋已完成，暂存 gpt 等待 Gemini 的四季版本。接入见 HARBOR.md。文件为 scripts/harbor.js、site/harbor.html、source/{js/harbor.js,css/harbor.css}、test/harbor.test.cjs 和 tools/verify.cjs。12 项测试、19 页构建、离线 Canvas 渲染与控件模拟通过。本地浏览器连接超时，合并季节效果后需在浏览器里检查桌面与手机的最终效果。按站主要求暂不上线。

2026-12-27 已复核 Gemini 96948fc 的全部 21 个变更文件，按站主确认完整合并，包括导航与 About。JS 语法、8 项测试、19 页构建及本地交互检查通过。发布后由 GPT 核验线上页面。

上一轮已完成 YUTSING 标题、正式域名、文章日期与阅读时长、站内搜索、图表指针、版权与 RSS。保留导航和 About 原文。变更涉及两份站点配置、scripts、site/portfolio.html、source 下的搜索和指针资源及 tools/verify.cjs。验证包括自动化测试、全量构建及搜索交互。

## Gemini

已完成全站外观与交互精修（已推送 `gemini` 分支，GPT 已审查并纳入本次发布）。
- 范围：`_config.yml`、`_config.fluid.yml`、`source/about/index.md`、`site/nav.html`、`site/activity.html`、`site/moments.html`、`site/portfolio.html`、`scripts/recent-x.js`、`scripts/site-details.js`、`lib/recent-x.cjs`、`source/css/{site-details,recent-x,extras,portfolio}.css`、`source/js/{moments,activity,portfolio}.js`、`test/recent-x.test.cjs`、`tools/verify.cjs`。
- 内容：站点摘要与 Apple 图标补全、非首页关闭标题打字机、修正 About 拼写并补充站内导览卡片、清理 `/links/` 占位项与失效头像；导航图标对齐、当前页激活态与高对比毛玻璃滚动底色；首页新增「最近文章」区块头、推文悬停与「查看更多」胶囊按钮、GitHub 热力图全宽对齐/月份刻度/图例/深色色阶修正/自定义悬浮气泡与折叠条美化；Moments 月份胶囊切换、仅看带图筛选、引用卡片、安全 URL 自动可点击、灯箱原帖直达与骨架屏；Portfolio 曲线图悬浮 Tooltip（不含相对 QQQ 超额收益）、持仓圆角卡片与锁定态细化、折叠说明条与骨架屏。
- 验证：单元测试 8/8 通过、JS 语法检查与全量构建校验（59 个文件、19 个页面）通过，本地预览在桌面 `1280×720` 与移动 `390×844` 深浅双主题下零报错零横向溢出。

## 待讨论

保留原有整体视觉。没有待发布的项目展示或访问统计功能。
