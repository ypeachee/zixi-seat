#!/usr/bin/env python3
"""Static and business-rule checks for the zixi-seat site."""

from __future__ import annotations

import json
import re
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parent.parent
INDEX = ROOT / "index.html"
SHARE = ROOT / "share.html"
ASSETS = ROOT / "assets"
DATA = ROOT / "data"

FAILURES = 0


def report(ok: bool, label: str, detail: str = "") -> None:
    global FAILURES
    status = "PASS" if ok else "FAIL"
    suffix = f" - {detail}" if detail else ""
    print(f"{status} {label}{suffix}")
    if not ok:
        FAILURES += 1


def read_text(path: Path) -> str:
    return path.read_text(encoding="utf-8-sig")


def parse_window_json(filename: str, variable: str) -> Any:
    text = read_text(DATA / filename)
    match = re.fullmatch(
        rf"\s*window\.{re.escape(variable)}\s*=\s*(.*?)\s*;\s*",
        text,
        flags=re.DOTALL,
    )
    if not match:
        raise ValueError(f"window.{variable} assignment not found")
    return json.loads(match.group(1))


def html_references(path: Path) -> list[str]:
    html = read_text(path)
    return re.findall(
        r"<(?:script|link)\b[^>]*\b(?:src|href)\s*=\s*['\"]([^'\"]+)['\"]",
        html,
        flags=re.IGNORECASE,
    )


def missing_references(path: Path) -> list[str]:
    missing = []
    for reference in html_references(path):
        # 绝对地址是 canonical / og:image 这类元数据，不是本站资源，也不是页面请求
        if reference.startswith(("data:", "#", "http://", "https://", "mailto:")):
            continue
        target = (ROOT / reference).resolve()
        try:
            target.relative_to(ROOT.resolve())
        except ValueError:
            missing.append(reference)
            continue
        if not target.is_file():
            missing.append(reference)
    return missing


def check_local_references() -> None:
    missing = missing_references(INDEX)
    report(not missing, "1. index.html local references", ", ".join(missing))


def check_forbidden_resources() -> None:
    banned = ("http://", "https://", "fetch(", "XMLHttpRequest", "localStorage", "sessionStorage")
    files = [INDEX, SHARE]
    for directory in (ASSETS, DATA):
        if directory.is_dir():
            files.extend(
                path
                for path in directory.rglob("*")
                if path.is_file() and path.suffix.lower() not in {".woff", ".woff2", ".png", ".ico", ".jpg", ".jpeg", ".webp"}
            )
    violations = []
    for path in files:
        try:
            text = read_text(path)
        except UnicodeDecodeError:
            violations.append(f"{path.name}: non-UTF-8")
            continue
        if path == DATA / "qr.js":
            # SITE_URL is displayed as plain text, and the inline SVG carries the
            # standard XML namespace. Neither is loaded over the network.
            text = re.sub(
                r'''window\.SITE_URL\s*=\s*(?:"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')\s*;''',
                "",
                text,
            )
        # 内联 SVG 的 XML 命名空间不是网络请求，任何 JS 里都允许
        text = text.replace("http://www.w3.org/2000/svg", "")
        # canonical / og / twitter 是给爬虫看的元数据，浏览器不会去请求，不算外链
        text = re.sub(
            r'<(?:link|meta)\b[^>]*\b(?:rel="canonical"|property="og:[^"]+"|name="twitter:[^"]+")[^>]*>',
            "",
            text,
            flags=re.IGNORECASE,
        )
        for token in banned:
            if token in text:
                violations.append(f"{path.relative_to(ROOT)}: {token}")
    report(not violations, "2. no external or browser-storage resources", "; ".join(violations))


def check_data_files() -> None:
    try:
        seat = parse_window_json("seat.js", "SEAT_DATA")
        tarot = parse_window_json("tarot.js", "TAROT")
        cities = parse_window_json("cities.js", "CITIES")
    except (OSError, ValueError, json.JSONDecodeError) as error:
        report(False, "3. data files parse and have required shape", str(error))
        return

    problems = []
    days = seat.get("days", {}) if isinstance(seat, dict) else {}
    if len(days) < 30:
        problems.append(f"seat days={len(days)} (<30)")
    if not isinstance(tarot, dict) or len(tarot.get("majors", [])) != 22:
        problems.append("tarot majors != 22")
    if not isinstance(tarot, dict) or len(tarot.get("ranks", [])) != 14:
        problems.append("tarot ranks != 14")
    if not isinstance(cities, list) or not cities:
        problems.append("cities empty")

    for date, day in days.items():
        shichen = day.get("shichen", {})
        if len(shichen) != 7:
            problems.append(f"{date} shichen={len(shichen)}")
            continue
        for name, sc in shichen.items():
            rows = sc.get("p", [])
            if len(rows) != 8:
                problems.append(f"{date} {name} p={len(rows)}")

    report(not problems, "3. data files parse and have required shape", "; ".join(problems[:8]))


