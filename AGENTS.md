# GPT / Codex 协作约定

仓库为 LeftEmotion/LeftEmotion.github.io，网站为 yutsingleen.com。开发分支为 gpt，Gemini 使用 gemini，生产分支为 hexo-source。不要在 main（历史 Pages）开发。

1. 开工先读 PROJECT.md、DESIGN.md、TASKS.md 和 CHANGELOG.md。检查工作区与远端三个分支，保留未提交修改。若生产已更新，先合并最新生产版本。只快进或普通合并，不强推，不覆盖 Gemini 的进行中变更。
2. 在 TASKS.md 的 GPT 段登记范围。若涉及共用文件，先查 Gemini 的改动和开放 PR，尽量拆开文件。需要交接时把登记提交到自己的分支，另一方可通过 git show origin/gpt:TASKS.md 读取。不要假设聊天记录能同步。
3. 按 PROJECT.md 测试，更新自己的任务段和变更记录，推送 gpt。需要合并 Gemini 时先取回最新分支，检查差异与测试，保留双方有效修改。不要推送到 gemini。
4. 只有用户明确要求上线才合并到 hexo-source，记录最终提交，检查域名和定时器结果。普通开发只推 gpt，可发起以 hexo-source 为目标的 PR。生产分支每次变动都会触发实际发布。
5. 不提交真实账户数据或密钥，不在生产目录里改文件。部署器、采集器的源码变更不会自动安装，需要单独审核和授权。
