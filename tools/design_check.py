#!/usr/bin/env python3
"""Visual-system checks for the zixi-seat static site."""

from __future__ import annotations

import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
ASSETS = ROOT / "assets"
HTML_FILES = (ROOT / "index.html", ROOT / "share.html")
CSS_FILES = sorted(ASSETS.glob("*.css"))

ALLOWED_HEX = {
    "6e675a",
    "8a8375",
    "c9604a",
    "8a7e6f",
    "6a6055",
    "fffcf0", "f2f0e5", "e6e4d9", "dad8ce", "cecdc3", "b7b5ac",
    "9f9d96", "878580", "6f6e69", "100f0f", "1c1b1a", "282726",
    "343331", "403e3c", "575653", "205ea6", "4385be", "e3eaf4",
    "1e2a36", "c03e35", "d14d41", "ffffff", "000000", "111010",
    "0e0d0c", "141210", "1a1714", "2a2622", "3b342c", "ede6d8",
    "a79f92", "8a8377", "d8a657", "191307", "c4573f", "f7f4e6",
    "fbf8ec", "e2ded0", "c9c3b2", "14130f", "5c574d", "767061",
    "8a6417", "b03a24", "4f6b3a", "a33a2a",
}
PURE_HEX = {"ffffff", "000000"}
APPROVED_ACCENT_HEX = {"205ea6", "4385be", "d8a657", "8a6417"}
M7_LUCK_HEX = {"4f6b3a", "a33a2a", "8a6417", "c9c3b2", "205ea6"}
ALLOWED_RADII = {8, 12, 16, 24, 40}
SPACING_PROPERTY = re.compile(
    r"^(?:margin|padding|gap|row-gap|column-gap|top|right|bottom|left)(?:-(?:top|right|bottom|left))?$",
    re.IGNORECASE,
)

FAILURES = 0


def report(ok: bool, label: str, detail: str = "") -> None:
    global FAILURES
    status = "PASS" if ok else "FAIL"
    suffix = f" - {detail}" if detail else ""
    print(f"{status} {label}{suffix}")
    if not ok:
        FAILURES += 1


def read(path: Path) -> str:
    return path.read_text(encoding="utf-8-sig")


def css_rows() -> list[tuple[Path, str]]:
    return [(path, read(path)) for path in CSS_FILES]


MASK_DECLARATION = re.compile(r"(?:-webkit-)?mask-image\s*:[^;]+;", re.IGNORECASE)


def check_decorative_effects() -> None:
    # mask-image 里的渐变只是遮罩形状，不产生可见的渐变填充，扫描前先剔除；
    # 其他任何位置出现渐变仍按原规则报错。
    forbidden = ("linear-gradient", "radial-gradient", "conic-gradient", "backdrop-filter")
    hits = []
    for path, text in css_rows():
        lower = MASK_DECLARATION.sub("", text).lower()
        for token in forbidden:
            if token in lower:
                hits.append(f"{path.name}: {token}")
    report(not hits, "1. no gradients or backdrop filters", "; ".join(hits))


def check_legacy_gold() -> None:
    forbidden = ("#c9a34a", "#d9a63c", "gold")
    hits = []
    for path, text in css_rows():
        lower = text.lower()
        for token in forbidden:
            if token in lower:
                hits.append(f"{path.name}: {token}")
    report(not hits, "2. no legacy gold tokens", "; ".join(hits))


def check_hex_allowlist() -> None:
    hits = []
    for path, text in css_rows():
        for line_number, line in enumerate(text.splitlines(), start=1):
            for match in re.finditer(r"#[0-9a-fA-F]{6}\b", line):
                value = match.group(0)[1:].lower()
                if value not in ALLOWED_HEX:
                    hits.append(f"{path.name}:{line_number}: #{value}")
                elif value in PURE_HEX and "allow-pure" not in line.lower():
                    hits.append(f"{path.name}:{line_number}: #{value} needs allow-pure")
    report(not hits, "3. CSS HEX values are approved tokens", "; ".join(hits[:12]))


