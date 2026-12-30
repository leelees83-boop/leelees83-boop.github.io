/**
 * 한밤사주 — 사주 계산 엔진 (saju-engine.js)
 *
 * 역할
 *  - `compute(input)` : SajuInput → SajuOutput (결정적 4기둥·오행·공망·대운)
 *  - 코어 계산은 yhj1024/manseryeok v2.0.0 (MIT, KASI 정본)의 공개 API만 사용한다.
 *    · 브라우저에서는 `js/vendor/manseryeok-2.0.0.esm.js` (npm dist를 그대로 감싼 ESM 번들)을 import
 *    · Node 테스트에서도 같은 번들을 import하므로 브라우저·Node 결과가 동일하다.
 *  - 학파가 갈리는 해석 데이터는 `saju-extra.js` 순수 표에서만 가져온다.
 *  - 네트워크·저장 호출 없음(서버 전송 0건). 입력값은 어디에도 저장하지 않는다.
 *
 * 스펙: 1-03-manse-engine-spec.md (SajuInput / SajuOutput / T1~T8)
 */

import {
  calculateFourPillars,
  lunarToSolar,
  solarToLunar,
  getHeavenlyStemElement,
  getEarthlyBranchElement,
  getHeavenlyStemYinYang,
  getEarthlyBranchYinYang,
  getTenGod,
  equationOfTimeMinutes,
  getSolarTerm,
  SOLAR_TERM_NAMES,
} from './vendor/manseryeok-2.0.0.esm.js';

import {
  EXTRA_VERSION,
  EXTRA_CONVENTIONS,
  STEMS,
  BRANCHES,
  ELEMENTS,
  ELEMENT_KEY,
  stemHanja,
  pillarHanja,
  hiddenStemsOf,
  twelveStageOf,
} from './saju-extra.js';

export const ENGINE = 'manseryeok@2.0';
export const ENGINE_PACKAGE = 'manseryeok';
export const ENGINE_VERSION = '2.0.0';
export const SCHEMA_VERSION = 'saju-1';
export const EXTRA_TABLES = EXTRA_VERSION;

export const YEAR_MIN = 1800;
export const YEAR_MAX = 2100; // 03 스펙: 양력 1800~2100 (MVP 권장 1900~2050)
export const DEFAULT_LONGITUDE = 127.5; // 한반도 평균 (manseryeok DEFAULT_LONGITUDE와 동일)
export const DAY_BOUNDARIES = Object.freeze(['midnight', 'jasi', 'splitJasi']);

const MS_PER_MINUTE = 60000;
const KST_OFFSET_MIN = 540;
const KST_STANDARD_MERIDIAN = 135;

export const DISCLAIMER_REFERENCE = '명리 해석은 나를 돌아보는 참고 이야기이며, 의료·법률·투자 판단을 대신하지 않아요.';
export const DISCLAIMER_LOCAL = '출생 정보는 이 브라우저 안에서만 계산하고 외부 서버로 보내지 않아요.';

// ───────────────────────────── 대한민국 표준시·서머타임 역사 ─────────────────────────────

/**
 * manseryeok@2.0.0 `dist/time/korea-timezone.js`의 IANA tz database(Asia/Seoul + ROK rules)
 * 테이블과 동일한 값이다. 보정 안내 문구(appliedTimezoneNote)와 경계 경고 계산에만 쓴다.
 * (실제 계산은 manseryeok가 한다.)
 */
