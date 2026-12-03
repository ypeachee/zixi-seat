# 字体与授权

本站自托管三款字体，均为 OFL（SIL Open Font License），可商用、可再分发。

| 文件 | 字体 | 来源 | 授权 |
|---|---|---|---|
| `AlloLatin-R50.woff2` | Allo（拉丁/数字） | [Allo by Josh Puckett](https://allo.joshpuckett.me/)，配置 ROND=50、wght 100–900、opsz 9–32 | OFL 1.1 |
| `noto-serif-sc-subset.woff2` | 思源宋体 / Noto Serif SC（中文标题与正文） | [adobe-fonts/source-han-serif](https://github.com/adobe-fonts/source-han-serif) / Google Fonts | OFL 1.1 |
| `noto-sans-sc-subset.woff2` | 思源黑体 / Noto Sans SC（界面控件） | 同上 | OFL 1.1 |
| `geist-latin.woff2`、`geist-mono-latin.woff2` | Geist / Geist Mono | [vercel/geist-font](https://github.com/vercel/geist-font) | OFL 1.1 |

## 子集化说明

- Allo：原始变量字体 925 KB，用 `varLib.instancer` 把圆度轴 ROND 固定为 50，再用 `pyftsubset` 只保留拉丁与符号区，得到 **181 KB**
- 思源宋体：用 Google Fonts `css2?text=` 接口按站点实际用到的 577 个汉字生成子集，**208 KB**，保留 wght 200–900 变量轴
- 修改文案后若出现新汉字，需重新生成子集，否则缺字会回退到系统宋体

## 重新生成

```bash
# 1) 提取站点用到的全部汉字
python - <<'PY'
import re
h = open('index.html', encoding='utf-8').read()
s = open('assets/app.js', encoding='utf-8').read()
chars = ''.join(sorted({c for c in re.sub(r'<[^>]+>', ' ', h) + s if '\u4e00' <= c <= '\u9fff'}))
open('chars.txt', 'w', encoding='utf-8').write(chars)
print(len(chars))
PY

# 2) 用 Google Fonts 按文本取子集（把 chars.txt 内容 URL 编码后拼进 text=）
# https://fonts.googleapis.com/css2?family=Noto+Serif+SC:wght@200..900&display=swap&text=<编码后的汉字>
```