def check_spacing_grid() -> None:
    hits = []
    for path, text in css_rows():
        clean = re.sub(r"/\*.*?\*/", "", text, flags=re.DOTALL)
        for match in re.finditer(r"(?P<prop>[-\w]+)\s*:\s*(?P<value>[^;{}]+);", clean):
            prop = match.group("prop")
            if not SPACING_PROPERTY.fullmatch(prop):
                continue
            for amount in re.findall(r"-?(?:\d+\.\d+|\d+)px", match.group("value")):
                number = float(amount[:-2])
                if number in (0, 1) or (number > 1 and number.is_integer() and number % 4 == 0):
                    continue
                hits.append(f"{path.name}: {prop}: {match.group('value').strip()}")
                break
    report(not hits, "4. spacing follows the 4px grid", "; ".join(hits[:12]))


def check_single_accent() -> None:
    values = []
    for path, text in css_rows():
        for match in re.finditer(r"--accent\s*:\s*(#[0-9a-fA-F]{6})\s*;", text):
            values.append((path.name, match.group(1).lower()))
    ok = bool(values) and all(value[1:] in APPROVED_ACCENT_HEX for _, value in values)
    report(ok, "5. accent uses approved theme tokens", ", ".join(f"{p}:{v}" for p, v in values))


def check_fonts_and_external_links() -> None:
    hits = []
    face_count = 0
    for path, text in css_rows():
        for block in re.finditer(r"@font-face\s*\{(.*?)\}", text, flags=re.DOTALL):
            face_count += 1
            body = block.group(1)
            sources = re.search(r"src\s*:\s*([^;]+);", body, flags=re.IGNORECASE)
            if not sources:
                hits.append(f"{path.name}: @font-face without src")
                continue
            urls = re.findall(r"url\(\s*['\"]?([^'\")]+)['\"]?\s*\)", sources.group(1))
            if not urls:
                hits.append(f"{path.name}: @font-face src has no local url")
            for source in urls:
                if source.startswith(("http://", "https://", "data:")):
                    hits.append(f"{path.name}: remote font {source}")
                    continue
                target = (path.parent / source).resolve()
                if not target.is_file():
                    hits.append(f"{path.name}: missing font {source}")
    if face_count < 2:
        hits.append(f"expected at least 2 @font-face rules, found {face_count}")
    for path in HTML_FILES:
        text = read(path)
        if "http://" in text or "https://" in text:
            hits.append(f"{path.name}: external URL reference")
    report(not hits, "6. self-hosted fonts and no external page links", "; ".join(hits))


def check_radius_tokens() -> None:
    variables: dict[str, str] = {}
    source_rows = css_rows()
    for _, text in source_rows:
        for match in re.finditer(r"(--[\w-]+)\s*:\s*([^;{}]+);", text):
            variables[match.group(1)] = match.group(2).strip()

    hits = []
    for path, text in source_rows:
        for match in re.finditer(r"border-radius\s*:\s*([^;{}]+);", text, flags=re.IGNORECASE):
            value = match.group(1).strip()
            for _ in range(4):
                value = re.sub(
                    r"var\(\s*(--[\w-]+)\s*\)",
                    lambda item: variables.get(item.group(1), item.group(0)),
                    value,
                )
            for amount in re.findall(r"(?:\d+\.\d+|\d+)px", value):
                number = float(amount[:-2])
                if number not in ALLOWED_RADII:
                    hits.append(f"{path.name}: border-radius: {match.group(1).strip()}")
                    break
            for percent in re.findall(r"(?:\d+\.\d+|\d+)%", value):
                if float(percent[:-1]) != 50:
                    hits.append(f"{path.name}: border-radius: {match.group(1).strip()}")
                    break
    report(not hits, "7. border radii use the approved scale", "; ".join(hits[:12]))


