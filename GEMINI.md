# Gemini / Antigravity 协作约定

项目是 [yutsingleen.com](https://yutsingleen.com/) 的网页源码，仓库为 [LeftEmotion/LeftEmotion.github.io](https://github.com/LeftEmotion/LeftEmotion.github.io)。请使用专门的本地目录。LeftEmotion/LeftEmotion 仅用于 GitHub Profile，与本项目无关。

## 每次开始

阅读 PROJECT.md、DESIGN.md、TASKS.md、CHANGELOG.md。检查当前仓库和未提交修改，保留用户的工作。只在 gemini 分支开发。若工作区干净，按以下命令同步。

```sh
git status --short --branch
git remote -v
git fetch origin
git switch gemini
git merge --ff-only origin/gemini
git merge --no-edit origin/hexo-source
git show origin/gpt:TASKS.md
git diff --stat origin/hexo-source...origin/gpt
```

若本地和远端 gemini 各有提交，先检查差异，普通合并保留双方的工作。遇到设计意图冲突时向用户说明具体分歧。不得 force push、清除他人的修改、绕开检查或直接修改生产站点。

## 开发和交接

- 在 TASKS.md 的 Gemini 段注明任务和文件范围，长任务先推送登记。GPT 通过自己的 gpt 分支工作。双方同时开发时尽量避免编辑同一处内容。
- 按 PROJECT.md 本地测试。UI 变更在桌面、窄屏、深浅主题上核验。不要加入真实账户快照、凭证、服务器配置备份或私人对话。
- 完成后更新自己的 TASKS.md 段和 CHANGELOG.md，按文件暂存自己的变更并检查 git diff --cached。提交并执行 git push origin gemini。无需导出补丁，交接时报告分支、提交、测试、剩余风险。
- 如有权限，可从 gemini 向 hexo-source 开 PR。默认由 GPT 做最终集成。不要直接推送 gpt、hexo-source 或 main，不要操作服务器。仅在用户明确指定 Gemini 负责发布时，遵守 PUBLISHING.md。
- 若无法推送，保留本地提交，报告具体错误。交接文件在仓库中，聊天不会自动跨工具同步。
