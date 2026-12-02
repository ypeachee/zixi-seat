(() => {
  'use strict';

  const SEAT_DATA = window.SEAT_DATA;
  const TAROT_DATA = window.TAROT;
  const CITIES = window.CITIES;

  if (!SEAT_DATA || !TAROT_DATA || !CITIES) {
    const message = document.createElement('p');
    message.className = 'inline-error';
    message.textContent = '数据文件未能加载，请检查 data 目录。';
    document.querySelector('main').prepend(message);
    return;
  }

  const DIRS = ['北', '东北', '东', '东南', '南', '西南', '西', '西北'];
  const OPPOSITE = {
    北: '南', 东北: '西南', 东: '西', 东南: '西北',
    南: '北', 西南: '东北', 西: '东', 西北: '东南'
  };
  const DIR_INDEX = Object.fromEntries(DIRS.map((dir, index) => [dir, index]));
  const BEARING = { 北: 0, 东北: 45, 东: 90, 东南: 135, 南: 180, 西南: 225, 西: 270, 西北: 315 };
  const RELATIVE_LABELS = ['正前方', '右前方', '右手边', '右后方', '正后方', '左后方', '左手边', '左前方'];
  const NEED_ORDER = ['安静', '靠窗', '靠墙', '有插座', '少人走动', '没要求'];
  const ROOM_TYPES = ['small', 'large', 'long'];
  const SPREAD_KEYS = ['single', 'three', 'diamond'];
  const MEN_SCORE = {
    开门: 3,
    生门: 2.5,
    休门: 2,
    景门: -0.5,
    杜门: -0.5,
    惊门: -2,
    伤门: -2,
    死门: -3
  };
  const HOUSE_SCORE = {
    生气: 3,
    天医: 2.5,
    延年: 2,
    伏位: 1,
    祸害: -1,
    六煞: -1.5,
    五鬼: -2.5,
    绝命: -3
  };
  const GUA = {
    1: { g: '坎', 生气: '东南', 延年: '南', 天医: '东', 伏位: '北', 祸害: '西', 六煞: '西北', 五鬼: '东北', 绝命: '西南' },
    2: { g: '坤', 生气: '东北', 延年: '西北', 天医: '西', 伏位: '西南', 祸害: '东', 六煞: '南', 五鬼: '东南', 绝命: '北' },
    3: { g: '震', 生气: '南', 延年: '东南', 天医: '北', 伏位: '东', 祸害: '西南', 六煞: '东北', 五鬼: '西北', 绝命: '西' },
    4: { g: '巽', 生气: '北', 延年: '东', 天医: '南', 伏位: '东南', 祸害: '西北', 六煞: '西', 五鬼: '西南', 绝命: '东北' },
    6: { g: '乾', 生气: '西', 延年: '西南', 天医: '东北', 伏位: '西北', 祸害: '东南', 六煞: '北', 五鬼: '东', 绝命: '南' },
    7: { g: '兑', 生气: '西北', 延年: '东北', 天医: '西南', 伏位: '西', 祸害: '北', 六煞: '东南', 五鬼: '南', 绝命: '东' },
    8: { g: '艮', 生气: '西南', 延年: '西', 天医: '西北', 伏位: '东北', 祸害: '南', 六煞: '东', 五鬼: '北', 绝命: '东南' },
    9: { g: '离', 生气: '东', 延年: '北', 天医: '东南', 伏位: '南', 祸害: '东北', 六煞: '西南', 五鬼: '西', 绝命: '西北' }
  };
  const TIME_FACTOR = {
    morning: ['火', '风'],
    afternoon: ['水', '土'],
    night: ['major']
  };
  const SPREADS = {
    single: [
      { position: '当前指引', majorKey: 1, uprightBias: 0 }
    ],
    three: [
      { position: '过去', majorKey: 0, uprightBias: 0 },
      { position: '现在', majorKey: 1, uprightBias: 0 },
      { position: '未来', majorKey: 0, uprightBias: 1 }
    ],
    diamond: [
      { position: '核心', majorKey: 1, uprightBias: 0 },
      { position: '根源', majorKey: 0, uprightBias: 0 },
      { position: '阻力', majorKey: 0, uprightBias: 0 },
      { position: '潜力', majorKey: 0, uprightBias: 0 },
      { position: '建议', majorKey: 1, uprightBias: 1 }
    ]
  };

  const els = {
    roomNameInput: document.getElementById('roomNameInput'),
    citySelect: document.getElementById('citySelect'),
    longitudeInput: document.getElementById('longitudeInput'),
    doorSelect: document.getElementById('doorSelect'),
    winSelect: document.getElementById('winSelect'),
    needChips: document.getElementById('needChips'),
    birthYearInput: document.getElementById('birthYearInput'),
    sexSelect: document.getElementById('sexSelect'),
    step1Hint: document.getElementById('step1Hint'),
    step1Error: document.getElementById('step1Error'),
    next1: document.getElementById('next1'),
    dateInput: document.getElementById('dateInput'),
    solarTimeText: document.getElementById('solarTimeText'),
    timeChips: document.getElementById('timeChips'),
    step2Error: document.getElementById('step2Error'),
    prev2: document.getElementById('prev2'),
    next2: document.getElementById('next2'),
    tarotQuestion: document.getElementById('tarotQuestion'),
    drawTarot: document.getElementById('drawTarot'),
    tarotFactor: document.getElementById('tarotFactor'),
    drawError: document.getElementById('drawError'),
    tarotCards: document.getElementById('tarotCards'),
    tarotSeedPanel: document.getElementById('tarotSeedPanel'),
    tarotSeedText: document.getElementById('tarotSeedText'),
    tarotSeedInput: document.getElementById('tarotSeedInput'),
    reproduceSeed: document.getElementById('reproduceSeed'),
    seedError: document.getElementById('seedError'),
    prev3: document.getElementById('prev3'),
    skipTarot: document.getElementById('skipTarot'),
    next3: document.getElementById('next3'),
    resultRoomName: document.getElementById('resultRoomName'),
    conclusionTitle: document.getElementById('conclusionTitle'),
    conclusionMeta: document.getElementById('conclusionMeta'),
    conclusionNote: document.getElementById('conclusionNote'),
    roomSvgWrap: document.getElementById('roomSvgWrap'),
    actionList: document.getElementById('actionList'),
    scoreBars: document.getElementById('scoreBars'),
    tarotSummaryWrap: document.getElementById('tarotSummaryWrap'),
    tarotSummary: document.getElementById('tarotSummary'),
    copyShareButton: document.getElementById('copyShareButton'),
    printButton: document.getElementById('printButton'),
    copyShareStatus: document.getElementById('copyShareStatus')
  };

  let currentStep = 1;
  let maxStep = 1;
  let tarotCards = [];
  let drawingLock = false;
  let drawTimeFactor = currentTimeFactor();

  const state = {
    v: 1,
    room: {
      name: '',
      city: '',
      lon: null,
      door: '',
      win: 'none',
      type: 'small',
      needs: []
    },
    date: nearestDataDate(),
    shichen: '',
    birth: '',
    sex: '',
    tarot: {
      seed: null,
      spread: 'three',
      skip: false
    }
  };

  function nearestDataDate() {
    const dates = Object.keys(SEAT_DATA.days).sort();
    if (!dates.length) return SEAT_DATA.meta.start || '';
    const now = new Date();
    const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
    let nearest = dates[0];
    let distance = Infinity;
    dates.forEach((date) => {
      const [year, month, day] = date.split('-').map(Number);
      const value = Date.UTC(year, month - 1, day);
      const nextDistance = Math.abs(value - today);
      if (nextDistance < distance) {
        distance = nextDistance;
        nearest = date;
      }
    });
    return nearest;
  }

  function pad(value) {
    return String(value).padStart(2, '0');
  }

  function timeRange(hour) {
    const start = (Number(hour) + 23) % 24;
    const end = (Number(hour) + 1) % 24;
    return `${pad(start)}:00–${pad(end)}:00`;
  }

  function shiftClock(hhmm, minutes) {
    const [h, m] = String(hhmm).split(':').map(Number);
    const total = ((h * 60 + m + minutes) % 1440 + 1440) % 1440;
    return `${pad(Math.floor(total / 60))}:${pad(total % 60)}`;
  }

  function parseDirection(value) {
    const text = String(value || '');
    const match = text.match(/(东北|东南|西北|西南|东|南|西|北)/);
    return match ? match[1] : '';
  }

  function signed(value) {
    const number = Number(value);
    if (number > 0) return `+${number}`;
    return String(number).replace('-', '−');
  }

  function formatScore(value) {
    return Number(value).toFixed(1);
  }

  function escapeHTML(value) {
    return String(value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function selectedRoomType() {
    const selected = document.querySelector('input[name="roomType"]:checked');
    return selected && ROOM_TYPES.includes(selected.value) ? selected.value : 'small';
  }

  function selectedSpread() {
    const selected = document.querySelector('input[name="spread"]:checked');
    return selected && SPREAD_KEYS.includes(selected.value) ? selected.value : state.tarot.spread;
  }

  function selectedNeedsFromUI() {
    return Array.from(els.needChips.querySelectorAll('[data-need][aria-pressed="true"]'))
      .map((chip) => chip.dataset.need)
      .filter((need, index, list) => NEED_ORDER.includes(need) && list.indexOf(need) === index);
  }

  function syncRoomState() {
    state.room.name = els.roomNameInput.value.trim();
    state.room.city = els.citySelect.value;
    const longitude = Number(els.longitudeInput.value);
    state.room.lon = els.longitudeInput.value !== '' && Number.isFinite(longitude) ? longitude : null;
    state.room.door = els.doorSelect.value;
    state.room.win = els.winSelect.value || 'none';
    state.room.type = selectedRoomType();
    state.room.needs = selectedNeedsFromUI();
    state.birth = els.birthYearInput.value.trim();
    state.sex = els.sexSelect.value;
  }

  function validateStep1(showError) {
    syncRoomState();
    const issues = [];
    if (!state.room.city) issues.push('请选择城市');
    if (state.room.lon === null || state.room.lon < -180 || state.room.lon > 180) issues.push('请填写 -180 到 180 之间的经度');
    if (!state.room.door) issues.push('请选择进门后面朝的方位');

    els.citySelect.setAttribute('aria-invalid', state.room.city ? 'false' : 'true');
    els.longitudeInput.setAttribute('aria-invalid', state.room.lon === null || state.room.lon < -180 || state.room.lon > 180 ? 'true' : 'false');
    els.doorSelect.setAttribute('aria-invalid', state.room.door ? 'false' : 'true');
    els.next1.disabled = issues.length > 0;
    if (showError === false) return issues.length === 0;
    els.step1Error.textContent = issues.length ? `${issues.join('；')}。` : '';

    if (state.birth && !state.sex) {
      els.step1Hint.textContent = '已填出生年；选了性别才叠八宅。';
    } else if (!state.birth && state.sex) {
      els.step1Hint.textContent = '已选性别；填了出生年才叠八宅。';
    } else if (state.birth && state.sex) {
      els.step1Hint.textContent = '出生年与性别会在八方位分数上叠加八宅权重。';
    } else {
      els.step1Hint.textContent = '';
    }
    return issues.length === 0;
  }

  function validateStep2(showError) {
    const day = SEAT_DATA.days[state.date];
    const dateValid = Boolean(day);
    const timeValid = Boolean(day && day.shichen[state.shichen]);
    els.dateInput.setAttribute('aria-invalid', dateValid ? 'false' : 'true');
    els.next2.disabled = !dateValid || !timeValid;
    if (showError !== false) {
      const issues = [];
      if (!dateValid) issues.push('请选择数据范围内的日期');
      if (!timeValid) issues.push('请选择一个时段');
      els.step2Error.textContent = issues.length ? `${issues.join('；')}。` : '';
    }
    return dateValid && timeValid;
  }

  function renderSolarTime() {
    const longitude = Number(els.longitudeInput.value);
    if (els.longitudeInput.value === '' || !Number.isFinite(longitude) || longitude < -180 || longitude > 180) {
      els.solarTimeText.textContent = '选择城市和经度后显示。';
      return;
    }
    const offset = Math.round((longitude - 120) * 4);
    let relation;
    if (offset > 0) {
      relation = `当地太阳时约晚 ${offset} 分钟`;
    } else if (offset < 0) {
      relation = `当地太阳时约早 ${Math.abs(offset)} 分钟`;
    } else {
      relation = '当地太阳时与北京时间基本重合（偏移 0 分钟）';
    }
    els.solarTimeText.textContent = `按经度校正，${relation}；只做经度校正，不计均时差。`;
  }

  function calcGua(year, sex) {
    if (!year || !sex) return null;
    const digitSum = String(year).split('').reduce((sum, digit) => sum + Number(digit), 0);
    let gua;
    if (sex === 'male') {
      gua = 11 - (digitSum % 9);
      if (gua > 9) gua -= 9;
      if (gua === 5) gua = 2;
    } else if (sex === 'female') {
      gua = (digitSum % 9) + 4;
      if (gua > 9) gua -= 9;
      if (gua === 5) gua = 8;
    } else {
      return null;
    }
    return GUA[gua] ? gua : null;
  }

  function scoreShichen(sc, day, birth, sex) {
    const scores = {};
    DIRS.forEach((dir) => {
      scores[dir] = { dir, score: 0, why: [] };
    });

    function add(dir, points, label) {
      if (!dir || !scores[dir]) return;
      scores[dir].score += points;
      scores[dir].why.push(label);
    }

    sc.p.forEach((row) => {
      const palace = Number(row[0]);
      const dir = SEAT_DATA.meta.palace_dirs[String(palace)];
      if (!dir) return;

      const door = row[1];
      if (Object.prototype.hasOwnProperty.call(MEN_SCORE, door)) {
        add(dir, MEN_SCORE[door], `${door} ${signed(MEN_SCORE[door])}`);
      }

      const stemMatch = String(row[3] || '').match(/[乙丙丁]/);
      if (stemMatch) {
        add(dir, 1.5, `奇${stemMatch[0]} +1.5`);
      }

      if (Number(sc.zf[1]) === palace) {
        add(dir, 1, '值符 +1');
      }

      if (sc.pat.some((pattern) => pattern[0] === '三奇配吉门' && Number(pattern[1]) === palace)) {
        add(dir, 2, '三奇配吉门 +2');
      }
    });

    const year = day.year || {};
    const wuhuang = parseDirection(year.wuhuang);
    const erhei = parseDirection(year.erhei);
    const sansha = parseDirection(year.sansha);
    add(wuhuang, -2.5, '流年五黄 −2.5');
    add(erhei, -1.5, '流年二黑 −1.5');
    add(sansha, -1, '三煞 −1');

    const dayShaMatch = String(day.chong || '').match(/煞\s*(东北|东南|西北|西南|东|南|西|北)/);
    if (dayShaMatch) {
      add(dayShaMatch[1], -1, '日煞 −1');
    }

    const guaNumber = calcGua(birth, sex);
    if (guaNumber) {
      const gua = GUA[guaNumber];
      Object.keys(HOUSE_SCORE).forEach((name) => {
        add(gua[name], HOUSE_SCORE[name], `八宅${name} ${signed(HOUSE_SCORE[name])}`);
      });
    }

    return Object.values(scores).sort((left, right) => {
      if (right.score !== left.score) return right.score - left.score;
      return DIR_INDEX[left.dir] - DIR_INDEX[right.dir];
    });
  }

  function slotSummary(shichen) {
    const day = SEAT_DATA.days[state.date];
    const sc = day && day.shichen[shichen];
    if (!sc) return null;
    const ranked = scoreShichen(sc, day, state.birth, state.sex);
    return { shichen, sc, ranked, best: ranked[0], second: ranked[1] };
  }

  function renderTimeChips() {
    const day = SEAT_DATA.days[state.date];
    els.timeChips.innerHTML = '';
    if (!day) {
      validateStep2(true);
      return;
    }

    Object.entries(day.shichen).forEach(([shichen, sc]) => {
      const summary = slotSummary(shichen);
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'time-chip';
      button.dataset.shichen = shichen;
      button.setAttribute('aria-pressed', state.shichen === shichen ? 'true' : 'false');
      button.innerHTML = `
        <span class="time-main">
          <span class="time-shichen">${escapeHTML(shichen)}</span>
          <span class="time-range">${timeRange(sc.h)}</span>
        </span>
        <span class="time-meta">${escapeHTML(day.gz)}日 · ${escapeHTML(sc.dun)}${escapeHTML(sc.ju)}局</span>
        <span class="time-best">最高<strong>${escapeHTML(summary.best.dir)} ${formatScore(summary.best.score)}</strong></span>
      `;
      els.timeChips.appendChild(button);
    });
    validateStep2(true);
  }

  function setStep(step) {
    if (step < 1 || step > 4 || step > maxStep) return;
    currentStep = step;
    document.body.dataset.step = String(step);
    document.querySelectorAll('.step-panel').forEach((panel) => {
      panel.hidden = Number(panel.dataset.step) !== step;
    });
    document.querySelectorAll('.step-link').forEach((button) => {
      const target = Number(button.dataset.step);
      button.disabled = target > maxStep;
      button.classList.toggle('is-done', target < step);
      if (target === step) {
        button.setAttribute('aria-current', 'step');
      } else {
        button.removeAttribute('aria-current');
      }
    });

    if (step === 2) {
      renderSolarTime();
      renderTimeChips();
    }
    if (step === 3) {
      renderTarotStep();
    }
    if (step === 4) {
      renderResult();
    }
    window.scrollTo(0, 0);
  }

  function goForward(step) {
    maxStep = Math.max(maxStep, step);
    setStep(step);
  }

  function updateNeedChip(chip) {
    const need = chip.dataset.need;
    const currentlyPressed = chip.getAttribute('aria-pressed') === 'true';
    if (need === '没要求') {
      els.needChips.querySelectorAll('.choice-chip').forEach((item) => {
        item.setAttribute('aria-pressed', item === chip && !currentlyPressed ? 'true' : 'false');
      });
      return;
    }

    const noPreference = els.needChips.querySelector('[data-need="没要求"]');
    if (noPreference) noPreference.setAttribute('aria-pressed', 'false');
    chip.setAttribute('aria-pressed', currentlyPressed ? 'false' : 'true');
  }

  function currentTimeFactor() {
    const hour = new Date().getHours();
    if (hour >= 6 && hour < 12) return 'morning';
    if (hour >= 12 && hour < 18) return 'afternoon';
    return 'night';
  }

  function factorLabel(factor) {
    if (factor === 'morning') return '当前本地时段：上午 06–12，火/风牌加权。';
    if (factor === 'afternoon') return '当前本地时段：下午 12–18，水/土牌加权。';
    return '当前本地时段：夜间 18–06，大阿卡纳加权。';
  }

  function renderTarotFactor() {
    drawTimeFactor = currentTimeFactor();
    els.tarotFactor.textContent = factorLabel(drawTimeFactor);
  }

  function renderTarotStep() {
    renderTarotFactor();
    els.drawTarot.textContent = state.tarot.seed === null ? '抽牌' : '重抽';
    if (tarotCards.length && !state.tarot.skip) {
      els.next3.disabled = false;
    } else {
      els.next3.disabled = true;
    }
  }

  function secureSeed() {
    if (window.crypto && typeof window.crypto.getRandomValues === 'function') {
      return window.crypto.getRandomValues(new Uint32Array(1))[0];
    }
    return Math.floor(Math.random() * 4294967296);
  }

  function mulberry32(seed) {
    let value = seed >>> 0;
    return function random() {
      value |= 0;
      value = (value + 0x6D2B79F5) | 0;
      let result = Math.imul(value ^ (value >>> 15), 1 | value);
      result = (result + Math.imul(result ^ (result >>> 7), 61 | result)) ^ result;
      return ((result ^ (result >>> 14)) >>> 0) / 4294967296;
    };
  }

  function buildDeck() {
    const deck = TAROT_DATA.majors.map((card, index) => ({
      kind: 'major',
      index,
      name: card.n,
      elem: card.elem,
      up: card.up,
      rev: card.rev
    }));
    TAROT_DATA.suits.forEach((suit, suitIndex) => {
      TAROT_DATA.ranks.forEach((rank, rankIndex) => {
        deck.push({
          kind: 'minor',
          suitIndex,
          rankIndex,
          name: `${suit.s} · ${rank.label}`,
          elem: suit.elem,
          suit,
          rank
        });
      });
    });
    return deck;
  }

  function cardWeight(card, majorKey, factor) {
    const base = majorKey === 1 && card.kind === 'major' ? 60 / 28 : 1;
    const boost = (factor === 'night' && card.kind === 'major' ? 1 : 0) +
      (TIME_FACTOR[factor].includes(card.elem) ? 1 : 0);
    return base * (boost ? 1.08 : 1);
  }

  function pickWeighted(pool, majorKey, factor, random) {
    const weights = pool.map((card) => cardWeight(card, majorKey, factor));
    const total = weights.reduce((sum, weight) => sum + weight, 0);
    let cursor = random() * total;
    for (let index = 0; index < pool.length; index += 1) {
      cursor -= weights[index];
      if (cursor < 0) return index;
    }
    return pool.length - 1;
  }

  function minorMeaning(card, upright) {
    const stem = `${card.suit.domain} · ${card.rank.label}：${card.rank.stage}`;
    return upright ? stem : `${card.suit.domain} · ${card.rank.label}：受阻／过度，${card.rank.stage}`;
  }

  function cardPrimary(card, upright) {
    if (card.kind === 'major') return upright ? card.up : card.rev;
    return minorMeaning(card, upright);
  }

  function drawTarot(seed, spreadKey, factor) {
    const random = mulberry32(seed >>> 0);
    const pool = buildDeck();
    const positions = SPREADS[spreadKey];
    return positions.map((position) => {
      const index = pickWeighted(pool, position.majorKey, factor, random);
      const card = pool.splice(index, 1)[0];
      const uprightChance = position.uprightBias ? 0.7 : 0.6;
      const upright = random() < uprightChance;
      return {
        ...card,
        position: position.position,
        upright,
        primary: cardPrimary(card, upright)
      };
    });
  }

  function cardMarkup(card, animate) {
    const orientation = card.upright ? '正位' : '逆位';
    const meaning = card.kind === 'major'
      ? (card.upright ? card.up : card.rev)
      : minorMeaning(card, card.upright);
    const note = card.upright
      ? '把这张牌当成一个检查点：先做一个小动作，再看实际反馈。'
      : '先处理卡住的那一步，减少一个干扰，再继续推进。';
    return `
      <article class="tarot-card ${animate ? 'is-drawing' : 'is-revealed'}">
        <div class="tarot-card-inner">
          <div class="tarot-face tarot-back"><span>留白</span></div>
          <div class="tarot-face tarot-front">
            <p class="tarot-position">${escapeHTML(card.position)}</p>
            <div class="tarot-name-row">
              <h4 class="tarot-name">${escapeHTML(card.name)}</h4>
              ${card.kind === 'major' ? '<span class="tarot-tag">大</span>' : ''}
            </div>
            <span class="tarot-orientation ${card.upright ? '' : 'reverse'}">${orientation}</span>
            <p class="tarot-meaning">${escapeHTML(meaning)}</p>
            <p class="tarot-note">${escapeHTML(note)}</p>
          </div>
        </div>
      </article>
    `;
  }

  function revealTarotCards(animate) {
    els.tarotCards.dataset.count = String(tarotCards.length);
    els.tarotCards.innerHTML = tarotCards.map((card) => cardMarkup(card, animate)).join('');
    const cards = Array.from(els.tarotCards.querySelectorAll('.tarot-card'));
    const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (animate && !reduced) {
      window.requestAnimationFrame(() => {
        window.requestAnimationFrame(() => {
          cards.forEach((card) => card.classList.add('is-revealed'));
        });
      });
    } else {
      cards.forEach((card) => {
        card.classList.remove('is-drawing');
        card.classList.add('is-revealed');
      });
    }
  }

  function showTarotSeed() {
    els.tarotSeedPanel.hidden = false;
    els.tarotSeedText.textContent = String(state.tarot.seed);
    els.tarotSeedInput.value = String(state.tarot.seed);
    els.seedError.textContent = '';
  }

  function clearTarotResult() {
    tarotCards = [];
    state.tarot.seed = null;
    state.tarot.skip = false;
    els.tarotCards.innerHTML = '';
    els.tarotCards.removeAttribute('data-count');
    els.tarotSeedPanel.hidden = true;
    els.next3.disabled = true;
    els.drawError.textContent = '';
    els.seedError.textContent = '';
    els.drawTarot.textContent = '抽牌';
  }

  function performDraw(seed, animate) {
    const spread = selectedSpread();
    state.tarot.spread = spread;
    state.tarot.seed = seed >>> 0;
    state.tarot.skip = false;
    renderTarotFactor();
    tarotCards = drawTarot(state.tarot.seed, spread, drawTimeFactor);
    revealTarotCards(animate);
    showTarotSeed();
    els.drawTarot.textContent = '重抽';
    els.drawError.textContent = '';

    const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const wait = animate && !reduced ? 460 : 0;
    els.drawTarot.disabled = true;
    els.next3.disabled = true;
    window.setTimeout(() => {
      els.drawTarot.disabled = false;
      els.next3.disabled = false;
      drawingLock = false;
    }, wait);
  }

  function parseSeedInput() {
    const raw = els.tarotSeedInput.value.trim();
    const value = Number(raw);
    if (!raw || !Number.isInteger(value) || value < 0 || value > 4294967295) {
      els.seedError.textContent = '请输入 0 到 4294967295 之间的整数 seed。';
      return null;
    }
    els.seedError.textContent = '';
    return value;
  }

  function buildRoomSvg(bestDir, faceDir, doorDir, winDir) {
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
    if (faceDir && faceDir !== bestDir && positions[faceDir]) {
      const [bx, by] = positions[bestDir];
      const [fx, fy] = positions[faceDir];
      const x1 = gridX + bx * cell + cell / 2;
      const y1 = gridY + by * cell + cell / 2;
      const x2 = gridX + fx * cell + cell / 2;
      const y2 = gridY + fy * cell + cell / 2;
      const len = Math.hypot(x2 - x1, y2 - y1) || 1;
      const ux = (x2 - x1) / len;
      const uy = (y2 - y1) / len;
      const sx = x1 + ux * 22;
      const sy = y1 + uy * 22;
      const ex = x2 - ux * 34;
      const ey = y2 - uy * 34;
      faceArrow = `<line class="face-arrow" x1="${sx.toFixed(1)}" y1="${sy.toFixed(1)}" x2="${ex.toFixed(1)}" y2="${ey.toFixed(1)}" marker-end="url(#faceArrowHead)"></line>`;
    }

    const doorMark = wallMark(OPPOSITE[doorDir] || '', 'door');
    const windowMark = DIRS.includes(winDir) ? wallMark(winDir, 'window') : '';

    return `
      <svg viewBox="0 0 300 300" role="img" aria-labelledby="roomMapTitle roomMapDesc">
        <defs>
          <marker id="faceArrowHead" viewBox="0 0 8 8" refX="6" refY="4" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M0,0 L8,4 L0,8 z" fill="currentColor"></path>
          </marker>
        </defs>
        <title id="roomMapTitle">房间九宫方位示意图</title>
        <desc id="roomMapDesc">北在上。推荐区为${escapeHTML(bestDir)}，面朝${escapeHTML(faceDir)}。</desc>
        ${cells.join('')}
        ${faceArrow}
        ${doorMark}
        ${windowMark}
        <text class="map-note" x="28" y="294">北在上 · 门在你进门时的背后</text>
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

  function relativeDirection(targetDir, faceDir) {
    const delta = (BEARING[targetDir] - BEARING[faceDir] + 360) % 360;
    return RELATIVE_LABELS[Math.round(delta / 45) % 8];
  }

  function windowAdvice(bestDir, winDir, needs) {
    const wantsWindow = needs.includes('靠窗');
    if (!DIRS.includes(winDir)) {
      return wantsWindow ? '窗向未记录；靠窗时以现场采光和安静度为准。' : '窗向未记录，优先选安静侧。';
    }
    if (wantsWindow && winDir === bestDir) {
      return '靠窗位正在吉方，优先抢。';
    }
    if (wantsWindow && winDir !== bestDir) {
      return '窗边分数一般，靠窗就别硬追，选安静侧。';
    }
    if (winDir === bestDir) {
      return `窗在推荐区${winDir}侧，怕晒可坐同区内侧。`;
    }
    return `窗在${winDir}侧，推荐区不靠窗；想避光可坐${bestDir}侧内侧。`;
  }

  function preferenceAdvice(bestDir, winDir, needs) {
    const advice = [];
    const add = (text) => {
      if (text && !advice.includes(text)) advice.push(text);
    };

    if (needs.includes('安静')) add('避开门口那排和过道交叉点。');
    if (needs.includes('靠窗')) add(windowAdvice(bestDir, winDir, needs));
    if (needs.includes('靠墙')) add(`贴着${bestDir}那面墙坐，背后别留过道。`);
    if (needs.includes('有插座')) add(`先看${bestDir}墙边的插座排。`);
    if (needs.includes('少人走动')) add('避开门口那排和过道交叉点。');

    return advice.slice(0, 3);
  }

  function roomTypeAdvice(type, bestDir) {
    if (type === 'large') return '大阅览室先按分区牌找方位，再落座。';
    if (type === 'long') return `长条形房间沿${bestDir}墙深入，不要坐在主通道上。`;
    return '小自习室座位少，确认方位后尽快坐下。';
  }

  function buildTarotSummary(cards, bestDir) {
    if (!cards.length) return '';
    const first = cards[0];
    const reversed = cards.find((card) => !card.upright);
    const clean = (text) => String(text || '').replace(/^[^：]{0,14}：/, '').replace(/。$/, '');
    const clauses = (text) => clean(text).split(/[，；]/).filter(Boolean);
    const firstClause = clauses(first.primary)[0] || '';
    const restClause = clauses(first.primary).slice(1).join('，');
    const firstLine = `起点 · ${first.name}${first.upright ? '（正位）' : '（逆位）'}：${firstClause}。`;
    let tensionLine;
    if (!reversed) {
      tensionLine = '张力 · 牌面无逆位，问题不在力度，而在第一步做得够不够稳。';
    } else if (reversed === first) {
      tensionLine = `张力 · 同一张牌翻成逆位，卡点就在这一环：${restClause || firstClause}。`;
    } else {
      tensionLine = `张力 · ${reversed.position}的${reversed.name}逆位，力气在那里用反了：${clauses(reversed.primary).slice(1).join('，') || clauses(reversed.primary)[0]}。`;
    }
    const startAt = timeRange(SEAT_DATA.days[state.date].shichen[state.shichen].h).split('–')[0];
    const actionLine = `出口 · 现在就把手机收进包里，${startAt} 前到${bestDir}区坐下，先做 40 分钟真题。`;
    return [firstLine, tensionLine, actionLine].join(' ');
  }

  function renderResult() {
    syncRoomState();
    const day = SEAT_DATA.days[state.date];
    const sc = day && day.shichen[state.shichen];
    if (!day || !sc) return;

    const ranked = scoreShichen(sc, day, state.birth, state.sex);
    const best = ranked[0];
    const second = ranked[1];
    const faceDir = second.score > 0 ? second.dir : best.dir;
    const weakChart = second.score <= 0;
    const roomName = state.room.name || '未命名自习室';
    const range = timeRange(sc.h);

    els.resultRoomName.textContent = `${roomName} · ${state.date}`;
    els.conclusionTitle.innerHTML = `坐 <strong>${escapeHTML(best.dir)}</strong> 区，面朝 <strong>${escapeHTML(faceDir)}</strong>`;
    els.conclusionMeta.textContent = `${state.shichen}时 ${range} · ${day.gz}日 ${sc.gz}时 · ${sc.dun}${sc.ju}局`;

    const noteParts = [windowAdvice(best.dir, state.room.win, state.room.needs)];
    if (weakChart) noteParts.unshift('第二高分不高于 0，这盘整体不旺；面朝同区，先求稳定。');
    els.conclusionNote.textContent = noteParts.join(' ');

    els.roomSvgWrap.innerHTML = buildRoomSvg(best.dir, faceDir, state.room.door, state.room.win);

    const slotRows = Object.entries(day.shichen)
      .map(([shichen]) => slotSummary(shichen))
      .filter(Boolean)
      .sort((left, right) => right.best.score - left.best.score);
    const backup = slotRows.find((row) => row.shichen !== state.shichen) || slotRows[1] || slotRows[0];
    const relative = relativeDirection(best.dir, state.room.door);
    const wants = preferenceAdvice(best.dir, state.room.win, state.room.needs);
    const startAt = range.split('–')[0];
    const arrivalAdvice = `目标 ${shiftClock(startAt, -15)}–${shiftClock(startAt, -10)} 到，${startAt} 前坐定，别踩点。${wants.join('')}`;
    const actions = [
      `进门时你面朝${state.room.door}（门在背后），向${relative}走到${best.dir}区；坐下后面朝${faceDir}。${roomTypeAdvice(state.room.type, best.dir)}`,
      arrivalAdvice,
      `若座位满了，备选${backup.shichen}时 ${timeRange(backup.sc.h)}（最高${backup.best.dir}，${formatScore(backup.best.score)} 分）。`
    ];
    els.actionList.innerHTML = actions.map((action) => `<li>${escapeHTML(action)}</li>`).join('');

    const values = ranked.map((item) => item.score);
    const min = Math.min(...values);
    const max = Math.max(...values);
    els.scoreBars.innerHTML = ranked.map((item, index) => {
      const width = max === min ? 50 : 4 + ((item.score - min) / (max - min)) * 96;
      const basis = index < 2
        ? (item.why.length ? item.why.map((reason) => `<span class="why-chip">${escapeHTML(reason)}</span>`).join('') : '<span class="why-chip">无直接加分项</span>')
        : '';
      return `
        <div class="score-row">
          <span class="score-dir">${escapeHTML(item.dir)}</span>
          <span class="score-track" aria-hidden="true"><span class="score-fill" style="width:${width.toFixed(1)}%"></span></span>
          <span class="score-number">${formatScore(item.score)}</span>
          ${basis ? `<div class="score-why">${basis}</div>` : ''}
        </div>
      `;
    }).join('');

    if (!state.tarot.skip && tarotCards.length) {
      els.tarotSummaryWrap.hidden = false;
      els.tarotSummary.textContent = buildTarotSummary(tarotCards, best.dir);
    } else {
      els.tarotSummaryWrap.hidden = true;
      els.tarotSummary.textContent = '';
    }
    els.copyShareStatus.textContent = '';
  }

  function snapshotState() {
    return {
      v: 1,
      room: {
        name: state.room.name,
        city: state.room.city,
        lon: state.room.lon,
        door: state.room.door,
        win: state.room.win,
        type: state.room.type,
        needs: state.room.needs.slice()
      },
      date: state.date,
      shichen: state.shichen,
      birth: state.birth,
      sex: state.sex,
      tarot: {
        seed: state.tarot.seed,
        spread: state.tarot.spread,
        skip: state.tarot.skip
      }
    };
  }

  function base64UrlEncode(text) {
    const bytes = new TextEncoder().encode(text);
    let binary = '';
    bytes.forEach((byte) => {
      binary += String.fromCharCode(byte);
    });
    return window.btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
  }

  function base64UrlDecode(text) {
    const padded = text.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((text.length + 3) % 4);
    const binary = window.atob(padded);
    const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
    return new TextDecoder().decode(bytes);
  }

  async function copyText(text) {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      try {
        await navigator.clipboard.writeText(text);
        return;
      } catch (error) {
        // Fall through to the selection-based copy path.
      }
    }
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.left = '-9999px';
    textarea.style.top = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const copied = document.execCommand('copy');
    textarea.remove();
    if (!copied) throw new Error('copy failed');
  }

  async function copyShareLink() {
    const encoded = base64UrlEncode(JSON.stringify(snapshotState()));
    location.hash = `s=${encoded}`;
    const url = `${location.href.split('#')[0]}#s=${encoded}`;
    try {
      await copyText(url);
      els.copyShareStatus.textContent = '分享链接已复制。';
    } catch (error) {
      els.copyShareStatus.textContent = '复制失败，请从地址栏复制当前链接。';
    }
  }

  function populateFieldOptions() {
    CITIES.forEach((city) => {
      const option = document.createElement('option');
      option.value = city.n;
      option.textContent = `${city.n} · ${city.lon}°`;
      els.citySelect.appendChild(option);
    });
  }

  function applyStateToUI() {
    els.roomNameInput.value = state.room.name;
    els.citySelect.value = state.room.city;
    els.longitudeInput.value = state.room.lon === null ? '' : String(state.room.lon);
    els.doorSelect.value = state.room.door;
    els.winSelect.value = state.room.win;
    const roomRadio = document.querySelector(`input[name="roomType"][value="${state.room.type}"]`);
    if (roomRadio) roomRadio.checked = true;
    els.needChips.querySelectorAll('[data-need]').forEach((chip) => {
      chip.setAttribute('aria-pressed', state.room.needs.includes(chip.dataset.need) ? 'true' : 'false');
    });
    els.birthYearInput.value = state.birth;
    els.sexSelect.value = state.sex;
    els.dateInput.value = state.date;
    const spreadRadio = document.querySelector(`input[name="spread"][value="${state.tarot.spread}"]`);
    if (spreadRadio) spreadRadio.checked = true;
    renderSolarTime();
    renderTimeChips();
    validateStep1(true);
  }

  function restoreFromHash() {
    if (!location.hash.startsWith('#s=')) return false;
    try {
      const decoded = base64UrlDecode(location.hash.slice(3));
      const parsed = JSON.parse(decoded);
      if (!parsed || parsed.v !== 1 || !parsed.room || !SPREAD_KEYS.includes(parsed.tarot && parsed.tarot.spread)) {
        throw new Error('invalid state');
      }
      const day = SEAT_DATA.days[parsed.date];
      if (!day || !day.shichen[parsed.shichen]) throw new Error('invalid date');

      const requestedLon = Number(parsed.room.lon);
      const room = {
        name: String(parsed.room.name || '').slice(0, 20),
        city: String(parsed.room.city || ''),
        lon: Number.isFinite(requestedLon) && requestedLon >= -180 && requestedLon <= 180 ? requestedLon : null,
        door: DIRS.includes(parsed.room.door) ? parsed.room.door : '',
        win: DIRS.includes(parsed.room.win) ? parsed.room.win : 'none',
        type: ROOM_TYPES.includes(parsed.room.type) ? parsed.room.type : 'small',
        needs: Array.isArray(parsed.room.needs)
          ? parsed.room.needs.filter((need, index, list) => NEED_ORDER.includes(need) && list.indexOf(need) === index)
          : []
      };
      if (!room.city || room.lon === null || !room.door) throw new Error('incomplete room');

      state.room = room;
      state.date = parsed.date;
      state.shichen = parsed.shichen;
      state.birth = ['male', 'female'].includes(parsed.sex) ? String(parsed.birth || '').slice(0, 4) : '';
      state.sex = ['male', 'female'].includes(parsed.sex) ? parsed.sex : '';
      state.tarot.spread = parsed.tarot.spread;
      state.tarot.skip = Boolean(parsed.tarot.skip);
      const seed = Number(parsed.tarot.seed);
      state.tarot.seed = Number.isInteger(seed) && seed >= 0 && seed <= 4294967295 ? seed : null;
      if (!state.tarot.skip && state.tarot.seed === null) state.tarot.skip = true;

      applyStateToUI();
      tarotCards = [];
      if (!state.tarot.skip) {
        drawTimeFactor = currentTimeFactor();
        tarotCards = drawTarot(state.tarot.seed, state.tarot.spread, drawTimeFactor);
        revealTarotCards(false);
        showTarotSeed();
        els.next3.disabled = false;
      }
      maxStep = 4;
      setStep(4);
      return true;
    } catch (error) {
      try {
        window.history.replaceState(null, '', `${location.pathname}${location.search}`);
      } catch (replaceError) {
        location.hash = '';
      }
      return false;
    }
  }

  function bindEvents() {
    els.citySelect.addEventListener('change', () => {
      const city = CITIES.find((item) => item.n === els.citySelect.value);
      els.longitudeInput.value = city ? String(city.lon) : '';
      renderSolarTime();
      validateStep1(true);
    });

    [els.roomNameInput, els.longitudeInput, els.doorSelect, els.winSelect, els.birthYearInput, els.sexSelect].forEach((control) => {
      control.addEventListener('input', () => {
        renderSolarTime();
        validateStep1(true);
      });
      control.addEventListener('change', () => {
        renderSolarTime();
        validateStep1(true);
      });
    });

    document.querySelectorAll('input[name="roomType"]').forEach((radio) => {
      radio.addEventListener('change', () => validateStep1(true));
    });

    els.needChips.addEventListener('click', (event) => {
      const chip = event.target.closest('[data-need]');
      if (!chip) return;
      updateNeedChip(chip);
      validateStep1(true);
    });

    els.next1.addEventListener('click', () => {
      if (!validateStep1(true)) return;
      els.step1Error.textContent = '';
      goForward(2);
    });

    els.dateInput.addEventListener('change', () => {
      state.date = els.dateInput.value;
      const day = SEAT_DATA.days[state.date];
      if (!day || !day.shichen[state.shichen]) state.shichen = '';
      renderTimeChips();
    });

    els.timeChips.addEventListener('click', (event) => {
      const button = event.target.closest('[data-shichen]');
      if (!button) return;
      state.shichen = button.dataset.shichen;
      renderTimeChips();
    });

    els.prev2.addEventListener('click', () => setStep(1));
    els.next2.addEventListener('click', () => {
      if (!validateStep2(true)) return;
      goForward(3);
    });

    document.querySelectorAll('input[name="spread"]').forEach((radio) => {
      radio.addEventListener('change', () => {
        state.tarot.spread = selectedSpread();
        clearTarotResult();
        renderTarotStep();
      });
    });

    els.drawTarot.addEventListener('click', () => {
      if (drawingLock) return;
      drawingLock = true;
      const seed = secureSeed();
      performDraw(seed, true);
    });

    els.reproduceSeed.addEventListener('click', () => {
      const seed = parseSeedInput();
      if (seed === null) return;
      drawingLock = true;
      performDraw(seed, true);
    });

    els.skipTarot.addEventListener('click', () => {
      state.tarot.skip = true;
      state.tarot.seed = null;
      tarotCards = [];
      els.tarotCards.innerHTML = '';
      els.tarotSeedPanel.hidden = true;
      goForward(4);
    });

    els.prev3.addEventListener('click', () => setStep(2));
    els.next3.addEventListener('click', () => {
      if (!tarotCards.length) return;
      state.tarot.skip = false;
      goForward(4);
    });

    document.querySelectorAll('.step-link').forEach((button) => {
      button.addEventListener('click', () => {
        const target = Number(button.dataset.step);
        if (!button.disabled && target <= maxStep) setStep(target);
      });
    });

    els.copyShareButton.addEventListener('click', copyShareLink);
    els.printButton.addEventListener('click', () => window.print());
  }

  function initialize() {
    populateFieldOptions();
    els.dateInput.min = SEAT_DATA.meta.start;
    els.dateInput.max = SEAT_DATA.meta.end;
    applyStateToUI();
    bindEvents();
    if (!restoreFromHash()) {
      maxStep = 1;
      setStep(1);
      validateStep1(true);
    }
  }

  initialize();
})();
