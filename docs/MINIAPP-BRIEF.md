# 坐哪学 · 微信小程序改造说明（给 Codex 的任务书）

这份文档是**唯一的事实来源**。Codex 动手前先读它，不要凭 H5 版本猜。

---

## 1. 现状

`坐哪学` 现在是一个零构建静态站，两个页面、纯前端、无后端、无网络请求：

| 资产 | 路径 | 体积 | 说明 |
|---|---|---|---|
| 主页面 | `index.html` | — | 四步向导：房间 → 时间 → 抽牌 → 结果 |
| 分享页 | `share.html` | — | 读地址栏 hash，渲染 9:16 与 1200×630 两种海报 |
| 逻辑 | `assets/app.js` | 84 KB | 计时/打分/抽牌/主题/分享 hash |
| 罗盘与九宫 | `assets/room.js` | 17 KB | 纯函数生成 SVG 字符串 |
| 塔罗卡面 | `assets/tarot-art.js` | 13 KB | 78 张牌的 inline SVG 徽记 |
| 盘面数据 | `data/seat.js` | **713 KB** | 2026-11-15 ~ 2027-03-31，31 天 × 7 时辰 |
| 牌义 | `data/tarot-lore.js` | 7 KB | 每张牌 `kw/up2/rev2/study` |
| 城市 | `data/cities.js` | 6 KB | 36 个城市 + 经度 |
| 二维码 | `data/qr.js` | 6 KB | `window.SITE_URL` + 一段 SVG |
| 字体 | `assets/fonts/*.woff2` | 719 KB | Allo / Geist / 思源黑体+宋体子集 |
| 自检 | `tools/check.py`、`tools/design_check.py` | — | 16 项 + 7 项机器闸门，必须 `DONE 0` |

线上：`https://ypeachee.github.io/zixi-seat/`（GitHub Pages，最新）。
`https://chooseseat.netlify.app/`（Netlify，账号额度用尽，暂停部署，内容为旧版）。

**核心业务不复杂**：拿房间的「门朝哪、窗在哪、城市经度」和「日期 + 时辰」，在 `SEAT_DATA.days[date].shichen[时辰]` 的八方位盘面上算分，取最高分方位落座、次高分方位定朝向；塔罗只做提醒，不影响分数。

---

## 2. 小程序的硬约束（H5 的写法大部分不能直接搬）

| H5 做法 | 小程序里必须改成 |
|---|---|
| `<svg>` 标签与 `innerHTML` 拼 SVG | **不支持**。罗盘/九宫/椅子标改用 `Canvas 2D` 绘制，或预导出 PNG |
| DOM 查询与 `getComputedStyle` | `WXML` 数据绑定 + `setData`，没有 computed style 可读 |
| `localStorage` / `document.cookie` | `wx.setStorageSync`（本项目桌面版刻意不存储，见 §5） |
| 地址栏 `location.hash` | 页面 `onLoad(options)` 的 query，或 `wx.navigateTo({url:'/pages/share/share?s=...'})` |
| `window.SEAT_DATA` 之类全局 | `require('../../data/seat.js')` 导出对象 |
| `@font-face` 自托管 woff2 | `wx.loadFontFace` 需要 **https 网络字体**；离线包内 base64 会显著增包。**建议西文用系统字体，中文用苹方/思源系统栈** |
| `window.print()` 存 PDF | 小程序没有打印。改为 Canvas 出图 → `wx.canvasToTempFilePath` → `wx.saveImageToPhotosAlbum` |
| 网页版二维码 `data/qr.js` | 分享入口改用**小程序码**（`wxacode.getUnlimited`，需后端/云函数），或保留普通二维码指回 H5 |

### 包体积账（微信主包 2 MB，分包各 2 MB，总计 20 MB）

```
data/seat.js        713 KB   ← 必需，原样带
assets/fonts        719 KB   ← 不搬，改系统字体，直接省掉
assets/app.js        84 KB   ← 逻辑搬，但要剥离 DOM
assets/app.css       68 KB   ← 换成 WXSS，约 25 KB
assets/room.js       17 KB   ← 逻辑搬，输出从 SVG 字符串改成 Canvas 绘制指令
assets/tarot-art.js  13 KB   ← 78 张 SVG 要换成绘制函数或 PNG
其他                 ~40 KB
```

只搬 `seat.js` + 逻辑 + WXSS，主包大约 **0.9 MB**，还有余量放 78 张卡的 PNG（若走图片方案，控制在 400 KB 内：96×136 @2x 单张 4 KB 以内，用 pngquant 压）。

---

## 3. 目标架构（原生小程序，不用 uni-app / Taro）

```
miniprogram/
  app.js / app.json / app.wxss
  pages/
    index/      四步向导（房间 → 时间 → 抽牌 → 结果）同一页分段，或拆 4 个 page
    result/     结果：结论、罗盘九宫、行动建议、幸运色、塔罗小结
    share/      海报：9:16 与 1200×630，保存到相册
  utils/
    score.js    ← 从 assets/app.js 抽出的纯函数：scoreShichen / calcGua / buildLifeAdvice / buildLuck / median
    compass.js  ← 从 assets/room.js 改写：极坐标 → Canvas 2D 绘制
    tarot.js    ← 洗牌 mulberry32 + 78 张牌池 + 牌义渲染
    hash.js     ← 分享状态编解码（base64url JSON，与 H5 兼容）
  data/
    seat.js  tarot.js  tarot-lore.js  cities.js
  images/
    tarot/*.png  或  tarot-art.js（Canvas 绘制）
    logo/         椅子标 PNG
```

**纯函数一律先搬，UI 后搬**。`scoreShichen`、`calcGua`、`median`、`mulberry32` 都是无副作用的，搬过去可以拿 Node 直接对拍 H5 的数值，这是最省事的正确性保障。

