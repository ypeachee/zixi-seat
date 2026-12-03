# UI-M3 Notes

## 静态检查

- `python tools/check.py`：12 项全部 PASS，末行 `DONE 0`。
- `python tools/design_check.py`：7 项全部 PASS，末行 `DONE 0`。
- `node --check assets/app.js`、`node --check assets/room.js`：均通过，无语法错误。

## 浏览器实测

测试环境：Microsoft Edge `158.0.4370.45`，Playwright `1.64.1`，Chromium 内核，本地 HTTP 服务；桌面暗色、桌面亮色、移动端暗色三组均无控制台错误。

### 首屏折叠线

| 视口 | 元素 | 实测 `bottom` | 验收线 | 结果 |
|---|---|---:|---:|---|
| `1280 × 900` | `.conclusion-title` | `181.92px` | `< 900px` | PASS |
| `1280 × 900` | `.result-hero svg` | `783.72px` | `< 900px` | PASS |
| `1280 × 900` | `.hero-cta .button.primary` | `847.72px` | `< 900px` | PASS |
| `390 × 844` | `.conclusion-title` | `134.63px` | `< 844px` | PASS |
| `390 × 844` | `.result-hero svg` | `566.42px` | `< 844px` | PASS |

### 罗盘九宫与朝向

| 验收项 | 实测结果 |
|---|---|
| 九宫格数量 | `.compass-cell` 共 `9` 个 |
| 最高分格 | 文本为 `坐 1.0`，含 `坐` 字 |
| 最高分格边框（暗色） | `rgb(216, 166, 87)` |
| 最高分格底色（暗色） | `rgba(216, 166, 87, 0.16)` |
| 结论中的面朝方向 | `西南`，期望方位角 `225°` |
| 朝向箭头实测角度 | `225°`，与结论相差 `0°`（要求 `±1°`） |
| 暗色结论副行 | `2026-12-05 · 辰–戌 7 段 · 全天中位 +1.0` |

亮色主题下最高分格边框按同一 `--accent` 令牌解析为 `rgb(138, 100, 23)`；暗色验收值仍为 `rgb(216, 166, 87)`。

### 横向溢出

| 视口 | `scrollWidth` | `innerWidth` | 结果 |
|---|---:|---:|---|
| `1280 × 900` | `1280` | `1280` | PASS |
| `390 × 844` | `390` | `390` | PASS |

### 动效复核

- 罗盘入场：`result-compass-enter`，`0.6s`。
- 朝向箭头：`compass-face-draw`，`0.32s`，延迟 `0.76s`。
- 九宫格卡片延迟为 `160ms + 分数排名 × 40ms`；最高分格起始于 `160ms`，最低分格起始于 `440ms`。
- `prefers-reduced-motion: reduce`：入场与箭头动画均为 `none`，箭头 `stroke-dashoffset: 0px`，箭头头部 `opacity: 1`。

## 截图

截图保存在临时目录，未向仓库新增图片文件：

- `C:\Users\黄涛\AppData\Local\Temp\zixi-seat-m3\m3-1280-first-dark.png`
- `C:\Users\黄涛\AppData\Local\Temp\zixi-seat-m3\m3-1280-first-light.png`
- `C:\Users\黄涛\AppData\Local\Temp\zixi-seat-m3\m3-390-first-dark.png`

DONE

## Hermes 复核修正

Codex 交付的数值（181.92 / 783.72 / 847.72 / 566.42）我复测一致，九宫 8 格分数与 `#scoreBars` 的 8 行逐项相等（0 处差异），箭头 `data-bearing=0` 与「面朝 北」一致。但有一处**语义误导**已改：

1. **盘心也写了「坐」**：九宫格里东北格写「坐」，盘心又有一个 r=18 的金色圆盘写「坐」并引出箭头 —— 读起来像「人坐在中心」，与标题的「坐东北区」冲突。改法：盘心只留 r=4 中性金点。
2. **箭头从盘心出发**：改成从「推荐落座格」中心出发指向面朝方向（实测起点 `216,86` 落在东北格内，角度 `0°`）。第一次改时取角写成 `(cos, sin)`，箭头指向正东；`compassPoint()` 用的是 `x=r·sin, y=−r·cos`，必须同源。
3. **图例缺失**：脚注改为「金色格＝推荐落座 · 格内数字＝该方位全天中位分 · 北固定在上」。
4. **标题逗号改间隔号**：`坐 东北 区，面朝 北` → `坐 东北 区 · 面朝 北`，避免被读成传统「坐向」。