const STANDARD_EPOCHS = [
  { y: 1908, mo: 4, d: 1, offsetMin: 510 }, // UTC+8:30 (동경 127°30′)
  { y: 1912, mo: 1, d: 1, offsetMin: 540 }, // UTC+9:00
  { y: 1954, mo: 3, d: 21, offsetMin: 510 }, // UTC+8:30
  { y: 1961, mo: 8, d: 10, offsetMin: 540 }, // UTC+9:00
];
const DST_INTERVALS = [
  { s: [1948, 6, 1, 0], e: [1948, 9, 13, 0] },
  { s: [1949, 4, 3, 0], e: [1949, 9, 11, 0] },
  { s: [1950, 4, 1, 0], e: [1950, 9, 10, 0] },
  { s: [1951, 5, 6, 0], e: [1951, 9, 9, 0] },
  { s: [1955, 5, 5, 0], e: [1955, 9, 9, 0] },
  { s: [1956, 5, 20, 0], e: [1956, 9, 30, 0] },
  { s: [1957, 5, 5, 0], e: [1957, 9, 22, 0] },
  { s: [1958, 5, 4, 0], e: [1958, 9, 21, 0] },
  { s: [1959, 5, 3, 0], e: [1959, 9, 20, 0] },
  { s: [1960, 5, 1, 0], e: [1960, 9, 18, 0] },
  { s: [1987, 5, 10, 2], e: [1987, 10, 11, 3] },
  { s: [1988, 5, 8, 2], e: [1988, 10, 9, 3] },
];
const pick = (vals) => ({
  y: vals[0] === undefined ? vals.y : vals[0],
  mo: vals[1] === undefined ? vals.mo : vals[1],
  d: vals[2] === undefined ? vals.d : vals[2],
  h: vals[3] === undefined ? vals.h : vals[3],
});
const histKey = (y, mo, d, h) => ((y * 12 + (mo - 1)) * 31 + (d - 1)) * 24 + h;

/** 해당 벽시계 시각의 표준시 offset(분) */
export function koreaStandardOffsetMin(y, mo, d) {
  const k = histKey(y, mo, d, 0);
  let offset = KST_OFFSET_MIN;
  for (const e of STANDARD_EPOCHS) {
    if (k >= histKey(e.y, e.mo, e.d, 0)) offset = e.offsetMin;
    else break;
  }
  return offset;
}

/** 해당 벽시계 시각이 서머타임 구간인지 */
export function isKoreaDst(y, mo, d, h) {
  const k = histKey(y, mo, d, h);
  for (const iv of DST_INTERVALS) {
    if (k >= histKey(...iv.s) && k < histKey(...iv.e)) return true;
  }
  return false;
}

/** 기록된 한국 벽시계 시각의 총 civil offset(분, 서머타임 포함) */
export function koreaCivilOffsetMin(y, mo, d, h) {
  return koreaStandardOffsetMin(y, mo, d) + (isKoreaDst(y, mo, d, h) ? 60 : 0);
}

// ───────────────────────────── 날짜 유틸 ─────────────────────────────

const pad2 = (n) => String(n).padStart(2, '0');

export function formatYmd(y, m, d) {
  return `${String(y).padStart(4, '0')}-${pad2(m)}-${pad2(d)}`;
}

/** UTC ms → KST 날짜 'YYYY-MM-DD' */
export function formatKstDate(ms) {
  const d = new Date(ms + KST_OFFSET_MIN * MS_PER_MINUTE);
  return formatYmd(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate());
}

/** UTC ms → KST 'YYYY-MM-DD HH:MM' */
export function formatKstDateTime(ms) {
  const d = new Date(ms + KST_OFFSET_MIN * MS_PER_MINUTE);
  return `${formatYmd(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate())} ${pad2(d.getUTCHours())}:${pad2(d.getUTCMinutes())}`;
}

/** UTC ms → KST 'HH:MM' */
export function formatKstTime(ms) {
  const d = new Date(ms + KST_OFFSET_MIN * MS_PER_MINUTE);
  return `${pad2(d.getUTCHours())}:${pad2(d.getUTCMinutes())}`;
}

function nowKstIso() {
  const d = new Date(Date.now() + KST_OFFSET_MIN * MS_PER_MINUTE);
  return `${d.toISOString().slice(0, 19)}+09:00`;
}

