# 视觉升级任务（DESIGN-UPGRADE）

按根目录 `DESIGN.md`（Flexoki + Geist + 极简规范）重构本站视觉层。**只改外观，不改业务逻辑**。

## 0. 硬约束

- 保留 `tools/check.py` 的全部 12 项 PASS（不得改名 / 删除任何被它检查的 id、状态字段、算法）。
- 不得修改：`data/*.js`、`assets/fonts/*`、`SPEC.md`、`SPEC-2.md`、`DESIGN.md`、`DESIGN-UPGRADE.md`。
- 允许修改：`assets/app.css`、`assets/share.css`、`index.html`、`share.html`、`assets/app.js`（仅限样式相关 class/动画时长，不改计算与抽牌逻辑）、`assets/share.js`（同上）、`tools/`（新增 `design_check.py`）。
- 仍然零依赖、零外链：字体只用 `assets/fonts/` 里的两个 woff2；不引 Google Fonts、不引图标 CDN。

## 1. 设计令牌（写进 CSS 变量，组件里禁止散落 HEX）

亮色（默认，`prefers-color-scheme: light` 或不指定）：

```css
--paper:#FFFCF0; --surface:#F2F0E5; --line:#E6E4D9; --line-strong:#DAD8CE;
--text:#100F0F; --text-2:#6F6E69; --text-3:#9F9D96;
--accent:#205EA6; --accent-weak:#E3EAF4; --danger:#C03E35;
```

暗色（`prefers-color-scheme: dark`）：

```css
--paper:#100F0F; --surface:#1C1B1A; --line:#343331; --line-strong:#403E3C;
--text:#CECDC3; --text-2:#878580; --text-3:#71706C;
--accent:#4385BE; --accent-weak:#1E2A36; --danger:#D14D41;
```

规则：

- **一屏只有一个强调色**（`--accent`），面积 ≤10%，只用于主按钮、当前步骤、当前选中卡、关键数字。
- 删除全部金色（`#C9A34A` 及 `--gold*` 变量）、渐变、`backdrop-filter`、彩色阴影。阴影最多 `0 1px 2px rgba(16,15,15,.06)` 或改用边框。
- 圆角统一 8/12/16/24，胶囊用 999；不要再出现 15px、14px 这类散值。
- 间距全部 4 的倍数（1px 描边、0 除外）。整体内外边距比现在放大约 1.5 倍。
- 中文字体：`"Source Han Sans SC","PingFang SC","Microsoft YaHei",sans-serif`；英文/数字优先 `Geist`。

## 2. 字体接入

在 CSS 顶部声明（文件已在 `assets/fonts/`）：

```css
@font-face{font-family:"Geist";src:url("fonts/geist-latin.woff2") format("woff2");
  font-weight:300 700;font-style:normal;font-display:swap;}
@font-face{font-family:"Geist Mono";src:url("fonts/geist-mono-latin.woff2") format("woff2");
  font-weight:400 600;font-style:normal;font-display:swap;}
```

`--font-sans: "Geist","Source Han Sans SC","PingFang SC","Microsoft YaHei",sans-serif;`
`--font-mono: "Geist Mono",ui-monospace,monospace;`
数字（分数、seed、时辰）用 `--font-mono` + `tabular-nums`。**移除 Georgia/宋体衬线标题。**

## 3. 版式与去装饰

- 删除营销式 / 重复的文案：`房间、时间、牌面，最后只留一个可执行的位置。`、`奇门 × 黄历 × 塔罗` 这类标语、`从牌堆里自己挑` 与 `牌堆` 并存的双标题、结果页 `今天的学习位置` 与结论并存的重复标题。
- 每个区块只留**一个**标题；说明文字压成一行 12–13px 的次要文字，且只在操作必需时保留（例如键盘/拖动提示、真太阳时口径、简化牌义声明、隐私声明）。
- 禁止卡片套卡片：结果页目前是「大卡 > 小节卡」，改成**无卡片**：用 1px 分隔线 + 24/32px 间距分组；房间图与建议两栏不再各自加边框。
- 标题字号：区块标题 18px/600；正文 15–16px/400；次要 13px/400。结论数字可放大（`clamp(28px,6vw,44px)`），但只用 `--text`，方位词用 `--accent`。
- 步骤条：改为「数字 + 名称」的纯文字导航，当前步骤用 `--accent` 文字 + 2px 底部短线；不填充色块，不用金色。

