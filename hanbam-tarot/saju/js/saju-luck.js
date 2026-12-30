/**
 * 한밤사주 — 운(대운·세운·월운·주간 한 줄)과 궁합 5축 (saju-luck.js)
 *
 * 스펙: 2-09-luck-cycle-and-relation-schema.md (+ 0-16 월운 앞당김 결정)
 *  - luck(output, opts)     : 대운 8기둥 + 세운 ±5년(11개) + 절기월 12개월 + 주간 한 줄
 *  - compat(a, b, mode)     : 궁합 5축 점수·근거·요약·제안
 *  - yearLuck(output, year) : 세운 1개 연도
 *  - monthLucks(output, sajuYear) : 절기월 12개월
 *  - weekOneLine(output, date)    : 주간 한 줄(전통 단위 아님을 badges로 명시)
 *
 * 원칙
 *  - 계산은 모두 브라우저 안(서버 전송 0건). 상대(궁합) 정보는 어디에도 저장하지 않는다.
 *  - 해석 문구는 해요체·문장 80자 이하·금지 표현 0건(3-04 필터).
 */

import {
  getTenGod,
  getSolarTerm,
} from './vendor/manseryeok-2.0.0.esm.js';

import {
  ensureOutput,
  compute,
  ENGINE,
  EXTRA_TABLES,
  SCHEMA_VERSION,
  sajuYearOfSolarDate,
  yearGanjiOfSajuYear,
  monthGanjiOf,
  termInstantMs,
  MONTH_START_TERM,
  MONTH_KOR,
  LICHUN_INDEX,
  formatKstDate,
  formatKstDateTime,
  formatYmd,
} from './saju-engine.js';

import {
  ELEMENTS,
  ELEMENT_KEY,
  ELEMENT_INFO,
  ELEMENT_GENERATES,
  ELEMENT_CONTROLS,
  TEN_GOD_INFO,
  relationsBetween,
  twelveStageOf,
  pillarHanja,
  getSamjae,
  EXTRA_CONVENTIONS,
} from './saju-extra.js';

export const SCHEMA_LUCK = 'luck-1';
export const SCHEMA_YEAR = 'year-1';
export const SCHEMA_COMPAT = 'compat-1';

const MS_PER_DAY = 86400000;
const KST_MS = 9 * 3600 * 1000;

// ───────────────────────────── 날짜 유틸 ─────────────────────────────

/** 연·월·일 더하기 (월 말일은 해당 달 마지막 날로 보정) */
function addYmd(y, m, d, years = 0, months = 0, days = 0) {
  let ty = y + years;
  let tm = m - 1 + months;
  ty += Math.floor(tm / 12);
  tm = ((tm % 12) + 12) % 12;
  const maxDay = new Date(Date.UTC(ty, tm + 1, 0)).getUTCDate();
  const td = Math.min(d, maxDay);
  const target = new Date(Date.UTC(ty, tm, td) + days * MS_PER_DAY);
  return {
    y: target.getUTCFullYear(),
    m: target.getUTCMonth() + 1,
    d: target.getUTCDate(),
    str: formatYmd(target.getUTCFullYear(), target.getUTCMonth() + 1, target.getUTCDate()),
  };
}

function parseSolarYmd(output) {
  const [y, m, d] = output.meta.solarDate.split('-').map(Number);
  return { y, m, d };
}

