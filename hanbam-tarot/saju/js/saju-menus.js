/**
 * 한밤사주 — 메뉴 어댑터 12개 (saju-menus.js)
 *
 * `menu(id, ctx)` → 공통 `MenuResult`
 *   { menu, summary3[3], blocks[], next, badges[], disclaimers[], meta }
 *
 * 구현 범위 (0-16 / plan.md)
 *   완전 구현 : ② 내 사주(만세력) ⑥ 대운·세운(+월운 12개월)
 *   세운 계산 : ③ 2027 신년운세
 *   계산 구현 : ① 오늘의 사주 ⑤ 궁합(5축) ⑨ 행운의 번호 ⑫ 내 사주 기록(localStorage)
 *   뼈대      : ④ 토정비결 ⑦ 살풀이 ⑧ 이사·개업 택일 ⑩ 직업·취업운 ⑪ 관상
 *
 * 원칙
 *  - 명식은 한 번 계산한 SajuOutput(ctx.me)을 다시 읽기만 한다(메뉴가 명식을 다시 계산하지 않음).
 *  - 네트워크 호출 없음. 저장은 ⑫ 내 사주 기록의 localStorage만.
 *  - 궁합 상대(ctx.other)는 메모리에서만 쓰고 저장하지 않는다.
 *  - 모든 문구는 해요체·문장 80자 이하·금지 표현 0건 (lintMenuResult로 자동 검사).
 */

import {
  calculateFourPillars,
  getTenGod,
} from './vendor/manseryeok-2.0.0.esm.js';

import {
  compute,
  ensureOutput,
  ENGINE,
  EXTRA_TABLES,
  SCHEMA_VERSION,
  conventionBadges,
  sajuYearOfSolarDate,
  yearGanjiOfSajuYear,
  formatYmd,
  formatKstDateTime,
} from './saju-engine.js';

import {
  luck,
  compat,
  yearLuck,
  monthLucks,
  weekOneLine,
  COMPAT_MODES,
} from './saju-luck.js';

import {
  ELEMENTS,
  ELEMENT_KEY,
  ELEMENT_INFO,
  TEN_GOD_INFO,
  SINSAL_8,
  relationsBetween,
  getChartSinsal,
  getSamjae,
  pillarHanja,
} from './saju-extra.js';

export const MENU_SCHEMA = 'menu-1';
export const MENU_RESULT_SCHEMA_VERSION = '1.0'; // 16 출력 계약: meta.schemaVersion '1.0'
export const MAX_SENTENCE_LEN = 80;
export const RECORDS_KEY = 'hanbam.saju.records.v1';
export const MAX_RECORDS = 20;

// ───────────────────────────── 메뉴 목록 ─────────────────────────────

export const MENUS = Object.freeze([
  { no: 1, id: 'today', name: '오늘의 사주', status: '계산 구현' },
  { no: 2, id: 'chart', name: '내 사주(만세력)', status: '완전 구현' },
  { no: 3, id: 'newyear', name: '2027 신년운세', status: '세운 계산까지' },
  { no: 4, id: 'tojeong', name: '토정비결', status: '뼈대' },
  { no: 5, id: 'compat', name: '궁합', status: '계산 구현' },
  { no: 6, id: 'luck', name: '대운·세운', status: '완전 구현' },
  { no: 7, id: 'salpuri', name: '살풀이', status: '뼈대' },
  { no: 8, id: 'taegil', name: '이사·개업 택일', status: '뼈대' },
  { no: 9, id: 'luckyNumber', name: '행운의 번호', status: '계산 구현' },
  { no: 10, id: 'career', name: '직업·취업운', status: '뼈대' },
  { no: 11, id: 'face', name: '관상', status: '뼈대' },
  { no: 12, id: 'archive', name: '내 사주 기록', status: '구현' },
]);
export const MENU_IDS = Object.freeze(MENUS.map((m) => m.id));

const MENU_ALIASES = Object.freeze({
  number: 'luckyNumber',
  lucky: 'luckyNumber',
  luckyNumber: 'luckyNumber',
  record: 'archive',
  records: 'archive',
  history: 'archive',
  archive: 'archive',
  job: 'career',
  work: 'career',
  career: 'career',
  move: 'taegil',
  taegil: 'taegil',
  sinsal: 'salpuri',
  salpuri: 'salpuri',
  manse: 'chart',
  newYear: 'newyear',
  'new-year': 'newyear',
});

/** 메뉴 id 별칭 정리 */
export function resolveMenuId(id) {
  if (typeof id === 'number' && MENUS[id - 1]) return MENUS[id - 1].id;
  if (typeof id !== 'string') return null;
  if (MENU_IDS.includes(id)) return id;
  return MENU_ALIASES[id] ?? null;
}

// ───────────────────────────── 공통 문구·도구 ─────────────────────────────

export const DISCLAIMERS = Object.freeze([
  '명리 해석은 재미와 참고로 보는 이야기이며, 의료·법률·투자 판단을 대신하지 않아요.',
  '출생 정보는 이 브라우저 안에서만 계산하고 외부 서버로 보내지 않아요.',
]);

/** 3-04 금지 표현 필터 (하드 블록) */
export const FORBIDDEN_PATTERNS = Object.freeze([
  // 3.1 공포 마케팅·저주·단정
  /수명이\s*짧/, /단명/, /사고로\s*죽/, /큰\s*병이?\s*온다/, /사망/,
  /반드시\s*이혼/, /사업이\s*망/, /평생\s*가난/, /사기당/, /관재수/,
  /액땜/, /부적을\s*사/, /큰일이\s*난다/, /아무것도\s*하면\s*안/,
  /팔자가\s*세/, /과부\s*팔자/, /재앙/, /나쁜\s*사주/, /타고난\s*죄인/,
  // 3.2 의료·법률·투자 조언
  /약을\s*끊/, /우울증/, /암이\s*온/, /병원\s*대신/, /건강기능식품/,
  /주식을\s*사/, /주식을\s*팔/, /부동산을\s*지금/, /코인으로/, /수익률/,
  /소송하면\s*이긴다/, /계약을\s*파기/,
  // 3.3 점신 고유 명칭·카피
  /소원담벼락/, /고민구슬/, /점신PRO/, /럭키버스/, /행운패스/, /소원카드/, /부적\s*굿즈/, /점신/,
  /오전\s*7시/, /출근길\s*오늘의\s*운세/,
  // 3.4 치환 대상 단정·공포 어휘
  /무조건/, /반드시/, /100%/, /대흉/, /액운이\s*낀/, /구설수/, /재물이\s*샌/, /이별수/, /파혼수/,
]);

const KST_MS = 9 * 3600 * 1000;
const pad2 = (n) => String(n).padStart(2, '0');

function nowKstIso() {
  const d = new Date(Date.now() + KST_MS);
  return `${d.toISOString().slice(0, 19)}+09:00`;
}

/** Date/문자열/{year,month,day}/없음 → KST {y,m,d,str} */
function resolveDate(date) {
  if (date === undefined || date === null) {
    const t = new Date(Date.now() + KST_MS);
    return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate(), str: formatYmd(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate()) };
  }
  if (date instanceof Date) {
    if (Number.isNaN(date.getTime())) throw new RangeError('기준 날짜(date)가 올바르지 않아요.');
    const t = new Date(date.getTime() + KST_MS);
    return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate(), str: formatYmd(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate()) };
  }
  if (typeof date === 'string') {
    const mm = /^(\d{4})-(\d{2})-(\d{2})/.exec(date);
    if (!mm) throw new RangeError('기준 날짜(date)는 YYYY-MM-DD 형식이어야 해요.');
    return { y: Number(mm[1]), m: Number(mm[2]), d: Number(mm[3]), str: `${mm[1]}-${mm[2]}-${mm[3]}` };
  }
  if (typeof date === 'object' && Number.isInteger(date.year) && Number.isInteger(date.month) && Number.isInteger(date.day)) {
    return { y: date.year, m: date.month, d: date.day, str: formatYmd(date.year, date.month, date.day) };
  }
  throw new RangeError('기준 날짜(date)는 Date, YYYY-MM-DD 문자열, {year,month,day} 중 하나로 보내 주세요.');
}