def check_dom_ids() -> None:
    html = read_text(INDEX)
    app = read_text(ASSETS / "app.js")
    html_ids = set(re.findall(r"\bid\s*=\s*['\"]([^'\"]+)['\"]", html))
    used_ids = set(re.findall(r"document\.getElementById\(\s*['\"]([^'\"]+)['\"]\s*\)", app))
    missing = sorted(used_ids - html_ids)
    report(bool(used_ids) and not missing, "4. app.js element ids exist in index.html", ", ".join(missing))


MEN_SCORE = {
    "开门": 3.0,
    "生门": 2.5,
    "休门": 2.0,
    "景门": -0.5,
    "杜门": -0.5,
    "惊门": -2.0,
    "伤门": -2.0,
    "死门": -3.0,
}
HOUSE_SCORE = {
    "生气": 3.0,
    "天医": 2.5,
    "延年": 2.0,
    "伏位": 1.0,
    "祸害": -1.0,
    "六煞": -1.5,
    "五鬼": -2.5,
    "绝命": -3.0,
}
GUA = {
    1: {"g": "坎", "生气": "东南", "延年": "南", "天医": "东", "伏位": "北", "祸害": "西", "六煞": "西北", "五鬼": "东北", "绝命": "西南"},
    2: {"g": "坤", "生气": "东北", "延年": "西北", "天医": "西", "伏位": "西南", "祸害": "东", "六煞": "南", "五鬼": "东南", "绝命": "北"},
    3: {"g": "震", "生气": "南", "延年": "东南", "天医": "北", "伏位": "东", "祸害": "西南", "六煞": "东北", "五鬼": "西北", "绝命": "西"},
    4: {"g": "巽", "生气": "北", "延年": "东", "天医": "南", "伏位": "东南", "祸害": "西北", "六煞": "西", "五鬼": "西南", "绝命": "东北"},
    6: {"g": "乾", "生气": "西", "延年": "西南", "天医": "东北", "伏位": "西北", "祸害": "东南", "六煞": "北", "五鬼": "东", "绝命": "南"},
    7: {"g": "兑", "生气": "西北", "延年": "东北", "天医": "西南", "伏位": "西", "祸害": "北", "六煞": "东南", "五鬼": "南", "绝命": "东"},
    8: {"g": "艮", "生气": "西南", "延年": "西", "天医": "西北", "伏位": "东北", "祸害": "南", "六煞": "东", "五鬼": "北", "绝命": "东南"},
    9: {"g": "离", "生气": "东", "延年": "北", "天医": "东南", "伏位": "南", "祸害": "东北", "六煞": "西南", "五鬼": "西", "绝命": "西北"},
}
DIRS = ("北", "东北", "东", "东南", "南", "西南", "西", "西北")


def parse_direction(value: Any) -> str:
    match = re.search(r"(东北|东南|西北|西南|东|南|西|北)", str(value or ""))
    return match.group(1) if match else ""


def calc_gua(year: int, sex: str) -> int:
    digit_sum = sum(int(digit) for digit in str(year))
    if sex == "male":
        gua = 11 - (digit_sum % 9)
        if gua > 9:
            gua -= 9
        if gua == 5:
            gua = 2
    else:
        gua = (digit_sum % 9) + 4
        if gua > 9:
            gua -= 9
        if gua == 5:
            gua = 8
    return gua


def score_palaces(seat: dict[str, Any], day: dict[str, Any], sc: dict[str, Any], birth: int | None = None, sex: str = "") -> list[tuple[str, float]]:
    scores = {direction: 0.0 for direction in DIRS}

    for row in sc["p"]:
        palace = int(row[0])
        direction = seat["meta"]["palace_dirs"].get(str(palace))
        if not direction:
            continue
        door = row[1]
        if door in MEN_SCORE:
            scores[direction] += MEN_SCORE[door]
        if any(stem in str(row[3]) for stem in "乙丙丁"):
            scores[direction] += 1.5
        if int(sc["zf"][1]) == palace:
            scores[direction] += 1.0
        if any(pattern[0] == "三奇配吉门" and int(pattern[1]) == palace for pattern in sc["pat"]):
            scores[direction] += 2.0

    year = day.get("year", {})
    wuhuang = parse_direction(year.get("wuhuang"))
    erhei = parse_direction(year.get("erhei"))
    sansha = parse_direction(year.get("sansha"))
    if wuhuang:
        scores[wuhuang] -= 2.5
    if erhei:
        scores[erhei] -= 1.5
    if sansha:
        scores[sansha] -= 1.0
    day_sha = re.search(r"煞\s*(东北|东南|西北|西南|东|南|西|北)", str(day.get("chong", "")))
    if day_sha:
        scores[day_sha.group(1)] -= 1.0

    if birth is not None and sex in {"male", "female"}:
        gua = GUA[calc_gua(birth, sex)]
        for name, points in HOUSE_SCORE.items():
            scores[gua[name]] += points

    order = {direction: index for index, direction in enumerate(DIRS)}
    return sorted(scores.items(), key=lambda item: (-item[1], order[item[0]]))