function isValidSolarDate(year, month, day) {
  if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) return false;
  if (month < 1 || month > 12 || day < 1 || day > 31) return false;
  const d = new Date(Date.UTC(year, month - 1, day));
  return d.getUTCFullYear() === year && d.getUTCMonth() === month - 1 && d.getUTCDate() === day;
}

// ───────────────────────────── 절기 · 간지 유틸 ─────────────────────────────

/** 절기 인덱스: 0=소한, 2=입춘, 4=경칩 … 22=대설 (24절기) */
export const LICHUN_INDEX = 2;

/** 절기 절입 절대 순간(UTC ms) */
export function termInstantMs(year, index) {
  return getSolarTerm(year, index).date.getTime();
}

/** 해당 양력 연도 전후 1년의 24절기(총 72개)를 시간순으로 */
export function termsAround(year) {
  const out = [];
  for (let y = year - 1; y <= year + 1; y++) {
    for (let i = 0; i < 24; i++) {
      const t = getSolarTerm(y, i);
      out.push({ year: y, index: i, name: SOLAR_TERM_NAMES[i], hanja: t.hanja, ms: t.date.getTime() });
    }
  }
  return out.sort((a, b) => a.ms - b.ms);
}

/** 사주 연도(입춘 경계) — 어느 절대 순간이 속한 사주 연도 */
export function sajuYearOfInstant(instantMs, calendarYear) {
  const lichun = termInstantMs(calendarYear, LICHUN_INDEX);
  return instantMs < lichun ? calendarYear - 1 : calendarYear;
}

/** 양력 날짜(정오 KST 기준)가 속한 사주 연도 — 입춘 경계 */
export function sajuYearOfSolarDate(year, month, day) {
  const noonKstAsUtc = Date.UTC(year, month - 1, day, 3, 0, 0); // 12:00 KST = 03:00 UTC
  return sajuYearOfInstant(noonKstAsUtc, year);
}

/** 사주 연도 → 연주 간지 { stem, branch, hanja, kor } */
export function yearGanjiOfSajuYear(sajuYear) {
  const stem = STEMS[(((sajuYear - 4) % 10) + 10) % 10];
  const branch = BRANCHES[(((sajuYear - 4) % 12) + 12) % 12];
  return { stem, branch, hanja: pillarHanja(stem, branch), kor: `${stem}${branch}` };
}

const MONTH_BRANCHES = ['', '인', '묘', '진', '사', '오', '미', '신', '유', '술', '해', '자', '축'];
export const MONTH_KOR = Object.freeze(['', '인월', '묘월', '진월', '사월', '오월', '미월', '신월', '유월', '술월', '해월', '자월', '축월']);
/** 절기월 번호(1=인월 … 12=축월)를 시작하는 절기 인덱스 */
export const MONTH_START_TERM = Object.freeze([2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 22, 0]);

/** 사주 연도 + 절기월 번호(1~12) → 월주 간지 (오호둔) */
export function monthGanjiOf(sajuYear, monthNumber) {
  const yearStemIndex = (((sajuYear - 4) % 10) + 10) % 10;
  const stemIndex = ((yearStemIndex % 5) * 2 + monthNumber + 1) % 10;
  const stem = STEMS[stemIndex];
  const branch = MONTH_BRANCHES[monthNumber];
  return { stem, branch, hanja: pillarHanja(stem, branch), kor: `${stem}${branch}` };
}

// ───────────────────────────── 입력 검증 ─────────────────────────────

const isPlainObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

/**
 * SajuInput 검증 + 기본값 채우기. 잘못된 값은 조용히 보정하지 않고 한국어 RangeError를 던진다.
 * @param {object} input
 * @returns {object} 정규화된 입력 (meta.input으로 출력에 그대로 실린다)
 */