const POSITION_LABEL = Object.freeze({ year: '년주', month: '월주', day: '일주', hour: '시주' });

function easyTenGod(tg) {
  return TEN_GOD_INFO[tg] ? TEN_GOD_INFO[tg].easy : tg;
}

function elementsLine(e) {
  return `목 ${e.wood} · 화 ${e.fire} · 토 ${e.earth} · 금 ${e.metal} · 수 ${e.water}`;
}

function elementTone(e) {
  const domLine = e.dominant.length
    ? `가장 도드라지는 기운은 ${e.dominant.join('·')} 쪽이에요.`
    : '다섯 기운이 고르게 퍼져 있어요.';
  const lackLine = e.lacking.length
    ? `비어 있는 기운은 ${josaText(e.lacking.join('·'), '이며', '며')}, 의식해 채우면 균형이 편해져요.`
    : '다섯 오행이 모두 자리해 한쪽으로 치우침이 적어요.';
  return { domLine, lackLine };
}

/** 날짜(정오 KST, 보정 없음)의 일진 기둥 */
function dayPillarOfDate(y, m, d) {
  const r = calculateFourPillars({ year: y, month: m, day: d, hour: 12, minute: 0 });
  const stem = r.day.heavenlyStem;
  const branch = r.day.earthlyBranch;
  return { stem, branch, hanja: pillarHanja(stem, branch), kor: `${stem}${branch}` };
}

/** 기준 날짜가 속한 절기월 (대운 없이) */
function monthForDate(me, d) {
  const sajuYear = sajuYearOfSolarDate(d.y, d.m, d.d);
  const months = monthLucks(me, sajuYear, null);
  let cur = months[0];
  for (const ml of months) {
    if (ml.startDate <= d.str) cur = ml;
    else break;
  }
  return { sajuYear, month: cur, months };
}

function relShortLabel(rel) {
  const joined = (rel || []).join(' ');
  if (joined.includes('지지충')) return '충';
  if (joined.includes('지지육합') || joined.includes('천간합')) return '합';
  if (joined.includes('반합') || joined.includes('가합')) return '삼합의 결';
  if (joined.includes('지지형')) return '형';
  if (joined.includes('지지파')) return '파';
  if (joined.includes('지지해')) return '해';
  return null;
}

function relationSentence(rel, subject) {
  const joined = (rel || []).join(' ');
  if (joined.includes('지지충')) return `${subject} 충이 있어 속도를 늦추면 한결 수월해요.`;
  if (joined.includes('천간합') || joined.includes('지지육합')) return `${subject} 합이 이뤄 함께 움직이기 좋은 흐름이에요.`;
  if (joined.includes('반합') || joined.includes('가합')) return `${subject} 삼합의 결이 이뤄 호흡이 잘 맞는 흐름이에요.`;
  if (joined.includes('지지형') || joined.includes('지지파') || joined.includes('지지해')) {
    return `${subject} 형·파·해의 결이 있어 한 박자 쉬어 가면 좋아요.`;
  }
  return `${subject} 특별한 합충이 없어 담백하게 흐르는 흐름이에요.`;
}

function copula(word) {
  return `${word}${hasBatchim(word) ? '이에요' : '예요'}`;
}

function baseConvention(me) {
  const c = me && me.meta && me.meta.convention ? me.meta.convention : null;
  return {
    dayBoundary: c ? c.dayBoundary : 'midnight',
    trueSolarTime: c ? c.trueSolarTime : true,
    historicalDst: c ? c.historicalDst : true,
    yearBoundary: 'ipchun',
    monthBoundary: 'jeolgi',
    ...(c && c.rules ? { rules: c.rules } : {}),
  };
}

function requireMe(ctx) {
  if (!ctx || !ctx.me) {
    throw new RangeError('내 사주 정보(ctx.me)가 필요해요. 먼저 생년월일을 입력해 주세요.');
  }
  return ensureOutput(ctx.me);
}

// ───────────────────────────── ① 오늘의 사주 ─────────────────────────────

const TIME_OF_DAY = Object.freeze({
  morning: '아침에는 머리가 맑을 때 급한 일 하나만 먼저 정리해 보세요.',
  afternoon: '오후에는 대화가 길어지기 쉬우니 결론을 메모로 남겨 보세요.',
  night: '밤에는 오늘 쓴 지출 중 하나만 동그라미 쳐 보세요.',
});

function menuToday(ctx) {
  const me = requireMe(ctx);
  const d = resolveDate(ctx.date);
  const dp = dayPillarOfDate(d.y, d.m, d.d);
  const myDay = { stem: me.pillars.day.stem, branch: me.pillars.day.branch };
  const tg = getTenGod(myDay.stem, dp.stem);
  const rel = relationsBetween(dp, myDay);
  const { sajuYear, month } = monthForDate(me, d);

  const relLine = relationSentence(rel, '오늘 일진이 내 일주와');
  const summary3 = [
    `오늘은 ${dp.kor}(${dp.hanja}) 일진으로 ${josaText(easyTenGod(tg), '이', '가')} 흐르는 날이에요.`,
    relLine,
    `이번 달은 ${month.monthLabel}(${month.kor})로 ${josaText(easyTenGod(month.tenGod), '이', '가')} 흐르는 달이에요.`,
  ];

  const blocks = [
    {
      type: 'text',
      title: '오늘의 일진',
      lines: [
        `${d.y}년 ${d.m}월 ${d.d}일은 ${dp.kor}(${dp.hanja}) 일진이에요.`,
        `내 일간 ${myDay.stem} 기준으로는 ${easyTenGod(tg)}(${tg})에 해당해요.`,
      ],
    },
    {
      type: 'list',
      title: '오늘의 키워드 3',
      items: [
        { label: '일진', text: `${dp.kor}(${dp.hanja})` },
        { label: '기운', text: `${easyTenGod(tg)} (${tg})` },
        { label: '절기월', text: `${month.monthLabel} · ${easyTenGod(month.tenGod)}` },
      ],
    },
    {
      type: 'timeline',
      title: '시간대 리듬',
      items: [
        { label: '아침', text: TIME_OF_DAY.morning },
        { label: '오후', text: TIME_OF_DAY.afternoon },
        { label: '밤', text: TIME_OF_DAY.night },
      ],
    },
  ];

  return {
    menu: 'today',
    summary3,
    blocks,
    next: { menu: 'chart', label: '내 사주 자세히 보기' },
    badges: [...conventionBadges(me), `오늘 일진 ${dp.kor}`, `기준일 ${d.str}`],
    disclaimers: [...DISCLAIMERS],
    meta: {
      engine: ENGINE,
      extraTables: EXTRA_TABLES,
      schemaVersion: MENU_RESULT_SCHEMA_VERSION,
      engineSchema: SCHEMA_VERSION,
      convention: baseConvention(me),
      date: d.str,
      sajuYear,
      computedAt: nowKstIso(),
    },
  };
}

// ───────────────────────────── ② 내 사주(만세력) ─────────────────────────────

function pillarBlockItems(me) {
  const order = ['hour', 'day', 'month', 'year']; // 표시 순서: 시 · 일 · 월 · 년
  const items = [];
  for (const key of order) {
    const p = me.pillars[key];
    if (!p) continue;
    items.push({
      position: key,
      label: POSITION_LABEL[key],
      stem: p.stem,
      branch: p.branch,
      hanja: p.hanja,
      kor: p.kor,
      tenGodStem: p.tenGodStem,
      tenGodBranch: p.tenGodBranch,
      element: p.element,
      yinYang: p.yinYang,
      twelveStage: p.twelveStage,
      hiddenStems: p.hiddenStems,
    });
  }
  return items;
}

