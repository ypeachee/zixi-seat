# 迭代二（SPEC-2）· 手动抽牌 + 房间信息增强 + 分享页

在上一个 SPEC.md 实现的站点上修改。继续遵守：纯静态、零依赖、零网络请求、无 `fetch`/`localStorage`。
不要修改 `data/seat.js`、`data/tarot.js`、`data/cities.js`、`data/qr.js`、`SPEC.md`、`SPEC-2.md`。

## 1. 必须修掉的线上 bug（最高优先级）

**现象**：抽完牌，卡片只显示背面，正面永远看不见。

**根因**（已定位，不用再查）：`.tarot-card.is-drawing .tarot-card-inner { transform: rotateY(180deg) }` 这个类加上去之后没有被换成 `.is-revealed`，`matrix3d(-1,…)` 一直在，正面（`backface-visibility:hidden`）永远背对用户。

**验收标准**（写进浏览器自检脚本，或至少用下面的方法自查）：
- 翻开后 400ms，任意一张已翻开卡片的 `.tarot-card-inner` 计算样式 `transform` 必须是 `none` 或 `matrix(1,0,0,1,0,0)` 这类 0° 旋转；
- 卡片的 `.tarot-front` 必须 `backface-visibility: hidden` 且父级没有 180° 旋转；
- 不要只依赖 `animationend`（可能不触发）：用 `transitionend` + `setTimeout` 双保险，状态类只保留一个（`is-revealed`），`is-drawing` 必须被移除。

## 2. 房间类型：加「大厅型」

`radio` 增加一项 `value="hall"`，文案「大厅型（百人以上）」，文案建议：
- `hall`：「大厅型先找分区牌或座位编号，别守在入口第一排，靠里但能看见门的位置最稳。」

`state.room.type` 取值集合变成 `small | large | long | hall`，旧的三个值继续可用。

## 3. 窗户方位改为多选

- `state.room.win`（string）→ `state.room.wins`（string[]，元素是 8 方位之一，可为空数组）。
- UI：8 个方位按钮（多选，`aria-pressed`），下面一个「没有窗 / 不确定」按钮清空全部。至少 76px 宽，可换行。
- 文案影响：
  - 推荐区落在 `wins` 里 → 「靠窗位正在吉方，优先抢。」
  - `wins` 非空但推荐区不在里面 → 「窗边分数一般（窗在 <列出>），想靠窗就坐 <wins 中分数最高的方位> 侧，但那是次优。」
  - `wins` 为空 → 「窗向未记录，优先选安静侧。」
- 房间图：`wins` 里的每一面墙都画窗标记（原来只画一个）。
- 旧分享链接里如果是 `win:"北"`，按 `wins:["北"]` 兼容读取。

## 4. 塔罗问题占位文案

- 输入框 placeholder 改为 `今天从政治开始吗`。

## 5. 手动抽牌（本次主要功能）

把「点一下就随机出牌」改成「自己从牌堆里挑」。

### 交互

1. 进入步骤 3 时，用当前 `seed` 洗一副 78 张的牌（见 §7 的 PRNG 与权重），得到 `deck[0..77]`，每张牌自带一个 `upright` 布尔（洗牌时一次定好，不是翻开时再抽）。
2. 牌堆区（`.deck-rail`）：78 张**背面**卡横向排列，单张宽 64–72px、高 96–104px，`overflow-x: auto`，可：
   - 触摸/鼠标拖动横向滑动（pointer events，`scrollLeft` 拖动，不要用第三方库）；
   - 滚轮横向滚动（`wheel` 时 `deltaY` 转 `scrollLeft`）；
   - 键盘：聚焦牌堆后 `←/→` 移动焦点，`Enter/Space` 选中；
   - 焦点环可见，`tabindex` 合理，`aria-label="第 N 张，未选"`。
3. 点击一张背面卡 → 选中：卡片抬起 4px、描边金色、左上角显示序号（1..N，N = 牌阵张数：single 1 / three 3 / diamond 5）。再点一次取消；选满后再点其他牌不叠加，提示「已选满 3 张，点已选的可以换掉」。
4. 底部固定操作条：`已选 2/3` + `翻牌`（没选满时 disabled）+ `清空` + `跳过抽牌`。
5. 点「翻牌」：按**选中顺序**逐张翻开（每张间隔 120ms），其余 75 张淡出到 0.25 并停止响应点击；翻开后每张卡显示：位置名（过去/现在/未来…按牌阵顺序对应第 1..N 张）、牌名、正/逆、两行牌义。
6. 翻完后出现 `重抽`（换新 seed，清空选择）与 `复现`（输入 seed + picks 复原）。
7. `picks` 记录的是**牌堆索引**（0..77），不是牌 ID；这样 share 链接与 seed 一起才能复现。`state.tarot = {seed, spread, picks:[i,…], skip:false}`。
8. 如果旧链接只有 `seed` 没有 `picks`：按旧的随机方式（加权无放回）还原结果，不要报错。