export function normalizeInput(input) {
  if (!isPlainObject(input)) {
    throw new RangeError('출생 정보를 객체로 입력해 주세요. (예: { calendar: "solar", year: 1990, month: 5, day: 15, hour: 7, minute: 5 })');
  }

  const calendar = input.calendar ?? 'solar';
  if (calendar !== 'solar' && calendar !== 'lunar') {
    throw new RangeError("달력 구분(calendar)은 'solar'(양력) 또는 'lunar'(음력)여야 해요.");
  }

  const { year, month, day } = input;
  if (!Number.isInteger(year) || year < YEAR_MIN || year > YEAR_MAX) {
    throw new RangeError(`출생 연도(year)는 ${YEAR_MIN}~${YEAR_MAX}년 사이의 정수여야 해요: ${String(year)}`);
  }
  if (!Number.isInteger(month) || month < 1 || month > 12) {
    throw new RangeError(`출생 월(month)은 1~12 사이의 정수여야 해요: ${String(month)}`);
  }
  if (calendar === 'solar') {
    if (!Number.isInteger(day) || !isValidSolarDate(year, month, day)) {
      throw new RangeError(`${year}년 ${month}월 ${day}일은 달력에 없는 날짜예요.`);
    }
  } else if (!Number.isInteger(day) || day < 1 || day > 30) {
    throw new RangeError(`음력 일(day)은 1~30 사이의 정수여야 해요: ${String(day)}`);
  }

  const isLeapMonth = calendar === 'lunar' ? input.isLeapMonth === true : false;
  if (calendar === 'solar' && input.isLeapMonth === true) {
    // 양력에는 윤달이 없다 — 조용히 무시하지 않고 안내
    throw new RangeError('윤달(isLeapMonth)은 음력(calendar: "lunar")에서만 사용할 수 있어요.');
  }
  if (input.isLeapMonth !== undefined && typeof input.isLeapMonth !== 'boolean') {
    throw new RangeError('윤달 여부(isLeapMonth)는 true 또는 false여야 해요.');
  }

  const timeUnknown = input.timeUnknown === true;
  let hour = null;
  let minute = null;
  if (!timeUnknown) {
    if (input.hour === undefined || input.hour === null) {
      throw new RangeError('태어난 시각(시)을 입력하거나, 시각을 모르면 timeUnknown: true를 함께 보내 주세요.');
    }
    if (!Number.isInteger(input.hour) || input.hour < 0 || input.hour > 23) {
      throw new RangeError(`시(hour)는 0~23 사이의 정수여야 해요: ${String(input.hour)}`);
    }
    const m = input.minute ?? 0;
    if (!Number.isInteger(m) || m < 0 || m > 59) {
      throw new RangeError(`분(minute)은 0~59 사이의 정수여야 해요: ${String(input.minute)}`);
    }
    hour = input.hour;
    minute = m;
  }

  if (input.gender !== undefined && input.gender !== null && input.gender !== 'male' && input.gender !== 'female') {
    throw new RangeError("성별(gender)은 'male' 또는 'female'이어야 해요.");
  }
  const gender = input.gender ?? null;

  const regionLongitude = input.regionLongitude ?? DEFAULT_LONGITUDE;
  if (typeof regionLongitude !== 'number' || !Number.isFinite(regionLongitude) || regionLongitude < -180 || regionLongitude > 180) {
    throw new RangeError(`출생지 경도(regionLongitude)는 -180~180 사이의 숫자여야 해요: ${String(input.regionLongitude)}`);
  }

  const bool = (v, def, name) => {
    if (v === undefined) return def;
    if (typeof v !== 'boolean') throw new RangeError(`${name}는 true 또는 false여야 해요.`);
    return v;
  };
  const useTrueSolarTime = bool(input.useTrueSolarTime, true, '진태양시 보정(useTrueSolarTime)');
  const useHistoricalDst = bool(input.useHistoricalDst, true, '과거 표준시·서머타임 보정(useHistoricalDst)');

  const dayBoundary = input.dayBoundary ?? 'midnight';
  if (!DAY_BOUNDARIES.includes(dayBoundary)) {
    throw new RangeError("일 경계(dayBoundary)는 'midnight', 'jasi', 'splitJasi' 중 하나여야 해요.");
  }

  return {
    calendar,
    isLeapMonth,
    year,
    month,
    day,
    timeUnknown,
    hour,
    minute,
    gender,
    regionLongitude,
    useTrueSolarTime,
    useHistoricalDst,
    dayBoundary,
  };
}