function sinsalNames(sinsal) {
  return sinsal.map((s) => s.prefix);
}

function menuChart(ctx) {
  const me = requireMe(ctx);
  const e = me.pillars;
  const dm = e.day;
  const { domLine, lackLine } = elementTone(me.elements);
  const sinsal = getChartSinsal(me.pillars);
  const voidTxt = me.voidBranches.join('·');

  const summaryParts = [];
  const summary3 = [
    `일간은 ${dm.stem}(${dm.hanja.slice(0, 1)})이며 오행은 ${copula(dm.element.stem)}. 원국의 중심을 잡아요.`,
    `${domLine} ${lackLine}`,
    sinsal.length
      ? `공망은 ${josaText(voidTxt, '이며', '며')}, 대표 신살로는 ${josaText(sinsalNames(sinsal).join('·'), '이', '가')} 보여요.`
      : `공망은 ${josaText(voidTxt, '이며', '며')}, 대표 신살 8종 중 뚜렷이 보이는 자리는 없어요.`,
  ];
  // summary3는 정확히 3줄 — 각 줄이 80자 이하인지 아래 lint에서 확인한다
  void summaryParts;

  const blocks = [
    {
      type: 'pillars',
      title: '내 여덟 글자',
      items: pillarBlockItems(me),
      note: e.hour ? null : '태어난 시각을 몰라 시주는 비워 두었어요. 여섯 글자로 계산했어요.',
    },
    {
      type: 'bars',
      title: '오행 균형',
      total: me.elements.total,
      items: ELEMENTS.map((el) => ({
        key: ELEMENT_KEY[el],
        label: el,
        hanja: ELEMENT_INFO[el].hanja,
        count: me.elements[ELEMENT_KEY[el]],
        ratio: me.elements.ratio[ELEMENT_KEY[el]],
      })),
    },
    {
      type: 'text',
      title: '오행 읽기',
      lines: [domLine, lackLine, `전체 ${me.elements.total}글자를 세면 ${copula(elementsLine(me.elements))}.`],
    },
    {
      type: 'text',
      title: '일간과 공망',
      lines: [
        `일간은 ${dm.stem}(${dm.hanja.slice(0, 1)})이며 오행은 ${copula(dm.element.stem)}.`,
        `공망은 ${josaText(voidTxt, '이라', '라')} 이 자리의 기운은 한 박자 느리게 드러나기 쉬워요.`,
      ],
    },
    {
      type: 'list',
      title: '대표 신살',
      items: sinsal.length
        ? sinsal.map((s) => ({
            label: s.prefix,
            text: `${s.name}(${s.hanja}) · ${s.where.map((k) => POSITION_LABEL[k]).join('·')} 자리 · ${s.basis} 기준`,
          }))
        : [{ label: '신살 없음', text: '대표 신살 8종 중 뚜렷이 보이는 자리는 없어요.' }],
    },
    me.luckPillars
      ? {
          type: 'text',
          title: '대운 흐름',
          lines: [
            `대운 방향은 ${me.luckPillars.direction === 'forward' ? '순행' : '역행'}이에요.`,
            `첫 대운은 ${me.luckPillars.startAgeYears}년 ${me.luckPillars.startAgeMonths}개월 뒤 ${me.luckPillars.items[0].kor}(${me.luckPillars.items[0].hanja})으로 시작해요.`,
          ],
        }
      : {
          type: 'text',
          title: '대운 흐름',
          lines: ['성별 정보를 넣으면 대운 방향과 시작 나이를 함께 계산해요.'],
        },
  ];

  return {
    menu: 'chart',
    summary3,
    blocks,
    next: { menu: 'luck', label: '대운·세운 이어 보기' },
    badges: [...conventionBadges(me), `공망 ${voidTxt}`],
    disclaimers: [...DISCLAIMERS],
    meta: {
      engine: ENGINE,
      extraTables: EXTRA_TABLES,
      schemaVersion: MENU_RESULT_SCHEMA_VERSION,
      engineSchema: SCHEMA_VERSION,
      convention: baseConvention(me),
      solarDate: me.meta.solarDate,
      lunarDate: me.meta.lunarDate,
      computedAt: nowKstIso(),
    },
  };
}

// ───────────────────────────── ③ 2027 신년운세 ─────────────────────────────

function menuNewyear(ctx) {
  const me = requireMe(ctx);
  const targetYear = Number.isInteger(ctx.year) ? ctx.year : 2027;
  const lk = luck(me, { year: targetYear, month: 1 });
  let yl = null;
  if (lk) yl = lk.years.find((y) => y.year === targetYear) || null;
  if (!yl) yl = yearLuck(me, targetYear, null);

  const ganjiYearName = `${yl.kor}(${yl.hanja})`;
  const tgEasy = easyTenGod(yl.tenGod);
  const relDay = relationsBetween(yl, { stem: me.pillars.day.stem, branch: me.pillars.day.branch });

  const monthLines = [];
  const months = monthLucks(me, targetYear, null);
  // 절기월 12개월 중 결이 또렷한 달 4개를 골라 한 줄씩
  const picked = [];
  for (const m of months) {
    if (!picked.length || (relShortLabel(m.relationToDay) && picked.length < 4)) picked.push(m);
  }
  for (const m of picked.slice(0, 4)) {
    monthLines.push(`${m.monthLabel}(${m.kor}): ${m.oneLine}`);
  }

  const summary3 = [
    `${targetYear}년은 ${ganjiYearName} 세운으로 ${josaText(tgEasy, '이', '가')} 흐르는 해예요.`,
    relationSentence(relDay, '세운이 내 일주와'),
    yl.samjae
      ? `년지 기준으로 삼재 ${yl.samjae.stage}에 해당해 준비와 정리로 채워 가면 좋아요.`
      : `${yl.yearlyGanjiNote}`,
  ];

  const blocks = [
    {
      type: 'text',
      title: `${targetYear} ${ganjiYearName} 흐름`,
      lines: [
        `${targetYear}년 세운은 ${copula(ganjiYearName)}.`,
        `내 일간 기준으로 ${tgEasy}(${yl.tenGod})이 흐르는 해예요.`,
        `십이운성으로는 ${yl.twelveStage} 자리에 해당해요.`,
      ],
    },
    {
      type: 'list',
      title: '올해의 결',
      items: [
        { label: '일주와의 관계', text: relDay.length ? relDay.join(', ') : '특별한 합충이 없어 담백한 해예요.' },
        { label: '대운과의 관계', text: yl.relationToDaYun.length ? yl.relationToDaYun.join(', ') : '대운과의 두드러진 합충은 없어요.' },
        { label: '입춘 안내', text: yl.yearlyGanjiNote },
        ...(yl.samjae
          ? [{ label: `삼재 ${yl.samjae.stage}`, text: `삼재는 ${josaText(yl.samjae.hint || SINSAL_8.find((s) => s.id === 'samjae').hint, '이라는', '라는')} 뜻으로, 새 계획을 다지는 데 쓰면 좋아요.` }]
          : []),
      ],
    },
    {
      type: 'list',
      title: '눈에 띄는 달 4',
      items: picked.slice(0, 4).map((m) => ({
        label: `${m.monthLabel}(${m.kor})`,
        text: `${m.startDate} ~ ${m.endDate} · ${m.oneLine}`,
      })),
    },
    {
      type: 'text',
      title: '입춘 안내',
      lines: [
        yl.yearlyGanjiNote,
        '설날이 아니라 입춘을 기준으로 해의 간지가 바뀌어요.',
      ],
    },
  ];
  void monthLines;

  return {
    menu: 'newyear',
    summary3,
    blocks,
    next: { menu: 'luck', label: `${targetYear} 대운·세운 펼쳐 보기` },
    badges: [`${ganjiYearName} 신년운세`, '입춘 경계 기준', ...conventionBadges(me)],
    disclaimers: [...DISCLAIMERS],
    meta: {
      engine: ENGINE,
      extraTables: EXTRA_TABLES,
      schemaVersion: MENU_RESULT_SCHEMA_VERSION,
      engineSchema: SCHEMA_VERSION,
      convention: baseConvention(me),
      targetYear,
      computedAt: nowKstIso(),
    },
  };
}

