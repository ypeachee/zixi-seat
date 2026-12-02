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

  window.buildRoomSvg = buildRoomSvg;
})();
