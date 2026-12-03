# UI-M5 Notes

## 1. 静态检查

- `python tools/check.py`：15 项全部 `PASS`，末行 `DONE 0`。
- `python tools/design_check.py`：9 项全部 `PASS`，末行 `DONE 0`。
- `node --check assets/app.js`、`node --check assets/share.js`：均通过。

## 2. 加载性能（Slow 4G + 4× CPU）

测试浏览器：Microsoft Edge `158.0.4370.45`（Chromium 内核），Playwright + CDP，视口 `1280×900`，禁用缓存，CDP 参数为 `latency=150ms`、`downloadThroughput=1.6Mbps`、`uploadThroughput=750Kbps`、`CPUThrottlingRate=4`。

| 指标 | 实测 |
|---|---:|
| LCP | `1452ms` |
| LCP 元素 | `H1#heroTitle`，文本「今天坐哪一侧」 |
| CLS | `0` |
| 控制台 error | `0` |
| unhandled rejection | `0` |

补充实测：在 Slow 4G + 4× CPU 下，页面加载 1200ms 时 `#next1.disabled === true`、提示为「数据加载中…」、Hero `h1` 已可见，且 `window.SEAT_DATA` 尚未定义；数据完成后 `#next1.disabled === false`，提示清空。

## 3. print 媒体实测

用 `Emulation.setEmulatedMedia({media:'print'})` 在真实 Edge 中测量：

| 项目 | 实测 |
|---|---:|
| `.steps` `display` | `none` |
| `.hero` `display` | `none` |
| `#printButton` `display` | `none` |
| `.result-intro` bottom | `27.00px` |
| `.conclusion-block` bottom | `129.72px` |
| `.result-hero` bottom | `527.31px` |
| `.result-actions` bottom | `752.36px` |
| 详情区最低 bottom | `847.14px` |
| A4 可用高度参考线 | `1033px` |
| 正文颜色 / 背景 | `rgb(0, 0, 0)` / `rgb(255, 255, 255)` |
| 罗盘 `filter` / `box-shadow` | `none` / `none` |

结论、罗盘、三条建议全部在第一页内；页面全部打印内容 bottom `847.14px < 1033px`。`details` summary 的箭头在截图中不可见。

## 4. 390 视口牌堆横滑

测试环境：Edge 真实触控模拟，视口 `390×844`，`hover: none` 为 `true`。

| 项目 | 实测 |
|---|---:|
| `.deck-rail` `touch-action` | `pan-x` |
| `.deck-rail` `scroll-snap-type` | `x`（源值 `x proximity`） |
| `scrollWidth` | `3248px` |
| `clientWidth` | `364px` |
| 拖动前 `scrollLeft` | `0px` |
| 真实 touch 拖动后 `scrollLeft` | `242px` |

`scrollWidth > clientWidth` 成立，横向触控拖动后 `scrollLeft > 0`；边缘渐隐在触屏截图中生效。

## 5. 分享页错误态

手动打开 `share.html#s=bad`：

- 文案：「链接已损坏或数据不完整，打开首页重新测一次。」
- 返回按钮：「返回首页」，链接到 `index.html`。
- `#posterStage` / `.share-poster` 的 computed `display` 均为 `none`。
- 版式切换与打印按钮仍为 `disabled`。
- 控制台 error：`0`。

## 6. 44px 点击区实测

在 390 视口遍历主站四个步骤，共测得 `149` 个可见可点目标：

| 项目 | 实测 |
|---|---:|
| 最小宽度 | `60px`（「安静」choice chip） |
| 最小高度 | `44px`（`#roomNameInput` 等多个控件） |
| width < 44 或 height < 44 的目标 | `0` |

分享页补充实测：`formatStory` `87.28×44px`，`formatLandscape` `124.23×44px`，`printShare` `120.48×44px`。

`prefers-reduced-motion: reduce` 实测：媒体匹配为 `true`，Hero 罗盘与扫描线 `animation-name` 均为 `none`。

## 7. 截图

截图保存在临时目录，未向仓库新增图片文件：

- 结果页打印预览：`C:\Users\黄涛\AppData\Local\Temp\zixi-seat-m5\m5-print-preview.png`
- 手机牌堆拖动后：`C:\Users\黄涛\AppData\Local\Temp\zixi-seat-m5\m5-mobile-deck-after-drag.png`
- 分享页错误态：`C:\Users\黄涛\AppData\Local\Temp\zixi-seat-m5\m5-share-error.png`

DONE

## Hermes 复核

独立复测（本地 http + CDP 模拟）：

| 项 | 实测 |
|---|---|
| Slow 4G + 4× CPU（禁缓存） | FCP 1164ms · LCP 1164ms · CLS 0 · DCL 6341ms |
| defer 生效 | 全流程可走通，`window.SEAT_DATA` 就绪，控制台 0 error |
| 打印（794px / print 媒体） | `.steps`/`.hero`/`.hero-cta` 均 `display:none`；结论 bottom 81、罗盘 513、建议 713（A4 可用 1033） |
| 手机牌堆 | `touch-action: pan-x`、`scroll-snap-type: x`、卡 `snap-align: start`、滚 3248/364、拖动后 `scrollLeft 906` |
| 点击区 | 无 <44px 的可点元素 |
| 坏链接 `#s=bad` | 显示「分享链接不可用 / 链接已损坏或数据不完整…/返回首页」，海报壳隐藏 |

复核后补了两处（Codex 未覆盖）：

1. **打印分页不干净**：三条建议后仍带出「八方位明细」「全天依据」两个空标题。加 `.analysis-section { break-before: page }`，第二页从明细开始。
2. **黑白打印丢失推荐标记**：`--accent` 在打印里被强制成黑色，推荐格只剩浅灰底。改为打印时 `.compass-cell--best { stroke-width: 2 }`，并把手绘图例从「金色格」改成主题无关的「高亮格」。