/** Date/문자열/객체 → KST 기준 {y,m,d,str} */
function dateToKstYmd(date) {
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

function nowKstIso() {
  const d = new Date(Date.now() + KST_MS);
  return `${d.toISOString().slice(0, 19)}+09:00`;
}

function pillarOf(p) {
  return { stem: p.stem, branch: p.branch };
}

/** 한국어 조사 선택 — 받침 여부로 '과/와', '은/는', '이/가', '을/를'을 붙인다 */
function hasBatchim(word) {
  const ch = String(word).trim().slice(-1);
  const code = ch.charCodeAt(0);
  if (code < 0xac00 || code > 0xd7a3) return false;
  return (code - 0xac00) % 28 !== 0;
}
function josa(word, withB, withoutB) {
  return `${word}${hasBatchim(word) ? withB : withoutB}`;
}

// ───────────────────────────── 대운 ─────────────────────────────

const JEOLGI_MONTH_NOTE = '절기월(입춘~다음 입춘) 기준 12개월이에요.';

function buildDaYunPillars(output, startAgeYears, startAgeMonths, startAgeDays) {
  const lp = output.luckPillars;
  const birth = parseSolarYmd(output);
  const dayStem = output.pillars.day.stem;
  const dayPillar = pillarOf(output.pillars.day);
  const count = Math.min(8, lp.items.length); // 09: 기본 8개(약 80년)

  const starts = [];
  for (let i = 0; i < count; i++) {
    starts.push(addYmd(birth.y, birth.m, birth.d, startAgeYears + i * 10, startAgeMonths, startAgeDays));
  }

  return starts.map((start, i) => {
    const item = lp.items[i];
    const next = i + 1 < count
      ? addYmd(starts[i + 1].y, starts[i + 1].m, starts[i + 1].d, 0, 0, -1)
      : addYmd(start.y, start.m, start.d, 10, 0, -1);
    return {
      index: i + 1,
      startAge: startAgeYears + i * 10,
      startDate: start.str,
      endDate: next.str,
      stem: item.stem,
      branch: item.branch,
      hanja: item.hanja,
      kor: item.kor,
      tenGod: getTenGod(dayStem, item.stem),
      twelveStage: twelveStageOf(dayStem, item.branch),
      relationToDay: relationsBetween({ stem: item.stem, branch: item.branch }, dayPillar),
    };
  });
}

/** 기준 연도(7월 1일 기준)에 들어 있는 대운 기둥 */
function currentDaYunPillar(pillars, baseYear) {
  if (!pillars.length) return null;
  const ref = `${baseYear}-07-01`;
  let found = pillars[0];
  for (const p of pillars) {
    if (p.startDate <= ref) found = p;
    else break;
  }
  return found;
}

// ───────────────────────────── 세운 ─────────────────────────────

/** 세운 1개 연도 (입춘 경계 기준) */
export function yearLuck(output, year, daYunPillar = null) {
  const out = ensureOutput(output);
  if (!Number.isInteger(year)) throw new RangeError('세운 연도(year)는 정수여야 해요.');
  if (year < 1800 || year > 2100) throw new RangeError('세운 연도(year)는 1800~2100년 사이여야 해요.');

  const dayStem = out.pillars.day.stem;
  const dayPillar = pillarOf(out.pillars.day);
  const g = yearGanjiOfSajuYear(year);
  const lichun = getSolarTerm(year, LICHUN_INDEX);
  const lichunStr = formatKstDateTime(lichun.date.getTime());

  const item = {
    year,
    stem: g.stem,
    branch: g.branch,
    hanja: g.hanja,
    kor: g.kor,
    tenGod: getTenGod(dayStem, g.stem),
    relationToDay: relationsBetween(g, dayPillar),
    relationToDaYun: daYunPillar ? relationsBetween(g, daYunPillar) : [],
    twelveStage: twelveStageOf(dayStem, g.branch),
    yearlyGanjiNote: `${year}년 입춘(${lichunStr} KST)부터 이 해의 간지가 시작돼요.`,
  };

  // 삼재(년지 기준) — 세운에만 적용
  const birthYearBranch = out.pillars.year.branch;
  const samjae = getSamjae(g.branch, birthYearBranch);
  if (samjae) item.samjae = samjae;

  return item;
}

// ───────────────────────────── 월운 (절기월 12개월) ─────────────────────────────

/** 절기월 1~12월의 시작 절입 순간(UTC ms) */
function monthStartMs(sajuYear, monthNo) {
  const termIndex = MONTH_START_TERM[monthNo - 1];
  const termYear = monthNo === 12 ? sajuYear + 1 : sajuYear; // 축월은 다음 해 소한에 시작
  return termInstantMs(termYear, termIndex);
}

function monthRelationLine(rel) {
  const joined = (rel || []).join(' ');
  if (joined.includes('지지충')) return '흐름이 크게 바뀌기 쉬우니 서두르지 말고 호흡을 길게 가져가 보세요.';
  if (joined.includes('천간합') || joined.includes('지지육합') || joined.includes('반합')) {
    return '주변과 결이 잘 맞아 함께 움직이기 좋은 흐름이에요.';
  }
  if (joined.includes('지지형') || joined.includes('지지파') || joined.includes('지지해')) {
    return '마음이 팍팍해지기 쉬우니 하루 한 번은 쉬어 가 보세요.';
  }
  return '평소 하던 일의 속도를 그대로 지키기 좋은 달이에요.';
}

function monthOneLine(monthLabel, kor, tenGod, relationToDay) {
  const easy = TEN_GOD_INFO[tenGod] ? TEN_GOD_INFO[tenGod].easy : tenGod;
  return `${monthLabel}(${kor})은 ${easy} 쪽으로 기울기 쉬운 달이에요. ${monthRelationLine(relationToDay)}`;
}

/**
 * 절기월 12개월 (입춘부터 다음 입춘 전까지).
 * @param {object} output SajuOutput
 * @param {number} sajuYear 사주 연도(입춘 기준)
 * @param {object|null} daYunPillar 현재 대운 기둥
 */
export function monthLucks(output, sajuYear, daYunPillar = null) {
  const out = ensureOutput(output);
  if (!Number.isInteger(sajuYear)) throw new RangeError('월운 연도(sajuYear)는 정수여야 해요.');
  if (sajuYear < 1800 || sajuYear > 2099) throw new RangeError('월운 연도는 1800~2099년 사이여야 해요.');

  const dayStem = out.pillars.day.stem;
  const dayPillar = pillarOf(out.pillars.day);
  const list = [];

  for (let m = 1; m <= 12; m++) {
    const startMs = monthStartMs(sajuYear, m);
    const nextMs = m < 12 ? monthStartMs(sajuYear, m + 1) : monthStartMs(sajuYear + 1, 1);
    const endMs = nextMs - MS_PER_DAY;
    const g = monthGanjiOf(sajuYear, m);
    const tenGod = getTenGod(dayStem, g.stem);
    const relationToDay = relationsBetween(g, dayPillar);
    const monthLabel = MONTH_KOR[m];
    const startTermIndex = MONTH_START_TERM[m - 1];
    const startTermName = SOLAR_TERM_NAME(startTermIndex);

    list.push({
      month: m,
      monthLabel,
      startTerm: startTermName,
      startDate: formatKstDate(startMs),
      endDate: formatKstDate(endMs),
      startAt: formatKstDateTime(startMs),
      stem: g.stem,
      branch: g.branch,
      hanja: g.hanja,
      kor: g.kor,
      tenGod,
      relationToDay,
      relationToDaYun: daYunPillar ? relationsBetween(g, daYunPillar) : [],
      twelveStage: twelveStageOf(dayStem, g.branch),
      oneLine: monthOneLine(monthLabel, g.kor, tenGod, relationToDay),
    });
  }
  return list;
}

/** 절기 이름 (인덱스 0=소한 … 2=입춘) — 엔진 상수와 중복 import를 피하려는 작은 래퍼 */
const TERM_NAMES = ['소한', '대한', '입춘', '우수', '경칩', '춘분', '청명', '곡우', '입하', '소만', '망종', '하지', '소서', '대서', '입추', '처서', '백로', '추분', '한로', '상강', '입동', '소설', '대설', '동지'];
function SOLAR_TERM_NAME(index) {
  return TERM_NAMES[index];
}

// ───────────────────────────── 주간 한 줄 ─────────────────────────────

/**
 * 주간 한 줄 — 전통 사주 단위가 아니라 절기월 흐름을 한 줄로 요약한 참고 문구.
 * @param {object} output SajuOutput
 * @param {Date|string|object} date 기준 날짜(없으면 오늘, KST)
 */
export function weekOneLine(output, date) {
  const out = ensureOutput(output);
  const d = dateToKstYmd(date);
  const sajuYear = sajuYearOfSolarDate(d.y, d.m, d.d);
  const months = monthLucks(out, sajuYear, null);
  let current = months[0];
  for (const ml of months) {
    if (ml.startDate <= d.str) current = ml;
    else break;
  }
  const easy = TEN_GOD_INFO[current.tenGod] ? TEN_GOD_INFO[current.tenGod].easy : current.tenGod;
  return {
    oneLine: `이번 주는 ${current.monthLabel}(${current.kor})의 ${easy} 결을 살펴보는 한 주예요.`,
    note: '주간은 전통 사주 단위가 아니며, 절기월의 흐름을 한 줄로 요약한 참고 문구예요.',
    month: current.month,
    monthLabel: current.monthLabel,
    badges: ['주간은 전통 사주 단위가 아니에요'],
  };
}

// ───────────────────────────── luck() ─────────────────────────────

/**
 * 대운·세운·월운·주간 한 줄.
 * @param {object} output SajuOutput
 * @param {{year?:number, month?:number, gender?:'male'|'female'}} [opts]
 * @returns {object|null} 성별 정보가 없으면 null (09: gender 필수)
 */
export function luck(output, opts = {}) {
  let out = ensureOutput(output);
  const input = out.meta.input;
  const gender = opts.gender ?? input.gender;
  if (!gender) return null;

  // 성별이 opts로만 들어온 경우: 대운을 다시 계산해 둔 같은 명식 사용
  if (!out.luckPillars) {
    out = compute({ ...input, gender });
  }
  if (!out.luckPillars) return null;

  const lp = out.luckPillars;
  const baseYear = Number.isInteger(opts.year) ? opts.year : dateToKstYmd(undefined).y;
  const baseMonth = Number.isInteger(opts.month) ? opts.month : dateToKstYmd(undefined).m;
  if (baseYear < 1805 || baseYear > 2095) {
    throw new RangeError('기준 연도(year)는 1805~2095년 사이여야 해요.');
  }
  if (baseMonth < 1 || baseMonth > 12) {
    throw new RangeError('기준 월(month)은 1~12 사이여야 해요.');
  }

  const precision = input.timeUnknown ? 'day' : 'precise';
  const startAgeYears = lp.startAgeYears;
  const startAgeMonths = lp.startAgeMonths;
  const startAgeDays = lp.startAgeDays;
  const birth = parseSolarYmd(out);
  const start0 = addYmd(birth.y, birth.m, birth.d, startAgeYears, startAgeMonths, startAgeDays);

  const pillars = buildDaYunPillars(out, startAgeYears, startAgeMonths, startAgeDays);
  const daYun = currentDaYunPillar(pillars, baseYear);

  const years = [];
  for (let y = baseYear - 5; y <= baseYear + 5; y++) {
    years.push(yearLuck(out, y, currentDaYunPillar(pillars, y)));
  }
  const months = monthLucks(out, baseYear, daYun);

  const yearStemYinYang = out.pillars.year.yinYang.stem; // '양' | '음'
  const genderKor = gender === 'male' ? '남성' : '여성';
  const direction = lp.direction;
  const directionBasis = `년간 ${out.pillars.year.stem}(${yearStemYinYang})·${genderKor} → ${direction === 'forward' ? '순행' : '역행'}`;

  const convention = {
    dayBoundary: input.dayBoundary,
    trueSolarTime: input.useTrueSolarTime,
    historicalDst: input.useHistoricalDst,
    yearBoundary: 'ipchun',
    monthBoundary: 'jeolgi',
    startAgeRule: precision === 'day' ? '시각 미상: 일 단위 환산, 소수 연령 버림' : '3일=1년, 1일=4개월, 1시간=5일',
    directionRule: '양남·음녀 순행, 음남·양녀 역행',
    monthNote: JEOLGI_MONTH_NOTE,
    weekNote: '주간은 전통 사주 단위가 아니에요',
    rules: {
      twelveStage: EXTRA_CONVENTIONS.twelveStage,
      relations: EXTRA_CONVENTIONS.relations,
      sinsal: EXTRA_CONVENTIONS.sinsal,
    },
  };

  return {
    direction,
    directionBasis,
    startAgeYears,
    startAgeMonths,
    startAgeDays,
    startDate: start0.str,
    precision,
    pillars,
    baseYear,
    baseMonth,
    currentDaYunIndex: daYun ? daYun.index : null,
    years,
    months,
    week: weekOneLine(out, baseYear === dateToKstYmd(undefined).y ? undefined : `${baseYear}-${String(baseMonth).padStart(2, '0')}-15`),
    convention,
    meta: {
      engine: ENGINE,
      extraTables: EXTRA_TABLES,
      schemaVersion: SCHEMA_LUCK,
      convention,
      computedAt: nowKstIso(),
    },
  };
}

// ───────────────────────────── 궁합 5축 ─────────────────────────────

export const COMPAT_MODES = Object.freeze(['romance', 'friend', 'work']);
export const COMPAT_WEIGHTS = Object.freeze({
  romance: { ilgan: 30, ilji: 30, element: 20, tenGod: 10, yearBranch: 10 },
  friend: { ilgan: 20, ilji: 20, element: 35, tenGod: 15, yearBranch: 10 },
  work: { ilgan: 25, ilji: 20, element: 20, tenGod: 25, yearBranch: 10 },
});
export const COMPAT_AXIS_LABEL = Object.freeze({
  ilgan: '일간의 결',
  ilji: '일지의 결',
  element: '오행 보완',
  tenGod: '십신의 결',
  yearBranch: '띠(년지)의 결',
});

const TEN_GOD_SCORE = Object.freeze({
  비견: 100, 겁재: 80, 식신: 90, 상관: 78, 편재: 82, 정재: 86, 편관: 68, 정관: 82, 편인: 75, 정인: 88,
});

function elementOfStem(stem) {
  // 천간 오행: 갑을 목, 병정 화, 무기 토, 경신 금, 임계 수
  const idx = ['갑', '을', '병', '정', '무', '기', '경', '신', '임', '계'].indexOf(stem);
  return ['목', '목', '화', '화', '토', '토', '금', '금', '수', '수'][idx];
}

/** 일간 관계 점수 (비화·생·극) */
function scoreIlgan(a, b) {
  const ea = elementOfStem(a.stem);
  const eb = elementOfStem(b.stem);
  const labelA = `${a.stem}${ea}`;
  const labelB = `${b.stem}${eb}`;
  const A = josa(labelA, '과', '와');
  const B = josa(labelB, '과', '와');
  if (a.stem === b.stem) {
    return { score: 100, text: `${A} ${josa(labelB, '이', '가')} 같은 기운이라 서로의 속도를 잘 이해해요.` };
  }
  if (ea === eb) {
    return { score: 85, text: `${A} ${josa(labelB, '은', '는')} 같은 오행으로 결이 비슷해 편안함을 줘요.` };
  }
  if (ELEMENT_GENERATES[ea] === eb) {
    return { score: 88, text: `${josa(labelA, '이', '가')} ${labelB}을 생하는 흐름이라 서로를 북돋아 주기 좋아요.` };
  }
  if (ELEMENT_GENERATES[eb] === ea) {
    return { score: 88, text: `${josa(labelB, '이', '가')} ${labelA}을 생하는 흐름이라 기운을 받아 가며 자라기 좋아요.` };
  }
  if (ELEMENT_CONTROLS[ea] === eb || ELEMENT_CONTROLS[eb] === ea) {
    return { score: 62, text: `${A} ${josa(labelB, '은', '는')} 서로 극하는 결이라 다른 점이 또렷해요.` };
  }
  return { score: 72, text: `${A} ${josa(labelB, '은', '는')} 서로 다른 결을 가져 배울 점이 많아요.` };
}

/** 지지 관계 점수 (일지·년지 공용) */
function scoreBranch(bA, bB, sameLabel) {
  if (bA === bB) return { score: 100, text: `${sameLabel}가 같아 같은 리듬을 자연스럽게 나눠요.` };
  const rel = relationsBetween({ stem: null, branch: bA }, { stem: null, branch: bB });
  const joined = rel.join(' ');
  if (joined.includes('지지육합')) return { score: 95, text: `${sameLabel}가 육합이라 서로의 빈 곳을 잘 채워 줘요.` };
  if (joined.includes('반합') || joined.includes('가합')) return { score: 88, text: `${sameLabel}가 삼합의 결을 함께 이뤄 호흡이 잘 맞아요.` };
  let score = 72;
  const parts = [];
  if (joined.includes('지지충')) { score = Math.min(score, 45); parts.push('충'); }
  if (joined.includes('지지형')) { score = Math.min(score, 58); parts.push('형'); }
  if (joined.includes('지지파')) { score = Math.min(score, 55); parts.push('파'); }
  if (joined.includes('지지해')) { score = Math.min(score, 55); parts.push('해'); }
  if (!parts.length) {
    return { score: 72, text: `${sameLabel} 사이에 특별한 합충이 없어 담백하게 이어지는 결이에요.` };
  }
  return { score, text: `${sameLabel}에 ${parts.join('·')}의 결이 있어 서로의 속도를 맞춰 보는 연습이 좋아요.` };
}

function countOf(out) {
  return {
    wood: out.elements.wood,
    fire: out.elements.fire,
    earth: out.elements.earth,
    metal: out.elements.metal,
    water: out.elements.water,
  };
}

function sameChart(a, b) {
  for (const k of ['year', 'month', 'day', 'hour']) {
    const pa = a.pillars[k];
    const pb = b.pillars[k];
    if (!pa && !pb) continue;
    if (!pa || !pb) return false;
    if (pa.stem !== pb.stem || pa.branch !== pb.branch) return false;
  }
  return true;
}

/** 오행 보완 축 */
function scoreElement(a, b) {
  const ca = countOf(a);
  const cb = countOf(b);
  const lackA = ELEMENTS.filter((e) => ca[ELEMENT_KEY[e]] === 0);
  const lackB = ELEMENTS.filter((e) => cb[ELEMENT_KEY[e]] === 0);

  if (sameChart(a, b)) {
    return { score: 100, text: '같은 명식이라 서로의 오행 분포를 그대로 이해하고 함께 채워 갈 수 있어요.' };
  }
  const fillRate = (lack, otherCount) => {
    if (!lack.length) return 1;
    const filled = lack.filter((e) => otherCount[ELEMENT_KEY[e]] > 0).length;
    return filled / lack.length;
  };
  const ra = fillRate(lackA, cb);
  const rb = fillRate(lackB, ca);
  const avg = (ra + rb) / 2;
  const score = Math.round(50 + avg * 50);

  let text;
  if (!lackA.length && !lackB.length) {
    text = '두 사람 모두 오행이 고르게 갖춰져 있어 서로 부족함 없이 균형을 이뤄요.';
  } else {
    const fillA = lackA.length ? lackA.filter((e) => cb[ELEMENT_KEY[e]] > 0) : [];
    const fillB = lackB.length ? lackB.filter((e) => ca[ELEMENT_KEY[e]] > 0) : [];
    if (fillA.length && fillB.length) {
      text = `본인의 ${fillA.join('·')} 기운은 상대가, 상대의 ${fillB.join('·')} 기운은 본인이 채워 주는 결이에요.`;
    } else if (fillA.length) {
      text = `본인이 비워 둔 ${fillA.join('·')} 기운을 상대가 채워 주는 결이에요.`;
    } else if (fillB.length) {
      text = `상대가 비워 둔 ${fillB.join('·')} 기운을 본인이 채워 주는 결이에요.`;
    } else {
      text = '두 사람이 비워 둔 기운이 비슷해 함께 의식하며 채워 보면 좋아요.';
    }
  }
  return { score, text };
}

function scoreTenGod(a, b) {
  const tg = getTenGod(a.pillars.day.stem, b.pillars.day.stem);
  const info = TEN_GOD_INFO[tg];
  const score = TEN_GOD_SCORE[tg] ?? 72;
  const easy = info ? info.easy : tg;
  if (tg === '비견') {
    return { score, text: `상대 일간은 내 일간과 같은 기운(비견)이라 마음을 나누기 편한 결이에요.` };
  }
  const tail = {
    겁재: '선의의 자극이 되어 서로 성장하기 좋아요.',
    식신: '편안한 마음을 열어 주는 결이에요.',
    상관: '표현이 풍부해 대화가 산뜻해져요.',
    편재: '활동 반경을 넓혀 주는 결이에요.',
    정재: '생활의 기준을 함께 세우기 좋아요.',
    편관: '서로를 단단하게 다듬어 주는 결이에요.',
    정관: '약속과 틀을 함께 지키기 좋은 결이에요.',
    편인: '생각을 깊게 나누기 좋은 결이에요.',
    정인: '배움이나 돌봄으로 서로를 채워 주는 결이에요.',
  }[tg] || '서로 다른 결을 배우기 좋아요.';
  return { score, text: `상대 일간은 내 기준으로 ${easy}(${tg})이라 ${tail}` };
}

function axisReasonSummary(axis, res) {
  return `${COMPAT_AXIS_LABEL[axis]} ${res.score}점`;
}

const ADVICE_BY_AXIS = Object.freeze({
  ilgan: '이번 주에는 결론부터 말하기보다 상대가 어떤 마음이었는지 먼저 물어보세요.',
  ilji: '함께하는 시간의 리듬을 바꿔 보세요. 같은 속도로 걷는 시간이 도움이 돼요.',
  element: '서로 자주 비워 둔 오행을 채워 주는 취미를 하나 같이 시작해 보세요.',
  tenGod: '상대가 기대하는 표현 방식을 한 번 직접 물어보세요.',
  yearBranch: '가족이나 친구 앞에서 서로를 어떻게 소개할지 미리 이야기해 보세요.',
});

/**
 * 궁합 5축 계산.
 * @param {object} a SajuInput 또는 SajuOutput (본인)
 * @param {object} b SajuInput 또는 SajuOutput (상대)
 * @param {'romance'|'friend'|'work'} [mode]
 * @returns {object} CompatibilityOutput
 */
export function compat(a, b, mode = 'romance') {
  if (!COMPAT_MODES.includes(mode)) {
    throw new RangeError("궁합 모드(mode)는 'romance', 'friend', 'work' 중 하나여야 해요.");
  }
  if (!b) throw new RangeError('궁합을 보려면 상대의 출생 정보도 함께 보내 주세요.');
  const A = ensureOutput(a);
  const B = ensureOutput(b);
  const weights = COMPAT_WEIGHTS[mode];

  const pA = A.pillars;
  const pB = B.pillars;
  const dayA = pillarOf(pA.day);
  const dayB = pillarOf(pB.day);

  const res = {};
  res.ilgan = scoreIlgan(dayA, dayB);
  res.ilji = scoreBranch(dayA.branch, dayB.branch, '일지');
  res.element = scoreElement(A, B);
  res.tenGod = scoreTenGod(A, B);
  res.yearBranch = scoreBranch(pA.year.branch, pB.year.branch, '띠');

  const axes = ['ilgan', 'ilji', 'element', 'tenGod', 'yearBranch'].map((axis) => ({
    axis,
    label: COMPAT_AXIS_LABEL[axis],
    score: Math.max(0, Math.min(100, Math.round(res[axis].score))),
    weight: weights[axis],
    reason: res[axis].text,
  }));

  const total = Math.round(axes.reduce((sum, ax) => sum + ax.score * ax.weight, 0) / 100);
  const sorted = [...axes].sort((x, y) => y.score - x.score);
  const best = sorted[0];
  const worst = sorted[sorted.length - 1];
  const isSelf = sameChart(A, B);

  const summary = isSelf
    ? [
        '같은 명식끼리의 궁합이라 다섯 축 모두 100점이에요.',
        '나를 이해하는 결을 다시 확인해 보는 시간이에요.',
      ].join(' ')
    : [
        `두 명식의 궁합 흐름은 ${total}점이에요. 가장 잘 맞는 축은 ${best.label} ${best.score}점이에요.`,
        `${josa(worst.label, '은', '는')} ${worst.score}점으로 ${worst.score >= 70 ? '무난한 편이에요' : '서로 맞춰 갈 여지가 있어요'}.`,
      ].join(' ');

  const advice = isSelf
    ? '오늘은 나에게 잘하고 있는 점 한 가지를 말로 칭찬해 주세요.'
    : ADVICE_BY_AXIS[worst.axis];

  const convention = {
    schemaVersion: SCHEMA_COMPAT,
    mode,
    solver: 'manseryeok@2.0 + saju-extra@1',
    weights,
    direction: 'A(본인) 일간 기준 십신 배열',
    rule: '같은 명식이면 모든 축 100점(자기 자신과의 궁합)',
    tone: '단정하지 않고 결을 설명하는 해요체',
  };

  return {
    total,
    axes,
    summary,
    advice,
    convention,
    meta: {
      engine: ENGINE,
      extraTables: EXTRA_TABLES,
      schemaVersion: SCHEMA_COMPAT,
      convention,
      computedAt: nowKstIso(),
    },
  };
}

export default {
  luck,
  compat,
  yearLuck,
  monthLucks,
  weekOneLine,
  COMPAT_MODES,
  COMPAT_WEIGHTS,
  SCHEMA_LUCK,
  SCHEMA_YEAR,
  SCHEMA_COMPAT,
};
