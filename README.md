# 坐哪学（zixi-seat）

一个零构建、零依赖、零网络请求的静态四步向导：输入房间与时间，从 78 张背面牌中手动选牌，得到落座方位、面朝方向、行动建议、罗盘九宫图，以及可打印 / 可存图的分享海报。

**线上**：<https://ypeachee.github.io/zixi-seat/>（GitHub Pages，最新）
备用：`https://chooseseat.netlify.app/`（Netlify 账号额度用尽，暂停部署，内容为旧版）

## 文件

```text
index.html                    四步主页面
share.html                    分享海报页
assets/app.js                 打分、抽牌、主题、分享状态
assets/app.css                主页面样式（深色默认，浅色手动切换）
assets/room.js                罗盘 / 九宫 SVG 生成
assets/share.js|share.css     海报渲染与版式
assets/tarot-art.js           78 张卡面 SVG
assets/logo/                  椅子单标 + favicon 套件
assets/fonts/                 Allo / Geist / 思源黑体宋体子集（自托管）
data/seat.js                  2026-11-15 ~ 2027-03-31，31 天 × 7 时辰盘面
data/tarot.js|tarot-lore.js   牌池与简化牌义
data/cities.js                36 城与经度
data/qr.js                    内联二维码 SVG + SITE_URL
tools/check.py                结构闸门（16 项）
tools/design_check.py         设计闸门（7 项）
docs/MINIAPP-BRIEF.md         微信小程序改造任务书
docs/CODEX-PROMPTS.md         给 Codex 的分阶段提示词包
```

`data/` 下的文件是只读数据，不要手工改写。页面直接通过 `<script>` 读取 `window.SEAT_DATA`、`window.TAROT`、`window.CITIES`，分享页还读取 `window.SITE_QR` 与 `window.SITE_URL`。`assets/room.js` 把罗盘渲染器共享给主页面和分享页。

## 本地运行

在仓库根目录启动静态服务器：

```bash
python -m http.server 8099
```

然后访问：

```text
http://localhost:8099/
```

也可以使用任意等价静态服务器。建议不要直接双击 `index.html`，因为分享链接和剪贴板在 `file://` 下的浏览器行为不完全一致。

## 分享页

完成结果页后，点击「生成分享页」会打开：

```text
share.html#s=<base64url 状态>
```

分享页只读地址里的状态，不修改 hash、不上传数据。旧版 `#s=<seed>,<p1>,<p2>` 数值格式仍然兼容（`assets/share.js` 的 `parseHashState`）。

二维码来自 `data/qr.js`：`window.SITE_QR` 是生成好的内联 SVG，`window.SITE_URL` 是二维码下方显示的站点地址。该文件由 `segno` 离线生成，不依赖图片资源或网络请求。

## 自检

```bash
python tools/check.py        # 结构、数据、无外部资源、无浏览器存储
python tools/design_check.py # 色板、字号、圆角、间距、强调色占比
```

两条都必须以 `DONE 0` 结束才可以提交。`check.py` 只依赖标准库，会检查：

- 主页面与分享页的本地脚本和样式引用是否存在；
- 页面、脚本、数据中是否存在外部资源或浏览器存储调用；
- 三份数据文件是否能解析，以及 seat 数据的基本形状；
- `app.js` 使用的静态 DOM id 是否都能在 `index.html` 找到；
- 2026-12-05 辰时的两条计分规则；
- 同一 seed 的 three 牌阵是否可复现；
- 两个页面是否都加载共享房间图和 `data/qr.js`；
- `qr.js` 是否能解析出内联 SVG 与站点地址；
- 塔罗翻牌状态是否能移除 `is-drawing`；
- `hall` 房间类型与 `wins` 多窗状态是否存在；
- `tarot.picks` 是否有按牌阵张数校验的函数；
- 旧版数值 hash 的兼容分支是否还在。

两个脚本最后一行都应为 `DONE 0`。

## 部署

**GitHub Pages**：推送 `main` 后自动构建（Deploy from a branch → `main` / `(root)`），入口即仓库根 `index.html`；无构建产物、无需 Actions。

**Netlify（API 部署）**：本机无 CLI，走 REST API：

```bash
# 1) 打包（排除 .git 与备份目录）
# 2) POST /api/v1/sites/<site_id>/deploys，Content-Type: application/zip
```

免费额度用尽后接口返回 `403 Account credit usage exceeded`，新部署全部被拒，已上线内容不受影响。

## 数据重生成

当前仓库提交的是生成后的数据文件，不包含奇门生成器。若在本地保留配套生成器，可按下面的思路重生成：

```bash
# 示例：先由奇门脚本输出逐日 JSON，再转换成 window.SEAT_DATA
python gen_seat_data.py --start 2026-11-15 --end 2027-03-31 --out data/seat.js

# 或使用上游生成器的 build 流程，将输出写到 data/seat.js
# 生成后必须重新运行：
python tools/check.py
```

`data/seat.js` 的来源说明为：

- 奇门数据由 `qimen_cli.py` 和 `fengshui.py day --json` 生成的逐日盘面整理而来；
- 元数据中的 `ruleset` 为 `mainline-cn-v1（时家转盘·拆补定局·中宫寄坤）`；
- 每个日期的 `shichen.p` 保留八个非中宫宫位，中宫只在界面显示为「戊（寄坤）」。

`data/tarot.js` 与 `data/cities.js` 也可以按同样约定重生成：输出合法的 JSON，并包装成 `window.TAROT = <json>;` 或 `window.CITIES = <json>;`。生成后检查每个日期的 7 个时辰和每个时辰 8 行宫位数据。

## 许可与来源

- 奇门相关生成脚本来自第三方仓库，仅用于本地自用与学习；公开分发或商用前请核对上游仓库的原始许可与署名要求。
- 本仓库的塔罗牌义是简化生成文本，按花色 × 阶名组合提示，不是正典逐张释义，也不构成医疗、法律或投资建议。
- 站点的计算结果只作参考，页面不建立后端，不上传输入，不使用本地存储。