def check_business_scores() -> None:
    try:
        seat = parse_window_json("seat.js", "SEAT_DATA")
        day = seat["days"]["2026-12-05"]
        sc = day["shichen"]["辰"]
        baseline = score_palaces(seat, day, sc)
        with_birth = score_palaces(seat, day, sc, 2004, "male")
    except (OSError, ValueError, KeyError, json.JSONDecodeError) as error:
        report(False, "5. baseline 2026-12-05 辰 scoring", str(error))
        report(False, "6. 2004 male eight-house scoring", str(error))
        return

    baseline_ok = (
        baseline[0][0] == "东北"
        and abs(baseline[0][1] - 6.5) < 1e-9
        and baseline[1][0] == "东南"
        and abs(baseline[1][1] - 6.0) < 1e-9
    )
    report(
        baseline_ok,
        "5. baseline 2026-12-05 辰 scoring",
        f"{baseline[0][0]} {baseline[0][1]:.1f}, {baseline[1][0]} {baseline[1][1]:.1f}",
    )

    birth_ok = (
        calc_gua(2004, "male") == 2
        and with_birth[0][0] == "东北"
        and abs(with_birth[0][1] - 9.5) < 1e-9
        and with_birth[1][0] == "东南"
        and abs(with_birth[1][1] - 3.5) < 1e-9
    )
    report(
        birth_ok,
        "6. 2004 male eight-house scoring",
        f"gua={calc_gua(2004, 'male')}, {with_birth[0][0]} {with_birth[0][1]:.1f}, {with_birth[1][0]} {with_birth[1][1]:.1f}",
    )


def mulberry32(seed: int):
    value = seed & 0xFFFFFFFF
    mask = 0xFFFFFFFF

    def imul(left: int, right: int) -> int:
        return (left * right) & mask

    def random_value() -> float:
        nonlocal value
        value = (value + 0x6D2B79F5) & mask
        result = imul(value ^ (value >> 15), 1 | value)
        result = ((result + imul(result ^ (result >> 7), 61 | result)) & mask) ^ result
        result &= mask
        return ((result ^ (result >> 14)) & mask) / 4294967296.0

    return random_value


def tarot_draw(tarot: dict[str, Any], seed: int, factor: str = "afternoon") -> tuple[tuple[str, int, bool], ...]:
    deck: list[tuple[str, int, str]] = []
    for index, card in enumerate(tarot["majors"]):
        deck.append(("major", index, card["elem"]))
    for suit_index, suit in enumerate(tarot["suits"]):
        for rank_index in range(len(tarot["ranks"])):
            deck.append(("minor", suit_index * 100 + rank_index, suit["elem"]))

    factor_elements = {"morning": {"火", "风"}, "afternoon": {"水", "土"}, "night": set()}[factor]
    spread = ((0, 1, 0.6), (1, 1, 0.6), (0, 1, 0.7))
    random_value = mulberry32(seed)
    picked: list[tuple[str, int, bool]] = []

    for major_key, _, upright_chance in spread:
        weights = []
        for kind, _, element in deck:
            base = 60 / 28 if major_key == 1 and kind == "major" else 1
            boost = (1 if factor == "night" and kind == "major" else 0) + (1 if element in factor_elements else 0)
            weights.append(base * (1.08 if boost else 1))
        cursor = random_value() * sum(weights)
        chosen_index = len(deck) - 1
        for index, weight in enumerate(weights):
            cursor -= weight
            if cursor < 0:
                chosen_index = index
                break
        kind, card_index, _ = deck.pop(chosen_index)
        upright = random_value() < upright_chance
        picked.append((kind, card_index, upright))

    return tuple(picked)