// ───────────────────────────── ④ 토정비결 (뼈대) ─────────────────────────────

function menuTojeong(ctx) {
  const me = requireMe(ctx);
  const targetYear = Number.isInteger(ctx.year) ? ctx.year : 2027;
  return {
    menu: 'tojeong',
    summary3: [
      '토정비결은 괘 표를 붙이는 다음 단계에서 완성돼요.',
      `${targetYear} 신년운세에서 세운 흐름을 먼저 볼 수 있어요.`,
      '바뀌는 대로 이 자리에서 바로 열려요.',
    ],
    blocks: [
      {
        type: 'text',
        title: '토정비결',
        lines: [
          '토정비결은 태어난 해와 달로 괘를 골라 한 해를 소개하는 전통 놀이예요.',
          '괘 표와 열두 달 풀이 문장은 다음 업데이트에서 이 자리에 채워요.',
        ],
      },
      {
        type: 'list',
        title: '준비 중인 자리',
        items: [
          { label: '괘 계산', text: '출생 연도와 월로 괘를 고르는 표를 준비하고 있어요.' },
          { label: '한 해 풀이', text: '괘별 열두 달 이야기를 해요체로 다듬고 있어요.' },
          { label: '한 줄 요약', text: '신년운세 세운 결과와 나란히 보여 드릴 거예요.' },
        ],
      },
      {
        type: 'text',
        title: '지금 볼 수 있는 것',
        lines: ['세운 계산은 2027 신년운세에서 먼저 만날 수 있어요.'],
      },
    ],
    next: { menu: 'newyear', label: '2027 신년운세 먼저 보기' },
    badges: ['뼈대(폼·자리·한 줄 요약)', '괘 표는 후속 업데이트', ...conventionBadges(me)],
    disclaimers: [...DISCLAIMERS],
    meta: {
      engine: ENGINE,
      extraTables: EXTRA_TABLES,
      schemaVersion: MENU_RESULT_SCHEMA_VERSION,
      engineSchema: SCHEMA_VERSION,
      convention: baseConvention(me),
      skeleton: true,
      computedAt: nowKstIso(),
    },
  };
}

// ───────────────────────────── ⑤ 궁합 ─────────────────────────────

const MODE_LABEL = Object.freeze({
  romance: '연인·배우자 궁합',
  friend: '친구 궁합',
  work: '일·동료 궁합',
});

function menuCompat(ctx) {
  const me = requireMe(ctx);
  if (!ctx.other) {
    throw new RangeError('궁합을 보려면 상대의 출생 정보(ctx.other)가 필요해요.');
  }
  const mode = ctx.mode ?? 'romance';
  if (!COMPAT_MODES.includes(mode)) {
    throw new RangeError("궁합 모드(mode)는 'romance', 'friend', 'work' 중 하나여야 해요.");
  }
  const other = ensureOutput(ctx.other);
  const c = compat(me, other, mode);
  const sorted = [...c.axes].sort((x, y) => y.score - x.score);
  const best = sorted[0];
  const worst = sorted[sorted.length - 1];

  const summary3 = [
    `두 명식의 궁합 흐름은 ${c.total}점이에요. 가장 잘 맞는 축은 ${best.label} ${best.score}점이에요.`,
    `${josaText(worst.label, '은', '는')} ${worst.score}점으로 ${worst.score >= 70 ? '무난한 편이에요' : '서로 맞춰 갈 여지가 있어요'}.`,
    c.advice,
  ];

  const blocks = [
    {
      type: 'bars',
      title: '다섯 축 점수',
      total: c.total,
      items: c.axes.map((ax) => ({
        key: ax.axis,
        label: ax.label,
        score: ax.score,
        weight: ax.weight,
      })),
    },
    {
      type: 'text',
      title: '궁합 요약',
      lines: c.summary.split(/(?<=\.)\s+/).filter(Boolean),
    },
    {
      type: 'list',
      title: '축별 근거',
      items: c.axes.map((ax) => ({
        label: `${ax.label} ${ax.score}점`,
        text: ax.reason,
      })),
    },
    {
      type: 'text',
      title: '작은 제안',
      lines: [c.advice],
    },
  ];

  return {
    menu: 'compat',
    summary3,
    blocks,
    next: { menu: 'luck', label: '두 사람의 대운·세운 보기' },
    badges: ['궁합 5축', MODE_LABEL[mode], '상대 정보는 저장하지 않아요', ...conventionBadges(me)],
    disclaimers: [...DISCLAIMERS],
    meta: {
      engine: ENGINE,
      extraTables: EXTRA_TABLES,
      schemaVersion: MENU_RESULT_SCHEMA_VERSION,
      engineSchema: SCHEMA_VERSION,
      convention: { ...baseConvention(me), ...c.convention },
      mode,
      computedAt: nowKstIso(),
    },
  };
}

/** '과/와', '은/는' 조사 — menus 내 문구용 간단 버전 */
function hasBatchim(word) {
  const ch = String(word).trim().slice(-1);
  if (/[0-9]/.test(ch)) return '013678'.indexOf(ch) >= 0;   /* 12-31 님 "조사만 고쳐": 숫자는 읽는 소리로 */
  const code = ch.charCodeAt(0);
  if (code < 0xac00 || code > 0xd7a3) return false;
  return (code - 0xac00) % 28 !== 0;
}
function josaText(word, withB, withoutB) {
  return `${word}${hasBatchim(word) ? withB : withoutB}`;
}

// ───────────────────────────── ⑥ 대운·세운 (+월운 12개월) ─────────────────────────────

function weekBlock(week) {
  return {
    type: 'text',
    title: '주간 한 줄',
    lines: [week.oneLine, week.note],
  };
}

