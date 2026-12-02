# UI-M1 SPEC：令牌 + 首屏 + 刻度步骤条

> 方向 B「罗盘深空」的第一阶段。只做视觉底盘与首屏，不动牌堆、不动结果页结构。

## 0. 允许改动的文件

- ✅ `assets/app.css`（令牌、组件、响应式）
- ✅ `index.html`（首屏结构、步骤条标记）
- ✅ `assets/app.js`（只许增删 class 与静态文案，不许动算法/评分/洗牌）
- ✅ `tools/design_check.py`（只许扩充 `ALLOWED_HEX` 与暗色令牌白名单，判定规则本身不许放松）
- ❌ 不许改：`data/**`、`share.html`、`assets/share.css`、`assets/share.js`、`assets/room.js`、`assets/tarot-art.js`、`tools/check.py` 的判定逻辑

## 1. 色彩令牌（暗色为默认）

| token | 值 | 用途 |
|---|---|---|
| `--bg` | `#0E0D0C` | 页面底 |
| `--bg-elev` | `#141210` | 抬升区（头部、步骤条底） |
| `--bg-card` | `#1A1714` | 卡片 |
| `--border` | `#2A2622` | 常规边框 |
| `--border-strong` | `#3B342C` | 聚焦/选中边框 |
| `--text-1` | `#EDE6D8` | 主文字 |
| `--text-2` | `#A79F92` | 次级 |
| `--text-3` | `#736C61` | 三级/占位 |
| `--accent` | `#D8A657` | 金铜强调（唯一强调色） |
| `--on-accent` | `#191307` | 金底上的字 |
| `--danger` | `#C4573F` | 错误 |

亮色（`@media (prefers-color-scheme: light)`）覆盖：

`--bg #FFFCF0` / `--bg-elev #F7F4E6` / `--bg-card #FBF8EC` / `--border #E2DED0` / `--border-strong #C9C3B2` / `--text-1 #14130F` / `--text-2 #5C574D` / `--text-3 #8A8474` / `--accent #8A6417` / `--on-accent #FFFCF0` / `--danger #B03A24`

## 2. 排版与尺度

- 字体不变：Geist / Geist Mono / 思源黑体子集，全部自托管。
- 阶梯：12 / 13 / 14 / 16 / 20 / 24 / 32 / 44 / 64。
- 首屏 h1：`clamp(2rem, 5vw, 3.5rem)`，`letter-spacing:-0.02em`，`line-height:1.08`。
- 编号、seed、坐标系一律用 Geist Mono + `font-variant-numeric: tabular-nums`。
- 间距只用 4 的倍数；圆角只用 8 / 12 / 16 / 24 / 999。

## 3. 首屏（`#step1` 之前新增 `<header class="hero">`）

结构自上而下：

1. 顶部 1px 金线（`--accent`，`opacity:.35`）+ 一行品牌：`自习选位`（Geist Mono 12px 大写字距 .18em，`--text-2`）
2. 主张两行：h1「今天坐哪一侧」；副句「奇门盘面 + 塔罗，给出落座方位、面朝方向和到馆时间」（16px，`--text-2`，最大 34ch）
3. 罗盘主视觉：纯 SVG，`viewBox="0 0 320 320"`，元素顺序为
   - 外圈 1px `--border-strong` 圆（r=150）
   - 内圈 1px `--border` 圆（r=92）
   - 72 条刻度线：每 5° 一条，长 8；四正（0/90/180/270）加粗为 2px、长 16、颜色 `--accent`
   - 中心十字：两条 1px 线，长 40，`--border-strong`
   - 四个方位字：北/东/南/西，13px，`--text-2`，置于 r=126 处，北在上
   - 整块 `aria-hidden="true"`，右侧或下方一行注：`北固定在上`
4. 主按钮「开始」（`--accent` 底 + `--on-accent` 字，48px 高）；次按钮「看一个示例结果」（ghost，1px `--border-strong`）
5. 三行要点（14px，每行前面 1px 金点）：`只决定坐哪一侧、几点到` / `全天一个位置，不随时辰挪动` / `计算全在本地，不上传输入`

首屏之后才是原来的「房间信息」表单；第 1 步只保留一个「下一步」。

响应式：

- `>=1024px`：罗盘 320px，左文右盘两列（gap 48）
- `768–1023px`：罗盘 260px，仍两列
- `<768px`：单列，罗盘 220px 居中，标题 `clamp(1.75rem,7vw,2.5rem)`
- 390×844 下：品牌线、h1、副句、罗盘、主按钮必须全部在首屏内可见

## 4. 刻度步骤条

替换现有 `.step-link`：

```html
<nav class="steps" aria-label="步骤">
  <button class="step-link" data-step="1" aria-current="step">
    <span class="step-tick"></span>
    <span class="step-no">01</span><span class="step-name">房间</span>
  </button>
  ...
</nav>
```

- `.step-tick`：宽 2px；未到 `--border-strong` 高 12px；已完成 `--accent` 高 12px；当前 `--accent` 高 32px
- `.step-no`：Geist Mono 12px，`tabular-nums`；当前 `--text-1`，已完成 `--text-2`，未到 `--text-3`
- `.step-name`：13px，同上色阶
- `<768px`：`.step-name` 隐藏（`display:none`），保留 `aria-label`
- 每个点击区 ≥ 44px 高

## 5. 动效

```css
--dur-fast: 120ms; --dur-mid: 200ms; --dur-slow: 320ms;
--ease: cubic-bezier(.2,.7,.3,1);
```

- 只动 `transform` / `opacity` / `color` / `border-color`
- 罗盘入场：600ms 一次 `rotate(-8deg) → 0` + `opacity 0 → 1`；**不做无限旋转**
- `@media (prefers-reduced-motion: reduce)`：所有 duration 归零，动画改 `animation:none`

## 6. 明确不许

- 渐变做文字或按钮底色（只允许 1px 边框与 ≤8% 透明度叠加层）
- `backdrop-filter`、玻璃拟态、发光阴影（`box-shadow` 只能是实心投影，如 `0 8px 24px rgba(0,0,0,.35)`）
- 紫蓝渐变、粒子背景、emoji 图标
- 新的外部请求、新字体、新依赖

## 7. 验收（自己跑完再交）

1. `python tools/check.py` → `DONE 0`
2. `python tools/design_check.py` → `DONE 0`（把上面列出的 hex 加进 `ALLOWED_HEX`；`PURE_HEX` 的纯白纯黑禁令保持不变）
3. 1280×900 与 390×844 下 `document.documentElement.scrollWidth === innerWidth`
4. 390 宽度下 h1 / 罗盘 / 主按钮全部落在 844 高度内
5. 写 `UI-M1-NOTES.md`：令牌表、两套主题下正文与按钮的实测对比度（用公式算，不要估）

## 8. 阶段边界

第 3 步牌堆、第 4 步结果页的**布局**保持现状，只让它们继承新令牌（颜色/边框/阴影）；牌堆俯视与结果页罗盘留到 M2/M3。
