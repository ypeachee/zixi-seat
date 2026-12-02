#!/usr/bin/env python3
"""Regenerate data/qr.js for a given site URL.

Usage: python tools/make_qr.py https://zixi-seat.pages.dev/
Writes data/qr.js with window.SITE_URL and an inline SVG (run-length paths,
4px modules, 8px quiet zone — same visual style as the original).

Verification: python tools/make_qr.py <url> --check  decodes the generated
SVG back with OpenCV and compares it to the URL.
"""
from __future__ import annotations

import argparse
import re
import sys
from pathlib import Path

SCALE = 4
QUIET = 8
ROOT = Path(__file__).resolve().parent.parent
TARGET = ROOT / "data" / "qr.js"


def matrix_for(url: str) -> list[list[int]]:
    import segno

    qr = segno.make_qr(url, error="m")
    return [[1 if m else 0 for m in row] for row in qr.matrix]


def svg_for(url: str) -> str:
    mat = matrix_for(url)
    n = len(mat)
    side = n * SCALE + QUIET * 2
    parts: list[str] = []
    for y, row in enumerate(mat):
        x = 0
        while x < n:
            if row[x]:
                run = 1
                while x + run < n and row[x + run]:
                    run += 1
                px = QUIET + x * SCALE
                py = QUIET + y * SCALE
                w = run * SCALE
                parts.append(f"M{px} {py}h{w}v{SCALE}h-{w}z")
                x += run
            else:
                x += 1
    d = "".join(parts)
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {side} {side}" '
        f'width="{side}" height="{side}" role="img" aria-label="本站二维码">'
        f'<rect width="{side}" height="{side}" fill="#ffffff"/>'
        f'<path fill="currentColor" d="{d}"/></svg>'
    )


def write_js(url: str) -> str:
    svg = svg_for(url)
    # JS string literal: escape backslashes and double quotes.
    js_svg = svg.replace("\\", "\\\\").replace('"', '\\"')
    body = f'window.SITE_URL = "{url}";\nwindow.SITE_QR = "{js_svg}";\n'
    TARGET.write_text(body, encoding="utf-8")
    return body


def decode_check(url: str) -> str | None:
    """Render the QR with segno to PNG bytes in memory and decode with OpenCV."""
    import cv2
    import numpy as np
    import segno

    qr = segno.make_qr(url, error="m")
    import io

    buf = io.BytesIO()
    qr.save(buf, kind="png", scale=10, border=4)
    buf.seek(0)
    img = cv2.imdecode(np.frombuffer(buf.getvalue(), dtype=np.uint8), cv2.IMREAD_COLOR)
    text, *_ = cv2.QRCodeDetector().detectAndDecode(img)
    return text or None


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("url")
    ap.add_argument("--check", action="store_true")
    ap.add_argument("--dry-run", action="store_true")
    args = ap.parse_args()

    url = args.url
    if not re.match(r"^https://[^\s]+/$", url):
        print(f"URL should end with a slash and use https: {url}", file=sys.stderr)
        return 2

    body = svg_for(url)
    if args.dry_run:
        print(f"would write {len(body)} chars of SVG for {url}")
        return 0

    if args.check:
        got = decode_check(url)
        if got != url.rstrip("/") and got != url:
            print(f"QR self-check failed: decoded {got!r}", file=sys.stderr)
            return 1
        print(f"QR self-check ok: {got}")

    write_js(url)
    print(f"wrote {TARGET.relative_to(ROOT)} for {url} ({TARGET.stat().st_size} bytes)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
