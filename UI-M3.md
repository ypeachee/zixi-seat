# UI-M3 SPEC：结果页首屏 = 大结论 + 罗盘九宫

> 方向 B 第三阶段。目标：结果页第一屏就能看懂「坐哪、朝哪、几点到」，并把八方位从「横向进度条」升级成一张可截图的罗盘九宫。

## 0. 允许改动的文件

- ✅ `assets/app.css`（结果页样式）
- ✅ `index.html`（仅第 4 步结构）
- ✅ `assets/app.js`：只许新增/修改**渲染**函数（`renderResult` 内的 DOM 拼装、SVG 生成），**不许改** `scoreShichen` / `calcGua` / 评分权重 / `renderResult` 里取值的逻辑；`state`、`SEAT_DATA` 只读
- ✅ `assets/room.js`：可以新增导出函数，不许改动现有 `buildRoomSvg` 的几何与调用方签名
- ✅ `tools/check.py` / `tools/design_check.py`：只许扩白名单与新增检查项
- ❌ 不许改：`data/**`、`share.html`、`assets/share.*`、`assets/tarot-art.js`、翻牌与抽牌逻辑

## 1. 首屏结构（自上而下）

1. `.result-intro`：自习室名（12px Geist Mono，`--text-3`），右侧一枚 `重测` ghost 按钮
2. `.conclusion-block`：
   - 主结论 `<p class="conclusion-title">`：`坐 东北 区，面朝 东南`，其中方位词用 `--accent`，其余 `--text-1`；字号 `clamp(2.1rem, 5.2vw, 3.4rem)`，字重 600，`letter-spacing:-0.02em`
   - 副行 `.conclusion-meta`：`2026-12-05 · 辰–戌 7 段 · 全天中位 +2.5`（13px，`--text-2`，等宽数字）
3. `.result-hero`：**罗盘九宫**（见 §2），宽 `min(100%, 520px)`，移动端居中
4. `.hero-cta`：主按钮「复制分享链接」（`--accent` 底），次按钮「打印 / 存 PDF」
5. 之后才是：行动建议、八方位明细、全天依据（全部折叠进 `<details>`）、塔罗小结、分享卡片

**硬指标**：1280×900 首屏内必须同时看到 结论标题、罗盘九宫、主按钮；390×844 内必须看到 结论标题与罗盘（按钮可略低于折叠线）。

## 2. 罗盘九宫（新增 `buildCompassResult()`）

外层是罗盘，内层是九宫格，共用同一套方位坐标系（北在上）。

- **外环**：`viewBox 0 0 320 320`，半径 150 的 1px `--border-strong` 圆；八个方位标（北/东北/东/东南/南/西南/西/西北）置于 r=132，13px，`--text-2`；四正的字重 500、`--text-1`
- **八门刻度**：每 45° 一条 1px 刻度（长 10，`--border-strong`），门口位置另画一条 2px `--accent` 短线
- **门**：在门的方位画一个 24px 的 1px 半圆开口 + `门` 字（11px，`--accent`），位置固定在 r=150 的圆周上
- **九宫**：中心 3×3 网格，外框 168×168、格 56×56，1px `--border` 分隔；每格显示该方位分数（Geist Mono 11px）：
  - 最高分格：底色 `rgba(216,166,87,.16)`，边框 1px `--accent`，分数 `--accent`，并加 12px 的 `坐` 字
  - 第二高分格：边框 `--border-strong`，分数 `--text-1`
  - 其余：分数 `--text-3`
  - 负分格的分数前面加 `−`，颜色 `--danger`（≤ -2 时）
- **朝向箭头**：从中心 (160,160) 指向「面朝」方位，长度 96，线宽 2，`--accent`，末端三角箭头 8×8；起点留 10px 空隙避免压住中心
- **中心标**：`坐` 字（14px，`--text-1`，`--accent` 底圆 d=36）
- **底部注**：`北固定在上 · 门在你进门时背后`（11px，`--text-3`）
- 无障碍：整块 `role="img"`，`aria-label` 写完整结论句

## 3. 八方位明细（原 `.score-bars`）

改为折叠区 `<details class="score-details">`，`summary` 文字 `八方位明细`。内部仍是 8 行：方位名、1px 轨道、填充条、分数、所属八门/九星。允许保留现有 DOM，仅包一层 details。

## 4. 动效

- 罗盘入场：`rotate(-6deg) → 0` + `opacity 0 → 1`，600ms，`--ease`，`both`
- 九宫格按分数从高到低 stagger 淡入（每格 40ms，最多 8 格）
- 朝向箭头：入场后再画一次（`stroke-dasharray` 动画 320ms）
- `prefers-reduced-motion: reduce`：全部瞬时

## 5. 明确不许

- 渐变铺底、发光、玻璃拟态
- 罗盘里出现八卦符号/emoji/繁复纹样
- 改动分数计算、方位映射、排序逻辑
- 让分享页 `share.html` 的视觉跟着变（它继承令牌即可）

## 6. 验收

1. `python tools/check.py` → `DONE 0`；`python tools/design_check.py` → `DONE 0`
2. 浏览器实测写进 `UI-M3-NOTES.md`：
   - 1280×900：`conclusion-title`、`.result-hero svg`、`.hero-cta .button.primary` 三者 `bottom < 900`
   - 390×844：结论标题与罗盘 `bottom < 844`
   - 九宫九格全部存在，最高分格带 `坐` 字且边框为 `rgb(216,166,87)`
   - 朝向箭头角度与结论里的「面朝」一致（±1°）
   - `1280/390` 下 `scrollWidth === innerWidth`
3. 截图：1280 首屏（暗）、1280 首屏（亮）、390 首屏（暗）

## 7. 阶段边界

分享页两版（9:16 / 1200×630）留到 M4；M3 只动结果页。
