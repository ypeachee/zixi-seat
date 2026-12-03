# M7 Notes

## 实现

- 在房间信息中加入可选字段：`toiletSelect`、`waterSelect`，默认均为空值「不确定」，不参与校验或阻塞流程。
- `state.room.toilet` / `state.room.water` 会进入分享 payload；旧 payload 缺字段时均按 `null` 解析，版本号仍为 `v: 2`。
- `assets/app.js` 新增纯函数 `buildLifeAdvice(ctx)`：固定生成取水、如厕、户外透气、久坐救急四条行动建议，并单独生成日课提醒。
- 每条行动建议都包含具体方位；户外透气条固定包含分钟数。
- 新增按日干五行映射的幸运色与幸运物；结果页与海报使用同一套映射和文案。
- 结果页增加方法说明：「生活动作与幸运色按当日盘面的八门吉凶和日干五行给出，只作行为提示与仪式感，不是科学建议。」

## 自动检查

`python tools/check.py`：

```text
PASS 1. index.html local references
PASS 2. no external or browser-storage resources
PASS 3. data files parse and have required shape
PASS 4. app.js element ids exist in index.html
PASS 5. baseline 2026-12-05 辰 scoring - 东北 6.5, 东南 6.0
PASS 6. 2004 male eight-house scoring - gua=2, 东北 9.5, 东南 3.5
PASS 7. same seed deck and spread are deterministic - deck=78 cards; spread=(('major', 20, False), ('minor', 5, True), ('minor', 13, True))
PASS 8. index/share local references and shared assets
PASS 9. qr.js inline SVG and site URL - url=https://chooseseat.netlify.app/
PASS 10. tarot reveal removes is-drawing
PASS 11. hall room type and wins array state
PASS 12. tarot picks state and spread-length validation
PASS 13. share poster supports story and landscape formats
PASS 14. legacy hash links and single-source poster content
PASS 15. M5 loading, print, mobile, and error-state contract
PASS 16. M6 hero disclosure and radius contract
PASS 17. M7 optional room fields, payload compatibility, and disclaimer
PASS 18. M7 concrete advice generation - 去东方接水，顺路把眼睛从屏幕上挪开3分钟 | 西是死门，如厕不用避，正好压一压 | 站到南的窗边透气2分钟，眼睛看远处，不看手机 | 困到看不进去时，去北站2分钟再回来，别用刷手机当休息
PASS 19. M7 blank-field direction fallback and shared copy - 接水去北，那里是开门 | 要去卫生间就挑西方向的，死门位不碍事 | 下楼往北走3分钟再回来；出不去就站北侧窗边 | 困到看不进去时，去北站2分钟再回来，别用刷手机当休息
DONE 0
```

`python tools/design_check.py`：

```text
PASS 1. no gradients or backdrop filters
PASS 2. no legacy gold tokens
PASS 3. CSS HEX values are approved tokens
PASS 4. spacing follows the 4px grid
PASS 5. accent uses approved theme tokens - app.css:#d8a657, app.css:#8a6417
PASS 6. self-hosted fonts and no external page links
PASS 7. border radii use the approved scale
PASS 8. share poster follows the M4 visual contract
PASS 9. M5 interaction and accessibility contract
PASS 10. M6 disclosure, type, radius, and spacing contract
PASS 11. M7 luck colors stay content-only and use 8px dots
DONE 0
```

## 第 5 节固定用例实际输出

固定输入：`2026-12-03 / 北京 / 门朝北 / 小自习室 / 卫生间=西 / 饮水机=东 / 窗向=南`。页面测试使用当日第一个时段 `辰`。

`data/seat.js` 中该日期实际日柱为 `辛亥`；`辛` 属金，与规格期望的 `庚戌 → 金` 得到相同的最终幸运色/物：`冷白`、`金属笔`。

结果页「行动建议」实际输出：

```text
1. 去东方接水，顺路把眼睛从屏幕上挪开3分钟
2. 西是死门，如厕不用避，正好压一压
3. 站到南的窗边透气2分钟，眼睛看远处，不看手机
4. 困到看不进去时，去北站2分钟再回来，别用刷手机当休息
```

日课提醒实际输出：

```text
今天建日，在北区按原计划推进就好。
```

结果页幸运行实际输出：

```text
幸运色 冷白
幸运物 金属笔
```

分享海报实际输出：

```text
01 去东方接水，顺路把眼睛从屏幕上挪开3分钟
02 西是死门，如厕不用避，正好压一压
03 站到南的窗边透气2分钟，眼睛看远处，不看手机
今日幸运色 冷白 · 幸运物 金属笔
```

结构化实际输出：

```json
{
  "items": [
    "去东方接水，顺路把眼睛从屏幕上挪开3分钟",
    "西是死门，如厕不用避，正好压一压",
    "站到南的窗边透气2分钟，眼睛看远处，不看手机",
    "困到看不进去时，去北站2分钟再回来，别用刷手机当休息"
  ],
  "dayReminder": "今天建日，在北区按原计划推进就好。",
  "luck": {
    "element": "金",
    "primary": "冷白",
    "color": "#C9C3B2",
    "partner": "深灰",
    "item": "金属笔"
  }
}
```

## 旧链接与视觉核对

- 旧页面 payload 删除 `toilet` / `water` 后：`index.html` 与 `share.html` 均正常打开，`step=4`，控制台无错误。
- 旧链接回退实际输出包含具体方位：`接水去北，那里是开门`、`要去卫生间就挑西方向的，死门位不碍事`、`下楼往北走3分钟再回来；出不去就站北侧窗边`。
- 暗色结果页已在 `1440×900` 浏览器实机截图核对；暗色横版海报已在 `1200×630` 实机截图核对。
- `1440 / 1024 / 768 / 390` 四个宽度均无横向溢出；结果页 4 条建议和幸运行均可见；两种海报格式均完成缩放适配。
- 结果页与分享海报的幸运色文字一致：`冷白`；幸运物一致：`金属笔`。

DONE