function menuLuck(ctx) {
  const me = requireMe(ctx);
  const d = resolveDate(ctx.date);
  const baseYear = Number.isInteger(ctx.year) ? ctx.year : d.y;
  const baseMonth = Number.isInteger(ctx.month) ? ctx.month : d.m;
  const lk = luck(me, { year: baseYear, month: baseMonth });

  if (!lk) {
    // 성별이 없으면 대운만 비우고 세운·월운은 그대로 보여 준다
    const years = [];
    for (let y = baseYear - 5; y <= baseYear + 5; y++) years.push(yearLuck(me, y, null));
    const months = monthLucks(me, baseYear, null);
    const week = weekOneLine(me, d.str);
    const thisYear = years.find((y) => y.year === baseYear);
    const curMonth = months.find((m) => m.month === week.month) || months[0];
    return {
      menu: 'luck',
      summary3: [
        '성별 정보가 없어 대운은 아직 비워 두었어요.',
        `${baseYear}년 세운은 ${thisYear.kor}(${thisYear.hanja}) ${easyTenGod(thisYear.tenGod)} 흐름이에요.`,
        `이번 달은 ${curMonth.monthLabel}(${curMonth.kor}) ${easyTenGod(curMonth.tenGod)} 흐름이에요.`,
      ],
      blocks: [
        {
          type: 'text',
          title: '대운 안내',
          lines: ['성별 정보를 넣으면 대운 방향과 시작 나이를 함께 계산해요.'],
        },
        {
          type: 'timeline',
          title: '세운 11년',
          items: years.map((y) => ({
            label: `${y.year}`,
            text: `${y.kor}(${y.hanja}) · ${easyTenGod(y.tenGod)}`,
            note: relationSentence(y.relationToDay, '일주와'),
            highlight: y.year === baseYear,
          })),
        },
        {
          type: 'timeline',
          title: '월운 12개월',
          items: months.map((m) => ({
            label: m.monthLabel,
            text: `${m.kor}(${m.hanja}) · ${easyTenGod(m.tenGod)}`,
            note: m.oneLine,
            sub: `${m.startDate.slice(5)} ~ ${m.endDate.slice(5)}`,
          })),
        },
        weekBlock(week),
      ],
      next: { menu: 'today', label: '오늘의 사주 보러 가기' },
      badges: ['세운 ±5년', '월운 12개월', '주간은 전통 사주 단위가 아니에요', '대운은 성별 정보 필요', ...conventionBadges(me)],
      disclaimers: [...DISCLAIMERS],
      meta: {
        engine: ENGINE,
        extraTables: EXTRA_TABLES,
        schemaVersion: MENU_RESULT_SCHEMA_VERSION,
        engineSchema: SCHEMA_VERSION,
        convention: baseConvention(me),
        baseYear,
        baseMonth,
        computedAt: nowKstIso(),
      },
    };
  }

  const cur = lk.pillars.find((p) => p.index === lk.currentDaYunIndex) || lk.pillars[0];
  const thisYear = lk.years.find((y) => y.year === lk.baseYear);
  const curMonth = lk.months.find((m) => m.month === lk.week.month) || lk.months[0];
  const dirKor = lk.direction === 'forward' ? '순행' : '역행';

  const summary3 = [
    `대운은 ${dirKor}으로 흐르고, 첫 대운은 ${lk.startAgeYears}년 ${lk.startAgeMonths}개월 뒤 ${lk.startDate}에 시작해요.`,
    `지금은 ${cur.kor}(${cur.hanja}) 대운으로 ${josaText(easyTenGod(cur.tenGod), '이', '가')} 흐르는 구간이고, ${thisYear.year}년 세운은 ${thisYear.kor} ${copula(easyTenGod(thisYear.tenGod))}.`,
    `이번 달은 ${curMonth.monthLabel}(${curMonth.kor})로 ${josaText(easyTenGod(curMonth.tenGod), '이', '가')} 흐르는 달이에요.`,
  ];

  const blocks = [
    {
      type: 'text',
      title: '대운 안내',
      lines: [
        `대운 방향은 ${dirKor}이에요. (${lk.directionBasis})`,
        `첫 대운은 ${lk.startAgeYears}년 ${lk.startAgeMonths}개월 ${lk.startAgeDays}일 뒤인 ${lk.startDate}에 시작해요.`,
        `지금은 ${cur.index}번째 대운 ${cur.kor}(${cur.hanja}) ${easyTenGod(cur.tenGod)} 구간이에요.`,
      ],
    },
    {
      type: 'timeline',
      title: '대운 8기둥',
      items: lk.pillars.map((p) => ({
        label: `${p.startAge}세`,
        text: `${p.kor}(${p.hanja}) · ${easyTenGod(p.tenGod)}`,
        sub: `${p.startDate} ~ ${p.endDate}`,
        note: p.relationToDay.length ? p.relationToDay.join(', ') : null,
        highlight: p.index === lk.currentDaYunIndex,
      })),
    },
    {
      type: 'timeline',
      title: '세운 11년',
      items: lk.years.map((y) => ({
        label: `${y.year}`,
        text: `${y.kor}(${y.hanja}) · ${easyTenGod(y.tenGod)}`,
        note: relationSentence(y.relationToDay, '일주와'),
        highlight: y.year === lk.baseYear,
      })),
    },
    {
      type: 'timeline',
      title: '월운 12개월 (절기월)',
      items: lk.months.map((m) => ({
        label: `${m.month}월 · ${m.monthLabel}`,
        text: `${m.kor}(${m.hanja}) · ${easyTenGod(m.tenGod)}`,
        sub: `${m.startDate.slice(5)} ~ ${m.endDate.slice(5)}`,
        note: m.oneLine,
      })),
    },
    weekBlock(lk.week),
  ];

  return {
    menu: 'luck',
    summary3,
    blocks,
    next: { menu: 'today', label: '오늘의 사주 보러 가기' },
    badges: ['대운 8기둥', '세운 ±5년', '월운 12개월', '주간은 전통 사주 단위가 아니에요', ...conventionBadges(me)],
    disclaimers: [...DISCLAIMERS],
    meta: {
      engine: ENGINE,
      extraTables: EXTRA_TABLES,
      schemaVersion: MENU_RESULT_SCHEMA_VERSION,
      engineSchema: SCHEMA_VERSION,
      convention: baseConvention(me),
      baseYear: lk.baseYear,
      baseMonth: lk.baseMonth,
      computedAt: nowKstIso(),
    },
  };
}

// ───────────────────────────── ⑦ 살풀이 (뼈대: 세운+신살) ─────────────────────────────

function menuSalpuri(ctx) {
  const me = requireMe(ctx);
  const d = resolveDate(ctx.date);
  const year = Number.isInteger(ctx.year) ? ctx.year : d.y;
  const sinsal = getChartSinsal(me.pillars);
  const yl = yearLuck(me, year, null);
  const names = sinsal.length ? sinsal.map((s) => s.prefix) : [];

  const summary3 = [
    names.length
      ? `원국에 보이는 대표 신살은 ${copula(names.join('·'))}.`
      : '원국에는 대표 신살 8종 가운데 뚜렷이 보이는 것이 없어요.',
    yl.samjae
      ? `${year}년 세운 기준으로 삼재 ${yl.samjae.stage}에 해당해요.`
      : `${year}년 세운은 삼재에 해당하는 해가 아니에요.`,
    '살풀이 본 풀이는 다음 업데이트에서 이 자리에서 열려요.',
  ];

  const blocks = [
    {
      type: 'list',
      title: '원국의 대표 신살',
      items: sinsal.length
        ? sinsal.map((s) => {
            const meta = SINSAL_8.find((x) => x.id === s.id);
            return {
              label: s.prefix,
              text: `${s.name}(${s.hanja}) · ${s.where.map((k) => POSITION_LABEL[k]).join('·')} 자리 · ${meta ? meta.hint : s.basis}`,
            };
          })
        : [{ label: '신살 없음', text: '대표 신살 8종 중 뚜렷이 보이는 자리는 없어요.' }],
    },
    {
      type: 'text',
      title: `${year}년 세운의 결`,
      lines: [
        `${year}년 세운은 ${yl.kor}(${yl.hanja})${hasBatchim(yl.kor) ? '이며' : '며'} ${josaText(easyTenGod(yl.tenGod), '이', '가')} 흐르는 해예요.`,
        yl.samjae
          ? `삼재 ${josaText(yl.samjae.stage, '은', '는')} ${josaText(SINSAL_8.find((s) => s.id === 'samjae').hint, '이라는', '라는')} 뜻으로 풀어요.`
          : '세운에서 삼재에 해당하는 해는 아니에요.',
      ],
    },
    {
      type: 'text',
      title: '살풀이 본 풀이 준비 중',
      lines: [
        '신살을 풀어 주는 본 문장은 다음 업데이트에서 채워요.',
        '지금은 원국과 세운에 보이는 대표 신살만 담백하게 정리해 두었어요.',
      ],
    },
  ];

  return {
    menu: 'salpuri',
    summary3,
    blocks,
    next: { menu: 'luck', label: '세운 흐름 이어 보기' },
    badges: ['뼈대(세운+신살 요약)', '단정 대신 결로 안내', ...conventionBadges(me)],
    disclaimers: [...DISCLAIMERS],
    meta: {
      engine: ENGINE,
      extraTables: EXTRA_TABLES,
      schemaVersion: MENU_RESULT_SCHEMA_VERSION,
      engineSchema: SCHEMA_VERSION,
      convention: baseConvention(me),
      skeleton: true,
      year,
      computedAt: nowKstIso(),
    },
  };
}

