(function () {
  'use strict';

  const SEAT_DATA = window.SEAT_DATA;
  const TAROT_DATA = window.TAROT;
  if (!SEAT_DATA || !TAROT_DATA) {
    const toolbar = document.getElementById('shareToolbar');
    const stage = document.getElementById('posterStage');
    const error = document.getElementById('shareError');
    const errorText = error && error.querySelector('p');
    if (toolbar) toolbar.hidden = true;
    if (stage) stage.hidden = true;
    const poster = document.getElementById('sharePoster');
    if (poster) poster.hidden = true;
    if (errorText) errorText.textContent = '数据加载失败，请刷新重试。';
    if (error) error.hidden = false;
    return;
  }
  const DIRS = ['北', '东北', '东', '东南', '南', '西南', '西', '西北'];
  const DIR_INDEX = Object.fromEntries(DIRS.map((dir, index) => [dir, index]));
  const BEARING = { 北: 0, 东北: 45, 东: 90, 东南: 135, 南: 180, 西南: 225, 西: 270, 西北: 315 };
  const RELATIVE_LABELS = ['正前方', '右前方', '右手边', '右后方', '正后方', '左后方', '左手边', '左前方'];
  const ROOM_TYPES = ['small', 'large', 'long', 'hall'];
  const SPREAD_KEYS = ['single', 'three', 'diamond'];
  const SPREADS = {
    single: [{ position: '当前指引', majorKey: 1, uprightBias: 0 }],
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
  const TIME_FACTOR = {
    morning: ['火', '风'],
    afternoon: ['水', '土'],
    night: ['major']
  };
  const MEN_SCORE = {
    开门: 3, 生门: 2.5, 休门: 2, 景门: -0.5,
    杜门: -0.5, 惊门: -2, 伤门: -2, 死门: -3
  };
  const HOUSE_SCORE = {
    生气: 3, 天医: 2.5, 延年: 2, 伏位: 1,
    祸害: -1, 六煞: -1.5, 五鬼: -2.5, 绝命: -3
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

  const POSTER_FORMATS = {
    story: { width: 1080, height: 1920 },
    landscape: { width: 1200, height: 630 }
  };

  const els = {
    shareToolbar: document.getElementById('shareToolbar'),
    shareError: document.getElementById('shareError'),
    shareErrorText: document.querySelector('#shareError p'),
    posterStage: document.getElementById('posterStage'),
    sharePoster: document.getElementById('sharePoster'),
    shareCompass: document.getElementById('shareCompass'),
    posterRoom: document.getElementById('posterRoom'),
    posterWhen: document.getElementById('posterWhen'),
    posterConclusion: document.getElementById('posterConclusion'),
    posterMeta: document.getElementById('posterMeta'),
    posterActions: document.getElementById('posterActions'),
    posterLuck: document.getElementById('posterLuck'),
    formatButtons: Array.from(document.querySelectorAll('[data-format-target]')),
    siteQr: document.getElementById('siteQr'),
    siteUrl: document.getElementById('siteUrl'),
    printShare: document.getElementById('printShare')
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
      const nextDistance = Math.abs(Date.UTC(year, month - 1, day) - today);
      if (nextDistance < distance) {
        distance = nextDistance;
        nearest = date;
      }
    });
    return nearest;
  }

  function defaultState() {
    const date = nearestDataDate();
    const day = SEAT_DATA.days[date];
    return {
      v: 2,
      room: { name: '', city: '', lon: null, door: '北', wins: [], toilet: null, water: null, type: 'small', needs: [] },
      date,
      shichen: day ? (day.shichen['辰'] ? '辰' : Object.keys(day.shichen)[0]) : '',
      birth: '',
      sex: '',
      tarot: { seed: null, spread: 'three', picks: [], skip: true }
    };
  }

  function base64UrlDecode(text) {
    const padded = text.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((text.length + 3) % 4);
    const binary = window.atob(padded);
    const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
    return new TextDecoder().decode(bytes);
  }

  function parseHashState() {
    const state = defaultState();
    if (!location.hash.startsWith('#s=')) return state;
    const payload = location.hash.slice(3);
    let decoded = null;
    try {
      decoded = JSON.parse(base64UrlDecode(payload));
    } catch (decodeError) {
      decoded = null;
    }
    if (!decoded) {
      // 兼容 v1 分享链接：`#s=<seed>,<pick1>,<pick2>`（旧版本已经发出去的链接）
      const nums = payload.split(',').map((part) => Number(part.trim()));
      const allValid = nums.length > 0 && nums.every((n) => Number.isInteger(n) && n >= 0 && n <= 4294967295);
      if (allValid) {
        const picks = nums.slice(1);
        const spread = picks.length >= 5 ? 'diamond' : picks.length === 3 ? 'three' : picks.length === 1 ? 'single' : 'three';
        state.tarot = { seed: nums[0], spread, picks, skip: false };
        return state;
      }
      return null;
    }
    try {
      const parsed = decoded;
      if (!parsed || typeof parsed !== 'object' || !parsed.room || typeof parsed.room !== 'object') {
        throw new Error('invalid share state');
      }
      const room = parsed.room;
      const rawWins = Array.isArray(room.wins)
        ? room.wins
        : (DIRS.includes(room.win) ? [room.win] : []);
      const lon = Number(room.lon);
      state.room = {
        name: String(room.name || '').slice(0, 20),
        city: String(room.city || ''),
        lon: Number.isFinite(lon) && lon >= -180 && lon <= 180 ? lon : null,
        door: DIRS.includes(room.door) ? room.door : '',
        wins: DIRS.filter((dir) => rawWins.includes(dir)),
        toilet: DIRS.includes(room.toilet) ? room.toilet : null,
        water: DIRS.includes(room.water) ? room.water : null,
        type: ROOM_TYPES.includes(room.type) ? room.type : 'small',
        needs: Array.isArray(room.needs) ? room.needs.filter((need) => typeof need === 'string') : []
      };
      if (!state.room.door || !SEAT_DATA.days[parsed.date]) throw new Error('incomplete share state');
      const day = SEAT_DATA.days[parsed.date];
      if (!day.shichen[parsed.shichen]) throw new Error('incomplete share state');
      state.date = parsed.date;
      state.shichen = parsed.shichen;
      state.birth = ['male', 'female'].includes(parsed.sex) ? String(parsed.birth || '').slice(0, 4) : '';
      state.sex = ['male', 'female'].includes(parsed.sex) ? parsed.sex : '';
      const tarot = parsed.tarot && typeof parsed.tarot === 'object' ? parsed.tarot : {};
      const seed = Number(tarot.seed);
      state.tarot = {
        seed: Number.isInteger(seed) && seed >= 0 && seed <= 4294967295 ? seed : null,
        spread: SPREAD_KEYS.includes(tarot.spread) ? tarot.spread : 'three',
        picks: Array.isArray(tarot.picks) ? tarot.picks.slice() : [],
        skip: Boolean(tarot.skip)
      };
      if (!state.tarot.skip && state.tarot.seed === null) state.tarot.skip = true;
    } catch (error) {
      return null;
    }
    return state;
  }

  function showShareError(message) {
    if (els.shareToolbar) els.shareToolbar.hidden = true;
    if (els.posterStage) els.posterStage.hidden = true;
    if (els.sharePoster) els.sharePoster.hidden = true;
    if (els.shareErrorText) els.shareErrorText.textContent = message;
    if (els.shareError) els.shareError.hidden = false;
  }

  function parseDirection(value) {
    const match = String(value || '').match(/(东北|东南|西北|西南|东|南|西|北)/);
    return match ? match[1] : '';
  }

  function signed(value) {
    const number = Number(value);
    return number > 0 ? `+${number}` : String(number).replace('-', '−');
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
    DIRS.forEach((dir) => { scores[dir] = { dir, score: 0, why: [] }; });
    const add = (dir, points, label) => {
      if (!dir || !scores[dir]) return;
      scores[dir].score += points;
      scores[dir].why.push(label);
    };

    sc.p.forEach((row) => {
      const palace = Number(row[0]);
      const dir = SEAT_DATA.meta.palace_dirs[String(palace)];
      if (!dir) return;
      const door = row[1];
      if (Object.prototype.hasOwnProperty.call(MEN_SCORE, door)) add(dir, MEN_SCORE[door], `${door} ${signed(MEN_SCORE[door])}`);
      const stemMatch = String(row[3] || '').match(/[乙丙丁]/);
      if (stemMatch) add(dir, 1.5, `奇${stemMatch[0]} +1.5`);
      if (Number(sc.zf[1]) === palace) add(dir, 1, '值符 +1');
      if (sc.pat.some((pattern) => pattern[0] === '三奇配吉门' && Number(pattern[1]) === palace)) add(dir, 2, '三奇配吉门 +2');
    });

    const year = day.year || {};
    add(parseDirection(year.wuhuang), -2.5, '流年五黄 −2.5');
    add(parseDirection(year.erhei), -1.5, '流年二黑 −1.5');
    add(parseDirection(year.sansha), -1, '三煞 −1');
    const dayShaMatch = String(day.chong || '').match(/煞\s*(东北|东南|西北|西南|东|南|西|北)/);
    if (dayShaMatch) add(dayShaMatch[1], -1, '日煞 −1');

    const guaNumber = calcGua(birth, sex);
    if (guaNumber) {
      const gua = GUA[guaNumber];
      Object.keys(HOUSE_SCORE).forEach((name) => add(gua[name], HOUSE_SCORE[name], `八宅${name} ${signed(HOUSE_SCORE[name])}`));
    }

    return Object.values(scores).sort((left, right) => {
      if (right.score !== left.score) return right.score - left.score;
      return DIR_INDEX[left.dir] - DIR_INDEX[right.dir];
    });
  }

  function timeRange(hour) {
    const start = (Number(hour) + 23) % 24;
    const end = (Number(hour) + 1) % 24;
    return `${String(start).padStart(2, '0')}:00–${String(end).padStart(2, '0')}:00`;
  }

  function relativeDirection(targetDir, faceDir) {
    const delta = (BEARING[targetDir] - BEARING[faceDir] + 360) % 360;
    return RELATIVE_LABELS[Math.round(delta / 45) % 8];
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
      kind: 'major', index, name: card.n, elem: card.elem, up: card.up, rev: card.rev
    }));
    TAROT_DATA.suits.forEach((suit, suitIndex) => {
      TAROT_DATA.ranks.forEach((rank, rankIndex) => {
        deck.push({
          kind: 'minor', suitIndex, rankIndex,
          name: `${suit.s} · ${rank.label}`,
          elem: suit.elem, suit, rank
        });
      });
    });
    return deck;
  }

  function currentTimeFactor() {
    const hour = new Date().getHours();
    if (hour >= 6 && hour < 12) return 'morning';
    if (hour >= 12 && hour < 18) return 'afternoon';
    return 'night';
  }

  function cardWeight(card, majorKey, factor) {
    const base = majorKey === 1 && card.kind === 'major' ? 60 / 28 : 1;
    const boost = (factor === 'night' && card.kind === 'major' ? 1 : 0) +
      (TIME_FACTOR[factor].includes(card.elem) ? 1 : 0);
    return base * (boost ? 1.08 : 1);
  }

  function pickWeighted(pool, majorKey, factor, random) {
    const weights = pool.map((card) => cardWeight(card, majorKey, factor));
    let cursor = random() * weights.reduce((sum, weight) => sum + weight, 0);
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

  function shuffleTarotDeck(seed, spreadKey, factor) {
    const random = mulberry32(seed >>> 0);
    const pool = buildDeck();
    const positions = SPREADS[spreadKey] || SPREADS.three;
    const deck = [];
    for (let index = 0; index < 78; index += 1) {
      const position = positions[index] || { majorKey: 0, uprightBias: 0 };
      const pickedIndex = pickWeighted(pool, position.majorKey, factor, random);
      const card = pool.splice(pickedIndex, 1)[0];
      const upright = random() < (position.uprightBias ? 0.7 : 0.6);
      deck.push({ ...card, upright });
    }
    return deck;
  }

  function validPicks(picks, spread) {
    return Array.isArray(picks) && picks.length === SPREADS[spread].length &&
      picks.every((value) => Number.isInteger(value) && value >= 0 && value < 78) &&
      new Set(picks).size === picks.length;
  }

  function tarotCardsForState(state) {
    if (state.tarot.skip || state.tarot.seed === null) return [];
    const spread = state.tarot.spread;
    const deck = shuffleTarotDeck(state.tarot.seed, spread, currentTimeFactor());
    const picks = validPicks(state.tarot.picks, spread)
      ? state.tarot.picks
      : Array.from({ length: SPREADS[spread].length }, (_, index) => index);
    return picks.map((deckIndex, index) => {
      const card = deck[deckIndex];
      const meaning = card.kind === 'major'
        ? (card.upright ? card.up : card.rev)
        : minorMeaning(card, card.upright);
      return {
        ...card,
        position: SPREADS[spread][index].position,
        meaning,
        orientation: card.upright ? '正位' : '逆位'
      };
    });
  }

  function windowNote(bestDir, wins, ranked) {
    const validWins = wins.filter((dir) => DIRS.includes(dir));
    if (!validWins.length) return '窗向未记录，优先选安静侧。';
    if (validWins.includes(bestDir)) return '靠窗位正在吉方，优先抢。';
    const bestWindow = ranked.filter((item) => validWins.includes(item.dir))[0];
    return `窗在 ${validWins.join('、')}，想靠窗可坐 ${bestWindow ? bestWindow.dir : validWins[0]} 侧，但那是次优。`;
  }

  function roomTypeAction(type, bestDir) {
    if (type === 'hall') return '大厅型先找分区牌，靠里但能看见门的位置最稳。';
    if (type === 'large') return `大阅览室先找分区牌，再往${bestDir}区走。`;
    if (type === 'long') return `长条形房间沿${bestDir}墙深入，避开主通道。`;
    return '小自习室座位少，确认方位后尽快坐下。';
  }

  function truncate(text, maxLength) {
    const chars = Array.from(String(text));
    return chars.length > maxLength ? chars.slice(0, maxLength).join('') : String(text);
  }

  function escapeHTML(value) {
    return String(value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }


  function dayPlan(day, birth, sex) {
    const slots = Object.keys(day.shichen);
    const dirs = Object.keys(SEAT_DATA.meta.palace_dirs).map((key) => SEAT_DATA.meta.palace_dirs[key]);
    const unique = dirs.filter((dir, i) => dirs.indexOf(dir) === i);
    return unique.map((dir) => {
      const values = slots.map((name) => {
        const ranked = scoreShichen(day.shichen[name], day, birth, sex);
        const hit = ranked.find((item) => item.dir === dir);
        return hit ? hit.score : 0;
      }).sort((a, b) => a - b);
      const median = values[Math.floor(values.length / 2)];
      return { dir, median, min: values[0], max: values[values.length - 1] };
    }).sort((a, b) => (b.median - a.median) || (b.min - a.min));
  }

  function signedFixed(value) {
    const number = Number(value);
    return number >= 0 ? `+${number.toFixed(1)}` : `−${Math.abs(number).toFixed(1)}`;
  }

  function render() {
    const state = parseHashState();
    if (!state) {
      showShareError('链接已损坏或数据不完整，打开首页重新测一次。');
      return false;
    }
    const day = SEAT_DATA.days[state.date];
    const sc = day && day.shichen[state.shichen];
    if (!day || !sc || typeof window.buildCompassResult !== 'function') {
      showShareError('链接已损坏或数据不完整，打开首页重新测一次。');
      return false;
    }

    const ranked = scoreShichen(sc, day, state.birth, state.sex);
    const plan = dayPlan(day, state.birth, state.sex);
    const best = plan[0];
    const second = plan[1];
    const opposite = { 北: '南', 南: '北', 东: '西', 西: '东', 东北: '西南', 西南: '东北', 东南: '西北', 西北: '东南' };
    const faceDir = second.median > 0 ? second.dir : (opposite[best.dir] || best.dir);
    const roomName = state.room.name || '未命名自习室';
    const relative = relativeDirection(best.dir, state.room.door);

    els.posterRoom.textContent = roomName;
    els.posterWhen.textContent = `${state.date} · 全天（辰–戌 07:00–21:00）`;
    els.posterConclusion.innerHTML = `坐 <strong>${escapeHTML(best.dir)}</strong> 区 · 面朝 <strong>${escapeHTML(faceDir)}</strong>`;
    els.posterMeta.textContent = `全天中位 ${signedFixed(best.median)}`;
    els.shareCompass.innerHTML = window.buildCompassResult
      ? window.buildCompassResult(best.dir, faceDir, state.room.door, plan)
      : '';

    const palaces = Object.fromEntries(sc.p.map((row) => {
      const palace = Number(row[0]);
      return [SEAT_DATA.meta.palace_dirs[String(palace)], { door: row[1], star: row[2], stem: row[3], god: row[4] }];
    }));
    const lifeAdvice = buildLifeAdvice({
      ranked,
      palaces,
      bestDir: best.dir,
      faceDir,
      room: state.room,
      day
    });
    els.posterActions.innerHTML = lifeAdvice.items
      .slice(0, 3)
      .map((action) => `<li>${escapeHTML(action)}</li>`)
      .join('');
    els.posterLuck.style.setProperty('--luck-color', lifeAdvice.luck.color);
    els.posterLuck.innerHTML = `<i class="poster-luck-dot" aria-hidden="true"></i><span>今日幸运色 <strong>${escapeHTML(lifeAdvice.luck.primary)}</strong> · 幸运物 ${escapeHTML(lifeAdvice.luck.item)}</span>`;

    if (window.SITE_QR && window.SITE_QR.startsWith('<svg')) {
      els.siteQr.innerHTML = window.SITE_QR;
    } else {
      els.siteQr.textContent = '二维码未加载';
    }
    els.siteUrl.textContent = window.SITE_URL || '';
    return true;
  }

  function defaultPosterFormat() {
    return window.innerWidth < 768 ? 'story' : 'landscape';
  }

  function updateStageFit() {
    const format = els.sharePoster.dataset.format || 'story';
    const dimensions = POSTER_FORMATS[format] || POSTER_FORMATS.story;
    const stageWidth = els.posterStage.getBoundingClientRect().width;
    const fit = Math.min(1, stageWidth / dimensions.width);
    els.posterStage.style.setProperty('--fit', String(fit));
    els.posterStage.style.height = `${dimensions.height * fit}px`;
  }

  let resizeFrame = 0;
  function scheduleStageFit() {
    if (resizeFrame) return;
    resizeFrame = window.requestAnimationFrame(() => {
      resizeFrame = 0;
      updateStageFit();
    });
  }

  function selectPosterFormat(format) {
    if (!POSTER_FORMATS[format]) return;
    els.sharePoster.dataset.format = format;
    els.posterStage.dataset.format = format;
    els.formatButtons.forEach((button) => {
      const selected = button.dataset.formatTarget === format;
      button.setAttribute('aria-pressed', String(selected));
    });
    updateStageFit();
  }

  function initialize() {
    if (!render()) return;
    selectPosterFormat(defaultPosterFormat());
    els.formatButtons.forEach((button) => {
      button.disabled = false;
      button.addEventListener('click', () => selectPosterFormat(button.dataset.formatTarget));
    });
    els.printShare.disabled = false;
    els.printShare.addEventListener('click', () => window.print());
    window.addEventListener('resize', scheduleStageFit, { passive: true });
  }

  initialize();
})();
