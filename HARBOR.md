# 灯塔昼夜与四季

首页使用日本时间。左下角时钟可切换时段、季节、节日，暂停或恢复动效。导航栏季节按钮轮换四季、关闭和自动。手选季节保存在本机，回到实时会恢复自动季节，但保留主动关闭的选择。节日、时段预览与暂停只在当前页面生效。

## 分层与数据

- scripts/harbor.js 仅在首页插入 site/harbor.html、source/css/harbor.css、source/js/harbor.js。灯塔和船来自原图 /img/default.png。日月、海面、岛屿、节日与灯塔光束分别使用静态和动态画布。
- scripts/site-details.js 为全站插入季节按钮、source/css/site-details.css 和 source/js/seasons.js。首页 #harbor-season 位于灯塔上方、欢迎语和控件下方。#mythra-season 负责桌面两侧和其他页横幅。两块季节画布共用一个动画循环。
- 首页户外光照由昼夜时钟决定，独立于阅读主题。夏季光束对齐太阳，天黑后变为流萤。侧栏与其他页面依据 Fluid 主题。节日期间首页粒子数调整到平日的约 55%，欢迎语附近降低透明度。
- seasons.js 先于 harbor.js 加载，监听 window 的 yutsing:sky。event.detail.sun 为太阳的相对位置 {x,y,strength}，无太阳时为 null。paused 反映手动暂停或减少动效。滚动离开横幅后仍可单独绘制桌面留白，切到后台停止绘制。

监听 window 的 yutsing:sky 事件。使用 event.detail 或直接获取 #banner 已写入的状态。事件会在首帧、预览、昼夜、节日、暂停或可见性改变时更新。

| detail | #banner | 取值 |
| --- | --- | --- |
| date | data-sky-date | JST 月日，例如 0707。节日预览会模拟对应日期 |
| phase | data-sky | dawn 05–07、day 07–16、sunset 16–18、night 18–23、midnight 23–05 |
| light | --sky-light | 0 至 1，可用于发光、颜色与透明度渐变 |
| accent | --sky-accent | RGB 强调色 |
| holiday | data-holiday | none、new-year、valentine、tanabata、halloween、christmas、eve |
| motion | data-motion | running 正常、still 静态、hidden 暂停绘制 |
| preview | data-preview | 事件为布尔值，属性为字符串 |

## 检查

按 PROJECT.md 执行测试和构建。检查手机与桌面、深浅模式、首页和 Portfolio。夏季切换白天与夜晚应能看到光源变化；自动季节下七夕为夏、圣诞为冬。除夕最后一分钟倒计时，预览时从 10 秒开始。验证暂停、关闭、重置以及切换标签页后的恢复。