// ───────────────────────────── 내부 계산 ─────────────────────────────

function toSolarDate(norm) {
  if (norm.calendar === 'solar') {
    return { year: norm.year, month: norm.month, day: norm.day };
  }
  try {
    return lunarToSolar(norm.year, norm.month, norm.day, norm.isLeapMonth);
  } catch (e) {
    const msg = String(e && e.message ? e.message : '');
    if (e instanceof RangeError) {
      if (msg.includes('윤') && norm.isLeapMonth) {
        throw new RangeError(`${norm.year}년에는 윤${norm.month}월이 없어요. 평달 ${norm.month}월로 다시 선택해 주세요.`);
      }
      if (msg.includes('일자')) {
        throw new RangeError(`음력 ${norm.year}년 ${norm.isLeapMonth ? '윤' : ''}${norm.month}월에는 ${norm.day}일이 없어요.`);
      }
      throw new RangeError(msg.replace(/습니다\.?$/, '어요.'));
    }
    throw e;
  }
}

function toLunarDate(solar) {
  try {
    return solarToLunar(solar.year, solar.month, solar.day);
  } catch {
    return null; // 1391년 이전 등 지원 범위 밖이면 null (meta.lunarDate = null)
  }
}

/** 입력 벽시계 시각 → 절대 순간·진태양시 (manseryeok resolveInstant와 같은 식) */
function resolveTiming(norm, solar) {
  const hour = norm.timeUnknown ? 12 : norm.hour;
  const minute = norm.timeUnknown ? 0 : norm.minute;
  const wallMs = Date.UTC(solar.year, solar.month - 1, solar.day, hour, minute, 0);
  const civilOffset = norm.useHistoricalDst
    ? koreaCivilOffsetMin(solar.year, solar.month, solar.day, hour)
    : KST_OFFSET_MIN;
  const instantUTCms = wallMs - civilOffset * MS_PER_MINUTE;
  const longitude = norm.useTrueSolarTime ? norm.regionLongitude : KST_STANDARD_MERIDIAN;
  const eot = norm.useTrueSolarTime ? equationOfTimeMinutes(instantUTCms) : 0;
  const apparentMs = instantUTCms + (longitude * 4 + eot) * MS_PER_MINUTE;
  return { hour, minute, wallMs, civilOffset, instantUTCms, apparentMs, longitude, eot };
}

function buildTrueSolarOption(norm) {
  // manseryeok: trueSolarTime 미지정 = 보정 없음(입력=KST 벽시계, 과거 서머타임 미반영)
  if (!norm.useTrueSolarTime && !norm.useHistoricalDst) return undefined;
  if (norm.useTrueSolarTime) {
    return {
      longitude: norm.regionLongitude,
      applyEquationOfTime: true,
      applyHistoricalDst: norm.useHistoricalDst,
    };
  }
  // 진태양시는 끄고 과거 표준시·서머타임만 반영: 경도 135°, 균시차 0
  return { longitude: KST_STANDARD_MERIDIAN, applyEquationOfTime: false, applyHistoricalDst: true };
}

