(() => {
  'use strict';

  const SEAT_DATA = window.SEAT_DATA;
  const TAROT_DATA = window.TAROT;
  const CITIES = window.CITIES;

  if (!SEAT_DATA || !TAROT_DATA || !CITIES) {
    const message = document.createElement('p');
    message.className = 'inline-error';
    message.textContent = '数据文件未能加载，请检查 data 目录。';
    const step1Hint = document.getElementById('step1Hint');
    if (step1Hint) step1Hint.textContent = '数据加载失败，请刷新重试。';
    const main = document.querySelector('main');
    if (main) main.prepend(message);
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
  const ROOM_TYPES = ['small', 'large', 'long', 'hall'];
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

  // M7_PURE_START
  const M7_DIRECTIONS = ['北', '东北', '东', '东南', '南', '西南', '西', '西北'];
  const M7_GOOD_DOORS = new Set(['开门', '休门', '生门']);
  const M7_BAD_DOORS = new Set(['死门', '惊门', '伤门']);
  const M7_LUCK_ROWS = [
    { stems: ['甲', '乙'], element: '木', primary: '青绿', color: '#4F6B3A', partner: '米白', item: '一盆小绿植' },
    { stems: ['丙', '丁'], element: '火', primary: '朱红', color: '#A33A2A', partner: '暖黄', item: '红色杯子' },
    { stems: ['戊', '己'], element: '土', primary: '赭黄', color: '#8A6417', partner: '燕麦色', item: '陶杯' },
    { stems: ['庚', '辛'], element: '金', primary: '冷白', color: '#C9C3B2', partner: '深灰', item: '金属笔' },
    { stems: ['壬', '癸'], element: '水', primary: '深蓝', color: '#205EA6', partner: '墨黑', item: '水杯' }
  ];

  function m7DoorKind(door) {
    if (M7_GOOD_DOORS.has(door)) return 'good';
    if (M7_BAD_DOORS.has(door)) return 'bad';
    return 'neutral';
  }

  function buildLuck(dayGz) {
    const stem = Array.from(String(dayGz || ''))[0] || '';
    const row = M7_LUCK_ROWS.find((candidate) => candidate.stems.includes(stem));
    return { ...(row || M7_LUCK_ROWS[4]) };
  }

  function buildLifeAdvice(ctx) {
    const room = ctx.room || {};
    const ranked = Array.isArray(ctx.ranked) ? ctx.ranked : [];
    const palaces = ctx.palaces || {};
    const fallbackDir = M7_DIRECTIONS.includes(ctx.bestDir)
      ? ctx.bestDir
      : (M7_DIRECTIONS.includes(ctx.faceDir) ? ctx.faceDir : '北');
    const doorFor = (dir) => {
      const palace = palaces[dir] || {};
      const rankedItem = ranked.find((item) => item && item.dir === dir);
      return palace.door || (rankedItem && rankedItem.info ? rankedItem.info.door : '');
    };
    const goodRanked = ranked.filter((item) => m7DoorKind(doorFor(item.dir)) === 'good');
    const badRanked = ranked.filter((item) => m7DoorKind(doorFor(item.dir)) === 'bad');
    const topGood = goodRanked[0] || ranked[0] || { dir: fallbackDir };
    const worstBad = badRanked.length ? badRanked[badRanked.length - 1] : (ranked[ranked.length - 1] || topGood);

    const waterDir = M7_DIRECTIONS.includes(room.water) ? room.water : '';
    let waterAdvice;
    if (waterDir) {
      const door = doorFor(waterDir);
      const kind = m7DoorKind(door);
      if (kind === 'good') {
        waterAdvice = `去${waterDir}方接水，顺路把眼睛从屏幕上挪开3分钟`;
      } else if (kind === 'bad') {
        waterAdvice = `${waterDir}方是${door}，接水速去速回；想透口气绕到${topGood.dir}站一会儿`;
      } else {
        waterAdvice = `去${waterDir}方接水，速去速回；透气绕到${topGood.dir}。`;
      }
    } else {
      waterAdvice = `接水去${topGood.dir}，那里是${doorFor(topGood.dir) || '吉门'}`;
    }

    const toiletDir = M7_DIRECTIONS.includes(room.toilet) ? room.toilet : '';
    let toiletAdvice;
    if (toiletDir) {
      const door = doorFor(toiletDir);
      const kind = m7DoorKind(door);
      if (kind === 'good') {
        toiletAdvice = `卫生间在${toiletDir}（${door}），速去速回，别在里面刷手机`;
      } else if (kind === 'bad') {
        toiletAdvice = `${toiletDir}侧是${door}，如厕去这儿没关系，速去速回别久待`;
      } else {
        toiletAdvice = `卫生间在${toiletDir}（${door || '中性门'}），速去速回，别停留`;
      }
    } else {
      toiletAdvice = `要去卫生间就挑${worstBad.dir}方向的，${doorFor(worstBad.dir) || '中性门'}位不碍事`;
    }

    const wins = Array.isArray(room.wins)
      ? room.wins.filter((dir) => M7_DIRECTIONS.includes(dir))
      : [];
    const windowEntry = ranked.find((item) => item && wins.includes(item.dir))
      || (wins.length ? { dir: wins[0] } : null);
    let outdoorAdvice;
    if (windowEntry) {
      const windowDoor = doorFor(windowEntry.dir);
      if (m7DoorKind(windowDoor) === 'bad') {
        outdoorAdvice = `${windowEntry.dir}窗边是${windowDoor}，下楼往${topGood.dir}走3分钟再回来`;
      } else {
        outdoorAdvice = `站到${windowEntry.dir}侧窗边透气 2 分钟，眼睛看远处，别掏手机`;
      }
    } else {
      outdoorAdvice = `下楼往${topGood.dir}走3分钟再回来；出不去就站${topGood.dir}侧窗边`;
    }

    const standAdvice = `困到看不进去时，去${topGood.dir}侧站 2 分钟再回来，别用刷手机当休息`;
    const jianchu = String((ctx.day && ctx.day.jianchu) || '').trim();
    const favorableDays = ['除', '满', '定', '成', '开'];
    let dayReminder = '';
    if (jianchu) {
      dayReminder = favorableDays.includes(jianchu)
        ? `今天${jianchu}日，去${topGood.dir}区把最难的科目放上午。`
        : `今天${jianchu}日，在${topGood.dir}区按原计划推进就好。`;
    }

    return {
      items: [waterAdvice, toiletAdvice, outdoorAdvice, standAdvice],
      dayReminder,
      luck: buildLuck(ctx.day && ctx.day.gz)
    };
  }
  // M7_PURE_END

  const els = {
    roomNameInput: document.getElementById('roomNameInput'),
    citySelect: document.getElementById('citySelect'),
    longitudeInput: document.getElementById('longitudeInput'),
    doorSelect: document.getElementById('doorSelect'),
    toiletSelect: document.getElementById('toiletSelect'),
    waterSelect: document.getElementById('waterSelect'),
    winChoices: document.getElementById('winChoices'),
    clearWins: document.getElementById('clearWins'),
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
    tarotFactor: document.getElementById('tarotFactor'),
    deckRemaining: document.getElementById('deckRemaining'),
    pickTray: document.getElementById('pickTray'),
    drawError: document.getElementById('drawError'),
    deckRail: document.getElementById('deckRail'),
    tarotCards: document.getElementById('tarotCards'),
    pickStatus: document.getElementById('pickStatus'),
    flipTarot: document.getElementById('flipTarot'),
    clearPicks: document.getElementById('clearPicks'),
    tarotSeedPanel: document.getElementById('tarotSeedPanel'),
    tarotSeedText: document.getElementById('tarotSeedText'),
    deckSeedHint: document.getElementById('deckSeedHint'),
    tarotSeedInput: document.getElementById('tarotSeedInput'),
    reproduceSeed: document.getElementById('reproduceSeed'),
    redrawTarot: document.getElementById('redrawTarot'),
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
    dayNote: document.getElementById('dayNote'),
    luckRow: document.getElementById('luckRow'),
    scoreBars: document.getElementById('scoreBars'),
    tarotSummaryWrap: document.getElementById('tarotSummaryWrap'),
    tarotSummary: document.getElementById('tarotSummary'),
    tarotNextHint: document.getElementById('tarotNextHint'),
    tarotMini: document.getElementById('tarotMini'),
    analysisFacts: document.getElementById('analysisFacts'),
    palaceRows: document.getElementById('palaceRows'),
    slotCompare: document.getElementById('slotCompare'),
    baziNote: document.getElementById('baziNote'),
    slotDetailHint: document.getElementById('slotDetailHint'),
    tarotDetail: document.getElementById('tarotDetail'),
    copyShareButton: document.getElementById('copyShareButton'),
    generateShareButton: document.getElementById('generateShareButton'),
    printButton: document.getElementById('printButton'),
    copyShareStatus: document.getElementById('copyShareStatus')
  };

  let currentStep = 1;
  let maxStep = 1;
  let tarotCards = [];
  let tarotDeck = [];
  let deckSpreadKey = '';
  let deckSeed = null;
  let deckTimeFactor = currentTimeFactor();
  let drawingLock = false;
  let deckCursor = 0;
  let deckDrag = null;

  const state = {
    v: 2,
    room: {
      name: '',
      city: '',
      lon: null,
      door: '',
      wins: [],
      toilet: null,
      water: null,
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
      picks: [],
      skip: false,
      question: ''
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

  function slotBounds(shichen) {
    const day = SEAT_DATA.days[state.date];
    const sc = day && day.shichen[shichen];
    if (!sc) return null;
    const range = timeRange(sc.h);
    const [startText, endText] = range.split('–');
    const toMin = (text) => {
      const [hour, minute] = String(text).split(':').map(Number);
      return hour * 60 + minute;
    };
    let end = toMin(endText);
    if (end === 0) end = 1440;
    return { start: toMin(startText), end, startText, endText, range };
  }

  function nowMinutes() {
    const now = new Date();
    return now.getHours() * 60 + now.getMinutes();
  }

  function todayISO() {
    const now = new Date();
    return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
  }

  // 相对"现在"的位置：进行中 / 还没到 / 已经过去 / 不是今天
  function slotPhase(shichen) {
    if (state.date !== todayISO()) return 'other';
    const bounds = slotBounds(shichen);
    if (!bounds) return 'other';
    const now = nowMinutes();
    if (now < bounds.start) return 'future';
    if (now >= bounds.end) return 'past';
    return 'live';
  }

  function currentShichen() {
    const day = SEAT_DATA.days[state.date];
    if (!day) return '';
    const names = Object.keys(day.shichen);
    const now = nowMinutes();
    for (const name of names) {
      const bounds = slotBounds(name);
      if (bounds && now >= bounds.start && now < bounds.end) return name;
    }
    for (const name of names) {
      const bounds = slotBounds(name);
      if (bounds && now < bounds.start) return name;
    }
    return names[names.length - 1] || '';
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

  function selectedWinsFromUI() {
    return Array.from(els.winChoices.querySelectorAll('[data-win][aria-pressed="true"]'))
      .map((button) => button.dataset.win)
      .filter((dir, index, list) => DIRS.includes(dir) && list.indexOf(dir) === index)
      .sort((left, right) => DIR_INDEX[left] - DIR_INDEX[right]);
  }

  function toggleWin(dir) {
    if (!DIRS.includes(dir)) return;
    const button = els.winChoices.querySelector(`[data-win="${dir}"]`);
    if (!button) return;
    button.setAttribute('aria-pressed', button.getAttribute('aria-pressed') === 'true' ? 'false' : 'true');
    state.room.wins = selectedWinsFromUI();
  }

  function syncRoomState() {
    state.room.name = els.roomNameInput.value.trim();
    state.room.city = els.citySelect.value;
    const longitude = Number(els.longitudeInput.value);
    state.room.lon = els.longitudeInput.value !== '' && Number.isFinite(longitude) ? longitude : null;
    state.room.door = els.doorSelect.value;
    state.room.wins = selectedWinsFromUI();
    state.room.toilet = DIRS.includes(els.toiletSelect.value) ? els.toiletSelect.value : null;
    state.room.water = DIRS.includes(els.waterSelect.value) ? els.waterSelect.value : null;
    state.room.type = selectedRoomType();
    state.room.needs = selectedNeedsFromUI();
    state.birth = els.birthYearInput.value.trim();
    state.sex = els.sexSelect.value;
  }

  // 校验失败时把视口带回第一个没填的地方，并把焦点交给它（手机端会直接弹键盘）
  function focusInvalidField(el) {
    if (!el) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    try {
      el.scrollIntoView({ block: 'center', behavior: reduce ? 'auto' : 'smooth' });
    } catch (_) {
      el.scrollIntoView();
    }
    // 等平滑滚动起势再抢焦点，否则浏览器会用自己的滚动覆盖
    window.setTimeout(() => {
      try {
        el.focus({ preventScroll: true });
      } catch (_) {
        try { el.focus(); } catch (__) { /* 忽略 */ }
      }
    }, reduce ? 0 : 350);
  }

  function validateStep1(showError) {
    syncRoomState();
    const issues = [];
    if (!state.room.city) issues.push('请选择城市');
    if (state.room.lon === null || state.room.lon < -180 || state.room.lon > 180) issues.push('请填写 -180 到 180 之间的经度');
    if (!state.room.door) issues.push('请选择进门后面朝的方位');

    const markInvalid = showError === true;
    els.citySelect.setAttribute('aria-invalid', markInvalid && !state.room.city ? 'true' : 'false');
    els.longitudeInput.setAttribute('aria-invalid', markInvalid && (state.room.lon === null || state.room.lon < -180 || state.room.lon > 180) ? 'true' : 'false');
    els.doorSelect.setAttribute('aria-invalid', markInvalid && !state.room.door ? 'true' : 'false');
    els.next1.disabled = false;
    if (showError === false) return issues.length === 0;
    els.step1Error.textContent = issues.length ? `${issues.join('；')}。` : '';
    if (issues.length) {
      const firstInvalid = !state.room.city
        ? els.citySelect
        : (state.room.lon === null || state.room.lon < -180 || state.room.lon > 180)
          ? els.longitudeInput
          : els.doorSelect;
      focusInvalidField(firstInvalid);
    }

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
      if (!dateValid) issues.push(`数据覆盖 ${SEAT_DATA.meta.start} ~ ${SEAT_DATA.meta.end}`);
      if (!timeValid && dateValid) issues.push('请选择一个时段');
      els.step2Error.textContent = issues.length ? `${issues.join('；')}。` : '';
    }
    return dateValid && timeValid;
  }

  function renderSolarTime() {
    const longitude = Number(els.longitudeInput.value);
    if (els.longitudeInput.value === '' || !Number.isFinite(longitude) || longitude < -180 || longitude > 180) {
      els.solarTimeText.textContent = '选择城市后显示，仅作提示，不参与打分。';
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
    els.solarTimeText.textContent = `按经度校正，${relation}；只做经度校正，不计均时差，也不参与打分。`;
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

    const palaceInfo = {};
    sc.p.forEach((row) => {
      const dir0 = SEAT_DATA.meta.palace_dirs[String(Number(row[0]))];
      if (!dir0) return;
      palaceInfo[dir0] = {
        palace: Number(row[0]), door: row[1], star: row[2],
        sky: row[3] || '', earth: row[4] || '', god: row[5] || ''
      };
    });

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

    Object.keys(scores).forEach((dir) => {
      scores[dir].info = palaceInfo[dir] || null;
    });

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

  // 没选过时段就按"现在"落在哪一档，省得九点来的人被默认到早上七点
  function autoPickCurrentSlot() {
    const day = SEAT_DATA.days[state.date];
    if (!day) return false;
    if (state.shichen && day.shichen[state.shichen]) return false;
    const auto = currentShichen();
    if (!auto) return false;
    state.shichen = auto;
    return true;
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
      const phase = slotPhase(shichen);
      if (phase === 'live' || phase === 'past') button.dataset.phase = phase;
      const phaseTag = phase === 'live'
        ? '<span class="time-phase time-phase--live">进行中</span>'
        : phase === 'past' ? '<span class="time-phase">已过</span>' : '';
      button.innerHTML = `
        <span class="time-main">
          <span class="time-shichen">${escapeHTML(shichen)}</span>
          <span class="time-range">${timeRange(sc.h)}</span>
          ${phaseTag}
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
      const autoPicked = autoPickCurrentSlot();
      renderSolarTime();
      renderTimeChips();
      if (autoPicked) {
        const bounds = slotBounds(state.shichen);
        els.step2Error.textContent = bounds
          ? `已按现在的时间选了「${state.shichen}」（${bounds.range}），要换就点别的格子。`
          : '';
      }
    }
    if (step === 3) {
      renderTarotStep();
      const alignDeck = () => {
        if (currentStep !== 3) return;
        const rail = document.getElementById('deckRail');
        if (!rail) return;
        const bar = document.getElementById('tarotActionBar');
        const barHeight = bar ? bar.getBoundingClientRect().height + 28 : 118;
        const limit = window.innerHeight - barHeight;
        const rect = rail.getBoundingClientRect();
        if (rect.bottom > limit) {
          window.scrollBy({ top: Math.ceil(rect.bottom - limit), behavior: 'smooth' });
        }
      };
      requestAnimationFrame(() => requestAnimationFrame(alignDeck));
      setTimeout(alignDeck, 280);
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

  function renderTarotFactor(forceRefresh) {
    if (forceRefresh) deckTimeFactor = currentTimeFactor();
    els.tarotFactor.textContent = factorLabel(deckTimeFactor);
  }

  function renderTarotStep() {
    const spread = selectedSpread();
    if (state.tarot.seed === null || !Number.isInteger(state.tarot.seed)) {
      deckTimeFactor = currentTimeFactor();
      state.tarot.seed = secureSeed();
    }
    if (!tarotDeck.length || deckSeed !== state.tarot.seed || deckSpreadKey !== spread) {
      tarotDeck = shuffleTarotDeck(state.tarot.seed, spread, deckTimeFactor);
      deckSeed = state.tarot.seed;
      deckSpreadKey = spread;
      state.tarot.spread = spread;
      tarotCards = [];
      state.tarot.picks = [];
    }
    renderTarotFactor(false);
    if (els.deckSeedHint) {
      els.deckSeedHint.textContent = `本次牌堆 seed ${state.tarot.seed} · 每次进入本步重新洗牌`;
    }
    renderDeckRail();
    updateDeckActionState();
    if (tarotCards.length && validateTarotPicks(state.tarot.picks, spread)) {
      showTarotSeed();
      els.next3.disabled = false;
    } else {
      els.tarotSeedPanel.hidden = true;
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

  function shuffleTarotDeck(seed, spreadKey, factor) {
    const random = mulberry32(seed >>> 0);
    const pool = buildDeck();
    const positions = SPREADS[spreadKey] || SPREADS.three;
    const deck = [];
    for (let index = 0; index < 78; index += 1) {
      const position = positions[index] || { majorKey: 0, uprightBias: 0 };
      const pickedIndex = pickWeighted(pool, position.majorKey, factor, random);
      const card = pool.splice(pickedIndex, 1)[0];
      const uprightChance = position.uprightBias ? 0.7 : 0.6;
      const upright = random() < uprightChance;
      deck.push({
        ...card,
        upright,
        primary: cardPrimary(card, upright)
      });
    }
    return deck;
  }

  function deckCardMarkup(index) {
    const offset = index - 38.5;
    const angle = offset * 0.75;
    const rotate = Math.abs(angle) < 0.3 ? '0' : angle.toFixed(2);
    const lift = (Math.pow(offset / 38.5, 2) * 22).toFixed(2);
    return `
      <button class="deck-card" type="button" role="option" data-deck-index="${index}" aria-selected="false" aria-label="第 ${index + 1} 张，未选" style="--deck-rotate:${rotate}deg;--deck-lift:${lift}px">
        <span class="deck-card-face" aria-hidden="true">${window.TAROT_ART ? window.TAROT_ART.back() : ''}</span>
        <span class="deck-pick-badge" aria-hidden="true" hidden></span>
      </button>
    `;
  }

  function renderDeckRail() {
    if (!els.deckRail) return;
    els.deckRail.innerHTML = tarotDeck.map((_, index) => deckCardMarkup(index)).join('');
    if (deckCursor >= tarotDeck.length) deckCursor = 0;
    updateDeckCards();
  }

  function updateDeckCards() {
    if (!els.deckRail) return;
    const spread = selectedSpread();
    const limit = (SPREADS[spread] || SPREADS.three).length;
    const picksFull = state.tarot.picks.length >= limit;
    const locked = drawingLock || tarotCards.length > 0;
    els.deckRail.querySelectorAll('[data-deck-index]').forEach((card) => {
      const index = Number(card.dataset.deckIndex);
      const order = state.tarot.picks.indexOf(index);
      const selected = order >= 0;
      const dimmed = picksFull && !selected;
      card.classList.toggle('is-selected', selected);
      card.classList.toggle('is-dimmed', dimmed);
      card.classList.toggle('is-locked', tarotCards.length > 0);
      card.setAttribute('aria-selected', selected ? 'true' : 'false');
      card.setAttribute('aria-label', `第 ${index + 1} 张，${selected ? `已选，第 ${order + 1} 张` : '未选'}`);
      card.tabIndex = index === deckCursor ? 0 : -1;
      card.disabled = locked;
      const badge = card.querySelector('.deck-pick-badge');
      if (badge) {
        badge.hidden = !selected;
        badge.textContent = selected ? String(order + 1).padStart(2, '0') : '';
      }
    });
  }

  function updateDeckActionState() {
    const spread = selectedSpread();
    const limit = (SPREADS[spread] || SPREADS.three).length;
    const count = state.tarot.picks.length;
    els.pickStatus.innerHTML = tarotCards.length
      ? `已翻开 <b>${tarotCards.length}</b>/${limit}`
      : `已选 <b>${count}</b>/${limit}`;
    els.flipTarot.disabled = drawingLock || tarotCards.length > 0 || count !== limit;
    els.clearPicks.disabled = drawingLock || (!count && !tarotCards.length);
    els.deckRemaining.textContent = `${tarotDeck.length} 张背面牌`;
    renderPickTray(limit);
  }

  function renderPickTray(limit) {
    if (!els.pickTray) return;
    const picks = state.tarot.picks;
    if (!picks.length) {
      els.pickTray.innerHTML = '';
      els.pickTray.hidden = true;
      return;
    }
    els.pickTray.hidden = false;
    els.pickTray.innerHTML = picks
      .map((index, order) => `<button class="pick-chip" type="button" data-pick-index="${index}" aria-label="第 ${order + 1} 张已选，点击查看">${String(order + 1).padStart(2, '0')}</button>`)
      .join('') + `<span class="pick-tray-total">/${limit}</span>`;
  }

  function scrollDeckToPick(index) {
    if (!els.deckRail) return;
    const card = els.deckRail.querySelector(`[data-deck-index="${index}"]`);
    if (!card) return;
    const railRect = els.deckRail.getBoundingClientRect();
    const cardRect = card.getBoundingClientRect();
    const delta = cardRect.left - railRect.left - (railRect.width - cardRect.width) / 2;
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    els.deckRail.scrollBy({ left: delta, behavior: reduce ? 'auto' : 'smooth' });
    card.classList.add('is-flash');
    window.setTimeout(() => card.classList.remove('is-flash'), 520);
  }

  function selectDeckCard(index) {
    if (drawingLock || tarotCards.length || !Number.isInteger(index) || index < 0 || index >= tarotDeck.length) return;
    const spread = selectedSpread();
    const limit = (SPREADS[spread] || SPREADS.three).length;
    const existing = state.tarot.picks.indexOf(index);
    if (existing >= 0) {
      state.tarot.picks.splice(existing, 1);
      els.drawError.textContent = '';
    } else if (state.tarot.picks.length >= limit) {
      els.drawError.textContent = `已选满 ${limit} 张，点已选的可以换掉。`;
      return;
    } else {
      state.tarot.picks.push(index);
      els.drawError.textContent = '';
    }
    deckCursor = index;
    updateDeckCards();
    updateDeckActionState();
  }

  function loreFor(card) {
    const lore = window.TAROT_LORE || { majors: [], ranks: [], suits: {} };
    if (card.kind === 'major') {
      return lore.majors[card.index] || null;
    }
    const suitKey = card.suit ? card.suit.s : "";
    const rankIdx = card.rank ? card.rank.i : 1;
    return {
      rank: lore.ranks[rankIdx - 1] || null,
      suit: lore.suits[suitKey] || null,
      card: (lore.cards && lore.cards[suitKey] && lore.cards[suitKey][rankIdx - 1]) || null
    };
  }

  function cardMarkup(card, deckIndex) {
    const orientation = card.upright ? '正位' : '逆位';
    const base = card.kind === 'major'
      ? (card.upright ? card.up : card.rev)
      : (card.upright
        ? `${card.rank.stage}。`
        : `受阻／过度：${card.rank.stage}。`);
    const lore = loreFor(card);
    const general = tarotMode() === 'general';
    let kw = '';
    let extra = '';
    let study = '';
    if (card.kind === 'major' && lore) {
      kw = lore.kw;
      extra = general ? '' : (card.upright ? lore.up2 : lore.rev2);
      study = general ? '' : lore.study;
    } else if (lore && lore.rank) {
      kw = `${card.suit ? card.suit.s : ''} · ${lore.rank.kw}`;
      extra = general ? '' : (card.upright ? lore.rank.up2 : lore.rank.rev2);
      study = general ? '' : ((lore.card && lore.card.seat) || (card.kind === 'minor' && lore.suit ? lore.suit.study : ''));
    }
    const art = window.TAROT_ART
      ? window.TAROT_ART.face({
        kind: card.kind,
        suit: card.suit ? card.suit.s : '',
        index: card.index,
        rank: card.rank ? card.rank.i : 0,
        deckIndex: Number.isInteger(deckIndex) ? deckIndex : 0,
        name: card.name,
        reversed: !card.upright
      })
      : '';
    return `
      <article class="tarot-card" style="--card-color:${window.TAROT_ART ? window.TAROT_ART.colorOf(card) : 'currentColor'}">
        <div class="tarot-card-inner">
          <div class="tarot-face tarot-back">${window.TAROT_ART ? window.TAROT_ART.back() : ''}</div>
          <div class="tarot-face tarot-front">
            <div class="tarot-art">${art}</div>
            <p class="tarot-position">${escapeHTML(card.position)}</p>
            <div class="tarot-name-row">
              <h4 class="tarot-name">${escapeHTML(card.name)}</h4>
              ${card.kind === 'major' ? '<span class="tarot-tag">大</span>' : ''}
              <span class="tarot-orientation ${card.upright ? '' : 'reverse'}">${orientation}</span>
            </div>
            ${kw ? `<p class="tarot-kw">${escapeHTML(kw)}</p>` : ''}
            <p class="tarot-meaning">${escapeHTML(base)}${extra ? '　' + escapeHTML(extra) : ''}</p>
            ${study ? `<p class="tarot-study">自习落点：${escapeHTML(study)}</p>` : ''}
          </div>
        </div>
      </article>
    `;
  }

  function wait(milliseconds) {
    return new Promise((resolve) => window.setTimeout(resolve, milliseconds));
  }

  function flipOneCard(card) {
    return new Promise((resolve) => {
      const inner = card.querySelector('.tarot-card-inner');
      let finished = false;
      let fallbackTimer = 0;
      const finish = () => {
        if (finished) return;
        finished = true;
        window.clearTimeout(fallbackTimer);
        card.classList.remove('is-drawing');
        card.classList.add('is-revealed');
        inner.removeEventListener('transitionend', onTransitionEnd);
        resolve();
      };
      const onTransitionEnd = (event) => {
        if (event.target === inner && event.propertyName === 'transform') finish();
      };
      inner.addEventListener('transitionend', onTransitionEnd);
      fallbackTimer = window.setTimeout(finish, 420);
      card.classList.add('is-drawing');
    });
  }

  function revealTarotCards(animate) {
    els.tarotCards.dataset.count = String(tarotCards.length);
    els.tarotCards.style.setProperty('--tarot-cols', String(Math.min(3, Math.max(1, tarotCards.length))));
    els.tarotCards.innerHTML = tarotCards.map((card, index) => cardMarkup(card, state.tarot.picks[index])).join('');
    const cards = Array.from(els.tarotCards.querySelectorAll('.tarot-card'));
    const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const timers = [];
    const clearTimers = () => {
      timers.forEach((timer) => window.clearTimeout(timer));
      timers.length = 0;
    };
    const revealAll = () => {
      clearTimers();
      cards.forEach((card) => {
        const inner = card.querySelector('.tarot-card-inner');
        card.classList.remove('is-drawing');
        card.classList.remove('is-landing');
        card.classList.add('is-revealed');
        if (inner) inner.style.transitionDelay = '';
      });
    };
    if (!animate || reduced || document.hidden) {
      revealAll();
      return;
    }
    const flipDuration = 480;
    const stagger = 120;
    const settleDelay = 60;
    const landingDuration = 160;
    document.addEventListener('visibilitychange', revealAll, { once: true });
    cards.forEach((card, index) => {
      const inner = card.querySelector('.tarot-card-inner');
      const start = index * stagger;
      // 强制一次回流：卡片是同一帧插入的，不这么做浏览器会跳过 480ms 过渡直接翻到 180°
      void card.offsetWidth;
      card.classList.add('is-drawing');
      if (inner) inner.style.transitionDelay = `${start}ms`;
      timers.push(window.setTimeout(() => {
        card.classList.remove('is-drawing');
        card.classList.add('is-revealed', 'is-landing');
        if (inner) inner.style.transitionDelay = '';
      }, flipDuration + start));
      timers.push(window.setTimeout(() => {
        card.classList.remove('is-landing');
      }, flipDuration + start + settleDelay + landingDuration + 20));
    });
  }

  function showTarotSeed() {
    els.tarotSeedPanel.hidden = false;
    els.tarotSeedText.textContent = String(state.tarot.seed);
    if (els.deckSeedHint) {
      els.deckSeedHint.textContent = `本次牌堆 seed ${state.tarot.seed} · 每次进入本步重新洗牌`;
    }
    els.tarotSeedInput.value = `${state.tarot.seed},${state.tarot.picks.join(',')}`;
    els.seedError.textContent = '';
  }

  function clearRevealedTarot() {
    tarotCards = [];
    state.tarot.picks = [];
    state.tarot.skip = false;
    els.tarotCards.innerHTML = '';
    els.tarotCards.removeAttribute('data-count');
    els.tarotSeedPanel.hidden = true;
    els.next3.disabled = true;
    els.drawError.textContent = '';
    els.seedError.textContent = '';
    updateDeckCards();
    updateDeckActionState();
  }

  function resetTarotDeck(seed, spread, factor) {
    state.tarot.seed = seed >>> 0;
    state.tarot.spread = spread;
    state.tarot.skip = false;
    deckSeed = state.tarot.seed;
    deckSpreadKey = spread;
    deckTimeFactor = factor;
    tarotDeck = shuffleTarotDeck(deckSeed, spread, factor);
    deckCursor = 0;
    clearRevealedTarot();
    renderTarotFactor(false);
    renderDeckRail();
    updateDeckActionState();
  }

  function cardsFromPicks(seed, spread, factor, picks) {
    const deck = shuffleTarotDeck(seed, spread, factor);
    const positions = SPREADS[spread];
    return picks.map((deckIndex, index) => {
      const card = deck[deckIndex];
      return {
        ...card,
        position: positions[index].position,
        primary: cardPrimary(card, card.upright)
      };
    });
  }

  function validateTarotPicks(picks, spread) {
    if (!Array.isArray(picks) || !SPREADS[spread]) return false;
    return picks.length === SPREADS[spread].length &&
      picks.every((value) => Number.isInteger(value) && value >= 0 && value < 78) &&
      new Set(picks).size === picks.length;
  }

  async function flipSelectedCards() {
    if (drawingLock) return;
    if (tarotCards.length) {
      const stuck = !els.tarotCards.querySelector('.tarot-card.is-revealed');
      if (stuck) {
        els.tarotCards.querySelectorAll('.tarot-card').forEach((card) => {
          card.classList.remove('is-drawing');
          card.classList.add('is-revealed');
        });
        showTarotSeed();
        els.next3.disabled = false;
        updateDeckActionState();
      }
      return;
    }
    const spread = selectedSpread();
    const question = els.tarotQuestion ? els.tarotQuestion.value.trim() : '';
    if (!question) {
      els.drawError.textContent = '先写下这次想问的问题，再翻牌。';
      if (els.tarotQuestion) {
        els.tarotQuestion.setAttribute('aria-invalid', 'true');
        focusInvalidField(els.tarotQuestion);
      }
      return;
    }
    if (!validateTarotPicks(state.tarot.picks, spread)) {
      els.drawError.textContent = `请先选满 ${SPREADS[spread].length} 张。`;
      return;
    }
    els.drawError.textContent = '';
    drawingLock = true;
    state.tarot.spread = spread;
    state.tarot.skip = false;
    state.tarot.question = question;
    updateDeckCards();
    updateDeckActionState();
    const positions = SPREADS[spread];
    tarotCards = state.tarot.picks.map((deckIndex, index) => {
      const card = tarotDeck[deckIndex];
      return {
        ...card,
        position: positions[index].position,
        primary: cardPrimary(card, card.upright)
      };
    });
    revealTarotCards(true);
    showTarotSeed();
    els.next3.disabled = false;
    drawingLock = false;
    updateDeckCards();
    updateDeckActionState();
  }

  function parseReproduceInput() {
    const raw = els.tarotSeedInput.value.trim();
    if (!raw) {
      els.seedError.textContent = '请输入 seed，或用逗号追加牌堆索引。';
      return null;
    }
    const parts = raw.split(/[\s,，]+/).filter(Boolean);
    const seed = Number(parts[0]);
    if (!Number.isInteger(seed) || seed < 0 || seed > 4294967295) {
      els.seedError.textContent = 'seed 需要是 0 到 4294967295 之间的整数。';
      return null;
    }
    const spread = selectedSpread();
    const limit = SPREADS[spread].length;
    let picks;
    if (parts.length === 1) {
      picks = Array.from({ length: limit }, (_, index) => index);
    } else {
      picks = parts.slice(1).map((part) => Number(part));
      if (!validateTarotPicks(picks, spread)) {
        els.seedError.textContent = `picks 需要是 ${limit} 个不重复的 0–77 牌堆索引。`;
        return null;
      }
    }
    els.seedError.textContent = '';
    return { seed, picks, spread };
  }

  async function reproduceFromInput() {
    if (drawingLock) return;
    const parsed = parseReproduceInput();
    if (!parsed) return;
    drawingLock = true;
    deckTimeFactor = currentTimeFactor();
    state.tarot.seed = parsed.seed;
    state.tarot.spread = parsed.spread;
    state.tarot.picks = parsed.picks.slice();
    state.tarot.skip = false;
    deckSeed = parsed.seed;
    deckSpreadKey = parsed.spread;
    tarotDeck = shuffleTarotDeck(parsed.seed, parsed.spread, deckTimeFactor);
    tarotCards = parsed.picks.map((deckIndex, index) => {
      const card = tarotDeck[deckIndex];
      return {
        ...card,
        position: SPREADS[parsed.spread][index].position,
        primary: cardPrimary(card, card.upright)
      };
    });
    renderTarotFactor(false);
    renderDeckRail();
    await revealTarotCards(false);
    showTarotSeed();
    els.next3.disabled = false;
    drawingLock = false;
    updateDeckCards();
    updateDeckActionState();
  }

  function redrawTarot() {
    if (drawingLock) return;
    const spread = selectedSpread();
    const seed = secureSeed();
    deckTimeFactor = currentTimeFactor();
    resetTarotDeck(seed, spread, deckTimeFactor);
  }

  function relativeDirection(targetDir, faceDir) {
    const delta = (BEARING[targetDir] - BEARING[faceDir] + 360) % 360;
    return RELATIVE_LABELS[Math.round(delta / 45) % 8];
  }

  function windowAdvice(bestDir, wins, needs, ranked) {
    const validWins = Array.isArray(wins) ? wins.filter((dir) => DIRS.includes(dir)) : [];
    if (!validWins.length) return '窗向未记录，优先选安静侧。';
    if (validWins.includes(bestDir)) return '靠窗位正在吉方，优先抢。';
    const bestWindow = ranked
      .filter((item) => validWins.includes(item.dir))
      .sort((left, right) => right.score - left.score)[0];
    return `窗边分数一般（窗在 ${validWins.join('、')}），想靠窗就坐 ${bestWindow ? bestWindow.dir : validWins[0]} 侧，但那是次优。`;
  }

  function preferenceAdvice(bestDir, wins, needs, ranked) {
    const advice = [];
    const add = (text) => {
      if (text && !advice.includes(text)) advice.push(text);
    };

    if (needs.includes('安静')) add('避开门口那排和过道交叉点。');
    if (needs.includes('靠窗')) add(windowAdvice(bestDir, wins, needs, ranked));
    if (needs.includes('靠墙')) add(`贴着${bestDir}那面墙坐，背后别留过道。`);
    if (needs.includes('有插座')) add(`先看${bestDir}墙边的插座排。`);
    if (needs.includes('少人走动')) add('避开门口那排和过道交叉点。');

    return advice.slice(0, 3);
  }

  function roomTypeAdvice(type, bestDir) {
    if (type === 'hall') return '大厅型先找分区牌，靠里、避开主通道，别守入口第一排。';
    if (type === 'large') return '大阅览室先按分区牌找方位，再落座。';
    if (type === 'long') return `长条形房间沿${bestDir}墙深入，不要坐在主通道上。`;
    return '小自习室座位少，确认方位后尽快坐下。';
  }

  const TAROT_POSITION_FRAME = {
    过去: '这件事的底子',
    现在: '当下的状态',
    未来: '照现在走会到的位置',
    核心: '真正要答的题',
    根源: '根子',
    阻力: '挡住你的是',
    潜力: '手上能用的资源是',
    建议: '牌给的走法',
    当前指引: '今天照这条走'
  };

  const TAROT_SUIT_MOVE = {
    权杖: {
      起步: '先动五分钟，翻开第一页，别等状态',
      中段: '把节奏提上来，四十分钟不打断，响了才停',
      收尾: '把这一段收口，写完手上这页再开新题'
    },
    圣杯: {
      起步: '落座前静两分钟，把刚才的情绪留在门外',
      中段: '找人说一句，把卡住的地方讲出来',
      收尾: '记下今天哪一步真的有效，给自己一个交代'
    },
    宝剑: {
      起步: '写三行：要做的事、卡在哪、下一步',
      中段: '砍掉一半，只留最该做的那一件',
      收尾: '复盘一刀，把今天空转的动作划掉'
    },
    星币: {
      起步: '先把桌面摆好：水、计时器，只留一本资料',
      中段: '用计时器压节奏，四十分钟一段，中间站起来',
      收尾: '按量验收，今天做了几页报个数'
    }
  };

  function tarotPhase(card) {
    if (card.kind !== 'minor' || !card.rank) return '中段';
    const i = Number(card.rank.i) || 1;
    if (i <= 4) return '起步';
    if (i <= 9) return '中段';
    return '收尾';
  }

  function tarotSentence(card, mode) {
    const lore = loreFor(card);
    const frame = TAROT_POSITION_FRAME[card.position] || '这张牌说';
    const flag = card.upright ? '' : '（逆位）';

    // 通用模式：只用中性牌义，不塞"翻开第一页""例题"这类自习动作
    if (mode === 'general') {
      const base = card.kind === 'major'
        ? (card.upright ? card.up : card.rev)
        : (card.upright ? card.rank.stage : `受阻／过度：${card.rank.stage}`);
      return `${card.position} · ${card.name}${flag}：${frame}——${String(base || '').replace(/。$/, '')}。`;
    }

    if (card.kind === 'major') {
      const line = card.upright ? (lore && lore.up2) : (lore && lore.rev2);
      const body = String(line || card.primary || '').replace(/。$/, '');
      return `${card.position} · ${card.name}${flag}：${frame}——${body}。`;
    }

    // 小牌：优先用逐牌专属文案（56 张各不相同）；缺失时退回阶名+花色动作
    const own = lore && lore.card;
    let body;
    if (own) {
      const state = String(own.s || '').replace(/。$/, '');
      const move = String((card.upright ? own.up : own.rev) || '').replace(/。$/, '');
      const parts = [];
      if (state) parts.push(state);
      if (move) parts.push(card.upright ? move : `逆位先纠：${move}`);
      body = parts.join('；');
    } else {
      const state = card.rank && card.rank.stage
        ? String(card.rank.stage).replace(/^[^：]{1,6}：/, '').replace(/。$/, '')
        : '';
      const move = (TAROT_SUIT_MOVE[card.suit ? card.suit.s : ''] || {})[tarotPhase(card)] || '';
      const parts = [];
      if (state) parts.push(state);
      if (move) parts.push(card.upright ? move : `逆位先纠：${move}`);
      body = parts.join('；');
    }
    if (!body) body = String(card.primary || '').replace(/^[^：]{0,16}：/, '').replace(/。$/, '');
    return `${card.position} · ${card.name}${flag}：${frame}——${body}。`;
  }

  function tarotExitLine(cards, bestDir) {
    const focus = cards.find((card) => card.position === '建议')
      || cards.find((card) => card.position === '未来')
      || cards[cards.length - 1];
    if (!focus) return '';
    const bounds = slotBounds(state.shichen);
    if (!bounds) return '';
    const phase = slotPhase(state.shichen);
    const label = focus.position === '当前指引' ? '这张牌' : `${focus.position}牌`;

    // 已经过去的时段不该再叫人"七点前到"：让回去重选，而不是给一条做不到的指令
    if (phase === 'past') {
      return `出口 · 这档（${bounds.range}）已经过了；回第②步换成当前时段，方位会跟着重算。`;
    }
    const when = phase === 'live'
      ? `现在就去 ${bestDir} 区坐，${bounds.endText} 前不用换位`
      : (phase === 'future'
        ? `${bounds.startText} 前坐到 ${bestDir} 区`
        : `${bounds.range} 这档去 ${bestDir} 区`);
    return `出口 · ${when}；先照${label}「${focus.name}」那条做，这一轮做完再决定要不要挪位。`;
  }

  const TAROT_TOPICS = [
    { key: '学业', kw: ['考', '复习', '学', '背', '论文', '作业', '课', '题', '研', '分数', '背书', '英语', '数学', '专业课', '政治', '物理', '化学', '历史', '刷题', '预习', '笔记'],
      answer: '把问题拆成一道今天能做完的题',
      hint: '先定今天主攻的那一科，其余按保底量走' },
    { key: '工作', kw: ['面', '工作', '实习', '简历', '项目', '汇报', 'ppt', '老板', '同事', 'offer', '邮件'],
      answer: '把要交的东西先做出一个能看的版本',
      hint: '先出可评审的粗版，别憋完美版' },
    { key: '感情', kw: ['喜欢', '他', '她', '恋爱', '表白', '分手', '关系', '约会', '对象'],
      answer: '把想说的那句话先写下来，别急着发',
      hint: '先把感受写清楚，再决定说不说、怎么说' },
    { key: '金钱', kw: ['钱', '工资', '兼职', '报价', '收入', '花', '存', '便宜', '贵'],
      answer: '先把这笔钱的上限和期限写下来',
      hint: '定上限再决定，不要先花后算' },
    { key: '身体', kw: ['睡', '累', '头痛', '身体', '运动', '胃', '失眠', '眼睛'],
      answer: '先睡够，再谈效率',
      hint: '今天按低电量排，别用意志力硬撑' },
    { key: '人际', kw: ['朋友', '室友', '家人', '父母', '同学', '冲突', '吵架', '群里'],
      answer: '先找那个人说清一句，别在群里绕',
      hint: '直接对当事人说，减少中间传话' },
    { key: '吃饭', kw: ['吃什么', '吃啥', '午饭', '中饭', '晚饭', '早饭', '早餐', '夜宵', '外卖', '食堂', '餐厅', '奶茶', '喝什么'],
      answer: '选 15 分钟内能吃上的那家，别再比第三家',
      hint: '饿的时候决策质量最差，先吃饱再挑' },
    { key: '天气', kw: ['天气', '下雨', '降温', '冷不冷', '热不热', '穿什么'],
      answer: '按最坏情况带：伞、一件外套，就够了',
      hint: '出门前看一眼实时降水，别信昨天的预报' },
    { key: '娱乐', kw: ['电影', '追剧', '游戏', '打球', '唱歌', '出去玩'],
      answer: '挑一件能随时停下来的，别开需要连坐三小时的头',
      hint: '先把结束时间定好，玩起来才不心虚' },
    { key: '选择', kw: ['要不要', '该不该', '选', '还是', '二选一', '哪个', '值不值'],
      answer: '两个选项各写三条理由，今天就定一个',
      hint: '设一个截止时间，到点就选，不再权衡' }
  ];

  // 跟"选座/学习"无关的问题用通用牌义（不套自习落点），学习相关问题才用自习那套
  const STUDY_PATTERN = /坐|自习|图书馆|到馆|占座|换位|挪位|几点|迟到|早到|学|考|复习|背|论文|作业|上课|课|题|分数|政治|英语|数学|物理|化学|历史|专业|刷题|预习|笔记|四六级/;

  function tarotMode(question) {
    const text = String(question === undefined ? (state.tarot && state.tarot.question) || '' : question).trim();
    if (!text) return 'study';
    return STUDY_PATTERN.test(text) ? 'study' : 'general';
  }

  function detectTopic(question) {
    const text = String(question || '').toLowerCase();
    if (!text) return null;
    for (const topic of TAROT_TOPICS) {
      if (topic.kw.some((kw) => text.indexOf(kw) >= 0)) return topic;
    }
    return null;
  }

  function buildQuestionLine(question, cards) {
    const text = String(question || '').trim();
    if (!text) return '';
    const topic = detectTopic(text);
    const upright = cards.filter((card) => card.upright).length;
    const stance = upright === cards.length ? '牌面统一支持' : (upright === 0 ? '牌面一致劝停' : (upright * 2 > cards.length ? '牌面偏支持' : '牌面偏劝停'));
    const topicPart = topic ? `按「${topic.key}」这条线看：${topic.hint}；` : '';
    return `你问的：「${text}」。${topicPart}${cards.length} 张里 ${upright} 张正位，${stance}。`;
  }

  function buildTarotReading(cards, bestDir) {
    if (!cards || !cards.length) return [];
    const question = (state.tarot && state.tarot.question) || '';
    const mode = tarotMode(question);
    const lines = [];
    const questionLine = buildQuestionLine(question, cards);
    if (questionLine) lines.push(questionLine);
    lines.push(...cards.map((card) => tarotSentence(card, mode)));
    const topic = detectTopic(question);
    if (topic) lines.push(`落到${topic.key}上：${topic.answer}。`);
    const exit = tarotExitLine(cards, bestDir);
    if (exit) lines.push(exit);
    return lines;
  }


  function dirOfPalace(palace) {
    return SEAT_DATA.meta.palace_dirs[String(palace)] || '中宫';
  }

  function renderAnalysis(day, sc, ranked, best) {
    if (!els.analysisFacts) return;

    const dayStem = String(day.gz || '').slice(0, 1);
    const plan = buildDayPlan(day);
    const top = plan.ranked[0];
    const facts = [
      ['日期', `${day.gz} 日 · ${day.jianchu}日`],
      ['时段跨度', `辰–戌 07:00–21:00（${plan.slots.length} 段）`],
      ['排序方式', '七段中位数，再看最低分'],
      ['最稳时段', `${top.bestSlot}时（${formatScore(top.values[top.bestSlot])} 分）`],
      ['最弱时段', `${top.worstSlot}时（${formatScore(top.values[top.worstSlot])} 分）`],
      ['推荐区中位', `${top.dir} · ${formatScore(top.median)} 分`],
      ['日干（你）', `${dayStem} · 落${dirOfPalace(sc.stem[1])}`],
      ['局式', `${sc.dun} ${sc.ju} 局（${state.shichen}时盘面）`]
    ];
    els.analysisFacts.innerHTML = facts.map(([k, v]) => (
      `<div class="fact"><dt>${escapeHTML(k)}</dt><dd>${escapeHTML(v)}</dd></div>`
    )).join('');

    if (els.slotDetailHint) {
      els.slotDetailHint.textContent = `表格为〈${state.shichen}时〉的盘面；回第②步可以切到其他时段再看。`;
    }
    els.palaceRows.innerHTML = ranked.map((item, index) => {
      const info = item.info || {};
      return `<tr class="${index === 0 ? 'top' : ''}">
        <th scope="row">${escapeHTML(item.dir)}${index === 0 ? '<span class="rank-tag">推荐</span>' : ''}</th>
        <td>${escapeHTML(info.door || '—')}</td>
        <td>${escapeHTML(info.star || '—')}</td>
        <td class="mono">${escapeHTML(info.sky || '—')}</td>
        <td>${escapeHTML(info.god || '—')}</td>
        <td class="num mono">${item.score.toFixed(1)}</td>
      </tr>`;
    }).join('');

    const slots = Object.keys(day.shichen).map((name) => {
      const slot = day.shichen[name];
      const rank = scoreShichen(slot, day, state.birth, state.sex);
      return { name, range: timeRange(slot.h), top: rank[0] };
    }).sort((a, b) => b.top.score - a.top.score);

    const current = slots.find((slot) => slot.name === state.shichen);
    const shown = slots.slice(0, 3);
    if (current && !shown.includes(current)) shown.push(current);
    const ceiling = slots[0].top.score;

    els.slotCompare.innerHTML = shown.map((slot) => {
      const gap = ceiling - slot.top.score;
      const diff = slot.name === state.shichen
        ? '所选'
        : (gap < 0.05 ? '与最高持平' : `低 ${gap.toFixed(1)}`);
      return `<li class="${slot.name === state.shichen ? 'current' : ''}">
        <span class="slot-name">${escapeHTML(slot.name)}时 <span class="mono">${escapeHTML(slot.range)}</span></span>
        <span class="slot-dir">${escapeHTML(slot.top.dir)}</span>
        <span class="mono slot-score">${slot.top.score.toFixed(1)}</span>
        <span class="slot-diff">${escapeHTML(diff)}</span>
      </li>`;
    }).join('');

    const guaNumber = calcGua(state.birth, state.sex);
    if (guaNumber && els.baziNote) {
      const gua = GUA[guaNumber];
      const good = ['生气', '天医', '延年', '伏位'].filter((k) => gua[k]);
      const hit = good.find((k) => gua[k] === best.dir);
      els.baziNote.hidden = false;
      els.baziNote.textContent = `八宅：命卦 ${guaNumber} ${gua.g}卦。四吉方 ${good.map((k) => `${k}${gua[k]}`).join('、')}；推荐区${hit ? `正落在${hit}方，个人吉方与盘面一致。` : '不在四吉方，按盘面分数优先，个人吉方作次要参考。'}`;
    } else if (els.baziNote) {
      els.baziNote.hidden = true;
      els.baziNote.textContent = '';
    }

    if (els.tarotDetail) {
      if (!tarotCards.length) {
        els.tarotDetail.innerHTML = '<li class="empty">这一步跳过了抽牌。</li>';
      } else {
        els.tarotDetail.innerHTML = tarotCards.map((card) => {
          const lore = loreFor(card);
          const base = card.kind === 'major'
            ? (card.upright ? card.up : card.rev)
            : (card.upright ? `${card.rank.stage}。` : `受阻／过度：${card.rank.stage}。`);
          const extra = card.kind === 'major'
            ? (lore ? (card.upright ? lore.up2 : lore.rev2) : '')
            : (lore && lore.rank ? (card.upright ? lore.rank.up2 : lore.rank.rev2) : '');
          const tip = card.kind === 'minor' && lore && lore.suit ? lore.suit.study : '';
          const color = window.TAROT_ART ? window.TAROT_ART.colorOf(card) : 'currentColor';
          return `<li style="--card-color:${color}">
            <span class="detail-head"><i></i>${escapeHTML(card.position)} · ${escapeHTML(card.name)} · ${card.upright ? '正位' : '逆位'}</span>
            <span class="detail-body">${escapeHTML(base)}${extra ? ' ' + escapeHTML(extra) : ''}</span>
            ${tip ? `<span class="detail-tip">${escapeHTML(tip)}</span>` : ''}
          </li>`;
        }).join('');
      }
    }
  }


  function buildDayPlan(day) {
    const slots = Object.keys(day.shichen);
    const per = {};
    DIRS.forEach((dir) => {
      per[dir] = { dir, sum: 0, min: Infinity, max: -Infinity, values: {}, bestSlot: null, worstSlot: null };
    });
    slots.forEach((name) => {
      const sc = day.shichen[name];
      scoreShichen(sc, day, state.birth, state.sex).forEach((item) => {
        const row = per[item.dir];
        row.values[name] = item.score;
        row.sum += item.score;
        row.min = Math.min(row.min, item.score);
        row.max = Math.max(row.max, item.score);
        if (row.bestSlot === null || item.score > row.values[row.bestSlot]) row.bestSlot = name;
        if (row.worstSlot === null || item.score < row.values[row.worstSlot]) row.worstSlot = name;
        if (!row.why || item.score === row.max) row.why = item.why;
      });
    });
    const ranked = DIRS.map((dir) => {
      const row = per[dir];
      const list = slots.map((name) => row.values[name]).sort((a, b) => a - b);
      const median = list[Math.floor(list.length / 2)];
      return {
        dir,
        median,
        mean: row.sum / slots.length,
        min: row.min,
        max: row.max,
        values: row.values,
        bestSlot: row.bestSlot,
        worstSlot: row.worstSlot,
        why: row.why || []
      };
    }).sort((a, b) => (b.median - a.median) || (b.min - a.min));
    return { ranked, slots };
  }

  function renderLuckRow(luck) {
    if (!els.luckRow) return;
    if (!luck || !luck.color) {
      els.luckRow.hidden = true;
      els.luckRow.innerHTML = '';
      return;
    }
    els.luckRow.hidden = false;
    els.luckRow.style.setProperty('--luck-color', luck.color);
    els.luckRow.innerHTML = `
      <span class="luck-chip"><i class="luck-dot" aria-hidden="true"></i>幸运色 ${escapeHTML(luck.primary)}</span>
      <span class="luck-chip luck-chip--item">幸运物 ${escapeHTML(luck.item)}</span>
    `;
  }

  function renderResult() {
    syncRoomState();
    const day = SEAT_DATA.days[state.date];
    const sc = day && day.shichen[state.shichen];
    if (!day || !sc) return;

    const slotRanked = scoreShichen(sc, day, state.birth, state.sex);
    const plan = buildDayPlan(day);
    const best = plan.ranked[0];
    const second = plan.ranked[1];
    const faceDir = second.median > 0 ? second.dir : (OPPOSITE[best.dir] || best.dir);
    const roomName = state.room.name || '未命名自习室';
    const range = timeRange(sc.h);
    const medianText = `${best.median > 0 ? '+' : ''}${formatScore(best.median).replace('-', '−')}`;

    els.resultRoomName.textContent = roomName;
    els.conclusionTitle.innerHTML = `坐 <strong>${escapeHTML(best.dir)}</strong> 区 · 面朝 <strong>${escapeHTML(faceDir)}</strong>`;
    els.conclusionMeta.textContent = `${state.date} · ${plan.slots[0]}–${plan.slots[plan.slots.length - 1]} ${plan.slots.length} 段 · 全天中位 ${medianText}`;

    const noteParts = [
      `${best.dir} 全天中位 ${formatScore(best.median)} 分（最低 ${formatScore(best.min)}，最高 ${formatScore(best.max)}）。排序用 7 个时段的中位数，单个时段的高分不会把排名拉高。`
    ];
    if (second.median <= 0) noteParts.push(`其余方位全天中位都不高于 0，面朝取房间内侧（${faceDir}），背靠${best.dir}墙。`);
    if (best.median <= 0) noteParts.push('这盘整体不旺，方位只做次要参考。');
    els.conclusionNote.textContent = noteParts.join(' ');

    els.roomSvgWrap.innerHTML = window.buildCompassResult(best.dir, faceDir, state.room.door, plan.ranked);
    renderAnalysis(day, sc, slotRanked, best);


    const palaces = Object.fromEntries(slotRanked.map((item) => [item.dir, item.info || {}]));
    const lifeAdvice = buildLifeAdvice({
      ranked: slotRanked,
      palaces,
      bestDir: best.dir,
      faceDir,
      room: state.room,
      day
    });
    els.actionList.innerHTML = lifeAdvice.items.map((action) => `<li>${escapeHTML(action)}</li>`).join('');
    els.dayNote.hidden = !lifeAdvice.dayReminder;
    els.dayNote.textContent = lifeAdvice.dayReminder;
    renderLuckRow(lifeAdvice.luck);

    const values = plan.ranked.map((item) => item.median);
    const min = Math.min(...values);
    const max = Math.max(...values);
    const palaceByDir = Object.fromEntries(slotRanked.map((item) => [item.dir, item.info || {}]));
    els.scoreBars.innerHTML = plan.ranked.map((item, index) => {
      const width = max === min ? 50 : 4 + ((item.median - min) / (max - min)) * 96;
      const basis = index < 2
        ? (item.why.length ? item.why.map((reason) => `<span class="why-chip">${escapeHTML(reason)}</span>`).join('') : '<span class="why-chip">无直接加分项</span>')
        : '';
      const palace = palaceByDir[item.dir] || {};
      const palaceText = [palace.door, palace.star].filter(Boolean).join(' · ') || '当前盘面无标注';
      return `
        <div class="score-row">
          <span class="score-dir">${escapeHTML(item.dir)}</span>
          <span class="score-track" aria-hidden="true"><span class="score-fill" style="width:${width.toFixed(1)}%"></span></span>
          <span class="score-number">${formatScore(item.median)}</span>
          <span class="score-palace">${escapeHTML(palaceText)}</span>
          ${basis ? `<div class="score-why">${basis}</div>` : ''}
        </div>
      `;
    }).join('');

    if (!state.tarot.skip && tarotCards.length) {
      els.tarotSummaryWrap.hidden = false;
      const reading = buildTarotReading(tarotCards, best.dir);
      els.tarotSummary.innerHTML = reading
        .map((line) => `<p class="tarot-reading-line">${escapeHTML(line)}</p>`)
        .join('');
      // 问的是跟学习无关的事：答完之后再招呼一句，把话头递回去
      if (!els.tarotNextHint && els.tarotSummaryWrap) {
        els.tarotNextHint = document.createElement('p');
        els.tarotNextHint.id = 'tarotNextHint';
        els.tarotNextHint.className = 'tarot-next-hint';
        els.tarotNextHint.hidden = true;
        els.tarotSummaryWrap.appendChild(els.tarotNextHint);
      }
      if (els.tarotNextHint) {
        const asked = (state.tarot && state.tarot.question) || '';
        const general = asked && tarotMode(asked) === 'general';
        els.tarotNextHint.hidden = !general;
        els.tarotNextHint.textContent = general
          ? '要不要再问一句跟学习有关的？比如「今晚先学哪科」「明天几点到最稳」——问题对上了，牌义和自习落点才对得上。'
          : '';
      }
      if (els.tarotMini && window.TAROT_ART) {
        els.tarotMini.hidden = false;
        els.tarotMini.innerHTML = tarotCards.map((card) => {
          const color = window.TAROT_ART.colorOf(card);
          const revFlag = card.upright ? '' : '（逆）';
          return `<span class="tarot-chip"><i style="background:${color}"></i>${escapeHTML(card.position)} · ${escapeHTML(card.name)}${revFlag}</span>`;
        }).join('');
      }
    } else {
      els.tarotSummaryWrap.hidden = true;
      els.tarotSummary.textContent = '';
    }
    els.copyShareStatus.textContent = '';
  }

  function snapshotState() {
    return {
      v: 2,
      room: {
        name: state.room.name,
        city: state.room.city,
        lon: state.room.lon,
        door: state.room.door,
        wins: state.room.wins.slice(),
        toilet: state.room.toilet,
        water: state.room.water,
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
        picks: state.tarot.picks.slice(),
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

  function encodedShareHash() {
    return `s=${base64UrlEncode(JSON.stringify(snapshotState()))}`;
  }

  async function copyShareLink() {
    const hash = encodedShareHash();
    location.hash = hash;
    const url = `${location.href.split('#')[0]}#${hash}`;
    try {
      await copyText(url);
      els.copyShareStatus.textContent = '分享链接已复制。';
    } catch (error) {
      els.copyShareStatus.textContent = '复制失败，请从地址栏复制当前链接。';
    }
  }

  function openSharePage() {
    const url = `share.html#${encodedShareHash()}`;
    window.open(url, '_blank', 'noopener');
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
    els.toiletSelect.value = state.room.toilet || '';
    els.waterSelect.value = state.room.water || '';
    if (els.tarotQuestion) els.tarotQuestion.value = state.tarot.question || '';
    els.winChoices.querySelectorAll('[data-win]').forEach((button) => {
      button.setAttribute('aria-pressed', state.room.wins.includes(button.dataset.win) ? 'true' : 'false');
    });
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
    validateStep1(false);
  }

  function restoreFromHash() {
    if (!location.hash.startsWith('#s=')) return false;
    try {
      const decoded = base64UrlDecode(location.hash.slice(3));
      const parsed = JSON.parse(decoded);
      if (!parsed || !parsed.room) throw new Error('invalid state');

      const rawWins = Array.isArray(parsed.room.wins)
        ? parsed.room.wins
        : (DIRS.includes(parsed.room.win) ? [parsed.room.win] : []);
      const wins = DIRS.filter((dir) => rawWins.includes(dir))
        .sort((left, right) => DIR_INDEX[left] - DIR_INDEX[right]);
      const requestedLon = Number(parsed.room.lon);
      const room = {
        name: String(parsed.room.name || '').slice(0, 20),
        city: String(parsed.room.city || ''),
        lon: Number.isFinite(requestedLon) && requestedLon >= -180 && requestedLon <= 180 ? requestedLon : null,
        door: DIRS.includes(parsed.room.door) ? parsed.room.door : '',
        wins,
        toilet: DIRS.includes(parsed.room.toilet) ? parsed.room.toilet : null,
        water: DIRS.includes(parsed.room.water) ? parsed.room.water : null,
        type: ROOM_TYPES.includes(parsed.room.type) ? parsed.room.type : 'small',
        needs: Array.isArray(parsed.room.needs)
          ? parsed.room.needs.filter((need, index, list) => NEED_ORDER.includes(need) && list.indexOf(need) === index)
          : []
      };
      if (!room.city || room.lon === null || !room.door) throw new Error('incomplete room');

      const requestedDate = SEAT_DATA.days[parsed.date] ? parsed.date : nearestDataDate();
      const day = SEAT_DATA.days[requestedDate];
      const requestedShichen = day && day.shichen[parsed.shichen] ? parsed.shichen : Object.keys(day.shichen)[0];
      if (!day || !requestedShichen) throw new Error('invalid date');

      state.v = 2;
      state.room = room;
      state.date = requestedDate;
      state.shichen = requestedShichen;
      state.birth = ['male', 'female'].includes(parsed.sex) ? String(parsed.birth || '').slice(0, 4) : '';
      state.sex = ['male', 'female'].includes(parsed.sex) ? parsed.sex : '';

      const tarot = parsed.tarot && typeof parsed.tarot === 'object' ? parsed.tarot : {};
      state.tarot.spread = SPREAD_KEYS.includes(tarot.spread) ? tarot.spread : 'three';
      state.tarot.skip = Boolean(tarot.skip);
      const seed = Number(tarot.seed);
      state.tarot.seed = Number.isInteger(seed) && seed >= 0 && seed <= 4294967295 ? seed : null;
      state.tarot.picks = [];
      state.tarot.question = typeof tarot.question === 'string' ? tarot.question.slice(0, 40) : '';
      applyStateToUI();

      tarotCards = [];
      tarotDeck = [];
      deckSpreadKey = '';
      deckSeed = null;
      if (!state.tarot.skip && state.tarot.seed !== null) {
        deckTimeFactor = currentTimeFactor();
        deckSeed = state.tarot.seed;
        deckSpreadKey = state.tarot.spread;
        tarotDeck = shuffleTarotDeck(deckSeed, deckSpreadKey, deckTimeFactor);
        const limit = SPREADS[deckSpreadKey].length;
        const picks = validateTarotPicks(tarot.picks, deckSpreadKey)
          ? tarot.picks.slice()
          : Array.from({ length: limit }, (_, index) => index);
        state.tarot.picks = picks;
        tarotCards = picks.map((deckIndex, index) => {
          const card = tarotDeck[deckIndex];
          return {
            ...card,
            position: SPREADS[deckSpreadKey][index].position,
            primary: cardPrimary(card, card.upright)
          };
        });
        renderTarotFactor(false);
        renderDeckRail();
        revealTarotCards(false);
        showTarotSeed();
        els.next3.disabled = false;
      } else {
        state.tarot.skip = true;
        state.tarot.seed = null;
        state.tarot.picks = [];
        els.tarotSeedPanel.hidden = true;
        els.next3.disabled = true;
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
      validateStep1(false);
    });

    [els.roomNameInput, els.longitudeInput, els.doorSelect, els.toiletSelect, els.waterSelect, els.birthYearInput, els.sexSelect].forEach((control) => {
      control.addEventListener('input', () => {
        renderSolarTime();
        validateStep1(false);
      });
      control.addEventListener('change', () => {
        renderSolarTime();
        validateStep1(false);
      });
    });

    els.winChoices.addEventListener('click', (event) => {
      const button = event.target.closest('[data-win]');
      if (!button) return;
      toggleWin(button.dataset.win);
      validateStep1(false);
    });

    els.clearWins.addEventListener('click', () => {
      els.winChoices.querySelectorAll('[data-win]').forEach((button) => button.setAttribute('aria-pressed', 'false'));
      state.room.wins = [];
      validateStep1(false);
    });

    document.querySelectorAll('input[name="roomType"]').forEach((radio) => {
      radio.addEventListener('change', () => validateStep1(false));
    });

    els.needChips.addEventListener('click', (event) => {
      const chip = event.target.closest('[data-need]');
      if (!chip) return;
      updateNeedChip(chip);
      validateStep1(false);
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
        const spread = selectedSpread();
        const seed = state.tarot.seed === null ? secureSeed() : state.tarot.seed;
        state.tarot.spread = spread;
        deckTimeFactor = currentTimeFactor();
        resetTarotDeck(seed, spread, deckTimeFactor);
      });
    });

    els.deckRail.addEventListener('click', (event) => {
      if (deckDrag && deckDrag.suppressClick) {
        deckDrag.suppressClick = false;
        return;
      }
      const card = event.target.closest('[data-deck-index]');
      if (!card || card.disabled) return;
      const index = Number(card.dataset.deckIndex);
      selectDeckCard(index);
      if (state.tarot.picks.includes(index)) {
        const railRect = els.deckRail.getBoundingClientRect();
        const cardRect = card.getBoundingClientRect();
        const outside = cardRect.left < railRect.left || cardRect.right > railRect.right;
        if (outside) {
          const target = els.deckRail.scrollLeft + (cardRect.left - railRect.left)
            - (railRect.width - cardRect.width) / 2;
          els.deckRail.scrollLeft = Math.max(0, target);
        }
      }
    });

    els.deckRail.addEventListener('keydown', (event) => {
      const keys = ['ArrowLeft', 'ArrowRight', 'Home', 'End', 'Enter', ' '];
      if (!keys.includes(event.key)) return;
      event.preventDefault();
      if (event.key === 'Enter' || event.key === ' ') {
        const card = event.target.closest('[data-deck-index]');
        if (card) selectDeckCard(Number(card.dataset.deckIndex));
        return;
      }
      if (!tarotDeck.length) return;
      if (event.key === 'ArrowLeft') deckCursor = (deckCursor - 1 + tarotDeck.length) % tarotDeck.length;
      if (event.key === 'ArrowRight') deckCursor = (deckCursor + 1) % tarotDeck.length;
      if (event.key === 'Home') deckCursor = 0;
      if (event.key === 'End') deckCursor = tarotDeck.length - 1;
      updateDeckCards();
      const nextCard = els.deckRail.querySelector(`[data-deck-index="${deckCursor}"]`);
      if (nextCard) {
        nextCard.focus();
        nextCard.scrollIntoView({ block: 'nearest', inline: 'center' });
      }
    });

    els.deckRail.addEventListener('pointerdown', (event) => {
      if (event.button !== 0) return;
      deckDrag = {
        pointerId: event.pointerId,
        startX: event.clientX,
        startScroll: els.deckRail.scrollLeft,
        dragged: false,
        suppressClick: false
      };
      els.deckRail.classList.add('is-dragging');
    });

    els.deckRail.addEventListener('pointermove', (event) => {
      if (!deckDrag || event.pointerId !== deckDrag.pointerId) return;
      const distance = event.clientX - deckDrag.startX;
      if (Math.abs(distance) > 4) deckDrag.dragged = true;
      if (deckDrag.dragged) {
        event.preventDefault();
        if (!els.deckRail.hasPointerCapture(event.pointerId)) {
          els.deckRail.setPointerCapture(event.pointerId);
        }
        els.deckRail.scrollLeft = deckDrag.startScroll - distance;
      }
    });

    const finishDeckDrag = (event) => {
      if (!deckDrag || event.pointerId !== deckDrag.pointerId) return;
      deckDrag.suppressClick = deckDrag.dragged;
      els.deckRail.classList.remove('is-dragging');
      if (els.deckRail.hasPointerCapture(event.pointerId)) els.deckRail.releasePointerCapture(event.pointerId);
      const finished = deckDrag;
      window.setTimeout(() => {
        if (deckDrag === finished) deckDrag = null;
      }, 0);
    };
    els.deckRail.addEventListener('pointerup', finishDeckDrag);
    els.deckRail.addEventListener('pointercancel', finishDeckDrag);

    els.deckRail.addEventListener('wheel', (event) => {
      if (!event.deltaY) return;
      event.preventDefault();
      els.deckRail.scrollLeft += event.deltaY;
    }, { passive: false });

    els.flipTarot.addEventListener('click', flipSelectedCards);

    if (els.tarotQuestion) {
      els.tarotQuestion.addEventListener('input', () => {
        if (els.tarotQuestion.value.trim()) {
          els.tarotQuestion.setAttribute('aria-invalid', 'false');
          if (els.drawError.textContent === '先写下这次想问的问题，再翻牌。') {
            els.drawError.textContent = '';
          }
        }
      });
    }
    els.clearPicks.addEventListener('click', clearRevealedTarot);
    els.reproduceSeed.addEventListener('click', reproduceFromInput);
    els.redrawTarot.addEventListener('click', redrawTarot);

    els.skipTarot.addEventListener('click', () => {
      state.tarot.skip = true;
      state.tarot.seed = null;
      state.tarot.picks = [];
      tarotCards = [];
      els.tarotCards.innerHTML = '';
      els.tarotSeedPanel.hidden = true;
      goForward(4);
    });

    els.prev3.addEventListener('click', () => setStep(2));
    els.next3.addEventListener('click', () => {
      if (!tarotCards.length || !validateTarotPicks(state.tarot.picks, state.tarot.spread)) return;
      state.tarot.skip = false;
      goForward(4);
    });

    document.querySelectorAll('.step-link').forEach((button) => {
      button.addEventListener('click', () => {
        const target = Number(button.dataset.step);
        if (!button.disabled && target <= maxStep) setStep(target);
      });
    });

    if (els.pickTray) {
      els.pickTray.addEventListener('click', (event) => {
        const chip = event.target.closest('[data-pick-index]');
        if (!chip) return;
        scrollDeckToPick(Number(chip.dataset.pickIndex));
      });
    }

    els.copyShareButton.addEventListener('click', copyShareLink);
    els.generateShareButton.addEventListener('click', openSharePage);
    els.printButton.addEventListener('click', () => window.print());
  }

  function initCompassMotion() {
    const art = document.querySelector('.compass-art');
    if (!art) return;
    const svg = art.querySelector('svg');
    if (svg && typeof window.buildDialLayer === 'function' && !svg.dataset.dial) {
      svg.querySelectorAll('.compass-ring, .compass-tick, .compass-cross').forEach((el) => el.remove());
      const holder = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      holder.innerHTML = window.buildDialLayer({ radius: 150 });
      svg.insertBefore(holder, svg.firstChild);
      svg.dataset.dial = '1';
    }
    const ticks = [...art.querySelectorAll('.compass-tick, .dial-tick')];
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');

    if (reduce.matches) {
      art.classList.add('is-live');
      return;
    }

    // 刻度按角度顺序依次亮起：每条 6ms，72 条共约 430ms
    art.classList.add('is-ready');
    ticks.forEach((tick, index) => {
      tick.style.setProperty('--tick-delay', `${Math.round(index * 1.2)}ms`);
    });
    // 注意：刻度的 animationend 会冒泡到这里，不能只挂 once
    const clearEnter = (event) => {
      if (event.target !== art || event.animationName !== 'compass-enter') return;
      art.style.animation = 'none';
      art.removeEventListener('animationend', clearEnter);
    };
    art.addEventListener('animationend', clearEnter);

    // 常驻显示：不再由 IntersectionObserver 决定可见与否（JS 一挂就消失）；
    // 指针动画必须可由用户暂停（WCAG 2.2.2），按钮在 index.html 里
    art.classList.add('is-live');

    // 桌面端：罗盘随指针轻微倾斜，触摸设备不启用
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    let targetX = 0;
    let targetY = 0;
    let currentX = 0;
    let currentY = 0;
    let frame = 0;

    const step = () => {
      currentX += (targetX - currentX) * 0.12;
      currentY += (targetY - currentY) * 0.12;
      art.style.transform = `perspective(900px) rotateX(${currentY.toFixed(2)}deg) rotateY(${currentX.toFixed(2)}deg)`;
      const moving = Math.abs(targetX - currentX) > 0.02 || Math.abs(targetY - currentY) > 0.02;
      frame = moving ? window.requestAnimationFrame(step) : 0;
    };

    const kick = () => {
      if (!frame) frame = window.requestAnimationFrame(step);
    };

    const clamp = (value, limit) => Math.max(-limit, Math.min(limit, value));

    window.addEventListener('pointermove', (event) => {
      if (!art.offsetParent) return;
      const rect = art.getBoundingClientRect();
      const nx = (event.clientX - (rect.left + rect.width / 2)) / window.innerWidth;
      const ny = (event.clientY - (rect.top + rect.height / 2)) / window.innerHeight;
      targetX = clamp(-nx * 10, 4.5);
      targetY = clamp(ny * 10, 4.5);
      kick();
    }, { passive: true });

    art.addEventListener('pointerleave', () => {
      targetX = 0;
      targetY = 0;
      kick();
    });
  }

  function initThemeToggle() {
    const root = document.documentElement;
    const button = document.getElementById('themeToggle');
    if (!root.dataset.theme) {
      // 默认深色：不跟随系统偏好，用户要浅色自己点右上角
      root.dataset.theme = 'dark';
    }
    if (!button) return;

    const sync = () => {
      const light = root.dataset.theme === 'light';
      button.setAttribute('aria-pressed', String(light));
      button.setAttribute('aria-label', light ? '切换到深色' : '切换到浅色');
    };

    sync();
    button.addEventListener('click', () => {
      root.dataset.theme = root.dataset.theme === 'light' ? 'dark' : 'light';
      sync();
    });
  }

  function initialize() {
    initThemeToggle();
    populateFieldOptions();
    els.dateInput.min = SEAT_DATA.meta.start;
    els.dateInput.max = SEAT_DATA.meta.end;
    applyStateToUI();
    if (els.step1Hint.textContent === '数据加载中…') els.step1Hint.textContent = '';
    bindEvents();
    initCompassMotion();
    if (!restoreFromHash()) {
      maxStep = 1;
      setStep(1);
      validateStep1(false);
    }
  }

  window.buildLifeAdvice = buildLifeAdvice;
  window.buildLuck = buildLuck;
  initialize();
})();


/* --- 首屏主操作与罗盘暂停（闸门修） --------------------------------- */

(() => {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  const smooth = (el) => el.scrollIntoView({
    behavior: reduce.matches ? 'auto' : 'smooth',
    block: 'start',
  });

  document.querySelectorAll('[data-goto]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = document.getElementById(btn.dataset.goto);
      if (!target) return;
      const field = target.querySelector('input:not([type="radio"]), select, button');
      // 先聚焦（不滚动）再滚到目标：反过来的话，聚焦会把页面拉回顶部
      if (field) field.focus({ preventScroll: true });
      // 延迟一拍再滚：app.js 在 document 上还有一层 click 代理会 scrollTo(0,0)。
      // 用 instant 而非 smooth：焦点已经落在输入框上，平滑滚动会和它抢位置。
      setTimeout(() => {
        const again = document.getElementById(btn.dataset.goto) || target;
        again.scrollIntoView({ behavior: 'auto', block: 'start' });
      }, 120);
    });
  });

  const pauseBtn = document.getElementById('compassPause');
  const art = document.querySelector('.compass-art');
  if (pauseBtn && art) {
    pauseBtn.addEventListener('click', () => {
      const paused = pauseBtn.getAttribute('aria-pressed') === 'true';
      pauseBtn.setAttribute('aria-pressed', String(!paused));
      pauseBtn.lastElementChild.textContent = paused ? '暂停指针' : '继续指针';
      art.classList.toggle('is-paused', !paused);
    });
  }
})();