def tarot_deck_order(
    tarot: dict[str, Any],
    seed: int,
    factor: str = "afternoon",
) -> tuple[tuple[str, int, bool], ...]:
    deck: list[tuple[str, int, str]] = []
    for index, card in enumerate(tarot["majors"]):
        deck.append(("major", index, card["elem"]))
    for suit_index, suit in enumerate(tarot["suits"]):
        for rank_index in range(len(tarot["ranks"])):
            deck.append(("minor", suit_index * 100 + rank_index, suit["elem"]))

    factor_elements = {"morning": {"火", "风"}, "afternoon": {"水", "土"}, "night": set()}[factor]
    major_keys = (0, 1, 0)
    upright_chances = (0.6, 0.6, 0.7)
    random_value = mulberry32(seed)
    ordered: list[tuple[str, int, bool]] = []
    for position in range(78):
        major_key = major_keys[position] if position < len(major_keys) else 0
        weights = []
        for kind, _, element in deck:
            base = 60 / 28 if major_key == 1 and kind == "major" else 1
            boost = (1 if factor == "night" and kind == "major" else 0) + (1 if element in factor_elements else 0)
            weights.append(base * (1.08 if boost else 1))
        cursor = random_value() * sum(weights)
        chosen_index = len(deck) - 1
        for index, weight in enumerate(weights):
            cursor -= weight
            if cursor < 0:
                chosen_index = index
                break
        kind, card_index, _ = deck.pop(chosen_index)
        chance = upright_chances[position] if position < len(upright_chances) else 0.6
        ordered.append((kind, card_index, random_value() < chance))
    return tuple(ordered)


def check_tarot_determinism() -> None:
    try:
        tarot = parse_window_json("tarot.js", "TAROT")
        runs = [tarot_draw(tarot, 3141592653, "afternoon") for _ in range(3)]
        deck_runs = [tarot_deck_order(tarot, 3141592653, "afternoon") for _ in range(3)]
    except (OSError, ValueError, KeyError, json.JSONDecodeError) as error:
        report(False, "7. same seed deck and spread are deterministic", str(error))
        return
    ok = runs[0] == runs[1] == runs[2] and deck_runs[0] == deck_runs[1] == deck_runs[2]
    report(ok, "7. same seed deck and spread are deterministic", f"deck={len(deck_runs[0])} cards; spread={runs[0]}")


def check_shared_pages() -> None:
    problems = []
    for path in (INDEX, SHARE):
        missing = missing_references(path)
        if missing:
            problems.append(f"{path.name}: missing {', '.join(missing)}")
        references = {Path(reference).as_posix() for reference in html_references(path)}
        for required in ("data/qr.js", "assets/room.js"):
            if required not in references:
                problems.append(f"{path.name}: missing {required}")
    report(not problems, "8. index/share local references and shared assets", "; ".join(problems))


def check_qr() -> None:
    try:
        text = read_text(DATA / "qr.js")
        url_match = re.search(
            r'''window\.SITE_URL\s*=\s*("(?:\\.|[^"\\])*")\s*;''',
            text,
        )
        qr_match = re.search(
            r'''window\.SITE_QR\s*=\s*("(?:\\.|[^"\\])*")\s*;''',
            text,
        )
        if not url_match or not qr_match:
            raise ValueError("SITE_URL or SITE_QR assignment not found")
        site_url = json.loads(url_match.group(1))
        site_qr = json.loads(qr_match.group(1))
    except (OSError, ValueError, json.JSONDecodeError) as error:
        report(False, "9. qr.js inline SVG and site URL", str(error))
        return
    ok = (
        isinstance(site_url, str)
        and site_url.startswith("https://")
        and isinstance(site_qr, str)
        and site_qr.lstrip().startswith("<svg")
        and "viewBox" in site_qr
    )
    report(ok, "9. qr.js inline SVG and site URL", f"url={site_url}")


def check_tarot_reveal_logic() -> None:
    app = read_text(ASSETS / "app.js")
    ok = (
        app.count("is-drawing") >= 1
        and "is-revealed" in app
        and "classList.remove('is-drawing')" in app
    )
    report(ok, "10. tarot reveal removes is-drawing")


def check_room_state() -> None:
    app = read_text(ASSETS / "app.js")
    ok = (
        "'hall'" in app
        and re.search(r"ROOM_TYPES\s*=\s*\[[^\]]*['\"]hall['\"]", app, flags=re.DOTALL)
        and re.search(r"wins\s*:\s*\[\s*\]", app)
        and "wins: state.room.wins.slice()" in app
    )
    report(bool(ok), "11. hall room type and wins array state")


def check_tarot_picks_state() -> None:
    app = read_text(ASSETS / "app.js")
    function_ok = re.search(
        r"function\s+validateTarotPicks\s*\([^)]*\)\s*\{.*?picks\.length\s*===\s*SPREADS\[spread\]\.length",
        app,
        flags=re.DOTALL,
    )
    ok = (
        "picks: []" in app
        and "picks: state.tarot.picks.slice()" in app
        and function_ok is not None
    )
    report(bool(ok), "12. tarot picks state and spread-length validation")


