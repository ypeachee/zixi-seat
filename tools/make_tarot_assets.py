"""把 RWS 1909 原始扫描件裁边、缩放、转 WebP，产出站点用的两档卡面。

用法：
    python tools/make_tarot_assets.py [原始目录]
默认从 %LOCALAPPDATA%\\Temp\\logozn\\rws_raw 读取 RWS1909 - *.jpeg，
输出 assets/tarot/rws/face/<id>.webp（360 宽）与 assets/tarot/rws/thumb/<id>.webp（180 宽）。
"""
import os, sys, json, glob
import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "assets", "tarot", "rws")
SUIT = {"Wands": "wands", "Cups": "cups", "Swords": "swords", "Pentacles": "pentacles"}
FACE_W, THUMB_W = 360, 180


def card_id(filename):
    body = filename.replace("RWS1909 - ", "").replace(".jpeg", "").replace("_", " ").strip()
    if body[0].isdigit():
        return "major-" + body[:2]
    suit, num = body.split(" ")
    return f"{SUIT[suit]}-{int(num):02d}"


def content_box(a, thresh=232, share=0.02):
    mask = a.min(axis=2) < thresh
    rows = np.where(mask.mean(axis=1) > share)[0]
    cols = np.where(mask.mean(axis=0) > share)[0]
    if not len(rows) or not len(cols):
        return 0, 0, a.shape[1], a.shape[0]
    return int(cols[0]), int(rows[0]), int(cols[-1]) + 1, int(rows[-1]) + 1


def main(src):
    files = sorted(glob.glob(os.path.join(src, "*.jpeg")))
    if len(files) < 78:
        sys.exit(f"只有 {len(files)} 张，需要 78 张：{src}")
    boxes = {}
    for f in files:
        a = np.array(Image.open(f).convert("RGB"))
        boxes[os.path.basename(f)] = content_box(a)
    # 统一裁切：取所有卡片的边距中位数，保证 78 张视觉一致
    lefts = [b[0] for b in boxes.values()]
    tops = [b[1] for b in boxes.values()]
    rights = [Image.open(f).width - boxes[os.path.basename(f)][2] for f in files]
    bots = [Image.open(f).height - boxes[os.path.basename(f)][3] for f in files]
    L, T = int(np.median(lefts)), int(np.median(tops))
    R, B = int(np.median(rights)), int(np.median(bots))
    print(f"统一裁边 L{L} T{T} R{R} B{B}")

    os.makedirs(os.path.join(OUT, "face"), exist_ok=True)
    os.makedirs(os.path.join(OUT, "thumb"), exist_ok=True)
    manifest = []
    total = 0
    for f in files:
        im = Image.open(f).convert("RGB")
        w, h = im.size
        im = im.crop((L, T, w - R, h - B))
        cid = card_id(os.path.basename(f))
        for folder, width, q in (("face", FACE_W, 76), ("thumb", THUMB_W, 72)):
            r = width / im.width
            out = im.resize((width, max(1, round(im.height * r))), Image.LANCZOS)
            p = os.path.join(OUT, folder, cid + ".webp")
            out.save(p, "WEBP", quality=q, method=6)
            if folder == "face":
                total += os.path.getsize(p)
        manifest.append({"id": cid, "source": os.path.basename(f)})

    json.dump({"deck": "Rider-Waite-Smith 1909 (Pamela Colman Smith), public domain",
               "source": "Wikimedia Commons, Category:Rider-Waite tarot deck (Roses & Lilies)",
               "cards": manifest},
              open(os.path.join(OUT, "manifest.json"), "w", encoding="utf-8"),
              ensure_ascii=False, indent=1)
    print(f"78 张完成：face 合计 {total/1024:.0f}KB")


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else
         os.path.join(os.environ["LOCALAPPDATA"], "Temp", "logozn", "rws_raw"))
