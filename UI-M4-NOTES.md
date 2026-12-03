# UI-M4 Notes

## 1. 静态检查

- `python tools/check.py`：14 项全部 PASS，末行 `DONE 0`。
- `python tools/design_check.py`：8 项全部 PASS，末行 `DONE 0`。
- `node --check assets/share.js`：通过。

## 2. 浏览器实测

测试环境：Microsoft Edge `158.0.4370.45`（Chromium 内核），Playwright CLI，视口 `1280×900` 与 `390×844`。浏览器控制台错误与警告均为 `0`。

| 验收项 | 实测结果 |
|---|---|
| 1280 视口默认版式 | `landscape` |
| landscape 海报尺寸 | `offsetWidth = 1200`，`offsetHeight = 630` |
| story 海报尺寸 | `offsetWidth = 1080`，`offsetHeight = 1920` |
| 1280 视口 landscape 缩放 | `stageWidth = 1248px`，`--fit = 1`，`stageHeight = 630px`，`designHeight × fit = 630px`，误差 `0px` |
| 1280 视口 story 缩放 | `stageWidth = 1248px`，`--fit = 1`，`stageHeight = 1920px`，`designHeight × fit = 1920px`，误差 `0px` |
| 390 视口默认版式 | `story` |
| 390 视口 story 缩放 | `--fit = 0.3314814814814815`，`stageHeight = 636.44px`，`designHeight × fit = 636.44px`，误差 `0.01px` |
| 390 视口 story 横向溢出 | `scrollWidth = 390`，`innerWidth = 390`，相等 |
| 390 视口 landscape 横向溢出 | `scrollWidth = 390`，`innerWidth = 390`，相等 |
| 版式切换状态 | 点击只改 DOM `data-format`；`location.hash` 保持空字符串；刷新后 1280 视口回到默认 `landscape` |

## 3. 二维码解码

用浏览器分别截取当前渲染后的 `#siteQr` 元素，再以 OpenCV `QRCodeDetector` 解码实际截图像素：

| 版式 | 容器尺寸 | 解码结果 | 与 `window.SITE_URL` |
|---|---:|---|---|
| story | `168 × 168` | `https://chooseseat.netlify.app/` | 完全一致 |
| landscape | `132 × 132` | `https://chooseseat.netlify.app/` | 完全一致 |

## 4. 两版内容逐字比对

两种版式共享同一组 DOM 节点。切换版式后分别读取 `textContent`，JSON 序列化结果相同（`contentEqual = true`）：

- 结论：`坐 东北 区 · 面朝 北`
- 中位分：`全天中位 +2.0`
- 建议 1：`进门面朝北，向右前方走到东北区，坐下后面朝北。`
- 建议 2：`全天座位，不用随时辰换。07:00 前坐定，先找东北区的内侧或靠墙位。`
- 建议 3：`小自习室座位少，确认方位后尽快坐下。`

## 5. 旧链接与 QR 尺寸

- 使用旧结构 `#s=<base64url(JSON)>` 直接打开分享页，成功恢复 `旧链接验证`、`2026-11-15`、`坐 西 区 · 面朝 西南`，hash 保持 `#s=` 结构。
- 浏览器实测二维码容器：story `168 × 168`，landscape `132 × 132`；SVG 均按容器 `width: 100%` 渲染。

## 6. 截图

截图为最终代码在真实 Edge 中渲染的整页截图，保存在临时目录，未向仓库新增图片文件：

- `C:\Users\黄涛\AppData\Local\Temp\zixi-seat-m4\m4-story-full-1280.png`
- `C:\Users\黄涛\AppData\Local\Temp\zixi-seat-m4\m4-landscape-full-1280.png`

DONE
## Hermes 复核修正

独立复测结果与 Codex 一致：landscape `1200×630`、story `1080×1920`，`--fit` 与 stage 高度吻合；两种版式的结论/中位分/三条建议逐字相同；两版二维码都用 OpenCV 从**渲染后的 SVG** 解码，均得到 `https://chooseseat.netlify.app/`。

按视觉复核做了三处尺寸调整（同步更新 `UI-M4.md` 与两个检查脚本的阈值，避免「规格说 A、检查要求 B」）：

1. story 行动建议 `24px → 28px`（1080 宽缩到手机约 390 时，24px 只剩 8.6px 视觉字号），并加 `text-wrap: pretty` 消除第二条第末「位。」孤字。
2. story 二维码 `168 → 220`、landscape `132 → 150`（微信里直接扫更稳）。
3. 放大后实测 story 页脚 `bottom = 1847 < 1920`，未溢出、未压边。
