# 给 Codex 的提示词包（照顺序粘，别一次全给）

每条提示词是**一次独立任务**。做完一条，用「验收」里的命令或数字对一遍，过了再发下一条。
所有提示词的共同前提：仓库根是 `D:\Projects\zixi-seat`，先读 `docs/MINIAPP-BRIEF.md`。

---

## Prompt 0 · 开工前对齐（只读，不改代码）

```text
你是这个项目的实现者。先只读不写，读这几个文件并给我一份事实清单：
README.md、docs/MINIAPP-BRIEF.md、assets/app.js、assets/room.js、data/seat.js 的结构（只要前 40 行 + days 的键数量、单个 shichen 的字段名）。

然后回答四个问题，答案必须来自代码，不许猜：
1. scoreShichen(sc, day, birth, sex) 读 day 的哪些字段？权重表在哪几行？
2. 八方位顺序数组叫什么、值是什么？
3. app.js 里除了 DOM 操作，哪些函数是纯函数（不碰 document / window / location）？逐个列出函数名。
4. data/seat.js 的日期范围、天数、每个时辰的字段名。

输出一张表，不要写代码，不要改文件。
```

**为什么先做这步**：小程序要剥离 DOM，得先知道哪些函数能原样搬。这份清单直接决定 `utils/score.js` 的边界。

---

## Prompt 1 · M0 骨架

```text
按 docs/MINIAPP-BRIEF.md §3 的目录建 miniprogram/ 骨架，原生小程序，不用 uni-app/Taro。

要求：
- app.json 注册 pages/index/index、pages/result/result、pages/share/share，窗口标题「坐哪学」，深色背景 #0E0D0C。
- project.config.json 的 appid 写 "touristappid"，es6 转 es5 关掉，minified 开。
- pages/index 只做一件事：显示品牌行（椅子标 PNG 20×21 + 「坐哪学」）和一个「开始」按钮，点了 wx.navigateTo 到 result（先空页）。
- 不写任何业务逻辑，不复制 seat.js。

验收：把 miniprogram/ 目录树打出来，并说明 app.json 的 pages 与目录是否一一对应。
```

---

## Prompt 2 · M1 数据层与对拍（最关键的一步）

```text
目标：把数据与纯函数搬进小程序，并证明数值与 H5 完全一致。

1. 把 data/seat.js、tarot.js、tarot-lore.js、cities.js 复制到 miniprogram/data/，只把结尾改成 module.exports = {...}，值一个都不许改。
2. 从 assets/app.js 抽出纯函数到 miniprogram/utils/score.js（默认导出对象）：
   scoreShichen、medianOf（中位数）、calcGua、OPPOSITE 表、DIRS 数组、SHICHEN 数组、权重常量。
   只搬纯函数，任何 document/window/location 的引用都不许带进来。
3. 写 tools/parity.js（Node 运行）：
   - 从 H5 侧 require 一份引用实现（可直接 require assets/app.js 不可行，故用 data/seat.js + 抄一份 scoreShichen 的原文作为基准）。
   - 随机取 20 组组合（日期 × 时辰 × 门 × 是否填出生年），逐组比较 8 个方位的分数数组与最高分方位。
   - 输出 PASS/FAIL 与第一处不一致的详情。

验收：node tools/parity.js 打印 "20/20 PASS"，并贴出其中 3 组的完整分数数组。
```

**注意**：如果 `scoreShichen` 依赖 `assets/room.js` 里的东西，先停下来告诉我，不要自己改算法。

---

## Prompt 3 · M2 四步向导

```text
做四步向导（同页分段，用 currentStep 状态切 WXML 块，不要 4 个页面）：
房间 → 时间 → 抽牌 → 结果入口。

细节按 index.html 的字段与文案照搬：
- 城市用 picker（36 个城市），选完带出经度；门与窗用 8 方位 chip，窗可多选。
- 时间：日期 picker（min/max 用 SEAT_DATA.meta），7 个时辰列表，右侧显示「该时辰最高分方位 + 分数」。
- 抽牌：78 张背面牌横滑，点选入槽（3 张），再点「翻牌」；用 mulberry32 + 加权无放回，seed 显示在底部，「复现」可输入 seed 重放。
- 空态与错误态都要有文案（选牌不足、seed 非法）。

不许做的事：不存 storage、不发请求、不动分数。
验收：给出「同一 seed 两次复现牌面完全一致」的运行记录，以及「连续两次进入抽牌 seed 不同」的记录。
```

---

## Prompt 4 · M3 结果页 Canvas 罗盘

```text
用 Canvas 2D 重画罗盘（小程序不支持 <svg>），几何与 H5 同源：
- 极坐标 x = cx + r·sin(θ)，y = cy − r·cos(θ)，θ 从北顺时针。
- 外环：360 条 1° 细刻度 + 5° 中刻度 + 15° 长刻度 + 45° 金色刻度；三条同心环 r、0.94r、0.62r。
- 八个方位字与度数（北 000 … 西北 315）。
- 九宫 8 格：格内写该方位中位分；最高分格金底 + 「坐」；同分格金色空心 + 「同分」。
- 罗盘中心的金色指针指向「面朝」方向；南侧外环留 18° 缺口当门洞，缺口两端各画 8px 金线。

配套：结论标题「坐 东北 区 · 面朝 北」、图注、行动建议三条、幸运色/幸运物、塔罗小结。
验收：截图 + 以下数字——8 格分数与文字列表逐项相等；指针角度与面朝方位一致；同分格数量与数据一致。
```

---

## Prompt 5 · M4 分享与海报

```text
1. onShareAppMessage 生成 path "/pages/share/share?s=<base64url(JSON)>"，编码规则与 H5 的 encodedShareHash 完全一致（可直接复用 utils/hash.js）。
2. 分享页用 Canvas 出图两版：1080×1920 与 1200×630。内容顺序照 share.html：品牌行、房间名、日期时辰、大结论、建议、幸运色、罗盘（Canvas 复用 utils/compass.js）、左下角落款（椅子标 66px + 「坐哪学」56px，横版 48px + 32px）、右下角二维码 + 「扫码自己测一次」。
3. 「保存到相册」按钮：wx.canvasToTempFilePath → wx.saveImageToPhotosAlbum，拒绝授权时提示去设置页开启。

验收：两张图都在模拟器导出成功；落款标宽 / 顶部标宽 = 3.00；二维码解码结果为预期 URL。
```

---

## Prompt 6 · M5 打磨与提审自查

```text
按 docs/MINIAPP-BRIEF.md §5 §6 过一遍：
- 深色默认（不读系统偏好），右上角深浅切换；
- 44×44 最小点击区；空态/错误态/弱网提示齐全；
- 全文案里不出现「算命、转运、改运、风水」；
- 首次进入弹一次娱乐性提示；
- 出一份「提审清单」：类目、简介、截图三张（首屏/结果/海报）、隐私说明（不收集任何个人信息）。

验收：列出仍未满足的项，一条不许漏。
```

---

## 全局护栏（每条提示词都要带上这句）

```text
不许改：data/ 下任何数值、scoreShichen 的权重与算法、深色为默认、不存 storage、不发网络请求。
遇到需要改这些才能继续的情况，停下来问，不要自己决定。
```