def check_share_two_formats() -> None:
    html = read_text(SHARE)
    css = read_text(ASSETS / "share.css")
    js = read_text(ASSETS / "share.js")
    problems = []

    html_requirements = (
        'id="posterStage"',
        'id="sharePoster"',
        'data-format="story"',
        'class="format-switch"',
        'data-format-target="story"',
        'data-format-target="landscape"',
        'id="shareCompass"',
        'id="siteQr"',
    )
    for token in html_requirements:
        if token not in html:
            problems.append(f"share.html missing {token}")

    js_requirements = (
        "const POSTER_FORMATS = {",
        "story: { width: 1080, height: 1920 }",
        "landscape: { width: 1200, height: 630 }",
        "window.innerWidth < 768 ? 'story' : 'landscape'",
        "window.requestAnimationFrame",
        "getBoundingClientRect().width",
        "Math.min(1, stageWidth / dimensions.width)",
        "window.buildCompassResult(best.dir, faceDir, state.room.door, plan)",
    )
    for token in js_requirements:
        if token not in js:
            problems.append(f"share.js missing {token}")

    css_requirements = (
        'width: 1080px;',
        'height: 1920px;',
        'width: 1200px;',
        'height: 630px;',
        'transform: scale(var(--fit));',
        'transform-origin: top left;',
        'width: 220px;',
        'height: 220px;',
        'width: 150px;',
        'height: 150px;',
        'width: 640px;',
        'width: 420px;',
        '@page posterLandscape',
        'size: A4 landscape;',
    )
    for token in css_requirements:
        if token not in css:
            problems.append(f"share.css missing {token}")

    report(not problems, "13. share poster supports story and landscape formats", "; ".join(problems))


def check_share_single_source() -> None:
    js = read_text(ASSETS / "share.js")
    problems = []
    if "if (!location.hash.startsWith('#s=')) return state;" not in js:
        problems.append("legacy #s= hash parser changed")
    if "JSON.parse(base64UrlDecode(payload))" not in js:
        problems.append("legacy base64 hash decoder changed")
    if "const nums = payload.split(',')" not in js:
        problems.append("v1 numeric hash fallback removed")
    if "const ranked = scoreShichen(sc, day, state.birth, state.sex);" not in js:
        problems.append("scoreShichen call changed")
    if js.count("els.posterConclusion.innerHTML =") != 1:
        problems.append("conclusion is not rendered from one source")
    if js.count("els.posterMeta.textContent =") != 1:
        problems.append("median is not rendered from one source")
    if js.count("els.posterActions.innerHTML =") != 1:
        problems.append("actions are not rendered from one source")
    if "location.hash =" in js or "location.hash=" in js:
        problems.append("format selection persists through location.hash")
    if "window.buildRoomSvg" in js:
        problems.append("share poster still renders the room grid")
    report(not problems, "14. legacy hash links and single-source poster content", "; ".join(problems))


def check_m5_polish_contract() -> None:
    index = read_text(INDEX)
    share = read_text(SHARE)
    app = read_text(ASSETS / "app.js")
    share_js = read_text(ASSETS / "share.js")
    css = read_text(ASSETS / "app.css")
    share_css = read_text(ASSETS / "share.css")
    problems = []

    expected_scripts = {
        "index": [
            "data/cities.js", "data/seat.js", "data/tarot.js", "data/tarot-lore.js",
            "assets/tarot-art.js", "data/qr.js", "assets/room.js", "assets/app.js",
            "assets/smoke-out.js",
        ],
        "share": [
            "data/seat.js", "data/tarot.js", "data/tarot-lore.js",
            "assets/tarot-art.js", "data/qr.js", "assets/room.js", "assets/share.js",
        ],
    }
    for label, html in (("index", index), ("share", share)):
        if not re.search(r'<html\b[^>]*\blang=["\']zh-CN["\']', html, flags=re.IGNORECASE):
            problems.append(f"{label}.html lang is not zh-CN")
        tags = re.findall(r"<script\b[^>]*\bsrc\s*=\s*[\"']([^\"']+)[\"'][^>]*>", html, flags=re.IGNORECASE)
        if tags != expected_scripts[label]:
            problems.append(f"{label}.html script order changed: {tags}")
        for tag in re.findall(r"<script\b[^>]*\bsrc\s*=.*?>", html, flags=re.IGNORECASE):
            if not re.search(r"\bdefer\b", tag, flags=re.IGNORECASE):
                problems.append(f"{label}.html non-deferred script: {tag}")

    if 'id="next1"' not in index or not re.search(r'<button\b[^>]*id="next1"[^>]*\bdisabled\b', index):
        problems.append("next1 is not initially disabled")
    if '数据加载中…' not in index:
        problems.append("loading hint missing")
    if '数据覆盖 ${SEAT_DATA.meta.start} ~ ${SEAT_DATA.meta.end}' not in app:
        problems.append("date range empty-state message missing")

    if 'id="shareError"' not in share or '返回首页' not in share:
        problems.append("share error state or return action missing")
    if '链接已损坏或数据不完整' not in share:
        problems.append("share error copy missing")
    if 'return null;' not in share_js or 'showShareError(' not in share_js:
        problems.append("share hash failure is not surfaced")

    required_css = (
        'scroll-snap-type: x proximity;',
        'scroll-snap-align: start;',
        'touch-action: pan-x;',
        'overscroll-behavior-x: contain;',
        'scrollbar-width: none;',
        '@page {',
        'size: A4 portrait;',
        'margin: 12mm;',
    )
    for token in required_css:
        if token not in css:
            problems.append(f"app.css missing {token}")
    if '@media (hover: none)' not in css:
        problems.append("touch scrollbar override missing")
    if 'min-height: 44px;' not in share_css:
        problems.append("share controls do not declare a 44px target")

    report(not problems, "15. M5 loading, print, mobile, and error-state contract", "; ".join(problems))