---

## 4. 分阶段任务与验收

每个阶段结束都要有**可复现的数字**，不许写“看起来正常”。

### M0 骨架跑通

- 建 `miniprogram/`，`app.json` 注册 3 个页面，`project.config.json` 的 `appid` 留占位。
- 首页能显示「坐哪学」+ 一键进入向导。
- **验收**：微信开发者工具打开无报错；`app.json` 里 `pages` 三项与目录一致。

### M1 数据层搬运（纯函数对拍）

- 把 `data/*.js` 改成 `module.exports`，值一字不改。
- 抽 `utils/score.js`，导出 `scoreShichen(sc, day, birth, sex)`、`medianOf(list)`、`calcGua(year, sex)`。
- **验收**：用 Node 跑一个对拍脚本，输入「北京 / 门朝北 / 2026-12-03 / 辰时」：
  - H5 结果 = 东北 9.5、东南 3.5（示例值，以真实输出为准）
  - 小程序结果逐项相等，`JSON.stringify` 完全一致
  - 至少覆盖 5 个日期 × 3 个时辰 × 2 种门的组合，全等才算过

### M2 四步向导

- 房间表单（城市/经度/门/窗/类型/在意/出生年/性别），时间选择（日期 + 7 个时辰，右侧显示该时辰最高分方位），抽牌（78 张、加权无放回、翻牌动画、seed 复现）。
- **验收**：连续走完 3 遍，每次抽牌 seed 不同；输入同一 seed 能复现同一组牌；表单校验空态与错误态都有文案。

### M3 结果页（Canvas 罗盘）

- `utils/compass.js` 用 Canvas 2D 重画：外环 360 条 1° 刻度 + 5/15/45° 分层、三条同心环、九宫 8 格分数、金色指针、门洞（南侧开口 + 两段门垛）、同分空心格。
- **验收**（截图 + 取值）：
  - 方位标签 `北 000 / 东北 045 / 东 090 / 东南 135 / 南 180 / 西南 225 / 西 270 / 西北 315` 全部在环上正确角度
  - 8 格分数与文字列表逐项相等
  - 同分方位画空心框并标「同分」，推荐格实心并标「坐」
  - 指针从中心指向「面朝」方向，角度与 `x=r·sinθ, y=−r·cosθ` 同源

### M4 分享与海报

- `onShareAppMessage` 带 `path` + query（把 H5 的 `#s=base64url` 状态放进去，保持与网页版可互相解析）。
- 海报页 Canvas 出图 1080×1920 与 1200×630，左下角落款「椅子标 66px + 坐哪学 56px」，右下角二维码位（改小程序码或 H5 二维码）。
- **验收**：两张图导出到相册成功；落款标宽 / 顶部标宽 = 3.00；二维码解码后是预期地址。

### M5 打磨与提审

- 弱网（Slow 3G）首屏 < 3s；无网络时给「数据已在本地」提示；44×44 最小点击区；深色为默认、右上角可切浅色。
- **验收**：开发者工具「真机调试 + 弱网」跑通；体验版在 iPhone 与安卓各装一次，截图留档。

---

## 5. 不能改的行为（与桌面版对齐）

- **不存用户输入**：不写 `wx.setStorageSync` 记录房间/出生年/牌面（桌面版是关页面即清）。如要做「记住上次」，必须单独开关且默认关。
- **不发网络请求**：所有数据打包在包内。塔罗牌义为简化生成，不是正典逐张释义，文案里要保留这句。
- **分数规则不许改**：八门/九星/天盘干/八神/格局/年家/日煞 的权重表和 `scoreShichen` 的算法原样搬，改一个数就等于换了一套产品。
- **文案口径**：标题 `坐 东北 区 · 面朝 北`；图注「金底＋坐＝推荐座位 · 金色描边＝同分方位 · 格内数字＝该方位全天中位分 · 北固定在上 · 门在南（盘上开口）」；页脚「术数只作参考」。
- **深色默认**：不跟随系统 `prefers-color-scheme`，要浅色自己点。

---

## 6. 审核风险（必须提前处理）

微信对**占卜、算命、转运**类内容审核严格，直接写「奇门遁甲、塔罗、幸运色改运」有被拒风险。建议：

| 风险点 | 处理 |
|---|---|
| 类目 | 报「工具 - 效率」，不要选命理/星座相关类目 |
| 名称与简介 | 「坐哪学 · 自习选座助手」，简介只写「根据房间朝向与时间段给出落座建议」 |
| 页面文案 | 保留「术数只作参考」；把「塔罗」表述为「专注提醒卡」，牌义用「提醒」措辞 |
| 分享图 | 不出现「算命」「转运」「改运」「风水」字样 |
| 免责 | 首次进入弹一次轻提示：内容为娱乐与自我提醒，不构成任何建议 |

这不是改产品，是改**叙述方式**——功能一个不少，说法换掉。

---

## 7. 需要用户（黄涛）自己做的事

1. 注册小程序账号，拿 **AppID**（个人主体即可，注意个人主体不能做某些类目）。
2. 装微信开发者工具，导入 `miniprogram/` 目录。
3. 若要「小程序码」分享，需要一个能跑 `wxacode.getUnlimited` 的后端（云开发最快），否则先用普通二维码指回 H5。
4. 提审前自己用体验版走一遍四步流程。

---

## 8. 交接给 Codex 的一句话

> 按 `docs/MINIAPP-BRIEF.md` 做，M1 的对拍脚本必须先跑通再动 UI；罗盘不许用 `<svg>`，一律 Canvas 2D；`data/seat.js` 里任何一个数字都不许改。
