# UI-M4 SPEC：分享页两版（9:16 与 1200×630）

> 目的：同一份结果导出两种版式 —— 竖版发朋友圈/小红书，横版做群预览与 OG 卡。

## 0. 允许改动的文件

- ✅ `share.html`
- ✅ `assets/share.css`
- ✅ `assets/share.js`（只许改渲染与版式切换，不许改 hash 解析、评分调用、`scoreShichen` 用法）
- ✅ `assets/app.css`（只允许新增分享页共用的 `.compass-*` / `.dial-*` 覆盖，不许改主站样式）
- ✅ `tools/check.py`、`tools/design_check.py`：只许扩白名单与新增检查
- ❌ 不许改：`data/**`、`assets/app.js`、`assets/room.js`、`index.html`、`assets/tarot-art.js`

## 1. 两种版式

`#sharePoster` 增加属性 `data-format="story"`（默认）或 `data-format="landscape"`。

| 版式 | 设计尺寸 | 用途 |
|---|---|---|
| `story` | **1080 × 1920** | 朋友圈 / 小红书 / 竖屏转发 |
| `landscape` | **1200 × 630** | 群卡片预览 / OG 图 |

工具栏加一组分段控件（`.format-switch`）：`9:16` / `1200×630`，默认按窗口判断——`innerWidth < 768` 用 story，否则 landscape；用户点选后写入 `location.hash` 之外的**不持久化**状态（刷新回默认）。

## 2. 缩放适配

海报是固定设计尺寸，用 transform 适配视口：

- 外层 `.poster-stage` 撑满可用宽度；
- `--fit = min(1, stageWidth / designWidth)`，海报 `transform: scale(var(--fit))`，`transform-origin: top left`；
- `.poster-stage` 的高度设为 `designHeight * fit`，避免出现大片空白；
- `window.resize` 时重算（用 `requestAnimationFrame` 节流）。

## 3. 版面结构

### story（1080×1920，内边距 72）

1. 顶部：品牌行 `自习选位`（Geist Mono，20px，字距 .18em）+ 细分隔线
2. 自习室名（28px）+ 日期/时段（22px，`--text-2`）
3. **结论**：`坐 东北 区 · 面朝 北`，96px，方位词 `--accent`
4. 副行：`全天中位 +2.0`（24px 等宽）
5. **罗盘**（用 `window.buildCompassResult()`，宽 640，居中）——替换现有「房间九宫」里的 `buildRoomSvg` 调用
6. 三条行动建议（每条 28px，行高 1.5，金色序号，`text-wrap: pretty` 防孤字）
7. 底部：左「本页由浏览器本地生成」+ 免责；右二维码 **220px** + `扫码自己测一次` + 域名（14px）

### landscape（1200×630，内边距 48）

两列，`1fr 460px`：

- 左列：品牌行 → 自习室名/日期 → 结论 **64px** → 中位分 → 三条建议（18px）
- 右列：罗盘宽 420 → 下方二维码 **150px** + 域名
- 底部一行免责（12px）

## 4. 二维码

- 两版都必须有，且都能扫出 `window.SITE_URL`（当前为 `https://chooseseat.netlify.app/`）
- 二维码容器尺寸由版式决定（story 220、landscape 150），SVG 用 `width:100%`
- 不加「扫码」以外的装饰

## 5. 打印

- `@media print`：隐藏 `.share-toolbar`、`.no-print`；海报按 100% 缩放（`--fit:1`）、无边距
- story 打印为 A4 竖版一页；landscape 打印为 A4 横版一页（`@page { size: A4 landscape }` 仅作用于 landscape）

## 6. 明确不许

- 渐变铺底、玻璃拟态、发光
- 在分享页引入新的外部请求或字体
- 改动 hash 数据结构（旧链接必须继续能打开）
- 两版内容不一致（结论、分数、建议必须同源）

## 7. 验收（写进 `UI-M4-NOTES.md`）

1. `python tools/check.py` → `DONE 0`；`python tools/design_check.py` → `DONE 0`
2. 浏览器实测：
   - `#sharePoster` 在 story 下 `offsetWidth=1080`、`offsetHeight=1920`；landscape 下 `1200×630`
   - 1280 视口下 `--fit` 生效，`stage` 高度 = `designHeight × fit`（±2px）
   - 两种版式的二维码都能解码出 `window.SITE_URL`
   - 两种版式下结论、中位分、三条建议文字完全一致（逐字比对）
   - 390 视口下 `scrollWidth === innerWidth`
3. 截图：story（整页）、landscape（整页）

## 8. 阶段边界

主站（`index.html`）不动；M5 打磨时再统一处理打印样式细节。
