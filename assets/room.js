(function () {
  'use strict';

  const DIRS = ['北', '东北', '东', '东南', '南', '西南', '西', '西北'];
  const OPPOSITE = {
    北: '南', 东北: '西南', 东: '西', 东南: '西北',
    南: '北', 西南: '东北', 西: '东', 西北: '东南'
  };

  function escapeHTML(value) {
    return String(value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function normalizeWins(wins) {
    const values = Array.isArray(wins) ? wins : (DIRS.includes(wins) ? [wins] : []);
    return DIRS.filter((dir, index) => values.includes(dir) && values.indexOf(dir) === index)
      .sort((left, right) => DIRS.indexOf(left) - DIRS.indexOf(right));
  }

  function buildRoomSvg(bestDir, faceDir, doorDir, wins) {
    const gridX = 26;
    const gridY = 26;
    const gridSize = 248;
    const cell = gridSize / 3;
    const positions = {
      西北: [0, 0], 北: [1, 0], 东北: [2, 0],
      西: [0, 1], 东: [2, 1],
      西南: [0, 2], 南: [1, 2], 东南: [2, 2]
    };
    const cells = [];

    DIRS.forEach((dir) => {
      const [column, row] = positions[dir];
      const x = gridX + column * cell;
      const y = gridY + row * cell;
      const isBest = dir === bestDir;
      const isFace = dir === faceDir;
      const label = `${dir}${isBest ? ' · 坐' : ''}`;
      cells.push(`
        <rect class="room-cell ${isBest ? 'recommended' : ''}" x="${x.toFixed(2)}" y="${y.toFixed(2)}" width="${cell.toFixed(2)}" height="${cell.toFixed(2)}"></rect>
        <text class="room-label ${isBest ? 'gold' : ''}" x="${(x + cell / 2).toFixed(2)}" y="${(y + 32).toFixed(2)}">${label}</text>
        ${isFace ? `<text class="room-label gold" x="${(x + cell / 2).toFixed(2)}" y="${(y + 47).toFixed(2)}">朝此</text>` : ''}
        ${isBest ? `<circle class="seat-halo" cx="${(x + cell / 2).toFixed(2)}" cy="${(y + 60).toFixed(2)}" r="8"></circle><circle class="seat-dot" cx="${(x + cell / 2).toFixed(2)}" cy="${(y + 60).toFixed(2)}" r="4.5"></circle>` : ''}
      `);
    });

    const centerX = gridX + cell;
    const centerY = gridY + cell;
    cells.push(`
      <rect class="room-cell center" x="${centerX.toFixed(2)}" y="${centerY.toFixed(2)}" width="${cell.toFixed(2)}" height="${cell.toFixed(2)}"></rect>
      <text class="room-label small" x="${(centerX + cell / 2).toFixed(2)}" y="${(centerY + 35).toFixed(2)}">中宫</text>
      <text class="room-label small" x="${(centerX + cell / 2).toFixed(2)}" y="${(centerY + 50).toFixed(2)}">戊（寄坤）</text>
    `);

    let faceArrow = '';
    const FACE_VEC = {
      北: [0, -1], 东北: [0.707, -0.707], 东: [1, 0], 东南: [0.707, 0.707],
      南: [0, 1], 西南: [-0.707, 0.707], 西: [-1, 0], 西北: [-0.707, -0.707]
    };
    if (faceDir && FACE_VEC[faceDir] && positions[bestDir]) {
      const [bx, by] = positions[bestDir];
      const [ux, uy] = FACE_VEC[faceDir];
      const cx = gridX + bx * cell + cell / 2;
      const cy = gridY + by * cell + 60;
      const sx = cx + ux * 9;
      const sy = cy + uy * 9;
      const ex = cx + ux * 46;
      const ey = cy + uy * 46;
      faceArrow = `<line class="face-arrow" x1="${sx.toFixed(1)}" y1="${sy.toFixed(1)}" x2="${ex.toFixed(1)}" y2="${ey.toFixed(1)}" marker-end="url(#faceArrowHead)"></line>`;
    }

    const doorMark = wallMark(OPPOSITE[doorDir] || '', 'door');
    const normalizedWins = normalizeWins(wins);
    const windowMarks = normalizedWins.map((dir) => wallMark(dir, 'window')).join('');
    const windowText = normalizedWins.length ? `，窗在${normalizedWins.join('、')}` : '';

    return `
      <svg viewBox="0 0 300 300" role="img" aria-labelledby="roomMapTitle roomMapDesc">
        <defs>
          <marker id="faceArrowHead" viewBox="0 0 8 8" refX="6" refY="4" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M0,0 L8,4 L0,8 z" fill="currentColor"></path>
          </marker>
        </defs>
        <title id="roomMapTitle">房间九宫方位示意图</title>
        <desc id="roomMapDesc">北在上。推荐区为${escapeHTML(bestDir)}，面朝${escapeHTML(faceDir)}${escapeHTML(windowText)}。</desc>
        ${cells.join('')}
        ${faceArrow}
        ${doorMark}
        ${windowMarks}
        <text class="map-note" x="28" y="294">北在上 · 门＝入口，进门时在你背后</text>
      </svg>
    `;
  }

  function wallMark(dir, kind) {
    if (!dir) return '';
    const isDoor = kind === 'door';
    const lineClass = isDoor ? 'door-line' : 'window-line';
    const labelClass = isDoor ? 'mark-label' : 'mark-label window-label';
    const label = isDoor ? '门' : '窗';
    const gap = isDoor ? 7 : 2.2;
    let lines = '';
    let labelX = 150;
    let labelY = 15;

    if (dir === '北' || dir === '南') {
      const y = dir === '北' ? 22 : 278;
      const x1 = isDoor ? 135 : 105;
      const x2 = isDoor ? 165 : 126;
      lines = `<line class="${lineClass}" x1="${x1}" y1="${y}" x2="${x2}" y2="${y}"></line><line class="${lineClass}" x1="${x1}" y1="${y + gap}" x2="${x2}" y2="${y + gap}"></line>`;
      labelX = isDoor ? 150 : 115;
      labelY = dir === '北' ? 13 : 290;
    } else if (dir === '东' || dir === '西') {
      const x = dir === '西' ? 22 : 278;
      const y1 = isDoor ? 135 : 105;
      const y2 = isDoor ? 165 : 126;
      lines = `<line class="${lineClass}" x1="${x}" y1="${y1}" x2="${x}" y2="${y2}"></line><line class="${lineClass}" x1="${x + gap}" y1="${y1}" x2="${x + gap}" y2="${y2}"></line>`;
      labelX = dir === '西' ? 13 : 287;
      labelY = isDoor ? 150 : 115;
    } else {
      const left = dir.includes('西');
      const top = dir.includes('北');
      const cornerX = left ? 22 : 278;
      const cornerY = top ? 22 : 278;
      const horizontalStart = left ? 30 : 270;
      const horizontalEnd = left ? 42 : 258;
      const verticalStart = top ? 30 : 270;
      const verticalEnd = top ? 42 : 258;
      const dx = left ? 1 : -1;
      const dy = top ? 1 : -1;
      lines = `
        <line class="${lineClass}" x1="${horizontalStart}" y1="${cornerY}" x2="${horizontalEnd}" y2="${cornerY}"></line>
        <line class="${lineClass}" x1="${horizontalStart}" y1="${cornerY + gap * dy}" x2="${horizontalEnd}" y2="${cornerY + gap * dy}"></line>
        <line class="${lineClass}" x1="${cornerX}" y1="${verticalStart}" x2="${cornerX}" y2="${verticalEnd}"></line>
        <line class="${lineClass}" x1="${cornerX + gap * dx}" y1="${verticalStart}" x2="${cornerX + gap * dx}" y2="${verticalEnd}"></line>
      `;
      labelX = left ? 39 : 261;
      labelY = top ? 13 : 290;
    }

    return `${lines}<text class="${labelClass}" x="${labelX}" y="${labelY}">${label}</text>`;
  }


  function compassPoint(radius, bearing) {
    const radians = (bearing * Math.PI) / 180;
    return {
      x: 160 + radius * Math.sin(radians),
      y: 160 - radius * Math.cos(radians)
    };
  }

  function pointPair(point) {
    return `${point.x.toFixed(2)} ${point.y.toFixed(2)}`;
  }

  // 统一的「盘面刻度层」：细刻度 1°、中刻度 5°、长刻度 15°、金刻度 45°，
  // 外加三条同心环和一段高光弧。结果页与首屏共用，保证是同一支盘。
  function buildDialLayer(options) {
    const opts = options || {};
    const radius = Number(opts.radius) || 150;
    const cx = Number(opts.cx) || 160;
    const cy = Number(opts.cy) || 160;
    const withSpecular = opts.specular !== false;
    const parts = [];

    parts.push(`<circle class="dial-ring" cx="${cx}" cy="${cy}" r="${radius}"></circle>`);
    parts.push(`<circle class="dial-ring dial-ring--mid" cx="${cx}" cy="${cy}" r="${(radius * 0.94).toFixed(1)}"></circle>`);
    parts.push(`<circle class="dial-ring dial-ring--inner" cx="${cx}" cy="${cy}" r="${(radius * 0.62).toFixed(1)}"></circle>`);

    for (let deg = 0; deg < 360; deg += 1) {
      if (deg % 5 !== 0) {
        parts.push(tickLine(cx, cy, radius - 2, radius - 0.6, deg, 'dial-tick dial-tick--fine'));
      }
    }
    for (let deg = 0; deg < 360; deg += 5) {
      if (deg % 15 !== 0) {
        parts.push(tickLine(cx, cy, radius - 4, radius, deg, 'dial-tick dial-tick--mid'));
      }
    }
    for (let deg = 0; deg < 360; deg += 15) {
      if (deg % 45 !== 0) {
        parts.push(tickLine(cx, cy, radius - 7, radius + 1, deg, 'dial-tick dial-tick--long'));
      }
    }
    for (let deg = 0; deg < 360; deg += 45) {
      parts.push(tickLine(cx, cy, radius - 10, radius + 4, deg, 'compass-tick compass-tick--cardinal'));
    }

    if (opts.spokes) {
      for (let deg = 0; deg < 360; deg += 45) {
        const a = polar(cx, cy, radius * 0.58, deg);
        const b = polar(cx, cy, radius * 0.91, deg);
        parts.push(`<line class="dial-spoke" x1="${a.x.toFixed(2)}" y1="${a.y.toFixed(2)}" x2="${b.x.toFixed(2)}" y2="${b.y.toFixed(2)}"></line>`);
      }
    }

    if (withSpecular) {
      const a1 = -46;
      const a2 = -14;
      const p1 = polar(cx, cy, radius - 1.5, a1);
      const p2 = polar(cx, cy, radius - 1.5, a2);
      parts.push(`<path class="dial-specular" d="M ${p1.x.toFixed(2)} ${p1.y.toFixed(2)} A ${radius - 1.5} ${radius - 1.5} 0 0 1 ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}"></path>`);
    }

    return parts.join('');
  }

  function polar(cx, cy, radius, bearing) {
    const radians = (bearing * Math.PI) / 180;
    return { x: cx + radius * Math.sin(radians), y: cy - radius * Math.cos(radians) };
  }

  function tickLine(cx, cy, innerRadius, outerRadius, bearing, className) {
    const inner = polar(cx, cy, innerRadius, bearing);
    const outer = polar(cx, cy, outerRadius, bearing);
    return `<line class="${className}" x1="${inner.x.toFixed(2)}" y1="${inner.y.toFixed(2)}" x2="${outer.x.toFixed(2)}" y2="${outer.y.toFixed(2)}"></line>`;
  }

  function buildCompassResult(bestDir, faceDir, doorFacingDir, ranked) {
    const bearings = {
      北: 0, 东北: 45, 东: 90, 东南: 135,
      南: 180, 西南: 225, 西: 270, 西北: 315
    };
    const cardinals = new Set(['北', '东', '南', '西']);
    const ordered = Array.isArray(ranked) ? ranked.slice(0, 8) : [];
    const rankByDir = new Map(ordered.map((item, index) => [item.dir, index]));
    const scoreByDir = new Map(ordered.map((item) => [item.dir, item]));
    const topDir = ordered[0] ? ordered[0].dir : bestDir;
    const secondDir = ordered[1] ? ordered[1].dir : '';
    const doorDir = OPPOSITE[doorFacingDir] || '';
    const doorBearing = bearings[doorDir];
    const faceBearing = Number.isFinite(bearings[faceDir]) ? bearings[faceDir] : 0;
    const gridPositions = {
      西北: [0, 0], 北: [1, 0], 东北: [2, 0],
      西: [0, 1], 东: [2, 1],
      西南: [0, 2], 南: [1, 2], 东南: [2, 2]
    };
    const gridLeft = 76;
    const gridTop = 76;
    const cell = 56;

    const directionLabels = DIRS.map((dir) => {
      const point = compassPoint(132, bearings[dir]);
      const cardinalClass = cardinals.has(dir) ? ' compass-dir-label--cardinal' : '';
      return `<text class="compass-dir-label${cardinalClass}" x="${point.x.toFixed(2)}" y="${point.y.toFixed(2)}">${dir}</text>`;
    }).join('');

    const dialLayer = buildDialLayer({ radius: 150, spokes: true });
    const degreeLabels = DIRS.map((dir) => {
      const point = compassPoint(116, bearings[dir]);
      const deg = String(bearings[dir]).padStart(3, '0');
      return `<text class="dial-degree" x="${point.x.toFixed(2)}" y="${point.y.toFixed(2)}">${deg}</text>`;
    }).join('');

    // 门画成「盘上的一道开口 + 一扇向内打开的门扇」，不用「门」字，避免和方位字重叠。
    let doorMark = '';
    if (Number.isFinite(doorBearing)) {
      const gapHalf = 9;      // 开口半角（度）
      const swing = 34;       // 门扇开合角度（度）
      const leafInner = 136;  // 门扇长度：从外环 150 打到 136，正好让开 132 的方位字

      // 1. 开口：用一段底色弧盖住外环，形成缺口
      const gapFrom = compassPoint(150, doorBearing - gapHalf);
      const gapTo = compassPoint(150, doorBearing + gapHalf);
      const gap = `<path d="M ${gapFrom.x.toFixed(2)} ${gapFrom.y.toFixed(2)} A 150 150 0 0 1 ${gapTo.x.toFixed(2)} ${gapTo.y.toFixed(2)}" fill="none" style="stroke: var(--bg); stroke-width: 6; stroke-linecap: butt"></path>`;

      // 2. 门扇：铰链在外环，向内打开 34°
      const hinge = compassPoint(150, doorBearing);
      const leafTip = compassPoint(leafInner, doorBearing + swing);
      const leaf = `<line x1="${hinge.x.toFixed(2)}" y1="${hinge.y.toFixed(2)}" x2="${leafTip.x.toFixed(2)}" y2="${leafTip.y.toFixed(2)}" style="stroke: var(--text-2); stroke-width: 2.6; stroke-linecap: round"></line>` +
        `<circle cx="${hinge.x.toFixed(2)}" cy="${hinge.y.toFixed(2)}" r="2.2" style="fill: var(--accent)"></circle>`;

      // 3. 开合弧线：从关门位置扫到门扇位置，交代「这是一扇门」
      const arcStart = compassPoint(leafInner, doorBearing);
      const arc = `<path d="M ${arcStart.x.toFixed(2)} ${arcStart.y.toFixed(2)} A ${leafInner} ${leafInner} 0 0 1 ${leafTip.x.toFixed(2)} ${leafTip.y.toFixed(2)}" fill="none" style="stroke: var(--text-3); stroke-width: 1; stroke-dasharray: 3 3; opacity: 0.9"></path>`;

      doorMark = gap + leaf + arc;
    }

    // 箭头从「推荐落座格」出发指向面朝方向，而不是从盘心出发：
    // 从盘心画会被读成"人坐在中间"，与九宫格里的"坐"打架。
    const [seatColumn, seatRow] = gridPositions[topDir];
    const seatCenter = {
      x: gridLeft + seatColumn * cell + cell / 2,
      y: gridTop + seatRow * cell + cell / 2,
    };
    const faceRadians = (faceBearing * Math.PI) / 180;
    // 与 compassPoint 同一套取角：0° = 正北，y 轴向上为负
    const faceTangent = { x: Math.sin(faceRadians), y: -Math.cos(faceRadians) };
    const arrowLength = 66;
    const arrowStart = { x: seatCenter.x + faceTangent.x * 16, y: seatCenter.y + faceTangent.y * 16 };
    const arrowBase = { x: seatCenter.x + faceTangent.x * (arrowLength - 12), y: seatCenter.y + faceTangent.y * (arrowLength - 12) };
    const arrowTip = { x: seatCenter.x + faceTangent.x * arrowLength, y: seatCenter.y + faceTangent.y * arrowLength };
    const arrowShaftEnd = arrowBase;
    const headLeft = { x: arrowBase.x + faceTangent.x * 7, y: arrowBase.y + faceTangent.y * 7 };
    const headRight = { x: arrowBase.x - faceTangent.x * 7, y: arrowBase.y - faceTangent.y * 7 };

    const topValue = Number(ordered[0] ? ordered[0].median : 0);
    const cells = DIRS.map((dir) => {
      const [column, row] = gridPositions[dir];
      const x = gridLeft + column * cell;
      const y = gridTop + row * cell;
      const item = scoreByDir.get(dir);
      const value = Number(item ? item.median : 0);
      const rank = rankByDir.has(dir) ? rankByDir.get(dir) : 7;
      const scoreText = `${value < 0 ? '−' : ''}${Math.abs(value).toFixed(1)}`;
      const isBest = dir === topDir;
      // 同分并列：与最高分相同的格子一起点亮，只给推荐格写「坐」
      const isTie = !isBest && Math.abs(value - topValue) < 0.05;
      const isSecond = dir === secondDir && !isTie;
      const classes = [
        'compass-cell',
        isBest ? 'compass-cell--best' : '',
        isSecond ? 'compass-cell--second' : ''
      ].filter(Boolean).join(' ');
      const scoreClass = value <= -2 ? ' compass-cell-score--danger' : '';
      return `
        <g class="${classes}" style="--cell-delay:${rank * 40}ms">
          <rect x="${x}" y="${y}" width="${cell}" height="${cell}"${isTie ? ' style="fill: none; stroke: var(--accent); stroke-opacity: 0.55"' : ''}></rect>
          ${isBest ? `<text class="compass-cell-seat" x="${x + cell / 2}" y="${y + 18}">坐</text>` : ''}
          ${isTie ? `<text class="compass-cell-seat" x="${x + cell / 2}" y="${y + 18}" style="fill: var(--accent); font-size: 9px; opacity: 0.9">同分</text>` : ''}
          <text class="compass-cell-score${scoreClass}" x="${x + cell / 2}" y="${y + (isBest ? 39 : 34)}"${isTie ? ' style="fill: var(--accent)"' : ''}>${scoreText}</text>
        </g>
      `;
    }).join('');

    const centerCell = `
      <g class="compass-cell compass-cell--center" style="--cell-delay:0ms">
        <rect x="${gridLeft + cell}" y="${gridTop + cell}" width="${cell}" height="${cell}"></rect>
      </g>
    `;

    return `
      <svg class="result-compass" viewBox="0 0 320 320" role="img" aria-label="${escapeHTML(`坐 ${bestDir} 区，面朝 ${faceDir}`)}">
        <title>罗盘九宫结果</title>
        ${dialLayer}
        ${doorMark}
        ${degreeLabels}
        ${directionLabels}
        <line class="compass-face-line" x1="${arrowStart.x.toFixed(2)}" y1="${arrowStart.y.toFixed(2)}" x2="${arrowShaftEnd.x.toFixed(2)}" y2="${arrowShaftEnd.y.toFixed(2)}" data-bearing="${faceBearing}"></line>
        <path class="compass-face-head" d="M ${pointPair(arrowTip)} L ${pointPair(headLeft)} L ${pointPair(headRight)} Z" data-bearing="${faceBearing}"></path>
        ${cells}
        ${centerCell}
        <circle class="compass-center-disc" cx="160" cy="160" r="4"></circle>
      </svg>
      <p class="compass-caption">金底＋坐＝推荐座位 · 金色描边＝同分方位 · 格内数字＝该方位全天中位分 · 北固定在上${doorDir ? ` · 门在${doorDir}（盘上开口）` : ''}</p>
    `;
  }

  window.buildRoomSvg = buildRoomSvg;
  window.buildCompassResult = buildCompassResult;
  window.buildDialLayer = buildDialLayer;
})();