def check_m6_disclosure_contract() -> None:
    index = read_text(INDEX)
    css = read_text(ASSETS / "app.css")
    phrase = "\u5947\u95e8\u76d8\u9762 + \u5854\u7f57\uff0c\u7ed9\u51fa\u843d\u5ea7\u65b9\u4f4d\u3001\u9762\u671d\u65b9\u5411\u548c\u5230\u9986\u65f6\u95f4"
    summary = "\u8fd9\u662f\u4ec0\u4e48"
    problems = []
    match = re.search(r'(<details class="hero-more">\s*<summary>[^<]+</summary>\s*<p>.*?</p>\s*</details>)', index, re.DOTALL)
    if not match:
        problems.append("hero-more disclosure missing")
    else:
        block = match.group(1)
        if summary not in block or phrase not in block:
            problems.append("hero explanation missing from hero-more")
        if re.search(r'<details class="hero-more"\b[^>]*\bopen\b', index):
            problems.append("hero-more is not collapsed by default")
    if 'class="hero-lede"' in index:
        problems.append("visible hero-lede remains")
    if "  --radius-pill: 40px;" not in css:
        problems.append("40px pill token missing")
    if "border-radius: 4px;" in css:
        problems.append("4px radius remains")
    if match and index.find(phrase) < match.start():
        problems.append("hero explanation appears before the disclosure")
    report(not problems, "16. M6 hero disclosure and radius contract", "; ".join(problems))


def m7_pure_block(source: str) -> str:
    start_marker = "  // M7_PURE_START\n"
    end_marker = "  // M7_PURE_END\n"
    start = source.index(start_marker) + len(start_marker)
    end = source.index(end_marker)
    return source[start:end]


