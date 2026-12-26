# 生产发布与回退

## 常规网页修改

GPT 使用 gpt，Gemini 使用 gemini。默认将 PR 的目标设为 **hexo-source**。先检查最新差异和测试结果。取得用户上线授权后合并。普通开发阶段不需要进入腾讯云控制台，不使用 hexo deploy 或旧 publish.cmd。

腾讯云定时器约每 3 分钟读取一次 hexo-source。仅生产分支变动会触发新构建。服务器只读访问公开 GitHub 仓库，不持有本项目的 GitHub 写入令牌。既有 GitHub Pages 任务独立，不能用其成功状态判断腾讯云是否发布完成。

1. 固定生产提交，在 systemd 临时低权限用户下解包，使用锁文件安装依赖、执行测试、构建、检查页面和脚本。构建时不挂载券商数据目录或密钥。
2. 校验公开文件，绑定五个已有的 JSON 链接，再次检查生产分支未变化。构建失败时线上版本保持不变。同一失败提交约 20 分钟后再试，修复后的新提交可在下次轮询处理。
3. 原子切换 current，经过本机 HTTPS 校验主页、Portfolio、Moments、关键静态资源和五个 JSON。切换后检查失败会自动还原先前版本。该检查覆盖发布当下，不是持续可用性监控。视觉、文案与交互仍需人工或浏览器检查。
4. 保留当前、上一版及另外最多三个 Git 构建，迁移前的旧版本独立保留。发布后从公网刷新检查首页和两个功能页。查看正式提交可在服务器执行 readlink -f /srv/mythra/current，git- 后是已发布的完整 SHA。

## 运维

```sh
systemctl list-timers mythra-publish.timer --no-pager
journalctl -u mythra-publish.service -n 40 --no-pager
python3 -I /opt/mythra-publish/release.py check
```

需要手工回退时使用下方命令。回退会暂停新版本自动切换。修复生产提交并重新检查后，再单独执行恢复命令。

```sh
python3 -I /opt/mythra-publish/release.py rollback
```

```sh
python3 -I /opt/mythra-publish/release.py resume
```

生产机已安装发布器。首次安装或变更发布器时只从已审核的固定提交手动运行 deploy/production/install.sh，再验证候选提交并启动 mythra-publish.timer。不要让仓库改动自行替换高权限发布程序。运行 python3 deploy/production/test_rollback.py 可在 Linux 临时目录演练回退。

## 数据与部署边界

常规构建重建网页，不重置历史数据。/portfolio/holdings.json 来自 mythra-ibkr，/recent-x.json 来自 mythra-x，/qqq.json、/activity.json、/moments.json 来自 mythra-extras。使用 systemd 提供的专用凭证。私有凭证、历史同步状态和密钥不随网站发布。

采集器源码和高权限发布器一样，需要单独审核、安装与验证。deploy/pointer.py、deploy/extras/build.py、deploy/extras/install.py 仅供历史追溯，不要重放旧的增量补丁。历史 GitHub Pages 构建没有生产机上的数据链接。