## 4. 组件级要求

1. **房间九宫图**：只保留 1px 网格线 `--line`，推荐区用 `--accent-weak` 底 + `--accent` 1.5px 边 + 一个 6px 实心点；面朝箭头改为 `--accent` 虚线；门/窗标记用 `--text-2`，字号 11px。去掉所有金色与阴影。
2. **分数条**：轨道 `--line`，填充 `--accent`；只有第一名用 `--accent`，其余用 `--text-3`。分数字号 13px mono。
3. **牌堆**：背面卡 = `--surface` 底 + `--line` 1px 边 + 一个 12px 的 `--text-3` 菱形或竖线记号（**不要金色纹样**）；选中 = `--accent` 1.5px 边 + `--accent-weak` 底 + 序号用 `--accent` 实心圆白字 11px；抬起 2px。悬停只变边框颜色。
4. **翻开的牌**：白底（亮色 `#FFFCF0`，暗色 `--surface`）+ 1px `--line`；牌名 15px/600，正逆位 12px `--text-2`，牌义 13px `--text-2` 两行截断。
5. **表单**：`input/select` 高度 40px、1px `--line`、圆角 8、聚焦时边框 `--accent`（不加 glow）；label 13px `--text-2`。
6. **按钮**：主按钮 `--accent` 底 + 白字（暗色模式深字），次按钮透明 + 1px `--line`；高度 40px，圆角 8；hover 只加深/描边，不做位移与阴影。
7. **分享海报（share.html）**：改用同一套纸白 + 墨黑 + 单强调蓝；二维码保持白底黑码 168px；打印时(A4)隐藏按钮、保留分隔线。
8. **深色模式**：`prefers-color-scheme: dark` 全套 token 生效，不允许残留亮色写死值（图片无，SVG 用 currentColor）。

## 5. 新增 `tools/design_check.py`（必须能跑、必须 PASS）

只用标准库，逐项打印 PASS/FAIL，失败数作退出码：

1. `assets/*.css` 不出现 `linear-gradient|radial-gradient|conic-gradient|backdrop-filter`。
2. 不出现旧金色：`#c9a34a`、`#d9a63c`、`gold`（变量名允许出现在 DESIGN.md 以外；css 里禁止）。
3. CSS 里所有 HEX 必须属于允许清单：`{FFFCF0,F2F0E5,E6E4D9,DAD8CE,CECDC3,B7B5AC,9F9D96,878580,6F6E69,100F0F,1C1B1A,282726,343331,403E3C,575653,205EA6,4385BE,E3EAF4,1E2A36,C03E35,D14D41,FFFFFF,000000,111010}`（`#FFFFFF/#000000` 仅允许在二维码 SVG 与打印样式中出现，需写进白名单注释行 `/* allow-pure */`）。
4. 间距审计：CSS 中 `margin|padding|gap|top|bottom|left|right` 的 px 值必须是 4 的倍数（白名单：1px、0、以及 `border-width`、`translateY(2px)`、`letter-spacing`）。
5. 只允许一个强调色：CSS 里 `--accent` 只被赋值为 `#205EA6` 与 `#4385BE`。
6. `@font-face` 的 `src` 指向的本地文件都存在，且 `index.html`/`share.html` 未引用任何 `http(s)://`。
7. 圆角：`border-radius` 的 px 值 ∈ {4,8,12,16,24,999}（允许 50%）。
8. 打印一行 `DONE <fail_count>`。

## 6. 验收

- `python tools/check.py` → `DONE 0`；`python tools/design_check.py` → `DONE 0`。
- 用浏览器 1280×900 与 390×844 截图核对：无横向滚动、无文字遮挡、无卡片嵌套、只出现一种强调色。
- 深色模式下强制 `prefers-color-scheme: dark` 再截一次，确认强调色切到 `#4385BE`、文字对比度足够。
- 最后一行打印 `DONE`。