def check_share_poster_contract() -> None:
    text = read(ASSETS / "share.css")
    clean = re.sub(r"/\*.*?\*/", "", text, flags=re.DOTALL)
    problems = []

    required = {
        "story padding": r'\.share-poster\[data-format="story"\]\s*\{[^}]*padding:\s*72px;',
        "landscape padding": r'\.share-poster\[data-format="landscape"\]\s*\{[^}]*padding:\s*48px;',
        "story conclusion": r'\.poster-conclusion h2\s*\{[^}]*font-size:\s*96px;',
        "landscape conclusion": r'data-format="landscape"\]\s+\.poster-conclusion h2\s*\{[^}]*font-size:\s*64px;',
        "story actions": r'\.poster-actions li\s*\{[^}]*font-size:\s*28px;',
        "landscape actions": r'data-format="landscape"\]\s+\.poster-actions li\s*\{[^}]*font-size:\s*18px;',
        "story QR": r'\.poster-qr\s*\{[^}]*width:\s*220px;[^}]*height:\s*220px;',
        "landscape QR": r'data-format="landscape"\]\s+\.poster-qr\s*\{[^}]*width:\s*150px;[^}]*height:\s*150px;',
        "story compass": r'\.poster-compass-wrap\s*\{[^}]*width:\s*640px;',
        "landscape compass": r'data-format="landscape"\]\s+\.poster-compass-wrap\s*\{[^}]*width:\s*420px;',
        "fit transform": r'transform:\s*scale\(var\(--fit\)\);',
        "fit origin": r'transform-origin:\s*top left;',
        "story print page": r'@page posterStory\s*\{[^}]*size:\s*A4 portrait;',
        "landscape print page": r'@page posterLandscape\s*\{[^}]*size:\s*A4 landscape;',
    }
    for label, pattern in required.items():
        if not re.search(pattern, clean, flags=re.DOTALL):
            problems.append(f"missing {label}")
    if "drop-shadow" in clean:
        problems.append("share poster keeps a decorative shadow")
    if "gradient" in clean or "backdrop-filter" in clean:
        problems.append("share poster uses a forbidden decorative effect")

    report(not problems, "8. share poster follows the M4 visual contract", "; ".join(problems))


def check_m5_accessibility_contract() -> None:
    app_css = read(ASSETS / "app.css")
    share_css = read(ASSETS / "share.css")
    problems = []

    required = (
        (app_css, ".button {\n  display: inline-flex;\n  min-height: 44px;", "button target"),
        (app_css, ".segmented span {\n  display: flex;\n  min-height: 44px;", "segmented target"),
        (app_css, ".choice-chip,\n.win-choice,\n.window-clear {\n  min-height: 44px;", "chip target"),
        (app_css, "summary {\n  min-height: 44px;", "summary target"),
        (share_css, ".format-switch-button {\n  min-height: 44px;", "format target"),
        (app_css, "outline: 2px solid var(--accent);\n  outline-offset: 2px;", "focus ring"),
        (app_css, "animation: none !important;", "reduced motion"),
    )
    for text, needle, label in required:
        if needle not in text:
            problems.append(f"missing {label}")
    report(not problems, "9. M5 interaction and accessibility contract", "; ".join(problems))