// ───────────────────────────── ⑧ 이사·개업 택일 (뼈대: 후보 3) ─────────────────────────────

function nextDays(d, n) {
  const base = new Date(Date.UTC(d.y, d.m - 1, d.d));
  const out = [];
  for (let i = 1; i <= n; i++) {
    const t = new Date(base.getTime() + i * 86400000);
    out.push({
      y: t.getUTCFullYear(),
      m: t.getUTCMonth() + 1,
      d: t.getUTCDate(),
      str: formatYmd(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate()),
    });
  }
  return out;
}

function menuTaegil(ctx) {
  const me = requireMe(ctx);
  const d = resolveDate(ctx.date);
  const myDay = { stem: me.pillars.day.stem, branch: me.pillars.day.branch };
  const myYear = { stem: me.pillars.year.stem, branch: me.pillars.year.branch };
  const dayStem = me.pillars.day.stem;

  const scored = nextDays(d, 21).map((day) => {
    const dp = dayPillarOfDate(day.y, day.m, day.d);
    const relDay = relationsBetween(dp, myDay);
    const relYear = relationsBetween(dp, myYear);
    const joined = [...relDay, ...relYear].join(' ');
    let score = 0;
    const reasons = [];
    if (joined.includes('지지육합') || joined.includes('천간합')) { score += 30; reasons.push('일주와 합'); }
    if (joined.includes('반합') || joined.includes('가합')) { score += 20; reasons.push('일주와 삼합의 결'); }
    if (joined.includes('지지충')) { score -= 40; reasons.push('일주·년주와 충'); }
    if (joined.includes('지지형')) { score -= 20; reasons.push('형'); }
    if (joined.includes('지지파')) { score -= 15; reasons.push('파'); }
    if (joined.includes('지지해')) { score -= 10; reasons.push('해'); }
    // 천을귀인 지지가 오는 날이면 가점
    if (['축', '미', '자', '신', '해', '유', '인', '오', '묘', '사'].includes(dp.branch) && getTenGod(dayStem, dp.stem)) {
      const cheon = { 갑: ['축', '미'], 을: ['자', '신'], 병: ['해', '유'], 정: ['해', '유'], 무: ['축', '미'], 기: ['자', '신'], 경: ['축', '미'], 신: ['인', '오'], 임: ['묘', '사'], 계: ['묘', '사'] }[dayStem] || [];
      if (cheon.includes(dp.branch)) { score += 25; reasons.push('일간 기준 천을귀인 자리'); }
    }
    return { ...day, dp, score, reasons };
  });

  let candidates = scored.filter((x) => x.score > 0).sort((a, b) => b.score - a.score || (a.str < b.str ? -1 : 1)).slice(0, 3);
  if (candidates.length < 3) {
    const rest = scored.filter((x) => !candidates.includes(x) && x.score >= -20).slice(0, 3 - candidates.length);
    candidates = candidates.concat(rest);
  }
  candidates.sort((a, b) => (a.str < b.str ? -1 : 1));

  const first = candidates[0];
  const summary3 = [
    '앞으로 3주 안에서 일지와 결이 좋은 날을 세 곳 골라 보았어요.',
    `가장 먼저 맞는 날은 ${first.str} ${first.dp.kor}일이에요.`,
    '참고용 후보이니 계약 일정과 함께 확인해 주세요.',
  ];

  const blocks = [
    {
      type: 'list',
      title: '이사·개업 후보일 3곳',
      items: candidates.map((c) => ({
        label: `${c.str} (${c.dp.kor}일)`,
        text: c.reasons.length ? `${c.reasons.join(' · ')} 결이 좋은 날이에요.` : '무난하게 쓸 수 있는 날이에요.',
      })),
    },
    {
      type: 'text',
      title: '뼈대 안내',
      lines: [
        '택일 본 풀이와 길한 시간대 안내는 다음 업데이트에서 채워요.',
        '계약 일정과 현장 사정을 함께 확인한 뒤 정해 주세요.',
      ],
    },
  ];

  return {
    menu: 'taegil',
    summary3,
    blocks,
    next: { menu: 'luck', label: '이달의 월운 보기' },
    badges: ['뼈대: 날짜 후보 3', '참고용 후보', ...conventionBadges(me)],
    disclaimers: [...DISCLAIMERS],
    meta: {
      engine: ENGINE,
      extraTables: EXTRA_TABLES,
      schemaVersion: MENU_RESULT_SCHEMA_VERSION,
      engineSchema: SCHEMA_VERSION,
      convention: baseConvention(me),
      skeleton: true,
      fromDate: d.str,
      computedAt: nowKstIso(),
    },
  };
}

// ───────────────────────────── ⑨ 행운의 번호 ─────────────────────────────