function historicalNote(norm, solar, timing) {
  if (!norm.useHistoricalDst) return null;
  const std = koreaStandardOffsetMin(solar.year, solar.month, solar.day);
  const dst = timing.civilOffset > std;
  const delta = timing.civilOffset - KST_OFFSET_MIN;
  if (delta === 0) return null;
  const parts = [];
  if (std === 510) parts.push('UTC+8:30 표준시');
  if (dst) parts.push('서머타임');
  if (norm.timeUnknown) {
    return `${solar.year}년 ${parts.join('·')} 기준으로 보정했어요.`;
  }
  const wall = `${pad2(timing.hour)}:${pad2(timing.minute)}`;
  // 벽시계 기준 계산이므로 UTC 인코딩된 wallMs에서 delta만큼 뺀 시각을 그대로 읽는다
  const kstEquiv = new Date(timing.wallMs - delta * MS_PER_MINUTE);
  const kst = `${pad2(kstEquiv.getUTCHours())}:${pad2(kstEquiv.getUTCMinutes())}`;
  return `${solar.year}년 ${parts.join('·')} 자동 보정(벽시계 ${wall} → KST 기준 ${kst})`;
}

function boundaryWarning(norm, solar, timing) {
  const warnings = [];
  const terms = termsAround(solar.year);

  if (norm.timeUnknown) {
    const dayStr = formatYmd(solar.year, solar.month, solar.day);
    const termOnDay = terms.find((t) => formatKstDate(t.ms) === dayStr);
    if (termOnDay) {
      warnings.push(`태어난 날이 ${termOnDay.name} 절입일이라 시각에 따라 연주·월주가 달라질 수 있어요.`);
    }
    return warnings.length ? warnings.join(' ') : null;
  }

  let nearest = null;
  for (const t of terms) {
    const d = Math.abs(t.ms - timing.instantUTCms);
    if (!nearest || d < nearest.d) nearest = { ...t, d };
  }
  const minutes = Math.round(nearest.d / MS_PER_MINUTE);
  if (minutes <= 30) {
    warnings.push(`태어난 시각이 ${nearest.name} 절입 경계와 ${minutes}분 차이라 연주·월주가 달라질 수 있어요.`);
  }

  const ap = new Date(timing.apparentMs);
  const minsOfDay = ap.getUTCHours() * 60 + ap.getUTCMinutes();
  const within = ((minsOfDay + 60) % 1440) % 120;
  const dist = Math.min(within, 120 - within);
  if (dist <= 30) {
    warnings.push(`태어난 시각이 시진 경계에서 ${dist}분 이내라 시주가 달라질 수 있어요.`);
  }
  return warnings.length ? warnings.join(' ') : null;
}

function buildPillarDetail(pillar, hanja, tenGodPair, dayStem) {
  const stemEl = getHeavenlyStemElement(pillar.heavenlyStem);
  const branchEl = getEarthlyBranchElement(pillar.earthlyBranch);
  const hidden = hiddenStemsOf(pillar.earthlyBranch).map((h) => ({
    ...h,
    tenGod: getTenGod(dayStem, h.stem),
  }));
  return {
    stem: pillar.heavenlyStem,
    branch: pillar.earthlyBranch,
    hanja,
    kor: `${pillar.heavenlyStem}${pillar.earthlyBranch}`,
    element: { stem: stemEl, branch: branchEl },
    yinYang: {
      stem: getHeavenlyStemYinYang(pillar.heavenlyStem),
      branch: getEarthlyBranchYinYang(pillar.earthlyBranch),
    },
    tenGodStem: tenGodPair.stem,
    tenGodBranch: tenGodPair.branch,
    hiddenStems: hidden,
    twelveStage: twelveStageOf(dayStem, pillar.earthlyBranch),
  };
}