def check_m6_contract() -> None:
    app_css = read(ASSETS / "app.css")
    share_css = read(ASSETS / "share.css")
    index = read(ROOT / "index.html")
    problems = []

    phrase = "\u5947\u95e8\u76d8\u9762 + \u5854\u7f57\uff0c\u7ed9\u51fa\u843d\u5ea7\u65b9\u4f4d\u3001\u9762\u671d\u65b9\u5411\u548c\u5230\u9986\u65f6\u95f4"
    summary = "\u8fd9\u662f\u4ec0\u4e48"
    hero_match = re.search(r'(<details class="hero-more">\s*<summary>[^<]+</summary>\s*<p>.*?</p>\s*</details>)', index, re.DOTALL)
    if not hero_match or summary not in hero_match.group(1) or phrase not in hero_match.group(1):
        problems.append("hero explanation is not inside the closed hero-more disclosure")
    if re.search(r'<details class="hero-more"\b[^>]*\bopen\b', index):
        problems.append("hero-more is open by default")
    if 'class="hero-lede"' in index:
        problems.append("legacy visible hero-lede remains")
    if '<p id="conclusionTitle"' in index or '<h2 id="conclusionTitle"' not in index:
        problems.append("conclusion display text is not a heading")

    for path, css in ((ASSETS / "app.css", app_css), (ASSETS / "share.css", share_css)):
        for match in re.finditer(r"font-size\s*:\s*(\d+(?:\.\d+)?)px\s*;", css):
            value = float(match.group(1))
            if (10 <= value < 14) or value == 15:
                start = css.rfind("{", 0, match.start())
                selector = css[max(0, start - 160):start].split("}")[-1].strip()
                caption_ok = value in (11, 12) and any(k in selector for k in
                                                       (".compass-note", ".compass-caption", ".dial-degree", ".disclaimer"))
                if not caption_ok:
                    problems.append(f"{path.name}: small font-size {match.group(0)} near {selector[-80:]}")
                    break

    required = (
        (app_css, "--radius-pill: 40px;", "40px pill token"),
        (app_css, ".hero-actions {\n  display: flex;\n  grid-area: actions;\n  flex-wrap: wrap;\n  align-items: center;\n  gap: 16px;", "16px hero button gap"),
        (app_css, ".result-hero {\n  width: min(100%, 480px);\n  margin: 32px auto 0;", "32px conclusion-compass rhythm"),
        (app_css, ".hero-cta {\n  display: flex;\n  width: min(100%, 520px);\n  flex-wrap: wrap;\n  justify-content: center;\n  gap: 16px;\n  margin: 32px auto 0;", "32px compass-action rhythm"),
        (app_css, "min-height: 48px;\n  color: var(--text-1);\n  font-size: 16px;\n  font-weight: 600;\n  line-height: 48px;", "48px details summary"),
        (app_css, "box-shadow: inset 0 0 0 1px var(--accent-line);", "0.14 accent back line"),
        (share_css, "column-gap: 48px;", "48px landscape columns"),
        (share_css, "row-gap: 64px;", "64px story rows"),
    )
    for css, token, label in required:
        if token not in css:
            problems.append(f"missing {label}")

    non_rounded = re.findall(r"border-radius\s*:\s*(?:999|4)px\s*;", app_css + share_css, re.IGNORECASE)
    if non_rounded:
        problems.append("forbidden 999px/4px radius token remains")
    if "filter: drop-shadow(" in app_css or "filter: drop-shadow(" in share_css:
        problems.append("decorative drop shadow remains")
    nested_lines = (
        ".result-intro {[^}]*border-bottom: 1px",
        ".conclusion-block {[^}]*border-bottom: 1px",
        ".result-actions {[^}]*border-top: 1px",
        ".score-details,\n.analysis-details {[^}]*border-top: 1px",
        ".facts {[^}]*border:",
        ".fact {[^}]*border-bottom: 1px",
    )
    for pattern in nested_lines:
        if re.search(pattern, app_css, re.DOTALL):
            problems.append("result page retains extra separator/nested border")
            break

    report(not problems, "10. M6 disclosure, type, radius, and spacing contract", "; ".join(problems))


def check_m7_luck_contract() -> None:
    app_css = read(ASSETS / "app.css")
    share_css = read(ASSETS / "share.css")
    app_js = read(ASSETS / "app.js")
    share_js = read(ASSETS / "share.js")
    problems = []

    missing_allowlist = sorted(M7_LUCK_HEX - ALLOWED_HEX)
    if missing_allowlist:
        problems.append(f"luck colors missing from content allowlist: {', '.join(missing_allowlist)}")
    for source in (app_js, share_js):
        js_colors = {match.group(1)[1:].lower() for match in re.finditer(r"color:\s*'(#[0-9a-fA-F]{6})'", source)}
        if js_colors != M7_LUCK_HEX:
            problems.append(f"luck palette drift: {sorted(js_colors)}")
        if "--accent: #4F6B3A" in source or "--accent: #A33A2A" in source:
            problems.append("luck color became a new accent")

    for name, css in (("app.css", app_css), ("share.css", share_css)):
        if f"--accent: #4F6B3A" in css or f"--accent: #A33A2A" in css:
            problems.append(f"{name}: luck color became a new accent")

    required = (
        (app_css, ".luck-row {", "result luck row"),
        (app_css, ".luck-dot {\n  width: 8px;\n  height: 8px;", "result 8px dot"),
        (share_css, ".poster-luck {", "poster luck line"),
        (share_css, ".poster-luck-dot {\n  width: 8px;\n  height: 8px;", "poster 8px dot"),
    )
    for css, needle, label in required:
        if needle not in css:
            problems.append(f"missing {label}")

    report(not problems, "11. M7 luck colors stay content-only and use 8px dots", "; ".join(problems))



def main() -> int:
    check_decorative_effects()
    check_legacy_gold()
    check_hex_allowlist()
    check_spacing_grid()
    check_single_accent()
    check_fonts_and_external_links()
    check_radius_tokens()
    check_share_poster_contract()
    check_m5_accessibility_contract()
    check_m6_contract()
    check_m7_luck_contract()
    print(f"DONE {FAILURES}")
    return FAILURES


if __name__ == "__main__":
    raise SystemExit(main())