function fnv1a(str) {
  let h = 2166136261 >>> 0;
  for (const ch of str) {
    h ^= ch.codePointAt(0);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

function xorshift(seed) {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13; s >>>= 0;
    s ^= s >>> 17;
    s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
}

function pickUnique(rand, count, max, exclude = []) {
  const out = [];
  let guard = 0;
  while (out.length < count && guard < 1000) {
    guard += 1;
    const n = 1 + Math.floor(rand() * max);
    if (!out.includes(n) && !exclude.includes(n)) out.push(n);
  }
  return out;
}

/** 생년월일 기반 고정 행운 번호 (같은 명식 → 항상 같은 번호) */
export function luckyNumbers(me) {
  const input = me.meta.input;
  const timePart = input.timeUnknown ? 'unknown' : `${input.hour}:${input.minute}`;
  const seedStr = `${me.meta.solarDate}|${me.pillars.day.kor}|${timePart}`;
  const rand = xorshift(fnv1a(seedStr));
  const main = pickUnique(rand, 6, 45).sort((a, b) => a - b);
  const bonus = pickUnique(rand, 1, 45, main)[0];
  const digits = pickUnique(rand, 3, 9).sort((a, b) => a - b);
  return { seed: seedStr, main, bonus, digits };
}

function menuLuckyNumber(ctx) {
  const me = requireMe(ctx);
  const n = luckyNumbers(me);
  const summary3 = [
    '생년월일과 일주를 씨앗으로 삼아 번호 6개를 골랐어요.',
    `기본 번호는 ${josaText(n.main.join(', '), '이고', '고')} 보너스는 ${copula(n.bonus)}.`,
    '같은 생년월일이면 언제 다시 봐도 같은 번호가 나와요.',
  ];

  const blocks = [
    {
      type: 'list',
      title: '행운의 번호',
      items: [
        { label: '기본 6개', text: n.main.join(', ') },
        { label: '보너스', text: String(n.bonus) },
        { label: '행운의 한 자리', text: n.digits.join(', ') },
      ],
    },
    {
      type: 'text',
      title: '번호가 나온 이유',
      lines: [
        `생년월일 ${josaText(me.meta.solarDate, '과', '와')} 일주 ${josaText(me.pillars.day.kor, '을', '를')} 씨앗으로 삼았어요.`,
        '번호는 재미로 보는 참고이며 어떤 결과도 약속하지 않아요.',
      ],
    },
  ];

  return {
    menu: 'luckyNumber',
    summary3,
    blocks,
    next: { menu: 'today', label: '오늘의 사주 보기' },
    badges: ['생년월일 기반 고정 번호', '재미·참고용', ...conventionBadges(me)],
    disclaimers: [...DISCLAIMERS],
    meta: {
      engine: ENGINE,
      extraTables: EXTRA_TABLES,
      schemaVersion: MENU_RESULT_SCHEMA_VERSION,
      engineSchema: SCHEMA_VERSION,
      convention: baseConvention(me),
      numbers: n,
      computedAt: nowKstIso(),
    },
  };
}

// ───────────────────────────── ⑩ 직업·취업운 (뼈대: 십신) ─────────────────────────────

const TEN_GOD_GROUP = Object.freeze({
  비견: '비겁', 겁재: '비겁', 식신: '식상', 상관: '식상', 편재: '재성', 정재: '재성',
  편관: '관성', 정관: '관성', 편인: '인성', 정인: '인성',
});
const GROUP_ORDER = Object.freeze(['비겁', '식상', '재성', '관성', '인성']);
const GROUP_HINT = Object.freeze({
  비겁: '스스로 판단하고 밀고 나가는 일에서 힘이 나요.',
  식상: '만들고 표현하고 알리는 일에서 재능이 드러나요.',
  재성: '관리하고 거래하며 성과를 모으는 일이 잘 맞아요.',
  관성: '기준과 책임이 분명한 자리에서 실력이 드러나요.',
  인성: '배우고 정리하고 가르치는 일에서 결이 깊어져요.',
});

/** 원국에 드러난 십신(천간·지지 본기) 묶음별 개수 */
export function tenGodGroups(me) {
  const counts = { 비겁: 0, 식상: 0, 재성: 0, 관성: 0, 인성: 0 };
  for (const key of ['year', 'month', 'day', 'hour']) {
    const p = me.pillars[key];
    if (!p) continue;
    if (p.tenGodStem && p.tenGodStem !== '일간') counts[TEN_GOD_GROUP[p.tenGodStem]] += 1;
    if (p.tenGodBranch && TEN_GOD_GROUP[p.tenGodBranch]) counts[TEN_GOD_GROUP[p.tenGodBranch]] += 1;
  }
  return counts;
}

function menuCareer(ctx) {
  const me = requireMe(ctx);
  const counts = tenGodGroups(me);
  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  const max = Math.max(...Object.values(counts));
  const topGroups = GROUP_ORDER.filter((g) => counts[g] === max);
  const top = topGroups[0];
  const hint = GROUP_HINT[top];

  const summary3 = [
    `원국 십신은 ${topGroups.join('·')} 쪽이 ${max}개로 가장 많아요.`,
    hint,
    '직업·취업운 본 풀이는 다음 업데이트에서 열려요.',
  ];

  const blocks = [
    {
      type: 'bars',
      title: '십신 배열',
      total,
      items: GROUP_ORDER.map((g) => ({
        key: g,
        label: g,
        count: counts[g],
        ratio: total ? Math.round((counts[g] / total) * 1000) / 10 : 0,
      })),
    },
    {
      type: 'text',
      title: '직업·취업운 한 줄 요약',
      lines: [
        `가장 많은 십신 묶음은 ${topGroups.join('·')}이고, ${titleCountText(counts, topGroups)}로 세었어요.`,
        hint,
      ],
    },
    {
      type: 'text',
      title: '준비 중',
      lines: [
        '직업·취업운 본 풀이는 다음 업데이트에서 채워요.',
        '지금은 십신 배열과 한 줄 요약만 먼저 보여 드려요.',
      ],
    },
  ];

  return {
    menu: 'career',
    summary3,
    blocks,
    next: { menu: 'luck', label: '대운·세운 함께 보기' },
    badges: ['뼈대(십신 요약)', '본 풀이는 후속 업데이트', ...conventionBadges(me)],
    disclaimers: [...DISCLAIMERS],
    meta: {
      engine: ENGINE,
      extraTables: EXTRA_TABLES,
      schemaVersion: MENU_RESULT_SCHEMA_VERSION,
      engineSchema: SCHEMA_VERSION,
      convention: baseConvention(me),
      skeleton: true,
      tenGodGroups: counts,
      computedAt: nowKstIso(),
    },
  };
}

function titleCountText(counts, groups) {
  const picked = groups.filter((g) => counts[g] > 0).map((g) => `${g} ${counts[g]}개`);
  return picked.length ? picked.join(', ') : '고르게';
}

// ───────────────────────────── ⑪ 관상 (뼈대: 5문답) ─────────────────────────────

export const FACE_QUESTIONS = Object.freeze([
  '이마가 넓고 반듯한 편인가요?',
  '눈빛이 또렷하고 시선이 곧은 편인가요?',
  '코끝이 둥글고 콧날이 반듯한 편인가요?',
  '입술이 도톰하고 입꼬리가 올라가 있나요?',
  '턱선이 둥글고 귀가 잘 보이는 편인가요?',
]);

function menuFace(ctx) {
  const me = requireMe(ctx);
  return {
    menu: 'face',
    summary3: [
      '관상은 다섯 문답으로 얼굴의 결을 살펴보는 메뉴예요.',
      '지금은 질문 다섯 개만 먼저 준비해 두었어요.',
      '답을 모은 풀이는 다음 업데이트에서 이 자리에서 열려요.',
    ],
    blocks: [
      {
        type: 'list',
        title: '관상 5문답',
        items: FACE_QUESTIONS.map((q, i) => ({ label: `문답 ${i + 1}`, text: q })),
      },
      {
        type: 'text',
        title: '안내',
        lines: [
          '관상 풀이는 다섯 문답의 답을 모아 다음 업데이트에서 열려요.',
          '얼굴 사진이나 답변은 이 브라우저 밖으로 보내지 않아요.',
        ],
      },
    ],
    next: { menu: 'compat', label: '궁합 이어 보기' },
    badges: ['뼈대: 5문답', '사진·답변은 저장하지 않아요', ...conventionBadges(me)],
    disclaimers: [...DISCLAIMERS],
    meta: {
      engine: ENGINE,
      extraTables: EXTRA_TABLES,
      schemaVersion: MENU_RESULT_SCHEMA_VERSION,
      engineSchema: SCHEMA_VERSION,
      convention: baseConvention(me),
      skeleton: true,
      questions: [...FACE_QUESTIONS],
      computedAt: nowKstIso(),
    },
  };
}

// ───────────────────────────── ⑫ 내 사주 기록 (localStorage) ─────────────────────────────

function resolveStorage(storage) {
  const s = storage ?? (typeof globalThis !== 'undefined' ? globalThis.localStorage : undefined);
  if (!s || typeof s.getItem !== 'function' || typeof s.setItem !== 'function') return null;
  return s;
}

function readRecords(storage) {
  const s = resolveStorage(storage);
  if (!s) return [];
  try {
    const raw = s.getItem(RECORDS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((r) => r && typeof r === 'object' && r.id && r.input) : [];
  } catch {
    return [];
  }
}

function writeRecords(records, storage) {
  const s = resolveStorage(storage);
  if (!s) return false;
  try {
    s.setItem(RECORDS_KEY, JSON.stringify(records.slice(0, MAX_RECORDS)));
    return true;
  } catch {
    return false;
  }
}

function recordId(input) {
  return `saju-${fnv1a(JSON.stringify(input)).toString(36)}`;
}

/**
 * 본인 명식을 localStorage에 저장한다. 궁합 상대 정보는 받지 않는다(프라이버시).
 * @param {object} input SajuInput (또는 SajuOutput이면 meta.input 사용)
 * @param {{storage?:object, note?:string}} [opts]
 * @returns {object|null} 저장된 기록
 */
export function saveRecord(input, opts = {}) {
  let norm = input;
  if (input && input.pillars && input.meta && input.meta.input) norm = input.meta.input;
  const out = compute(norm);
  const id = recordId(out.meta.input);
  const record = {
    id,
    label: `${out.meta.solarDate} · ${['year', 'month', 'day', 'hour'].map((k) => out.pillars[k]?.kor).filter(Boolean).join(' ')}`,
    solarDate: out.meta.solarDate,
    lunarDate: out.meta.lunarDate,
    dayPillar: out.pillars.day.kor,
    dayStem: out.pillars.day.stem,
    dayElement: out.pillars.day.element.stem,
    summary: elementsLine(out.elements),
    note: typeof opts.note === 'string' ? opts.note.slice(0, 40) : '',
    createdAt: nowKstIso(),
    input: out.meta.input,
  };
  const s = resolveStorage(opts.storage);
  if (!s) return record; // 저장소가 없으면 저장하지 않고 기록만 돌려준다
  const records = readRecords(s).filter((r) => r.id !== id);
  records.unshift(record);
  writeRecords(records, s);
  return record;
}

/** 저장된 기록 목록 (최신순) */
export function listRecords(opts = {}) {
  return readRecords(opts.storage);
}

/** 저장된 기록의 입력값을 다시 꺼낸다 — compute()에 그대로 넣어 재열기 */
export function reopenRecord(id, opts = {}) {
  const rec = readRecords(opts.storage).find((r) => r.id === id);
  return rec ? rec.input : null;
}

/** 저장된 기록 삭제 */
export function removeRecord(id, opts = {}) {
  const s = resolveStorage(opts.storage);
  if (!s) return false;
  const records = readRecords(s);
  const next = records.filter((r) => r.id !== id);
  if (next.length === records.length) return false;
  return writeRecords(next, s);
}

function menuArchive(ctx) {
  const store = resolveStorage(ctx.storage);
  if (ctx.save === true && ctx.me) {
    const me = ensureOutput(ctx.me);
    saveRecord(me.meta.input, { storage: store, note: ctx.note });
  }
  const records = readRecords(store);
  const summary3 = [
    records.length ? `이 브라우저에 저장된 사주 기록은 ${records.length}개예요.` : '아직 저장된 사주 기록이 없어요.',
    '기록은 이 브라우저의 localStorage에만 남아요.',
    '궁합 상대의 출생 정보는 기록에 저장하지 않아요.',
  ];

  const blocks = [
    {
      type: 'list',
      title: '저장한 사주 기록',
      items: records.length
        ? records.map((r) => ({
            label: r.label,
            text: `일간 ${r.dayStem} · ${r.summary} · 저장 ${String(r.createdAt).slice(0, 10)}`,
            id: r.id,
          }))
        : [{ label: '기록 없음', text: '내 사주 메뉴에서 명식을 계산하면 이 자리에 저장할 수 있어요.' }],
    },
    {
      type: 'text',
      title: '안내',
      lines: [
        '기록은 이 브라우저의 localStorage에만 저장돼요.',
        '궁합 상대의 정보는 저장하지 않아요.',
      ],
    },
  ];

  return {
    menu: 'archive',
    summary3,
    blocks,
    next: { menu: 'chart', label: '저장한 명식 다시 보기' },
    badges: ['localStorage 저장', '서버 전송 0건'],
    disclaimers: [...DISCLAIMERS],
    meta: {
      engine: ENGINE,
      extraTables: EXTRA_TABLES,
      schemaVersion: MENU_RESULT_SCHEMA_VERSION,
      engineSchema: SCHEMA_VERSION,
      convention: { dayBoundary: 'midnight', trueSolarTime: true, historicalDst: true, yearBoundary: 'ipchun', monthBoundary: 'jeolgi' },
      recordCount: records.length,
      storageAvailable: Boolean(store),
      computedAt: nowKstIso(),
    },
  };
}

// ───────────────────────────── menu() 어댑터 ─────────────────────────────

const ADAPTERS = Object.freeze({
  today: menuToday,
  chart: menuChart,
  newyear: menuNewyear,
  tojeong: menuTojeong,
  compat: menuCompat,
  luck: menuLuck,
  salpuri: menuSalpuri,
  taegil: menuTaegil,
  luckyNumber: menuLuckyNumber,
  career: menuCareer,
  face: menuFace,
  archive: menuArchive,
});

/**
 * 메뉴 12개 공통 어댑터.
 * @param {string} id 메뉴 id (별칭 허용)
 * @param {{me?:object, other?:object, date?:Date|string|object, mode?:string, year?:number, month?:number, storage?:object, save?:boolean, note?:string}} [ctx]
 * @returns {object} MenuResult
 */
export function menu(id, ctx = {}) {
  const canonical = resolveMenuId(id);
  if (!canonical) {
    throw new RangeError(`없는 메뉴예요: ${String(id)}. 사용할 수 있는 메뉴는 ${MENU_IDS.join(', ')}예요.`);
  }
  const adapter = ADAPTERS[canonical];
  const result = adapter(ctx || {});
  // 결과는 항상 같은 모양 — 필수 키가 빠지지 않았는지 얇게 확인
  result.menu = canonical;
  result.disclaimers = result.disclaimers && result.disclaimers.length ? result.disclaimers : [...DISCLAIMERS];
  return result;
}

// ───────────────────────────── 자동 검수(lint) ─────────────────────────────

function splitSentences(str) {
  return String(str)
    .split(/(?<=[.!?])\s+|\n+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

function looksLikeSentence(s) {
  return s.length >= 12 && /[가-힣]/.test(s) && /[.?!]$/.test(s);
}

function endsHaeyo(s) {
  const core = s.replace(/[.!?…\s]+$/g, '');
  if (!core) return true;
  // 해요체 종결: ~요 / ~죠 / ~까(요) / ~니까(요)
  return /(요|죠|까)$/.test(core);
}

function walkStrings(value, path, visit) {
  if (typeof value === 'string') {
    visit(value, path);
    return;
  }
  if (Array.isArray(value)) {
    value.forEach((v, i) => walkStrings(v, `${path}[${i}]`, visit));
    return;
  }
  if (value && typeof value === 'object') {
    for (const [k, v] of Object.entries(value)) walkStrings(v, path ? `${path}.${k}` : k, visit);
  }
}

/**
 * MenuResult의 문구 품질 검사 — 금지 표현 · 문장 길이 · 해요체.
 * @param {object} result MenuResult
 * @returns {Array<{path:string, kind:string, detail:string, text:string}>}
 */
export function lintMenuResult(result) {
  const issues = [];
  const targets = [
    ['summary3', result.summary3],
    ['blocks', result.blocks],
    ['next', result.next],
    ['badges', result.badges],
    ['disclaimers', result.disclaimers],
  ];
  for (const [path, value] of targets) {
    walkStrings(value, path, (text, p) => {
      for (const pat of FORBIDDEN_PATTERNS) {
        if (pat.test(text)) {
          issues.push({ path: p, kind: 'forbidden', detail: String(pat), text });
        }
      }
      for (const s of splitSentences(text)) {
        if (s.length > MAX_SENTENCE_LEN) {
          issues.push({ path: p, kind: 'too_long', detail: `${s.length}자`, text: s });
        }
        if (looksLikeSentence(s) && !endsHaeyo(s)) {
          issues.push({ path: p, kind: 'tone', detail: '해요체 아님', text: s });
        }
      }
    });
  }
  return issues;
}

/**
 * 임의의 해석 문구(궁합·운 등 MenuResult 밖 텍스트)에 같은 필터를 적용한다.
 * @param {string|string[]|object} value
 * @returns {Array<{path:string, kind:string, detail:string, text:string}>}
 */
export function lintText(value) {
  const issues = [];
  walkStrings(value, 'text', (text, p) => {
    for (const pat of FORBIDDEN_PATTERNS) {
      if (pat.test(text)) issues.push({ path: p, kind: 'forbidden', detail: String(pat), text });
    }
    for (const s of splitSentences(text)) {
      if (s.length > MAX_SENTENCE_LEN) issues.push({ path: p, kind: 'too_long', detail: `${s.length}자`, text: s });
      if (looksLikeSentence(s) && !endsHaeyo(s)) issues.push({ path: p, kind: 'tone', detail: '해요체 아님', text: s });
    }
  });
  return issues;
}

export default {
  menu,
  MENUS,
  MENU_IDS,
  resolveMenuId,
  DISCLAIMERS,
  FORBIDDEN_PATTERNS,
  MAX_SENTENCE_LEN,
  lintMenuResult,
  lintText,
  saveRecord,
  listRecords,
  reopenRecord,
  removeRecord,
  RECORDS_KEY,
  luckyNumbers,
  tenGodGroups,
  FACE_QUESTIONS,
};
