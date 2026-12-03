# UI-M5 SPEC：打磨（加载性能 / 打印 / 手机横滑 / 空态）

> 最后一轮：不改视觉方向，只把「用起来会不会硌手」的地方补齐。

## 0. 允许改动的文件

- ✅ `index.html`、`share.html`
- ✅ `assets/app.css`、`assets/share.css`、`assets/app.js`、`assets/share.js`
- ✅ `tools/check.py`、`tools/design_check.py`（只许新增检查/扩白名单）
- ❌ 不许改：`data/**`（`seat.js` 等）、`assets/room.js` 几何、`assets/tarot-art.js`、评分与洗牌逻辑

## 1. 加载性能（首屏）

现状：`data/seat.js` 696 KB 以同步 `<script>` 引入，阻塞首屏解析。

要求：

- `index.html` 与 `share.html` 中的数据脚本（`data/seat.js`、`data/tarot.js`、`data/tarot-lore.js`、`data/cities.js`、`data/qr.js`）改为 `defer`；逻辑脚本（`assets/*.js`）同样 `defer`，**保持执行顺序**（defer 保证按文档顺序执行）。
- 首屏 hero 在数据到达前即可见（骨架不需要数据）。
- 若脚本未就绪，任何依赖数据的交互按钮都必须处于禁用态并可读，不许抛错（控制台 0 error）。
- 给 `<html>` 加 `lang="zh-CN"`（若已存在保持）。

**验收（用 CDP 模拟 Slow 4G + 4× CPU 降速）**：

- LCP ≤ 2500ms；CLS ≤ 0.1；首屏 hero 的 `h1` 在 LCP 元素中出现
- 控制台无 error / 无 unhandled rejection

## 2. 打印

- 主站结果页（`#step4`）打印：隐藏 `.steps`、`.hero`、按钮、`details` 的箭头、工具栏；`结论 + 罗盘 + 三条建议`必须完整落在**第一页**（A4 竖版，`@page { size: A4 portrait; margin: 12mm }`）
- 打印时背景去掉纹理/阴影，文字转纯黑（`print-color-adjust: exact` 只用于色块，正文用黑）
- 分享页两版的 `@page` 保持现状（`posterStory` / `posterLandscape`）
- 隐藏所有 `.no-print`、滚动条、二维码以外的链接下划线

**验收**：`Emulation.setEmulatedMedia({media:'print'})` 后，`#step4` 打印样式下 `.steps` 的 `display === 'none'`，结论、罗盘、建议的 `getBoundingClientRect().bottom` 全部 ≤ A4 可用高度（297mm→1123px@96dpi，页边距 12mm 折算后约 1033px）。

## 3. 手机横滑细节（牌堆）

- `.deck-rail` 加 `scroll-snap-type: x proximity`，`.deck-card` 加 `scroll-snap-align: start`（吸附力度要弱，不能抢用户拖动）
- 滚动条在触屏上隐藏但保留滚动能力：`@media (hover: none) { .deck-rail::-webkit-scrollbar { display: none } .deck-rail { scrollbar-width: none } }`
- 触控拖动时 `touch-action: pan-x`（当前是 `pan-y`，横向拖动会失效）
- 边缘渐隐遮罩在触屏上也生效
- 分时段表格（`.table-scroll`）在窄屏加右侧渐隐提示 + `overscroll-behavior-x: contain`

**验收**：390 视口下 `getComputedStyle(rail).touchAction === 'pan-x'`、`scrollSnapType` 含 `x`；`rail.scrollWidth > rail.clientWidth` 仍成立；拖动后 `scrollLeft > 0`。

## 4. 空态与错态

统一三类状态文案（不用 `alert`，全部就地显示）：

| 场景 | 处理 |
|---|---|
| 数据未就绪 | 第 1 步按钮 `disabled`，提示「数据加载中…」 |
| 日期超出范围 | 日期输入 `min/max` 已有；越界时提示「数据覆盖 2026-11-15 ~ 2027-03-31」 |
| 分享 hash 解析失败 | 分享页显示「链接已损坏或数据不完整，打开首页重新测一次」+ 返回按钮 |
| 浏览器禁用 JS | `noscript` 已有，文案保留 |

**验收**：手动构造 `share.html#s=bad`，页面出现上述文案且不报错；`document.querySelector('.poster')` 不显示空壳。

## 5. 无障碍与细节

- 所有可点元素最小 44×44（牌、按钮、步骤条、格式切换）
- `:focus-visible` 环统一 2px `--accent`，偏移 2px
- `prefers-reduced-motion: reduce` 下无动画（M1–M4 已做，此处回归验证）
- 图片/图形 `alt` 或 `aria-label` 齐全（罗盘 `role="img"` + 结论句）

## 6. 不许做

- 不改视觉方向、不新增装饰、不加渐变/发光
- 不引入任何依赖或外部请求
- 不改数据文件、不改评分

## 7. 验收清单（写入 `UI-M5-NOTES.md`，附实测数字）

1. `python tools/check.py`、`python tools/design_check.py` 均 `DONE 0`
2. Slow 4G + 4× CPU：LCP、CLS、控制台错误数
3. print 媒体下：隐藏项 `display`、第一页底部坐标
4. 390 视口：`touch-action`、`scroll-snap`、拖动后 `scrollLeft`
5. `share.html#s=bad` 的错误态文案
6. 44px 点击区实测最小元素尺寸
7. 截图：结果页打印预览、手机牌堆拖动后、错误态