### 视觉

- 背面卡：深色底 + 金色细边框 + 一个简洁的几何纹样（CSS 渐变/伪元素即可，不要图片）。
- 选中卡：金色描边 + 轻微上移 + 序号徽章。
- 牌堆高度固定，避免翻页时页面跳动。

## 6. 分享页 `share.html`

新文件 `share.html`（同目录），读 `#s=` 的同一套 state 编码，渲染一张「可截图/可打印的海报」：

1. 站点名「自习选位」+ 一行小字「奇门 × 黄历 × 塔罗」。
2. 自习室名（空则「未命名自习室」）+ 日期 + 时辰。
3. 大字结论：`坐 XX 区，面朝 XX`。
4. 房间九宫图（复用同一 SVG，见 §6.1）。
5. 三条行动建议（截断到每条 40 字以内）。
6. 塔罗：`位置 · 牌名 · 正/逆` 一行一张，最多 5 行；`skip` 时不显示整块。
7. 右下角二维码：`window.SITE_QR`（`data/qr.js` 提供，是一段内联 SVG 字符串，白底黑码，显示尺寸 120–150px），下面写 `window.SITE_URL` 的纯文本。
8. 底部：`本页由浏览器本地生成，不含任何服务器数据` + 「打开本站，自己测一次」按钮（跳转 `index.html`）。
9. 支持 `window.print()`：A4 单页、白底黑字、隐藏按钮。

主结果页的「复制分享链接」旁边加一个「生成分享页」，打开 `share.html#s=<同一编码>`。

### 6.1 共用房间图

把 `buildRoomSvg(...)` 从 `app.js` 抽到新文件 `assets/room.js`，挂到 `window.buildRoomSvg`，`index.html` 与 `share.html` 都先引它。签名保持兼容，内部按 §3 支持多窗。

## 7. 抽牌算法（保持可复现）

- `mulberry32(seed)`；`weight(card, key, boosted)`：`base = (60/28 if (key==='major' && isMajor) else 1)`，`boost = (('major' in TIME) && isMajor) + (TIME 元素命中)`，`w = base * (1.08 if boost else 1)`。
- 洗牌：对 78 张按权重做**加权无放回**抽取，得到 `deck` 顺序；每次抽取后用同一个 rng 再取一次 `rng() < 0.5`（或按牌阵 `upright ? 0.7 : 0.6`）决定该张 `upright`。
- `TIME` 按本地时间：6–12 morning（火/风），12–18 afternoon（水/土），其余 night（major）。
- 同一 `seed` + 同一牌阵 + 同一 `time_factor` → `deck` 与 `upright` 必须完全一致（写进自检）。

## 8. 状态与分享编码 v2

```js
state = {
  v: 2,
  room: { name, city, lon, door, wins: [], type },   // type: small|large|long|hall
  date, shichen, birth, sex,
  tarot: { seed, spread, picks: [], skip: false }
}
```

- 编码仍用 base64url(JSON)→`#s=`。
- 解析时：`v` 缺失或 1 时按旧字段映射（`win`→`wins:[win]`，`tarot.picks` 缺失→随机复现），任何字段异常都回落到默认值，不弹窗。
- `share.html` 只读不写，不要修改 hash。

## 9. `tools/check.py` 扩展（必须全 PASS）

在原有 7 项之外增加：

8. `index.html` 与 `share.html` 引用的本地文件都存在，且都引了 `data/qr.js` 与 `assets/room.js`。
9. `qr.js` 能被解析出 `window.SITE_QR` 与 `window.SITE_URL`，`SITE_QR` 以 `<svg` 开头、包含 `viewBox`。
10. `app.js` 里 `is-drawing` 出现处必须同时有 `is-revealed` 与移除逻辑（正则启发式：`is-drawing` 数量 ≥ 1 且 `classList.remove('is-drawing')` 存在）。
11. 房间类型包含 `hall`，窗户状态字段是 `wins` 且类型为数组。
12. `tarot` 状态里存在 `picks`，且 `picks.length === 牌阵张数` 的校验函数存在。

## 10. 收尾

- 更新 `README.md`：新增文件、分享页用法、二维码从哪来（`data/qr.js`，由 `segno` 生成的离线 SVG）。
- 跑 `python tools/check.py` 到 `DONE 0`，再用 `python -m http.server` 手动过一遍手动抽牌。
- 最后一行打印 `DONE`。