function countElements(pillars) {
  const counts = { wood: 0, fire: 0, earth: 0, metal: 0, water: 0 };
  for (const key of ['year', 'month', 'day', 'hour']) {
    const p = pillars[key];
    if (!p) continue;
    counts[ELEMENT_KEY[p.element.stem]] += 1;
    counts[ELEMENT_KEY[p.element.branch]] += 1;
  }
  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  // 과다 기준: 8글자(4기둥)는 3개 이상, 6글자(시주 미상)는 2개 이상
  const threshold = total <= 6 ? 2 : 3;
  const max = Math.max(...Object.values(counts));
  const dominant = ELEMENTS.filter((e) => counts[ELEMENT_KEY[e]] === max && max >= threshold);
  const lacking = ELEMENTS.filter((e) => counts[ELEMENT_KEY[e]] === 0);
  const ratio = {};
  for (const e of ELEMENTS) ratio[ELEMENT_KEY[e]] = Math.round((counts[ELEMENT_KEY[e]] / total) * 1000) / 10;
  return {
    wood: counts.wood,
    fire: counts.fire,
    earth: counts.earth,
    metal: counts.metal,
    water: counts.water,
    total,
    dominant,
    lacking,
    ratio,
  };
}

function buildLuckPillars(rawLuck) {
  if (!rawLuck) return null;
  return {
    direction: rawLuck.forward ? 'forward' : 'backward',
    startAge: rawLuck.startAge,
    startAgeYears: rawLuck.startYears,
    startAgeMonths: rawLuck.startMonths,
    startAgeDays: rawLuck.startDays,
    items: rawLuck.pillars.map((p) => {
      const stem = p.pillar.heavenlyStem;
      const branch = p.pillar.earthlyBranch;
      return {
        age: p.age,
        kor: p.korean,
        hanja: pillarHanja(stem, branch),
        stem,
        branch,
      };
    }),
  };
}

// ───────────────────────────── 공개 API: compute ─────────────────────────────

/**
 * 사주 명식 계산 — 같은 입력이면 항상 같은 출력(meta.computedAt만 실행 시각).
 *
 * @param {object} input SajuInput
 * @returns {object} SajuOutput
 * @throws {RangeError} 잘못된 날짜·범위 밖 연도·없는 윤달 등은 한국어 메시지로 던진다.
 */
export function compute(input) {
  const norm = normalizeInput(input);
  const solar = toSolarDate(norm);
  const timing = resolveTiming(norm, solar);

  let res;
  try {
    res = calculateFourPillars({
      year: solar.year,
      month: solar.month,
      day: solar.day,
      hour: timing.hour,
      minute: timing.minute,
      isLunar: false, // 음력은 위에서 이미 양력으로 변환(오류 문구 통제)
      dayBoundary: norm.dayBoundary,
      gender: norm.gender ?? undefined,
      trueSolarTime: buildTrueSolarOption(norm),
    });
  } catch (e) {
    if (e instanceof RangeError) throw new RangeError(String(e.message).replace(/습니다\.?$/, '어요.'));
    throw e;
  }

  const dayStem = res.day.heavenlyStem;
  const pillars = {
    year: buildPillarDetail(res.year, res.yearHanja, res.tenGods.year, dayStem),
    month: buildPillarDetail(res.month, res.monthHanja, res.tenGods.month, dayStem),
    day: buildPillarDetail(res.day, res.dayHanja, res.tenGods.day, dayStem),
    hour: norm.timeUnknown ? null : buildPillarDetail(res.hour, res.hourHanja, res.tenGods.hour, dayStem),
  };

  const lunar = toLunarDate(solar);
  const appliedTimezoneNote = historicalNote(norm, solar, timing);
  const nearBoundaryWarning = boundaryWarning(norm, solar, timing);

  return {
    pillars,
    elements: countElements(pillars),
    voidBranches: [res.voidBranches[0], res.voidBranches[1]],
    luckPillars: buildLuckPillars(res.luckPillars),
    meta: {
      engine: ENGINE,
      extraTables: EXTRA_TABLES,
      schemaVersion: SCHEMA_VERSION,
      solarDate: formatYmd(solar.year, solar.month, solar.day),
      lunarDate: lunar ? formatYmd(lunar.year, lunar.month, lunar.day) : null,
      lunarIsLeapMonth: lunar ? lunar.isLeapMonth === true : false,
      appliedTimezoneNote,
      nearBoundaryWarning,
      apparentTime: norm.timeUnknown ? null : `${pad2(new Date(timing.apparentMs).getUTCHours())}:${pad2(new Date(timing.apparentMs).getUTCMinutes())}`,
      apparentBasis: norm.timeUnknown
        ? '시각 모름 — 연·월·일주만 계산(정오 기준 보조 계산)'
        : norm.useTrueSolarTime
          ? `진태양시(경도 ${norm.regionLongitude}°, 균시차 ${timing.eot >= 0 ? '+' : ''}${timing.eot.toFixed(1)}분)`
          : 'KST 표준시(진태양시 보정 없음)',
      input: norm,
      convention: {
        dayBoundary: norm.dayBoundary,
        trueSolarTime: norm.useTrueSolarTime,
        historicalDst: norm.useHistoricalDst,
        longitude: norm.useTrueSolarTime ? norm.regionLongitude : KST_STANDARD_MERIDIAN,
        yearBoundary: 'ipchun',
        monthBoundary: 'jeolgi',
        rules: {
          dominantElement: EXTRA_CONVENTIONS.dominantElement,
          hiddenStems: EXTRA_CONVENTIONS.hiddenStems,
          twelveStage: EXTRA_CONVENTIONS.twelveStage,
          relations: EXTRA_CONVENTIONS.relations,
          sinsal: EXTRA_CONVENTIONS.sinsal,
        },
      },
      computedAt: nowKstIso(),
    },
  };
}