def m7_context(seat: dict[str, Any], date: str, shichen: str, room: dict[str, Any]) -> dict[str, Any]:
    day = seat["days"][date]
    sc = day["shichen"][shichen]
    palaces: dict[str, dict[str, Any]] = {}
    for row in sc["p"]:
        direction = seat["meta"]["palace_dirs"].get(str(row[0]))
        if direction:
            palaces[direction] = {"door": row[1], "star": row[2], "stem": row[3], "god": row[4]}
    scores = score_palaces(seat, day, sc)
    ranked = [{"dir": direction, "score": score, "info": palaces.get(direction, {})} for direction, score in scores]

    slots = list(day["shichen"])
    medians = []
    for direction in DIRS:
        values = sorted(
            dict(score_palaces(seat, day, day["shichen"][slot]))[direction]
            for slot in slots
        )
        medians.append((direction, values[len(values) // 2], values[0]))
    plan = sorted(medians, key=lambda item: (-item[1], -item[2], DIRS.index(item[0])))
    return {
        "ranked": ranked,
        "palaces": palaces,
        "bestDir": plan[0][0],
        "faceDir": plan[1][0],
        "room": room,
        "day": {"gz": day["gz"], "jianchu": day["jianchu"]},
    }


M7_GOOD_DOORS = {"开门", "休门", "生门"}
M7_BAD_DOORS = {"死门", "惊门", "伤门"}
M7_LUCK_ROWS = (
    ({"甲", "乙"}, "木", "青绿", "#4F6B3A", "米白", "一盆小绿植"),
    ({"丙", "丁"}, "火", "朱红", "#A33A2A", "暖黄", "红色杯子"),
    ({"戊", "己"}, "土", "赭黄", "#8A6417", "燕麦色", "陶杯"),
    ({"庚", "辛"}, "金", "冷白", "#C9C3B2", "深灰", "金属笔"),
    ({"壬", "癸"}, "水", "深蓝", "#205EA6", "墨黑", "水杯"),
)


def m7_door_kind(door: str) -> str:
    if door in M7_GOOD_DOORS:
        return "good"
    if door in M7_BAD_DOORS:
        return "bad"
    return "neutral"


def m7_luck(day_gz: str) -> dict[str, str]:
    stem = str(day_gz or "")[:1]
    row = next((candidate for candidate in M7_LUCK_ROWS if stem in candidate[0]), M7_LUCK_ROWS[4])
    return {"element": row[1], "primary": row[2], "color": row[3], "partner": row[4], "item": row[5]}


def m7_advice_output(ctx: dict[str, Any]) -> dict[str, Any]:
    room = ctx.get("room") or {}
    ranked = ctx.get("ranked") or []
    palaces = ctx.get("palaces") or {}
    fallback_dir = ctx.get("bestDir") if ctx.get("bestDir") in DIRS else (ctx.get("faceDir") if ctx.get("faceDir") in DIRS else "北")

    def door_for(direction: str) -> str:
        return str((palaces.get(direction) or {}).get("door") or "")

    good_ranked = [item for item in ranked if m7_door_kind(door_for(item["dir"])) == "good"]
    bad_ranked = [item for item in ranked if m7_door_kind(door_for(item["dir"])) == "bad"]
    top_good = good_ranked[0] if good_ranked else (ranked[0] if ranked else {"dir": fallback_dir})
    worst_bad = bad_ranked[-1] if bad_ranked else (ranked[-1] if ranked else top_good)

    water_dir = room.get("water") if room.get("water") in DIRS else ""
    if water_dir:
        door = door_for(water_dir)
        kind = m7_door_kind(door)
        if kind == "good":
            water_advice = f"去{water_dir}方接水，顺路把眼睛从屏幕上挪开3分钟"
        elif kind == "bad":
            water_advice = f"{water_dir}方是{door}，接水速去速回；想透口气绕到{top_good['dir']}站一会儿"
        else:
            water_advice = f"去{water_dir}方接水，速去速回；透气绕到{top_good['dir']}。"
    else:
        water_advice = f"接水去{top_good['dir']}，那里是{door_for(top_good['dir']) or '吉门'}"

    toilet_dir = room.get("toilet") if room.get("toilet") in DIRS else ""
    if toilet_dir:
        door = door_for(toilet_dir)
        kind = m7_door_kind(door)
        if kind == "good":
            toilet_advice = f"卫生间在{toilet_dir}（{door}），速去速回，别在里面刷手机"
        elif kind == "bad":
            toilet_advice = f"{toilet_dir}侧是{door}，如厕去这儿没关系，速去速回别久待"
        else:
            toilet_advice = f"卫生间在{toilet_dir}（{door or '中性门'}），速去速回，别停留"
    else:
        toilet_advice = f"要去卫生间就挑{worst_bad['dir']}方向的，{door_for(worst_bad['dir']) or '中性门'}位不碍事"

    wins = [direction for direction in (room.get("wins") or []) if direction in DIRS]
    window_entry = next((item for item in ranked if item["dir"] in wins), {"dir": wins[0]} if wins else None)
    if window_entry:
        window_door = door_for(window_entry["dir"])
        if m7_door_kind(window_door) == "bad":
            outdoor_advice = f"{window_entry['dir']}窗边是{window_door}，下楼往{top_good['dir']}走3分钟再回来"
        else:
            outdoor_advice = f"站到{window_entry['dir']}侧窗边透气 2 分钟，眼睛看远处，别掏手机"
    else:
        outdoor_advice = f"下楼往{top_good['dir']}走3分钟再回来；出不去就站{top_good['dir']}侧窗边"

    stand_advice = f"困到看不进去时，去{top_good['dir']}侧站 2 分钟再回来，别用刷手机当休息"
    jianchu = str((ctx.get("day") or {}).get("jianchu") or "").strip()
    day_reminder = ""
    if jianchu:
        if jianchu in {"除", "满", "定", "成", "开"}:
            day_reminder = f"今天{jianchu}日，去{top_good['dir']}区把最难的科目放上午。"
        else:
            day_reminder = f"今天{jianchu}日，在{top_good['dir']}区按原计划推进就好。"
    return {
        "items": [water_advice, toilet_advice, outdoor_advice, stand_advice],
        "dayReminder": day_reminder,
        "luck": m7_luck((ctx.get("day") or {}).get("gz", "")),
    }


def check_m7_input_and_payload_contract() -> None:
    index = read_text(INDEX)
    share = read_text(SHARE)
    app = read_text(ASSETS / "app.js")
    share_js = read_text(ASSETS / "share.js")
    problems = []
    for control_id in ("toiletSelect", "waterSelect"):
        if f'id="{control_id}"' not in index:
            problems.append(f"missing {control_id}")
    for direction in DIRS:
        if f'<option value="{direction}">{direction}</option>' not in index:
            problems.append(f"missing select option {direction}")
            break
    if '<option value="">不确定</option>' not in index:
        problems.append("uncertain option is not the default")
    if "toilet: null,\n      water: null" not in app:
        problems.append("app room state lacks nullable toilet/water")
    if "toilet: state.room.toilet,\n        water: state.room.water" not in app:
        problems.append("share snapshot omits toilet/water")
    if "toilet: DIRS.includes(parsed.room.toilet) ? parsed.room.toilet : null" not in app:
        problems.append("app legacy payload does not default toilet to null")
    if "water: DIRS.includes(parsed.room.water) ? parsed.room.water : null" not in app:
        problems.append("app legacy payload does not default water to null")
    if "toilet: DIRS.includes(room.toilet) ? room.toilet : null" not in share_js:
        problems.append("poster legacy payload does not default toilet to null")
    if "water: DIRS.includes(room.water) ? room.water : null" not in share_js:
        problems.append("poster legacy payload does not default water to null")
    phrase = "生活动作与幸运色按当日盘面的八门吉凶和日干五行给出，只作行为提示与仪式感，不是科学建议。"
    if phrase not in index:
        problems.append("M7 method disclaimer missing")
    if 'id="posterLuck"' not in share:
        problems.append("poster lucky line target missing")
    report(not problems, "17. M7 optional room fields, payload compatibility, and disclaimer", "; ".join(problems))


def check_m7_advice_and_luck() -> None:
    try:
        seat = parse_window_json("seat.js", "SEAT_DATA")
        app = read_text(ASSETS / "app.js")
        share_js = read_text(ASSETS / "share.js")
        app_block = m7_pure_block(app)
        share_block = m7_pure_block(share_js)
        fixed_ctx = m7_context(seat, "2026-12-03", "辰", {"toilet": "西", "water": "东", "wins": ["南"]})
        fallback_ctx = m7_context(seat, "2026-12-03", "辰", {"toilet": None, "water": None, "wins": []})
        fixed = m7_advice_output(fixed_ctx)
        fallback = m7_advice_output(fallback_ctx)
    except (OSError, ValueError, KeyError, json.JSONDecodeError) as error:
        report(False, "18. M7 concrete advice generation", str(error))
        report(False, "19. M7 blank-field direction fallback", str(error))
        return

    directions = tuple(DIRS)
    items = fixed.get("items", [])
    fixed_ok = (
        isinstance(items, list)
        and len(items) == 4
        and all(len(str(item)) <= 40 and any(direction in str(item) for direction in directions) for item in items)
        and "东" in items[0] and "接水" in items[0]
        and "西" in items[1] and "如厕" in items[1]
        and "南" in items[2] and "分钟" in items[2]
        and "今天建日" in fixed.get("dayReminder", "")
        and fixed.get("luck", {}).get("element") == "金"
        and fixed.get("luck", {}).get("primary") == "冷白"
        and fixed.get("luck", {}).get("item") == "金属笔"
    )
    report(fixed_ok, "18. M7 concrete advice generation", " | ".join(items))

    fallback_items = fallback.get("items", [])
    fallback_ok = (
        len(fallback_items) == 4
        and all(any(direction in str(item) for direction in directions) for item in fallback_items)
        and "分钟" in fallback_items[2]
        and bool(fallback.get("dayReminder"))
        and app_block == share_block
        and "function buildLifeAdvice(ctx)" in app_block
        and "function buildLuck(dayGz)" in app_block
        and "顺路把眼睛从屏幕上挪开3分钟" in app_block
        and "窗边透气 2 分钟" in app_block
        and "lifeAdvice.items" in app
        and "lifeAdvice.items" in share_js
        and "今日幸运色" in share_js
        and "幸运物" in share_js
        and "renderLuckRow(lifeAdvice.luck)" in app
    )
    report(fallback_ok, "19. M7 blank-field direction fallback and shared copy", " | ".join(fallback_items))



def main() -> int:
    check_local_references()
    check_forbidden_resources()
    check_data_files()
    check_dom_ids()
    check_business_scores()
    check_tarot_determinism()
    check_shared_pages()
    check_qr()
    check_tarot_reveal_logic()
    check_room_state()
    check_tarot_picks_state()
    check_share_two_formats()
    check_share_single_source()
    check_m5_polish_contract()
    check_m6_disclosure_contract()
    check_m7_input_and_payload_contract()
    check_m7_advice_and_luck()
    print(f"DONE {FAILURES}")
    return FAILURES


if __name__ == "__main__":
    raise SystemExit(main())
