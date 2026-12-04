/* 塔罗卡面图案（纯 SVG，无图片、无外链）
 * 设计：Flexoki 色板里的「内容色」——花色的颜色属于卡面插画，不计入 UI 强调色。
 * 每张牌 = 底色 + 花色色 + 几何徽记；大阿卡纳各有独立徽记，小阿卡纳用点数/宫廷符号。
 */
(function () {
  "use strict";

  var PALETTE = {
    权杖: "#C86120",
    圣杯: "#24837B",
    宝剑: "#5E409D",
    星币: "#66800B",
    大: "#AD8301"
  };

  var NS = 'xmlns="http://www.w3.org/2000/svg"';

  function svg(w, h, inner, color) {
    return '<svg ' + NS + ' viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-hidden="true" ' +
      'style="color:' + color + '">' + inner + "</svg>";
  }

  // ---- 基础图元 ----
  function ring(cx, cy, r, extra) {
    return '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="none" stroke="currentColor" ' +
      'stroke-width="1.4" ' + (extra || "") + "/>";
  }
  function dot(cx, cy, r) {
    return '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="currentColor"/>';
  }
  function line(x1, y1, x2, y2, extra) {
    return '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 +
      '" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" ' + (extra || "") + "/>";
  }
  function rays(cx, cy, r1, r2, n, offset) {
    var out = "";
    for (var i = 0; i < n; i++) {
      var a = (offset || 0) + (Math.PI * 2 * i) / n;
      out += line(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1,
        cx + Math.cos(a) * r2, cy + Math.sin(a) * r2);
    }
    return out;
  }
  function polygon(cx, cy, r, n, rot) {
    var pts = [];
    for (var i = 0; i < n; i++) {
      var a = (rot || -Math.PI / 2) + (Math.PI * 2 * i) / n;
      pts.push((cx + Math.cos(a) * r).toFixed(1) + "," + (cy + Math.sin(a) * r).toFixed(1));
    }
    return '<polygon points="' + pts.join(" ") + '" fill="none" stroke="currentColor" stroke-width="1.4" ' +
      'stroke-linejoin="round"/>';
  }
  function star(cx, cy, r, extra) {
    var pts = [];
    for (var i = 0; i < 10; i++) {
      var a = -Math.PI / 2 + (Math.PI * i) / 5;
      var rr = i % 2 ? r * 0.42 : r;
      pts.push((cx + Math.cos(a) * rr).toFixed(1) + "," + (cy + Math.sin(a) * rr).toFixed(1));
    }
    return '<polygon points="' + pts.join(" ") + '" fill="none" stroke="currentColor" stroke-width="1.4" ' +
      'stroke-linejoin="round" ' + (extra || "") + "/>";
  }
  function arcPath(cx, cy, r, a0, a1) {
    var x0 = cx + Math.cos(a0) * r, y0 = cy + Math.sin(a0) * r;
    var x1 = cx + Math.cos(a1) * r, y1 = cy + Math.sin(a1) * r;
    var large = Math.abs(a1 - a0) > Math.PI ? 1 : 0;
    return '<path d="M' + x0.toFixed(1) + " " + y0.toFixed(1) + " A" + r + " " + r + " 0 " + large +
      " 1 " + x1.toFixed(1) + " " + y1.toFixed(1) + '" fill="none" stroke="currentColor" stroke-width="1.4"/>';
  }

  // ---- 大阿卡纳徽记（60×60 画布居中） ----
  var MAJOR_ART = {
    0: function () { // 愚者：悬崖 + 一步
      return ring(30, 26, 9) + line(20, 40, 40, 40) + line(26, 44, 34, 44) +
        line(30, 4, 30, 12) + dot(30, 26, 2.5);
    },
    1: function () { // 魔术师：无限 + 权杖
      return ring(30, 30, 8) + arcPath(22, 30, 8, 0, Math.PI * 2) + arcPath(38, 30, 8, 0, Math.PI * 2) +
        line(30, 6, 30, 14) + dot(30, 52, 2.5);
    },
    2: function () { // 女祭司：两根柱 + 月
      return line(14, 10, 14, 50) + line(46, 10, 46, 50) + line(10, 10, 18, 10) + line(42, 10, 50, 10) +
        arcPath(30, 30, 10, 0.4, Math.PI - 0.4) + dot(30, 30, 2.5);
    },
    3: function () { // 女皇：王冠 + 圆
      return ring(30, 32, 12) + polygon(30, 14, 7, 3) + line(30, 20, 30, 32) + dot(30, 32, 2);
    },
    4: function () { // 皇帝：方 + 顶
      return '<rect x="16" y="20" width="28" height="26" fill="none" stroke="currentColor" stroke-width="1.4"/>' +
        line(16, 20, 30, 10) + line(44, 20, 30, 10) + line(16, 46, 44, 46);
    },
    5: function () { // 教皇：三重横
      return line(18, 16, 42, 16) + line(16, 26, 44, 26) + line(14, 36, 46, 36) +
        line(30, 6, 30, 16) + dot(30, 44, 2.5);
    },
    6: function () { // 恋人：两圆一线
      return ring(21, 30, 8) + ring(39, 30, 8) + line(29, 30, 31, 30) +
        line(21, 8, 21, 18) + line(39, 42, 39, 52);
    },
    7: function () { // 战车：轮 + 车体
      return ring(30, 38, 9) + line(30, 38, 30, 29) + line(30, 38, 37, 43) +
        '<rect x="18" y="12" width="24" height="10" fill="none" stroke="currentColor" stroke-width="1.4"/>' +
        line(22, 22, 22, 29) + line(38, 22, 38, 29);
    },
    8: function () { // 力量：狮鬃
      return ring(30, 30, 11) + rays(30, 30, 13, 19, 12, 0.26) + dot(30, 30, 2.5);
    },
    9: function () { // 隐士：灯笼
      return polygon(30, 26, 11, 6) + line(30, 6, 30, 15) + dot(30, 26, 3) +
        line(19, 32, 41, 32) + line(22, 40, 38, 40);
    },
    10: function () { // 命运之轮
      return ring(30, 30, 15) + ring(30, 30, 7) + rays(30, 30, 7, 15, 8, 0.39);
    },
    11: function () { // 正义：天平
      return line(30, 8, 30, 46) + line(12, 18, 48, 18) + arcPath(15, 18, 7, 0, Math.PI) +
        arcPath(45, 18, 7, 0, Math.PI) + line(20, 46, 40, 46);
    },
    12: function () { // 倒吊人：倒三角 + 绳
      return line(30, 6, 30, 16) + polygon(30, 36, 16, 3, Math.PI / 2) + ring(30, 36, 5);
    },
    13: function () { // 死神：弧刃
      return line(18, 50, 42, 12) + arcPath(42, 12, 14, Math.PI * 0.55, Math.PI * 1.35) +
        line(24, 44, 36, 44);
    },
    14: function () { // 节制：两三角
      return polygon(22, 30, 11, 3, -Math.PI / 2) + polygon(38, 30, 11, 3, Math.PI / 2) +
        line(22, 34, 38, 26);
    },
    15: function () { // 恶魔：角
      return arcPath(30, 40, 14, Math.PI * 1.15, Math.PI * 1.85) + line(20, 26, 14, 12) +
        line(40, 26, 46, 12) + dot(25, 34, 2) + dot(35, 34, 2);
    },
    16: function () { // 高塔：塔 + 闪
      return '<rect x="22" y="26" width="16" height="26" fill="none" stroke="currentColor" stroke-width="1.4"/>' +
        line(22, 26, 30, 18) + line(38, 26, 30, 18) + line(26, 34, 34, 34) + line(26, 42, 34, 42) +
        line(42, 6, 36, 16);
    },
    17: function () { // 星星
      return star(30, 28, 15) + dot(30, 28, 2.4) + dot(14, 44, 1.6) + dot(46, 44, 1.6) + dot(30, 50, 1.6);
    },
    18: function () { // 月亮
      return arcPath(30, 30, 14, Math.PI * 0.35, Math.PI * 1.65) + star(44, 20, 5) + dot(22, 46, 2);
    },
    19: function () { // 太阳
      return ring(30, 30, 10) + rays(30, 30, 12, 20, 8, 0);
    },
    20: function () { // 审判：号角
      return line(18, 42, 34, 22) + arcPath(34, 22, 9, -1.1, 1.1) +
        line(14, 46, 22, 38) + line(38, 40, 46, 46);
    },
    21: function () { // 世界：环 + 四方
      return ring(30, 30, 13) + line(30, 12, 30, 6) + line(30, 48, 30, 54) +
        line(12, 30, 6, 30) + line(48, 30, 54, 30) + dot(30, 30, 2.6);
    }
  };

  // ---- 花色徽记 ----
  function suitGlyph(suit, cx, cy, s) {
    var k = 1.4 * s;
    if (suit === "权杖") {
      return line(cx, cy - 10 * s, cx, cy + 10 * s) + dot(cx, cy - 11 * s, 1.8 * s) +
        '<path d="M' + (cx - 5 * s) + " " + (cy + 2 * s) + " q" + (5 * s) + " " + (-4 * s) + " " + (10 * s) + ' 0" fill="none" stroke="currentColor" stroke-width="' + k + '"/>';
    }
    if (suit === "圣杯") {
      return '<path d="M' + (cx - 8 * s) + " " + (cy - 7 * s) + " h" + (16 * s) + " v" + (5 * s) +
        " a" + (8 * s) + " " + (8 * s) + " 0 0 1 " + (-16 * s) + ' 0 z" fill="none" stroke="currentColor" stroke-width="' + k + '"/>' +
        line(cx, cy + 6 * s, cx, cy + 10 * s) + line(cx - 4 * s, cy + 11 * s, cx + 4 * s, cy + 11 * s);
    }
    if (suit === "宝剑") {
      return line(cx, cy - 11 * s, cx, cy + 7 * s) + line(cx - 6 * s, cy + 3 * s, cx + 6 * s, cy + 3 * s) +
        line(cx, cy + 7 * s, cx, cy + 11 * s);
    }
    return ring(cx, cy, 8 * s, 'stroke-width="' + k + '"') + ring(cx, cy, 3.2 * s, 'stroke-width="' + k + '"');
  }

  var PIP_LAYOUT = {
    1: [[50, 50]],
    2: [[50, 32], [50, 68]],
    3: [[50, 28], [50, 50], [50, 72]],
    4: [[34, 34], [66, 34], [34, 66], [66, 66]],
    5: [[34, 32], [66, 32], [50, 50], [34, 68], [66, 68]],
    6: [[34, 30], [66, 30], [34, 50], [66, 50], [34, 70], [66, 70]],
    7: [[34, 28], [66, 28], [50, 40], [34, 52], [66, 52], [34, 72], [66, 72]],
    8: [[34, 26], [66, 26], [34, 44], [66, 44], [34, 58], [66, 58], [34, 76], [66, 76]],
    9: [[34, 24], [66, 24], [34, 42], [66, 42], [50, 50], [34, 60], [66, 60], [34, 78], [66, 78]],
    10: [[34, 22], [66, 22], [34, 38], [66, 38], [34, 54], [66, 54], [34, 70], [66, 70], [50, 31], [50, 63]]
  };

  // ---- 卡面 ----
  // card: {kind:'major'|'minor', suit, index(0-21) | rank(1-14), name, position, upright}
  var ROMAN_NUMERALS = [
    "0", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X",
    "XI", "XII", "XIII", "XIV", "XV", "XVI", "XVII", "XVIII", "XIX", "XX", "XXI"
  ];

  function suitCornerMark(suit) {
    if (suit === "权杖") {
      return '<path d="M103 114h4v4h-4z M108 119h4v4h-4z" fill="currentColor"/>';
    }
    if (suit === "圣杯") {
      return '<circle cx="104" cy="116" r="1.6" fill="currentColor"/>' +
        '<circle cx="108" cy="120" r="1.6" fill="currentColor"/>' +
        '<circle cx="112" cy="116" r="1.6" fill="currentColor"/>';
    }
    if (suit === "宝剑") {
      return '<path d="M108 113l5 6-5 6-5-6z" fill="currentColor"/>';
    }
    return '<rect x="103" y="114" width="10" height="10" fill="none" stroke="currentColor" stroke-width="1.2"/>' +
      '<rect x="106.5" y="117.5" width="3" height="3" fill="currentColor"/>';
  }

  // card: {kind:'major'|'minor', suit, index(0-21) | rank(1-14), deckIndex(0-77)}
  function faceSVG(card) {
    var color = card.kind === "major" ? PALETTE.大 : (PALETTE[card.suit] || PALETTE.大);
    var deckIndex = Number.isInteger(card.deckIndex) ? Math.max(0, Math.min(77, card.deckIndex)) : 0;
    var sequence = String(deckIndex).padStart(2, "0");
    var inner = "";

    if (card.kind === "major") {
      var numeral = ROMAN_NUMERALS[card.index] || "0";
      inner += '<text x="60" y="19" text-anchor="middle" font-size="9" fill="currentColor" ' +
        'font-family="Geist Mono, monospace" opacity="0.8">' + numeral + "</text>";
      inner += '<g transform="translate(30,29)">' + (MAJOR_ART[card.index] || MAJOR_ART[0])() + "</g>";
    } else if (card.rank >= 11) {
      // 宫廷牌：大花色符号 + 底部 1–4 点标示阶位
      var court = card.rank - 10; // 1..4
      inner += '<g transform="translate(' + (60 - 20) + "," + (46 - 26) + ')">' +
        suitGlyph(card.suit, 20, 26, 1.6) + "</g>";
      for (var ci = 0; ci < court; ci++) {
        inner += dot(60 - (court - 1) * 6 + ci * 12, 82, 2.4);
      }
      inner += '<text x="60" y="118" text-anchor="middle" font-size="9" fill="currentColor" ' +
        'font-family="Geist Mono, monospace" opacity="0.75">' + ["侍从", "骑士", "皇后", "国王"][court - 1] + "</text>";
    } else {
      var pips = PIP_LAYOUT[card.rank] || PIP_LAYOUT[1];
      pips.forEach(function (p) {
        inner += '<g transform="translate(' + (p[0] - 18) + "," + (p[1] - 24) + ') scale(0.9)">' +
          suitGlyph(card.suit, 20, 24, 0.72) + "</g>";
      });
      inner += '<text x="60" y="118" text-anchor="middle" font-size="9" fill="currentColor" ' +
        'font-family="Geist Mono, monospace" opacity="0.75">' + card.rank + "</text>";
    }

    inner += '<text x="10" y="17" text-anchor="start" font-size="7" fill="currentColor" ' +
      'font-family="Geist Mono, monospace" opacity="0.45">' + sequence + "</text>";
    inner += card.kind === "major"
      ? '<text x="110" y="121" text-anchor="end" font-size="8" fill="currentColor" ' +
        'font-family="Geist Mono, monospace" opacity="0.85">✦</text>'
      : suitCornerMark(card.suit);

    return '<svg ' + NS + ' viewBox="0 0 120 132" role="img">' +
      '<rect x="6" y="6" width="108" height="120" fill="none" stroke="currentColor" ' +
      'stroke-opacity="0.35" stroke-width="1"/>' +
      '<rect x="10" y="10" width="100" height="112" fill="none" stroke="currentColor" ' +
      'stroke-opacity="0.12" stroke-width="1"/>' +
      inner +
      "</svg>";
  }

  function backSVG() {
    return '<span class="tarot-back-emblem" aria-hidden="true">' +
      '<span class="tarot-back-rule"></span>' +
      '<span class="tarot-back-diamond"></span>' +
      '<span class="tarot-back-rule"></span>' +
      "</span>";
  }
  function colorOf(card) {
    if (!card) return PALETTE.大;
    if (card.kind === "major") return PALETTE.大;
    var key = card.suit && card.suit.s ? card.suit.s : card.suit;
    return PALETTE[key] || PALETTE.大;
  }

  // ---- 真实牌面（Rider-Waite-Smith 1909，公有领域，见 assets/tarot/rws/manifest.json） ----
  var SUIT_SLUG = { "权杖": "wands", "圣杯": "cups", "宝剑": "swords", "星币": "pentacles" };

  function pad2(n) {
    return (n < 10 ? "0" : "") + n;
  }

  // 与 buildDeck 的顺序无关：直接由牌本身推出文件名
  function suitName(card) {
    return card.suit && typeof card.suit === "object" ? card.suit.s : (card.suit || "");
  }

  function rankNumber(card) {
    if (card.rank && typeof card.rank === "object") return card.rank.i || 1;
    return Number.isInteger(card.rank) && card.rank > 0 ? card.rank : 1;
  }

  function cardId(card) {
    if (!card) return "major-00";
    if (card.kind === "major") return "major-" + pad2(card.index || 0);
    var slug = SUIT_SLUG[suitName(card)] || "cups";
    return slug + "-" + pad2(rankNumber(card));
  }

  // card 是 app.js 组好的对象：{kind, suit, index|rank, name, reversed, thumb}
  function faceImage(card) {
    var size = card && card.thumb ? "thumb" : "face";
    var name = (card && card.name) || "";
    var reversed = card && card.reversed ? " is-reversed" : "";
    return '<img class="tarot-img' + reversed + '" src="assets/tarot/rws/' + size + "/" + cardId(card) + '.webp" ' +
      'alt="' + String(name).replace(/"/g, "&quot;") + '" loading="lazy" decoding="async" ' +
      (size === "thumb" ? 'width="180" height="312"' : 'width="360" height="624"') + ">";
  }

  window.TAROT_ART = {
    palette: PALETTE,
    face: faceImage,
    faceArt: faceSVG,
    back: backSVG,
    colorOf: colorOf,
    cardId: cardId
  };
})();