/**
 * SajuOutput인지 SajuInput인지 구분해 필요하면 계산한다 (내부·메뉴 어댑터용).
 * @param {object} value SajuOutput 또는 SajuInput
 * @returns {object} SajuOutput
 */
export function ensureOutput(value) {
  if (isPlainObject(value) && isPlainObject(value.pillars) && isPlainObject(value.meta)) return value;
  return compute(value);
}

/** 출력의 기둥 4개를 [{key, stem, branch}] 형태로 (있는 기둥만) */
export function pillarList(output) {
  const out = [];
  for (const key of ['year', 'month', 'day', 'hour']) {
    const p = output.pillars[key];
    if (p) out.push({ key, stem: p.stem, branch: p.branch });
  }
  return out;
}

/** 일간(일주 천간) 요약 */
export function dayMasterOf(output) {
  const d = output.pillars.day;
  return {
    stem: d.stem,
    hanja: stemHanja(d.stem),
    element: d.element.stem,
    yinYang: d.yinYang.stem,
    kor: d.kor,
  };
}

/** 배지 문구 — 실제 선택값으로만 만든다 (03 기본값 midnight ↔ 16 예시 '조자시' 차이 정리) */
export function conventionBadges(output) {
  const c = output.meta.convention;
  const badges = [];
  badges.push(c.trueSolarTime ? `진태양시${output.meta.apparentTime ? ` ${output.meta.apparentTime}` : ''}` : 'KST 표준시');
  badges.push(c.dayBoundary === 'midnight' ? '자정 경계' : c.dayBoundary === 'jasi' ? '자시 경계(23시)' : '야자시·조자시 분리');
  badges.push('절기 기준 KASI 정본');
  if (c.historicalDst && output.meta.appliedTimezoneNote) badges.push(output.meta.appliedTimezoneNote.split('(')[0].trim());
  if (output.meta.input.timeUnknown) badges.push('시각 모름(삼주 6글자)');
  return badges;
}

export default {
  compute,
  normalizeInput,
  ensureOutput,
  pillarList,
  dayMasterOf,
  conventionBadges,
  ENGINE,
  ENGINE_PACKAGE,
  ENGINE_VERSION,
  SCHEMA_VERSION,
  EXTRA_TABLES,
};
