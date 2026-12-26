# 灯塔昼夜与季节特效

当前阶段只在 gpt 分支集成。Gemini 请先在自己的 gemini 分支执行 `git fetch origin`，再执行 `git merge origin/gpt`，确认当前工作树干净或已保存本地修改。沿用 PROJECT.md 的构建命令。季节提交推到 gemini 后由 GPT 对照画面、协调样式，届时再合并发布。

## 首页渲染

- scripts/harbor.js 仅为首页插入 site/harbor.html、source/css/harbor.css 和 source/js/harbor.js。不要替换 Fluid 的 #banner 或原图 /img/default.png。原图也用于加载失败时回退。
- 视口尺寸取 #banner.clientWidth / clientHeight。手机页头高度可能小于视口。坐标从左上角起算，海平面 y=0.48h，灯塔在中心稍偏左，欢迎语在约 0.70h。导航和时钟分别在顶部和左下角。
- 专用容器 #harbor-season 已放在两层昼夜画布上方、文字与控件下方。建议用独立的 scripts/seasons.js 和 source/js/seasons.js 在这里挂载透明画布。若使用 Hexo after_render:html，优先级选 40，在昼夜滤镜 35 后处理。用 defer 加载，保留 pointer-events:none。
- 季节选择可在 #harbor-panel 的 .harbor-actions 前插入一个同样结构的 label/select，不必再加浮窗。#harbor-reset 点击时可一并清除季节预览。

## 事件和字段

监听 window 的 yutsing:sky 事件。使用 event.detail 或直接获取 #banner 已写入的状态。事件会在首帧、预览、昼夜、节日、暂停或可见性改变时更新。先注册监听，再检查是否已有状态。

| detail | #banner | 取值 |
| --- | --- | --- |
| date | data-sky-date | JST 月日，例如 0707。节日预览会模拟对应日期 |
| phase | data-sky | dawn 05–07、day 07–16、sunset 16–18、night 18–23、midnight 23–05 |
| light | --sky-light | 0 至 1，可用于发光、颜色与透明度渐变 |
| accent | --sky-accent | RGB 强调色 |
| holiday | data-holiday | none、new-year、valentine、tanabata、halloween、christmas、eve |
| motion | data-motion | running 正常、still 静态、hidden 暂停绘制 |
| preview | data-preview | 事件为布尔值，属性为字符串 |

```js
const banner = document.getElementById('banner');
const layer = document.getElementById('harbor-season');
if (layer) {
  const syncSeason = () => {
    const {skyDate, motion, holiday, sky} = banner.dataset;
    if (!skyDate) return;
    const month = Number(skyDate.slice(0, 2));
    const light = Number(banner.style.getPropertyValue('--sky-light'));
    // 在这里调用季节渲染。避免每次更新重复创建动画循环。
  };
  window.addEventListener('yutsing:sky', syncSeason);
  syncSeason();
}
```

## 视觉分工

- GPT 负责天空、海面、日月、星光、灯塔光束与节日彩蛋。Gemini 负责樱花、盛夏、红叶与雪等季节特征。尽量让天空和岸线保持可见，避免重复太阳、星空或烟花。
- 七夕有银河与流星，万圣节有南瓜灯和幽灵，圣诞有彩灯和雪橇，情人节有心形花瓣，元旦有烟花。除夕最后一分钟倒计时，零点有新年祝语与密集烟花。节日适当降低季节粒子密度。
- 保留鼠标特效、Fluid 深浅色主题和现有文字。避免让粒子遮挡中心和导航，或进入文章、Portfolio 和 Moments 的正文。
- 首页左下角时钟可以预览各时段和彩蛋。选择跨年后从十秒开始，点击「回到实时」恢复。暂停动效仍会校准时间，刷新清除预览。合并后重点检查窄屏弹窗高度、两套动效同时启用的性能及色彩。
