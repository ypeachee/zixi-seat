# UI-M2 SPEC：牌堆俯视 + 选中态 + 翻牌动效 + 卡面套系化

> 方向 B 第二阶段。只动第 3 步（抽牌）的表现层。

## 0. 允许改动的文件

- ✅ `assets/app.css`
- ✅ `index.html`（仅第 3 步结构内的 class 与包裹元素）
- ✅ `assets/app.js`（只许改渲染函数里的 class/标记与纯视觉计算，不许动 `shuffleTarotDeck` / `mulberry32` / `secureSeed` / `parseSeed` / 评分与校验逻辑）
- ✅ `assets/tarot-art.js`（卡面外观）
- ✅ `tools/check.py`、`tools/design_check.py`：**只许扩白名单/新增检查**，不许删既有检查
- ❌ 不许改：`data/**`（含 `tarot.js`、`tarot-lore.js`、`seat.js`）、`share.html`、`assets/share.*`、`assets/room.js`

## 1. 牌堆：桌面俯视

`.deck-rail` 内部 78 张 `.deck-card`（现状 96×136，保持尺寸）。

- 弧形排列：每张卡 `rotate(θ)`，θ = `(i - 38.5) * 0.55deg`，`translateY` = `((i-38.5)/38.5)^2 * 18px`（两端下沉），重叠 `margin-left: -56px`（露出 40px）
- 排列容器高度 168px 不变；卡片 `transform-origin: 50% 100%`
- 悬停（仅 `hover:hover` 设备）：上移 6px、`rotate(0)`、`z-index` 抬到最高，`box-shadow: 0 10px 24px rgba(0,0,0,.45)`
- 已选：上移 10px、金色 1px 边框、右上角编号徽标（`01 / 02 / 03`，Geist Mono 11px）
- 未被选中且已选满：`opacity:.45`，`filter: saturate(.6)`
- 动画只动 `transform` / `opacity`，`--dur-fast`；`prefers-reduced-motion` 下取消位移，仅保留边框变化

## 2. 卡背

- 深底 `--bg-card` + 1px `--border-strong` 边框 + 内侧 1px `rgba(216,166,87,.18)` 细框（用 `box-shadow: inset`）
- 中心一个 12px 金铜菱形（CSS `transform: rotate(45deg)` 的方块），上下各一条 1px 刻度线
- 不允许用图片、emoji、花纹贴图

## 3. 翻牌

- 时长 480ms，`cubic-bezier(.2,.9,.25,1)`，`rotateY(180deg)`
- 翻完 60ms 后有一次「落定」：`scale(1.02) → 1`，160ms，`--ease`
- 卡边用两侧不同色模拟金属：`border-top/left: rgba(255,255,255,.14)`，`border-bottom/right: rgba(0,0,0,.5)`
- 三张并排保持现状；五张仍 3 列换行
- `prefers-reduced-motion: reduce`：`transition:none`，直接显示正面

## 4. 卡面套系化（`assets/tarot-art.js`）

对全部 78 张统一加：

1. 外框：1px `currentColor` 透明度 .35 的描边矩形，内缩 6；内侧 1px 透明度 .12 再缩 4
2. 角标：左上角牌序 `00`–`77`（Geist Mono 7px）；右下角花色符（权杖/圣杯/宝剑/星币用几何小块，大阿卡纳用 `✦`）
3. 大阿卡纳：顶部居中罗马数字（I–XXI，0 号写 `0`），字号 9px，透明度 .8
4. 花色内容色保持不变（权杖 `#C86120`、圣杯 `#24837B`、宝剑 `#5E409D`、星币 `#66800B`、大 `#AD8301`），但只能出现在徽记、角标、符号上，不许铺底色

## 5. 进度与计数

- `.deck-counter`（`已选 2/3`）改成等宽数字 + 金色当前位：`已选 <b>2</b>/3`
- `#deckSeedHint` 保持 11px 等宽，`--text-3`

## 6. 不许做

- 3D 卡片堆叠超过 ±30°（会糊）
- 发光/霓虹描边、玻璃拟态、渐变铺底
- 抽牌时整页抖动或粒子
- 改动抽牌算法、seed 逻辑、牌义文本

## 7. 验收

1. `python tools/check.py` → `DONE 0`（12 项，含「翻牌后移除 is-drawing」「picks 与 spread 校验」）
2. `python tools/design_check.py` → `DONE 0`
3. 浏览器实测（写进 `UI-M2-NOTES.md`）：
   - 牌堆 78 张；首张 `rotate(-21.18deg)`、中间 `0deg`、末张 `+21.18deg`（±0.05 容差）
   - 点 3 张 → `已选 3/3`；三张都有 `is-selected`，徽标依次 `01 02 03`
   - 翻牌后三张 `.tarot-card-inner` 的 `transform` 为 `matrix(1,0,0,1,0,0)`，无 `is-drawing` 残留
   - 1280 与 390 下 `scrollWidth === innerWidth`
   - `prefers-reduced-motion` 下翻牌 `transition-duration: 0s`
4. 截图：1280 牌堆（暗）、1280 翻牌后（暗）、390 牌堆（暗）

## 8. 阶段边界

结果页 §4 的罗盘与布局留到 M3；分享页留到 M4。这里只让结果页继承新令牌。
