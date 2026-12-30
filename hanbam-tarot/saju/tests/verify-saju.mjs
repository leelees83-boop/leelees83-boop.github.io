#!/usr/bin/env node
/**
 * 한밤사주 계산 엔진 자동 검증 — verify-saju.mjs
 *
 * 실행: node saju/tests/verify-saju.mjs   (또는 saju/ 안에서 npm test)
 * 검증 항목
 *   - T1~T8  : 03 만세력 엔진 스펙 경계값 (입춘·설날·서머타임·UTC+8:30·야자시 3관법·진태양시·시각 모름·윤달)
 *   - T9~T14 : 09 대운·세운·궁합 확장 검증
 *   - 메뉴 12개 스모크 테스트 (MenuResult 계약 + 구현 상도)
 *   - 문구 품질: 금지 표현 0건 · 문장 80자 이하 · 해요체
 *   - 서버 전송 코드 0건 (정적 스캔) · lunar-javascript 미사용
 *   - 계산 예시: 1980-03-15 12:00 남, 서울 기준
 */

import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { dirname, join, resolve, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

import {
  compute,
  conventionBadges,
  sajuYearOfSolarDate,
  sajuYearOfInstant,
  yearGanjiOfSajuYear,
  monthGanjiOf,
  termInstantMs,
  formatKstDate,
  formatKstDateTime,
  ENGINE,
  ENGINE_VERSION,
  SCHEMA_VERSION,
} from '../js/saju-engine.js';

import {
  luck,
  compat,
  yearLuck,
  monthLucks,
  weekOneLine,
  COMPAT_WEIGHTS,
  COMPAT_MODES,
} from '../js/saju-luck.js';

import {
  menu,
  MENUS,
  MENU_IDS,
  lintMenuResult,
  lintText,
  FORBIDDEN_PATTERNS,
  MAX_SENTENCE_LEN,
  saveRecord,
  listRecords,
  reopenRecord,
  removeRecord,
  RECORDS_KEY,
  luckyNumbers,
} from '../js/saju-menus.js';

import * as vendor from '../js/vendor/manseryeok-2.0.0.esm.js';
import { EXTRA_VERSION, TEN_GODS, TWELVE_STAGES, hiddenStemsOf, twelveStageOf, relationsBetween } from '../js/saju-extra.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const SAJU_ROOT = resolve(__dirname, '..');

// ───────────────────────────── 결과 기록 ─────────────────────────────

const results = [];
let currentGroup = '';
function group(name) {
  currentGroup = name;
}
function test(id, name, fn) {
  try {
    const detail = fn();
    results.push({ id, group: currentGroup, name, pass: true, detail: detail ?? '' });
  } catch (e) {
    results.push({ id, group: currentGroup, name, pass: false, detail: e && e.message ? e.message : String(e) });
  }
}
function assert(cond, msg) {
  if (!cond) throw new Error(msg || '단언 실패');
}
function eq(actual, expected, label) {
  if (actual !== expected) {
    throw new Error(`${label || '값'} 불일치: 기대 ${JSON.stringify(expected)}, 실제 ${JSON.stringify(actual)}`);
  }
}
function includes(hay, needle, label) {
  if (!String(hay).includes(needle)) {
    throw new Error(`${label || '문자열'}에 '${needle}'가 없습니다: ${hay}`);
  }
}
function throwsKorean(fn, contains, label) {
  let err = null;
  try {
    fn();
  } catch (e) {
    err = e;
  }
  if (!err) throw new Error(`${label || '호출'}이(가) 오류를 던지지 않았습니다`);
  if (!(err instanceof RangeError)) throw new Error(`${label || '호출'} 오류가 RangeError가 아닙니다: ${err.constructor.name}`);
  if (!/[가-힣]/.test(err.message)) throw new Error(`${label || '호출'} 오류가 한국어가 아닙니다: ${err.message}`);
  if (contains && !err.message.includes(contains)) throw new Error(`오류 메시지에 '${contains}'가 없습니다: ${err.message}`);
  return err.message;
}

const pillarKor = (o) => ['year', 'month', 'day', 'hour'].map((k) => (o.pillars[k] ? o.pillars[k].kor : '없음')).join(' ');
const cloneWithoutComputedAt = (o) => {
  const c = JSON.parse(JSON.stringify(o));
  if (c.meta) delete c.meta.computedAt;
  return c;
};

// ───────────────────────────── 공통 샘플 ─────────────────────────────

const SAMPLE_INPUT = {
  calendar: 'solar', year: 1980, month: 3, day: 15, hour: 12, minute: 0,
  gender: 'male', regionLongitude: 126.978,
};
const OTHER_INPUT = {
  calendar: 'solar', year: 1985, month: 8, day: 20, hour: 9, minute: 30, gender: 'female',
};
const UNKNOWN_INPUT = { calendar: 'solar', year: 1990, month: 5, day: 15, timeUnknown: true };
const FEMALE_INPUT = { calendar: 'lunar', year: 1991, month: 9, day: 12, hour: 21, minute: 40, gender: 'female', regionLongitude: 129.075 };

const SAMPLE = compute(SAMPLE_INPUT);
const OTHER = compute(OTHER_INPUT);
const UNKNOWN = compute(UNKNOWN_INPUT);
const FEMALE = compute(FEMALE_INPUT);

// ═════════════════════════════ T1 ~ T8 ═════════════════════════════
group('T1~T8 · 만세력 경계값 (03)');

test('T1', '입춘 경계 — 2024-02-04 17:20 vs 17:35 KST', () => {
  eq(formatKstDateTime(termInstantMs(2024, 2)), '2024-02-04 17:27', '2024 입춘 절입(KST)');
  const a = compute({ year: 2024, month: 2, day: 4, hour: 17, minute: 20 });
  const b = compute({ year: 2024, month: 2, day: 4, hour: 17, minute: 35 });
  eq(a.pillars.year.kor, '계묘', '17:20 연주');
  eq(a.pillars.month.kor, '을축', '17:20 월주');
  eq(b.pillars.year.kor, '갑진', '17:35 연주');
  eq(b.pillars.month.kor, '병인', '17:35 월주');
  // 절기 판정은 경도(진태양시) 보정과 무관해야 한다
  const bNoTst = compute({ year: 2024, month: 2, day: 4, hour: 17, minute: 35, useTrueSolarTime: false });
  eq(bNoTst.pillars.year.kor, '갑진', '진태양시 OFF 연주');
  eq(bNoTst.pillars.month.kor, '병인', '진태양시 OFF 월주');
  includes(a.meta.nearBoundaryWarning, '입춘', '17:20 경계 경고');
  includes(b.meta.nearBoundaryWarning, '입춘', '17:35 경계 경고');
  return `17:20 → ${a.pillars.year.kor}년 ${a.pillars.month.kor}월 / 17:35 → ${b.pillars.year.kor}년 ${b.pillars.month.kor}월 (입춘 17:27)`;
});

test('T2', '1997년 설날 — KASI 정본 음력 1/1 = 1997-02-08', () => {
  const lunar = compute({ calendar: 'lunar', year: 1997, month: 1, day: 1, hour: 12, minute: 0 });
  eq(lunar.meta.solarDate, '1997-02-08', '음력 1997-01-01 → 양력');
  const solar = compute({ calendar: 'solar', year: 1997, month: 2, day: 8, hour: 12, minute: 0 });
  eq(solar.meta.lunarDate, '1997-01-01', '양력 1997-02-08 → 음력');
  eq(pillarKor(lunar), pillarKor(solar), '음력·양력 입력 사주 일치');
  eq(pillarKor(lunar), '정축 임인 신사 갑오', '1997 설날 사주');
  // 중국 기준(1997-02-07)과 다름 확인
  const cnDay = compute({ calendar: 'solar', year: 1997, month: 2, day: 7, hour: 12, minute: 0 });
  assert(cnDay.meta.lunarDate !== '1997-01-01', '1997-02-07은 음력 1/1이 아니어야 함');
  return `음력 1997-01-01 → 양력 1997-02-08 · ${pillarKor(lunar)}`;
});

test('T3', '1988 서울올림픽 서머타임 — 1988-07-01 07:30 KST', () => {
  const noFix = compute({ year: 1988, month: 7, day: 1, hour: 7, minute: 30, useTrueSolarTime: false, useHistoricalDst: false });
  const dstOnly = compute({ year: 1988, month: 7, day: 1, hour: 7, minute: 30, useTrueSolarTime: false, useHistoricalDst: true });
  const dstTst = compute({ year: 1988, month: 7, day: 1, hour: 7, minute: 30, regionLongitude: 126.978 });
  eq(noFix.pillars.hour.branch, '진', '보정 없음 → 진시');
  eq(dstOnly.pillars.hour.branch, '묘', '서머타임 보정 → 묘시(06:30)');
  eq(dstOnly.meta.apparentTime, '06:30', '서머타임 보정 후 KST 시각');
  eq(dstTst.pillars.hour.branch, '묘', '서머타임+진태양시 → 묘시');
  includes(dstOnly.meta.appliedTimezoneNote, '서머타임', '서머타임 안내');
  eq(noFix.meta.appliedTimezoneNote, null, '보정 OFF면 안내 없음');
  return `보정 전 ${noFix.pillars.hour.kor}시(${noFix.meta.apparentTime}) → 보정 후 ${dstOnly.pillars.hour.kor}시(${dstOnly.meta.apparentTime})`;
});

test('T4', '1957년 UTC+8:30 + 서머타임 중복 — 1957-06-15', () => {
  const tst = compute({ year: 1957, month: 6, day: 15, hour: 7, minute: 30, regionLongitude: 127.5 });
  eq(tst.pillars.hour.branch, '묘', '이중 보정 + 진태양시 → 묘시(06:29)');
  eq(tst.meta.apparentTime, '06:29', '1957-06-15 진태양시');
  includes(tst.meta.appliedTimezoneNote, 'UTC+8:30', 'UTC+8:30 안내');
  includes(tst.meta.appliedTimezoneNote, '서머타임', '서머타임 안내');

  const noFix = compute({ year: 1957, month: 6, day: 15, hour: 7, minute: 30, useTrueSolarTime: false, useHistoricalDst: false });
  eq(noFix.pillars.hour.branch, '진', '보정 없음 → 진시');

  // 표준시(+8:30)만 있는 날 vs 서머타임이 겹친 날의 KST 환산 차이 = 60분(서머타임)
  // UTC+8:30 시절 벽시계는 KST보다 30분 늦다: 07:00 벽시계 → KST 07:30
  const stdOnly = compute({ year: 1957, month: 3, day: 15, hour: 7, minute: 0, useTrueSolarTime: false, useHistoricalDst: true });
  const both = compute({ year: 1957, month: 6, day: 15, hour: 7, minute: 0, useTrueSolarTime: false, useHistoricalDst: true });
  const raw = compute({ year: 1957, month: 6, day: 15, hour: 7, minute: 0, useTrueSolarTime: false, useHistoricalDst: false });
  eq(stdOnly.meta.apparentTime, '07:30', 'UTC+8:30만: 07:00 벽시계 → KST 07:30');
  eq(raw.meta.apparentTime, '07:00', '보정 OFF: 07:00 벽시계 그대로');
  eq(both.meta.apparentTime, '06:30', 'UTC+8:30+서머타임: 07:00 벽시계 → KST 06:30');
  eq(both.pillars.hour.branch, '묘', '07:00 벽시계 → KST 06:30 → 묘시');
  eq(stdOnly.pillars.hour.branch, '진', 'UTC+8:30만 → KST 07:30 → 진시');
  return `07:30 벽시계 → ${tst.pillars.hour.kor}시(${tst.meta.apparentTime}); 1957-03-15 07:00→KST 07:30 vs 1957-06-15 07:00→KST 06:30(서머타임 60분 차)`;
});

test('T5', '야자시 3관법 — 2024-03-10 23:30 (KST 벽시계 기준)', () => {
  const base = { year: 2024, month: 3, day: 10, hour: 23, minute: 30, useTrueSolarTime: false };
  const mid = compute({ ...base, dayBoundary: 'midnight' });
  const jasi = compute({ ...base, dayBoundary: 'jasi' });
  const split = compute({ ...base, dayBoundary: 'splitJasi' });
  eq(`${mid.pillars.day.kor}일 ${mid.pillars.hour.kor}시`, '계유일 임자시', 'midnight');
  eq(`${jasi.pillars.day.kor}일 ${jasi.pillars.hour.kor}시`, '갑술일 갑자시', 'jasi');
  eq(`${split.pillars.day.kor}일 ${split.pillars.hour.kor}시`, '계유일 갑자시', 'splitJasi');
  includes(conventionBadges(mid).join(' '), '자정 경계', 'midnight 배지');
  includes(conventionBadges(jasi).join(' '), '자시 경계(23시)', 'jasi 배지');
  includes(conventionBadges(split).join(' '), '야자시·조자시 분리', 'splitJasi 배지');

  // 진태양시 ON(127.5°)이면 23:30 → 22:49라 자시 관법 차이가 사라진다(문서화용 확인)
  const tst = compute({ year: 2024, month: 3, day: 10, hour: 23, minute: 30, dayBoundary: 'jasi' });
  eq(tst.meta.apparentTime, '22:49', '진태양시 ON 23:30 → 22:49');
  eq(tst.pillars.day.kor, '계유', '진태양시 ON이면 jasi도 당일 일주');
  return `midnight ${mid.pillars.day.kor}/임자 · jasi ${jasi.pillars.day.kor}/갑자 · splitJasi ${split.pillars.day.kor}/갑자`;
});

test('T6', '진태양시 시진 경계 — 1990-05-15 07:05 서울 126.978°', () => {
  const tst = compute({ year: 1990, month: 5, day: 15, hour: 7, minute: 5, regionLongitude: 126.978 });
  const noTst = compute({ year: 1990, month: 5, day: 15, hour: 7, minute: 5, useTrueSolarTime: false });
  eq(tst.pillars.hour.branch, '묘', '진태양시 → 묘시');
  eq(noTst.pillars.hour.branch, '진', 'KST 벽시계 → 진시');
  // 03 문서의 "약 06:33"은 균시차를 뺀 어림값. 실제 균시차 +3.7분을 넣으면 06:36이다.
  eq(tst.meta.apparentTime, '06:36', '진태양시(균시차 +3.7분 포함)');
  assert(tst.meta.apparentTime < '07:00', '진태양시 시각이 07:00 이전');
  includes(tst.meta.apparentBasis, '균시차', '진태양시 근거');
  return `07:05 KST → 진태양시 ${tst.meta.apparentTime} → ${tst.pillars.hour.kor}시(묘시) / OFF → ${noTst.pillars.hour.kor}시(진시)`;
});

test('T7', '출생시각 모름 — 시주 null, 6글자 오행 합계', () => {
  eq(UNKNOWN.pillars.hour, null, '시주 null');
  eq(UNKNOWN.elements.total, 6, '오행 합계 6글자');
  const sum = UNKNOWN.elements.wood + UNKNOWN.elements.fire + UNKNOWN.elements.earth + UNKNOWN.elements.metal + UNKNOWN.elements.water;
  eq(sum, 6, '오행 개수 합');
  const ratioSum = Object.values(UNKNOWN.elements.ratio).reduce((a, b) => a + b, 0);
  assert(Math.abs(ratioSum - 100) <= 0.2, `오행 비율 합이 100에 가까워야 함: ${ratioSum}`);
  eq(UNKNOWN.meta.apparentTime, null, '진태양시 시각 없음');
  includes(conventionBadges(UNKNOWN).join(' '), '시각 모름(삼주 6글자)', '시각 모름 배지');
  includes(pillarKor(UNKNOWN), '없음', '시주 제외 3기둥');
  return `시주 null · 오행 합계 ${UNKNOWN.elements.total} · ${pillarKor(UNKNOWN)}`;
});

test('T8', '윤달·없는 날짜 — 조용히 보정하지 않고 한국어 오류', () => {
  const m1 = throwsKorean(() => compute({ calendar: 'lunar', year: 2024, month: 2, day: 1, hour: 12, minute: 0, isLeapMonth: true }), '윤2월', '없는 윤달');
  const m2 = throwsKorean(() => compute({ calendar: 'solar', year: 2023, month: 2, day: 29, hour: 12, minute: 0 }), '없는 날짜', '평년 2/29');
  const m3 = throwsKorean(() => compute({ calendar: 'solar', year: 1700, month: 1, day: 1, hour: 12, minute: 0 }), '1800~2100', '범위 밖 연도');
  const m4 = throwsKorean(() => compute({ calendar: 'solar', year: 2024, month: 1, day: 1, hour: 25, minute: 0 }), '0~23', '시간 범위');
  const m5 = throwsKorean(() => compute({ calendar: 'lunar', year: 2024, month: 1, day: 30, hour: 12, minute: 0, isLeapMonth: false }), '없어요', '음력 없는 날');
  // 실재하는 윤달(2020 윤4월)은 정상 통과
  const ok = compute({ calendar: 'lunar', year: 2020, month: 4, day: 1, isLeapMonth: true, hour: 12, minute: 0 });
  eq(ok.meta.solarDate, '2020-05-23', '2020 윤4/1 → 양력 2020-05-23');
  return `${m1} / ${m2} / ${m3} / ${m4} / ${m5} · 2020 윤4/1→${ok.meta.solarDate}`;
});

// ═════════════════════════════ T9 ~ T14 ═════════════════════════════
group('T9~T14 · 대운·세운·궁합 (09)');

test('T9', '대운 방향 판정 4조합 (양남·음남·양여·음여)', () => {
  const cases = [
    { label: '양남', input: { year: 1980, month: 3, day: 15, hour: 12, minute: 0, gender: 'male' }, dir: 'forward', basis: '년간 경(양)·남성 → 순행' },
    { label: '음남', input: { year: 1981, month: 3, day: 15, hour: 12, minute: 0, gender: 'male' }, dir: 'backward', basis: '년간 신(음)·남성 → 역행' },
    { label: '양여', input: { year: 1980, month: 3, day: 15, hour: 12, minute: 0, gender: 'female' }, dir: 'backward', basis: '년간 경(양)·여성 → 역행' },
    { label: '음여', input: { year: 1981, month: 3, day: 15, hour: 12, minute: 0, gender: 'female' }, dir: 'forward', basis: '년간 신(음)·여성 → 순행' },
  ];
  const out = [];
  for (const c of cases) {
    const lk = luck(compute(c.input), { year: 2027 });
    eq(lk.direction, c.dir, `${c.label} 방향`);
    eq(lk.directionBasis, c.basis, `${c.label} 근거`);
    out.push(`${c.label}:${lk.direction}`);
  }
  // 성별 없으면 luck()은 null
  eq(luck(compute({ year: 1980, month: 3, day: 15, hour: 12, minute: 0 }), { year: 2027 }), null, '성별 없음 → null');
  return out.join(' · ');
});

test('T10', '대운수 역산 — 1990-05-15 06:00 서울 남성', () => {
  const me = compute({ year: 1990, month: 5, day: 15, hour: 6, minute: 0, gender: 'male', regionLongitude: 126.978 });
  const lk = luck(me, { year: 2027 });
  eq(lk.precision, 'precise', 'precision');
  eq(lk.startAgeYears, 7, 'startAgeYears');
  eq(lk.startAgeMonths, 4, 'startAgeMonths');
  eq(lk.startAgeDays, 9, 'startAgeDays');
  eq(lk.startDate, '1997-09-24', 'startDate (만 나이 시작일)');
  eq(lk.pillars[0].kor, '임오', '첫 대운');
  eq(lk.pillars[0].startAge, 7, '첫 대운 만 나이');
  eq(lk.pillars[0].endDate, '2007-09-23', '첫 대운 종료일');
  // 다음 절(망종)까지 일수와 3일=1년 환산 대조 (절기 판정은 절대 순간 기준)
  const inst = Date.UTC(1990, 4, 15, 6, 0) - 540 * 60000;
  const mangjong = termInstantMs(1990, 10); // 망종
  const days = (mangjong - inst) / 86400000;
  const years = days / 3;
  assert(Math.abs(years - (7 + 4 / 12 + 9 / 360)) < 0.02, `3일=1년 환산 ${years.toFixed(4)}년이 7년 4개월 9일과 맞아야 함 (${days.toFixed(3)}일)`);
  return `임오@만 ${lk.pillars[0].startAge}세 · ${lk.startAgeYears}년 ${lk.startAgeMonths}개월 ${lk.startAgeDays}일 · 시작 ${lk.startDate} (절 입까지 ${days.toFixed(2)}일 ÷3 = ${years.toFixed(3)}년)`;
});

test('T11', '대운 시작일 = 세운 연도 경계 넘김 (입춘 비교)', () => {
  const lk = luck(SAMPLE, { year: 2027 });
  eq(lk.startDate, '1987-01-16', '샘플 첫 대운 시작일');
  // 1987-01-16은 1987 입춘(02-04) 이전 → 사주 연도는 1986
  eq(sajuYearOfSolarDate(1987, 1, 16), 1986, '시작일의 사주 연도');
  eq(yearGanjiOfSajuYear(1986).kor, '병인', '1986 사주 연주');
  eq(yearGanjiOfSajuYear(1987).kor, '정묘', '1987 사주 연주');
  eq(yearLuck(SAMPLE, 1986).kor, '병인', '세운 1986');
  eq(yearLuck(SAMPLE, 1987).kor, '정묘', '세운 1987');
  const lk87 = luck(SAMPLE, { year: 1987 });
  const y1986 = lk87.years.find((y) => y.year === 1986);
  const y1987 = lk87.years.find((y) => y.year === 1987);
  assert(y1986 && y1987, '세운 목록(1982~1992)에 1986·1987 포함');
  eq(y1986.kor, yearGanjiOfSajuYear(sajuYearOfSolarDate(1987, 1, 16)).kor, '시작일 사주연도 세운 = 1986 병인');
  includes(y1987.yearlyGanjiNote, '1987-02-04', '1987 입춘 안내');
  return `시작일 ${lk.startDate}(사주연도 1986=병인, 1987 입춘 후=정묘)`;
});

test('T12', '세운 입춘 경계 — 2026-02-03 23:00 vs 2026-02-04 00:10', () => {
  eq(formatKstDateTime(termInstantMs(2026, 2)), '2026-02-04 05:02', '2026 입춘');
  const a = compute({ year: 2026, month: 2, day: 3, hour: 23, minute: 0 });
  const b = compute({ year: 2026, month: 2, day: 4, hour: 0, minute: 10 });
  const c = compute({ year: 2026, month: 2, day: 4, hour: 6, minute: 0 });
  eq(a.pillars.year.kor, '을사', '02-03 23:00 연주');
  eq(a.pillars.month.kor, '기축', '02-03 23:00 월주');
  eq(b.pillars.year.kor, '을사', '02-04 00:10 연주(입춘 전)');
  eq(b.pillars.month.kor, '기축', '02-04 00:10 월주');
  eq(c.pillars.year.kor, '병오', '02-04 06:00 연주(입춘 후)');
  eq(c.pillars.month.kor, '경인', '02-04 06:00 월주');
  eq(yearLuck(SAMPLE, 2026).kor, '병오', '세운 2026 = 병오');
  // 절대 순간 경계: 2026 입춘 1분 전/후
  const lichun = termInstantMs(2026, 2);
  eq(sajuYearOfInstant(lichun - 60000, 2026), 2025, '입춘 1분 전');
  eq(sajuYearOfInstant(lichun, 2026), 2026, '입춘 순간');
  return `02-03 23:00 ${a.pillars.year.kor}/${a.pillars.month.kor} · 02-04 00:10 ${b.pillars.year.kor} · 02-04 06:00 ${c.pillars.year.kor}/${c.pillars.month.kor}`;
});

test('T13', '궁합 — 같은 사람끼리(자기 자신) total 100', () => {
  for (const mode of COMPAT_MODES) {
    const c = compat(SAMPLE, SAMPLE, mode);
    eq(c.total, 100, `${mode} total`);
    eq(c.axes.length, 5, `${mode} 축 개수`);
    for (const ax of c.axes) {
      eq(ax.score, 100, `${mode} ${ax.axis} 점수`);
      eq(ax.weight, COMPAT_WEIGHTS[mode][ax.axis], `${mode} ${ax.axis} 가중치`);
    }
    eq(c.axes.reduce((s, a) => s + a.weight, 0), 100, `${mode} 가중치 합`);
    const issues = lintText({ summary: c.summary, advice: c.advice, reasons: c.axes.map((a) => a.reason) });
    eq(issues.length, 0, `${mode} 문구 lint`);
  }
  // SajuInput을 직접 넘겨도 동일
  const direct = compat(SAMPLE_INPUT, SAMPLE_INPUT, 'romance');
  eq(direct.total, 100, 'SajuInput 직접 입력 total');
  return `romance/friend/work 모두 total 100 · 5축 모두 100`;
});

test('T14', '궁합 — 시각 미상 두 사람 (시주 null 처리)', () => {
  const other = compute({ calendar: 'solar', year: 1988, month: 11, day: 2, timeUnknown: true });
  eq(UNKNOWN.pillars.hour, null, 'A 시주 null');
  eq(other.pillars.hour, null, 'B 시주 null');
  for (const mode of COMPAT_MODES) {
    const c = compat(UNKNOWN, other, mode);
    assert(Number.isInteger(c.total) && c.total >= 0 && c.total <= 100, `${mode} total 0~100 정수`);
    eq(c.axes.length, 5, `${mode} 축 5개`);
    assert(c.axes.every((a) => Number.isInteger(a.score) && a.score >= 0 && a.score <= 100), `${mode} 축 점수 0~100`);
    eq(lintText({ summary: c.summary, advice: c.advice, reasons: c.axes.map((a) => a.reason) }).length, 0, `${mode} 문구 lint`);
  }
  return `total(romance) ${compat(UNKNOWN, other, 'romance').total} · 축 점수 ${compat(UNKNOWN, other, 'romance').axes.map((a) => a.score).join('/')}`;
});

// ═════════════════════════════ 월운 · 운 출력 구조 ═════════════════════════════
group('월운(절기월 12개월) · 운 출력 구조');

test('M0', '월운 12개월 계약 — 2027 정미년', () => {
  const lk = luck(SAMPLE, { year: 2027, month: 12 });
  assert(Array.isArray(lk.months) && lk.months.length === 12, '월운 12개');
  const expectGanji = ['임인', '계묘', '갑진', '을사', '병오', '정미', '무신', '기유', '경술', '신해', '임자', '계축'];
  lk.months.forEach((m, i) => {
    eq(m.month, i + 1, `month ${i + 1}`);
    eq(m.kor, expectGanji[i], `절기월 ${i + 1} 간지`);
    for (const key of ['month', 'stem', 'branch', 'tenGod', 'relationToDay', 'relationToDaYun', 'oneLine']) {
      assert(key in m, `월운 필드 ${key}`);
    }
    assert(Array.isArray(m.relationToDay) && Array.isArray(m.relationToDaYun), 'relation 배열');
    assert(m.oneLine.length <= MAX_SENTENCE_LEN, `월운 oneLine 80자 이하 (${m.oneLine.length})`);
  });
  eq(lk.months[0].startTerm, '입춘', '1월 시작 절기');
  eq(lk.months[0].startDate, '2027-02-04', '인월 시작일');
  eq(lk.months[11].startTerm, '소한', '12월 시작 절기');
  eq(lk.months[11].endDate, '2028-02-03', '축월 종료일(입춘 전날)');
  // 주간은 한 줄 + 비전통 단위 배지
  assert(lk.week.oneLine.length <= MAX_SENTENCE_LEN, '주간 oneLine 80자 이하');
  includes(lk.week.badges.join(' '), '전통 사주 단위가 아니', '주간 비전통 단위 배지');
  // 세운 11개 ±5년
  eq(lk.years.length, 11, '세운 ±5년');
  eq(lk.years[0].year, 2022, '세운 시작 연도');
  eq(lk.years[10].year, 2032, '세운 끝 연도');
  eq(lk.pillars.length, 8, '대운 8기둥');
  eq(lk.currentDaYunIndex, 5, '2027년 현재 대운 index');
  return `2027 정미년 월운 12개월(임인~계축) · 세운 11개(2022~2032) · 대운 8기둥 · 주간 "${lk.week.oneLine}"`;
});

test('M1', '운 문구 lint (월운 12 · 세운 11 · 주간 · 궁합 3모드)', () => {
  const all = [];
  for (const me of [SAMPLE, UNKNOWN, FEMALE]) {
    for (const gender of ['male', 'female']) {
      const withGender = me.meta.input.gender === gender ? me : compute({ ...me.meta.input, gender });
      const lk = luck(withGender, { year: 2027, month: 6 });
      all.push(...lk.months.map((m) => m.oneLine));
      all.push(...lk.years.map((y) => `${y.yearlyGanjiNote} ${y.relationToDay.join(', ')} ${y.relationToDaYun.join(', ')}`));
      all.push(lk.week.oneLine, lk.week.note);
    }
  }
  for (const mode of COMPAT_MODES) {
    const c = compat(SAMPLE, OTHER, mode);
    all.push(c.summary, c.advice, ...c.axes.map((a) => a.reason));
  }
  const issues = lintText(all);
  eq(issues.length, 0, `운·궁합 문구 lint (issues: ${JSON.stringify(issues.slice(0, 3))})`);
  return `문장 ${all.length}개 검사 · 금지 표현 0 · 80자 이하 · 해요체`;
});

// ═════════════════════════════ 메뉴 12개 스모크 ═════════════════════════════
group('메뉴 12개 스모크');

function makeMockStorage() {
  const mem = new Map();
  return {
    getItem: (k) => (mem.has(k) ? mem.get(k) : null),
    setItem: (k, v) => mem.set(k, String(v)),
    removeItem: (k) => mem.delete(k),
    _dump: () => Object.fromEntries(mem.entries()),
  };
}

const mockStorage = makeMockStorage();
const pageContext = { me: SAMPLE, other: OTHER, date: '2026-12-30', mode: 'romance', storage: mockStorage };

function checkMenuResult(result, id) {
  eq(result.menu, id, 'menu id');
  assert(Array.isArray(result.summary3) && result.summary3.length === 3, 'summary3 3줄');
  for (const s of result.summary3) {
    assert(typeof s === 'string' && s.length > 0 && s.length <= MAX_SENTENCE_LEN, `summary3 80자 이하 (${s.length}): ${s}`);
  }
  assert(Array.isArray(result.blocks) && result.blocks.length >= 1, 'blocks 1개 이상');
  const allowed = new Set(['pillars', 'bars', 'timeline', 'text', 'list']);
  for (const b of result.blocks) {
    assert(allowed.has(b.type), `허용 블록 타입: ${b.type}`);
    assert(typeof b.title === 'string' && b.title.length > 0, '블록 title');
  }
  assert(result.next && MENU_IDS.includes(result.next.menu) && typeof result.next.label === 'string', 'next 1개');
  assert(Array.isArray(result.badges) && result.badges.length >= 1, 'badges');
  assert(Array.isArray(result.disclaimers) && result.disclaimers.length === 2, 'disclaimers 2줄');
  includes(result.disclaimers.join(' '), '서버', '서버 미전송 면책');
  includes(result.disclaimers.join(' '), '재미', '재미·참고용 면책');
  eq(result.meta.engine, ENGINE, 'meta.engine');
  eq(result.meta.schemaVersion, '1.0', 'meta.schemaVersion');
  eq(result.meta.extraTables, EXTRA_VERSION, 'meta.extraTables');
  for (const k of ['dayBoundary', 'trueSolarTime', 'historicalDst', 'yearBoundary']) {
    assert(k in result.meta.convention, `meta.convention.${k}`);
  }
  const issues = lintMenuResult(result);
  eq(issues.length, 0, `lint issues: ${JSON.stringify(issues.slice(0, 2))}`);
}

for (const m of MENUS) {
  test(`MENU-${String(m.no).padStart(2, '0')}`, `${m.name} (${m.id}) — ${m.status}`, () => {
    const r = menu(m.id, pageContext);
    checkMenuResult(r, m.id);
    return `${r.blocks.length}블록 · summary3 ${r.summary3.map((s) => s.length).join('/')}자 · 배지 ${r.badges.length}개`;
  });
}

test('SMOKE-impl', '구현 상도 — 완전/세운/계산/뼈대 메뉴 내용 확인', () => {
  // ② 내 사주: 원국표 4기둥 + 오행 바 + 공망 배지
  const chart = menu('chart', pageContext);
  const pillars = chart.blocks.find((b) => b.type === 'pillars');
  assert(pillars && pillars.items.length === 4, 'chart 원국표 4기둥');
  eq(pillars.items.map((p) => p.position).join(','), 'hour,day,month,year', '원국표 표시 순서(시·일·월·년)');
  assert(chart.blocks.some((b) => b.type === 'bars' && b.items.length === 5), 'chart 오행 바 5개');
  includes(chart.badges.join(' '), '공망', 'chart 공망 배지');

  // ⑥ 대운·세운: 대운 8 · 세운 11 · 월운 12 · 주간 1줄
  const lkMenu = menu('luck', pageContext);
  const tls = lkMenu.blocks.filter((b) => b.type === 'timeline');
  eq(tls.length, 3, 'luck timeline 3개');
  eq(tls[0].items.length, 8, '대운 8기둥');
  eq(tls[1].items.length, 11, '세운 11년');
  eq(tls[2].items.length, 12, '월운 12개월');
  for (const it of tls[2].items) assert(it.note && it.note.length <= MAX_SENTENCE_LEN, '월운 한 줄 80자 이하');
  includes(lkMenu.badges.join(' '), '주간은 전통 사주 단위가 아니에요', '주간 비전통 배지');

  // ③ 2027 신년운세: 정미년
  const ny = menu('newyear', pageContext);
  includes(ny.badges.join(' '), '정미(丁未)', '2027 정미년 배지');
  includes(JSON.stringify(ny.blocks), '2027년 세운은 정미(丁未)', '2027 세운 간지');

  // ① 오늘의 사주
  const today = menu('today', pageContext);
  includes(JSON.stringify(today.blocks), '2026년 12월 30일', '오늘 날짜');
  includes(JSON.stringify(today.blocks), '일진', '오늘 일진');

  // ⑤ 궁합: 5축
  const cp = menu('compat', { ...pageContext, mode: 'work' });
  const bars = cp.blocks.find((b) => b.type === 'bars');
  eq(bars.items.length, 5, '궁합 5축 bars');
  eq(bars.items.reduce((s, x) => s + x.weight, 0), 100, '궁합 가중치 합 100');
  includes(cp.badges.join(' '), '상대 정보는 저장하지 않아요', '궁합 프라이버시 배지');

  // ⑨ 행운의 번호: 고정
  const n1 = menu('luckyNumber', pageContext);
  const n2 = menu('luckyNumber', pageContext);
  eq(JSON.stringify(luckyNumbers(SAMPLE)), JSON.stringify(luckyNumbers(SAMPLE)), '번호 고정');
  const main = n1.meta.numbers.main;
  eq(main.length, 6, '번호 6개');
  assert(main.every((n) => n >= 1 && n <= 45), '번호 1~45');
  eq(new Set(main).size, 6, '번호 중복 없음');
  eq(JSON.stringify(n1.meta.numbers.main), JSON.stringify(n2.meta.numbers.main), '다시 호출해도 같은 번호');
  const otherNums = luckyNumbers(OTHER);
  assert(JSON.stringify(otherNums.main) !== JSON.stringify(main), '다른 명식은 다른 번호');

  // ⑫ 내 사주 기록: 저장·목록·재열기·삭제 + 상대 정보 미저장
  const saved = saveRecord(SAMPLE, { storage: mockStorage, note: '첫 기록' });
  assert(saved && saved.id, '저장 id');
  const list = listRecords({ storage: mockStorage });
  assert(list.length >= 1, '목록 1개 이상');
  const reopened = reopenRecord(saved.id, { storage: mockStorage });
  eq(reopened.year, 1980, '재열기 입력 연도');
  eq(compute(reopened).pillars.day.kor, SAMPLE.pillars.day.kor, '재열기 명식 일치');
  const dump = JSON.stringify(mockStorage._dump());
  assert(!dump.includes('1985'), '궁합 상대(1985) 정보가 저장소에 없어야 함');
  assert(dump.includes(RECORDS_KEY), 'localStorage 키 사용');
  const archive = menu('archive', { ...pageContext, storage: mockStorage, save: false });
  includes(JSON.stringify(archive.blocks), '1980-03-15', '기록 목록에 샘플');
  assert(removeRecord(saved.id, { storage: mockStorage }) === true, '삭제 성공');
  eq(listRecords({ storage: mockStorage }).length, list.length - 1, '삭제 후 목록 감소');

  // ④⑦⑧⑩⑪ 뼈대: skeleton 메타 + 안내 문구
  for (const id of ['tojeong', 'salpuri', 'taegil', 'career', 'face']) {
    const r = menu(id, pageContext);
    eq(r.meta.skeleton, true, `${id} skeleton`);
    includes(r.badges.join(' '), '뼈대', `${id} 뼈대 배지`);
  }
  // ⑪ 관상은 5문답
  const face = menu('face', pageContext);
  const q = face.blocks.find((b) => b.type === 'list');
  eq(q.items.length, 5, '관상 5문답');

  // 시각 모름 프로필도 모든 메뉴가 오류 없이 동작
  const unknownCtx = { me: UNKNOWN, other: OTHER, date: '2026-12-30', storage: mockStorage };
  for (const id of MENU_IDS) {
    if (id === 'compat' || id === 'archive') continue;
    const r = menu(id, unknownCtx);
    eq(lintMenuResult(r).length, 0, `시각 모름 ${id} lint`);
  }
  // 성별 없는 프로필: luck 메뉴는 대운만 비우고 정상 반환
  const noGender = menu('luck', { me: UNKNOWN, date: '2026-12-30' });
  eq(lintMenuResult(noGender).length, 0, '성별 없음 luck lint');
  includes(noGender.badges.join(' '), '대운은 성별 정보 필요', '성별 없음 배지');

  // 없는 메뉴 id는 한국어 오류
  throwsKorean(() => menu('not-a-menu', pageContext), '없는 메뉴', '없는 메뉴 id');

  return 'chart·luck·newyear·today·compat·luckyNumber·archive·뼈대 5개 모두 계약 충족';
});

// ═════════════════════════════ 문구 품질 · 금지 표현 · 문장 길이 ═════════════════════════════
group('문구 품질 (04)');

test('LINT-1', '금지 표현 0건 · 문장 80자 이하 · 해요체 — 메뉴 12개 × 3명식', () => {
  const storages = makeMockStorage();
  const profiles = [
    { me: SAMPLE, other: OTHER },
    { me: UNKNOWN, other: OTHER },
    { me: FEMALE, other: SAMPLE },
  ];
  let checked = 0;
  let maxLen = 0;
  let longest = '';
  const sentenceLens = [];
  const issues = [];
  for (const p of profiles) {
    for (const id of MENU_IDS) {
      const ctx = { me: p.me, other: p.other, date: '2026-12-30', storage: storages };
      if (id === 'compat' && !p.other) continue;
      const r = menu(id, ctx);
      const fs = lintMenuResult(r);
      if (fs.length) issues.push(...fs.map((x) => `${id}:${x.kind}:${x.text}`));
      checked += 1;
      // 길이 통계
      const texts = [...r.summary3];
      const walk = (v) => {
        if (typeof v === 'string') texts.push(v);
        else if (Array.isArray(v)) v.forEach(walk);
        else if (v && typeof v === 'object') Object.values(v).forEach(walk);
      };
      walk(r.blocks);
      for (const t of texts) {
        for (const s of t.split(/(?<=[.!?])\s+|\n+/).map((x) => x.trim()).filter(Boolean)) {
          sentenceLens.push(s.length);
          if (s.length > maxLen) { maxLen = s.length; longest = s; }
        }
      }
    }
  }
  eq(issues.length, 0, `lint issues: ${JSON.stringify(issues.slice(0, 5))}`);
  assert(maxLen <= MAX_SENTENCE_LEN, `최대 문장 길이 ${maxLen} > ${MAX_SENTENCE_LEN}: ${longest}`);
  const avg = sentenceLens.reduce((a, b) => a + b, 0) / sentenceLens.length;
  const inRange = sentenceLens.filter((n) => n >= 60 && n <= 80).length;
  return `MenuResult ${checked}건 · 문장 ${sentenceLens.length}개 · 최대 ${maxLen}자 · 평균 ${avg.toFixed(1)}자 · 60~80자 문장 ${inRange}개(${((inRange / sentenceLens.length) * 100).toFixed(0)}%)`;
});

test('LINT-2', '금지 표현 필터 자체 검증 — 규격 위반 문구를 실제로 잡아낸다', () => {
  const bads = ['올해 반드시 큰 병이 온다', '이대로 두면 큰일이 난다', '주식을 사라', '점신PRO 결제', '액땜이 필요해요'];
  for (const b of bads) {
    assert(FORBIDDEN_PATTERNS.some((p) => p.test(b)), `금지 문구를 잡지 못함: ${b}`);
  }
  const long = '가'.repeat(81) + '요.';
  const issues = lintText([long]);
  assert(issues.some((i) => i.kind === 'too_long'), '81자 문장을 잡아야 함');
  const tone = lintText(['이 문장은 해요체가 아니고 서술체로 끝납니다.']);
  assert(tone.some((i) => i.kind === 'tone'), '서술체를 잡아야 함');
  return `금지 패턴 ${FORBIDDEN_PATTERNS.length}종 · 예시 ${bads.length}건 모두 차단 · 길이·해요체 검출 확인`;
});

test('LINT-3', '점신 고유 명칭·전화상담·코인·전면광고·APP 잠금 없음', () => {
  const banned = ['소원담벼락', '고민구슬', '점신PRO', '럭키버스', '행운패스', '소원카드', '전화상담', '코인 충전', '전면광고', '앱 잠금', 'APP 잠금'];
  const all = [];
  const storages = makeMockStorage();
  for (const id of MENU_IDS) {
    if (id === 'compat') all.push(menu(id, { me: SAMPLE, other: OTHER, date: '2026-12-30', storage: storages }));
    else if (id === 'archive') all.push(menu(id, { me: SAMPLE, date: '2026-12-30', storage: storages }));
    else all.push(menu(id, { me: SAMPLE, date: '2026-12-30', storage: storages }));
  }
  const text = JSON.stringify(all.map((r) => ({ summary3: r.summary3, blocks: r.blocks, badges: r.badges, disclaimers: r.disclaimers, next: r.next })));
  for (const b of banned) assert(!text.includes(b), `금지 요소 발견: ${b}`);
  // 잠금/유료 안내 없음
  assert(!/(구독|유료 전용|결제 후|잠금 상태)/.test(text), '잠금·결제 안내 없음');
  return `메뉴 12개 출력에서 금지 명칭·상술 ${banned.length}종 0건`;
});

// ═════════════════════════════ 서버 전송 0건 · 의존성 ═════════════════════════════
group('정적 검사 · 서버 전송 0건 · 패키지');

function listFiles(dir, ext) {
  const out = [];
  if (!existsSync(dir)) return out;
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) out.push(...listFiles(full, ext));
    else if (!ext || full.endsWith(ext)) out.push(full);
  }
  return out;
}

function stripComments(src) {
  return src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');
}

const NETWORK_PATTERNS = [
  { name: 'fetch()', re: /\bfetch\s*\(/ },
  { name: 'XMLHttpRequest', re: /XMLHttpRequest/ },
  { name: 'WebSocket', re: /WebSocket/ },
  { name: 'EventSource', re: /EventSource/ },
  { name: 'sendBeacon', re: /sendBeacon/ },
  { name: 'navigator.*', re: /\bnavigator\s*\./ },
  { name: 'axios', re: /\baxios\b/ },
  { name: '$.ajax', re: /\$\.ajax/ },
  { name: 'new Image()', re: /new\s+Image\s*\(/ },
  { name: 'importScripts()', re: /importScripts\s*\(/ },
  { name: 'dynamic import()', re: /\bimport\s*\(/ },
  { name: 'script src', re: /createElement\s*\(\s*['"]script['"]\s*\)/ },
  { name: 'http(s) URL in code', re: /['"]https?:\/\// },
];

test('SEC-1', '서버 전송 코드 0건 — saju/js/*.js (vendor 포함) 정적 스캔', () => {
  const files = listFiles(join(SAJU_ROOT, 'js'), '.js');
  assert(files.length >= 5, `js 파일 수 ${files.length}`);
  const hits = [];
  for (const f of files) {
    const code = stripComments(readFileSync(f, 'utf8'));
    for (const p of NETWORK_PATTERNS) {
      if (p.re.test(code)) hits.push(`${relative(SAJU_ROOT, f)}: ${p.name}`);
    }
  }
  eq(hits.length, 0, `네트워크 코드 발견: ${JSON.stringify(hits)}`);
  return `${files.length}개 파일 · 금지 API ${NETWORK_PATTERNS.length}종 0건 · 외부 URL 0건`;
});

test('SEC-2', '저장은 localStorage만 — saju-menus.js 외 파일에서 localStorage 0건', () => {
  const files = listFiles(join(SAJU_ROOT, 'js'), '.js');
  const hits = [];
  for (const f of files) {
    const code = stripComments(readFileSync(f, 'utf8'));
    const isMenus = relative(SAJU_ROOT, f) === join('js', 'saju-menus.js');
    const count = (code.match(/localStorage/g) || []).length;
    if (!isMenus && count > 0) hits.push(`${relative(SAJU_ROOT, f)}: ${count}`);
  }
  eq(hits.length, 0, `menus 외 localStorage 사용: ${JSON.stringify(hits)}`);
  const menusCode = stripComments(readFileSync(join(SAJU_ROOT, 'js', 'saju-menus.js'), 'utf8'));
  assert(menusCode.includes('globalThis.localStorage'), 'menus는 globalThis.localStorage만 사용');
  assert(!/document\.cookie|indexedDB|sessionStorage/.test(menusCode), 'cookie/indexedDB/sessionStorage 미사용');
  return 'localStorage 사용 파일: js/saju-menus.js 1개 · cookie·indexedDB·sessionStorage 0건';
});

test('SEC-3', 'manseryeok 2.0.0 외 의존성 0 · lunar-javascript 미사용', () => {
  const pkg = JSON.parse(readFileSync(join(SAJU_ROOT, 'package.json'), 'utf8'));
  eq(Object.keys(pkg.dependencies).join(','), 'manseryeok', 'dependencies');
  eq(pkg.dependencies.manseryeok, '2.0.0', 'manseryeok 버전 고정');
  const lock = JSON.parse(readFileSync(join(SAJU_ROOT, 'package-lock.json'), 'utf8'));
  const pkgs = Object.keys(lock.packages || {}).filter((k) => k.startsWith('node_modules/'));
  eq(pkgs.join(','), 'node_modules/manseryeok', 'lock 의존성');
  assert(!JSON.stringify(lock).includes('lunar-javascript'), 'package-lock에 lunar-javascript 없음');
  // dist 코드에서 lunar-javascript를 require/import 하지 않음 (주석 언급만 존재)
  const distFiles = listFiles(join(SAJU_ROOT, 'node_modules', 'manseryeok', 'dist'), '.js');
  for (const f of distFiles) {
    const code = stripComments(readFileSync(f, 'utf8'));
    assert(!/lunar-javascript/.test(code), `dist 코드에서 lunar-javascript 참조: ${relative(SAJU_ROOT, f)}`);
  }
  const installed = JSON.parse(readFileSync(join(SAJU_ROOT, 'node_modules', 'manseryeok', 'package.json'), 'utf8'));
  eq(installed.version, '2.0.0', '설치된 manseryeok 버전');
  eq(installed.license, 'MIT', 'manseryeok 라이선스');
  assert(!installed.dependencies, 'manseryeok 런타임 의존성 0');
  // 벤더 번들도 외부 import 없음
  const vendorCode = stripComments(readFileSync(join(SAJU_ROOT, 'js', 'vendor', 'manseryeok-2.0.0.esm.js'), 'utf8'));
  assert(!/\bimport\s+.*\bfrom\s+['"]/.test(vendorCode), 'vendor 번들에 외부 import 없음');
  assert(!/\brequire\s*\(/.test(vendorCode.replace(/__require\s*\(/g, '')), 'vendor 번들에 Node require 없음');
  return `deps: manseryeok@2.0.0(MIT) 단일 · lunar-javascript 0건 · vendor는 자체 완결 ESM`;
});

test('PKG-1', '벤더 ESM 번들 = npm manseryeok@2.0.0 동일 결과', () => {
  const require = createRequire(import.meta.url);
  const npmPath = join(SAJU_ROOT, 'node_modules', 'manseryeok', 'dist', 'index.js');
  const npm = require(npmPath);
  const info = { year: SAMPLE_INPUT.year, month: SAMPLE_INPUT.month, day: SAMPLE_INPUT.day, hour: SAMPLE_INPUT.hour, minute: SAMPLE_INPUT.minute, gender: 'male', trueSolarTime: { longitude: 126.978 } };
  const a = vendor.calculateFourPillars(info);
  const b = npm.calculateFourPillars(info);
  eq(a.toString(), b.toString(), 'calculateFourPillars 결과');
  eq(JSON.stringify(a.tenGods), JSON.stringify(b.tenGods), 'tenGods');
  eq(a.voidBranches.join(''), b.voidBranches.join(''), 'voidBranches');
  eq(vendor.getSolarTerm(2026, 2).date.toISOString(), npm.getSolarTerm(2026, 2).date.toISOString(), 'getSolarTerm');
  eq(JSON.stringify(vendor.solarToLunar(1997, 2, 8)), JSON.stringify(npm.solarToLunar(1997, 2, 8)), 'solarToLunar');
  // 번들 크기 · 의존성
  const size = readFileSync(join(SAJU_ROOT, 'js', 'vendor', 'manseryeok-2.0.0.esm.js')).length;
  return `vendor ${size} bytes · npm@2.0.0과 사주·십신·공망·절기·음력 동일`;
});

// ═════════════════════════════ 출력 스키마 · 결정성 ═════════════════════════════
group('출력 스키마 · 결정성');

test('SCHEMA-1', 'SajuOutput 스키마 — 03 필수 키 + 확장 meta', () => {
  const o = SAMPLE;
  for (const k of ['year', 'month', 'day', 'hour']) {
    const p = o.pillars[k];
    for (const f of ['stem', 'branch', 'hanja', 'kor', 'element', 'yinYang', 'tenGodStem', 'tenGodBranch']) {
      assert(f in p, `pillars.${k}.${f}`);
    }
    assert(p.hiddenStems.length >= 2, `hiddenStems ${k}`);
    assert(p.twelveStage, `twelveStage ${k}`);
  }
  for (const f of ['wood', 'fire', 'earth', 'metal', 'water', 'dominant', 'lacking']) assert(f in o.elements, `elements.${f}`);
  assert(Array.isArray(o.voidBranches) && o.voidBranches.length === 2, 'voidBranches 2글자');
  eq(o.luckPillars.direction, 'forward', 'luckPillars.direction');
  eq(o.luckPillars.items.length, 10, 'manseryeok 대운 10개(compute 출력)');
  for (const f of ['engine', 'solarDate', 'lunarDate', 'appliedTimezoneNote', 'nearBoundaryWarning', 'convention', 'input', 'computedAt']) {
    assert(f in o.meta, `meta.${f}`);
  }
  eq(o.meta.engine, 'manseryeok@2.0', 'meta.engine');
  eq(ENGINE_VERSION, '2.0.0', 'ENGINE_VERSION');
  eq(SCHEMA_VERSION, 'saju-1', 'SCHEMA_VERSION');
  eq(o.meta.convention.dayBoundary, 'midnight', '기본 dayBoundary=midnight');
  eq(o.meta.convention.yearBoundary, 'ipchun', 'yearBoundary=ipchun');
  // 시간 미상이면 luckPillars는 성별 있어도 계산 가능하지만, 시주는 null
  const u = compute({ ...UNKNOWN_INPUT, gender: 'male' });
  eq(u.pillars.hour, null, '시각 미상 시주 null');
  assert(u.luckPillars !== null, '시각 미상 + 성별 → 대운 계산');
  const lkU = luck(u, { year: 2027 });
  eq(lkU.precision, 'day', '시각 미상 precision=day');
  return `필수 키 OK · 4기둥+지장간/십이운성 · void ${o.voidBranches.join('')} · 기본 dayBoundary=midnight`;
});

test('SCHEMA-2', '결정성 — 같은 입력 → 같은 출력 (computedAt 제외)', () => {
  const a = compute(SAMPLE_INPUT);
  const b = compute(SAMPLE_INPUT);
  eq(JSON.stringify(cloneWithoutComputedAt(a)), JSON.stringify(cloneWithoutComputedAt(b)), 'compute 결정성');
  const la = luck(SAMPLE, { year: 2027, month: 3 });
  const lb = luck(SAMPLE, { year: 2027, month: 3 });
  delete la.meta.computedAt; delete lb.meta.computedAt;
  eq(JSON.stringify(la), JSON.stringify(lb), 'luck 결정성');
  const ca = compat(SAMPLE, OTHER, 'friend');
  const cb = compat(SAMPLE, OTHER, 'friend');
  delete ca.meta.computedAt; delete cb.meta.computedAt;
  eq(JSON.stringify(ca), JSON.stringify(cb), 'compat 결정성');
  // 십신·십이운성·지장간 표 무결성
  eq(TEN_GODS.length, 10, '십신 10');
  eq(TWELVE_STAGES.length, 12, '십이운성 12');
  eq(twelveStageOf('갑', '해'), '장생', '갑 해 = 장생');
  eq(twelveStageOf('을', '오'), '장생', '을 오 = 장생');
  eq(twelveStageOf('계', '묘'), '장생', '계 묘 = 장생');
  eq(hiddenStemsOf('인').map((h) => h.stem).join(''), '무병갑', '인 지장간 무병갑');
  const rel = relationsBetween({ stem: '갑', branch: '자' }, { stem: '기', branch: '축' });
  assert(rel.some((r) => r.includes('천간합')) && rel.some((r) => r.includes('지육합') || r.includes('육합')), '갑자·기축 천간합+육합');
  return 'compute·luck·compat 결정적 · 십신10·십이운성12·지장간·형충회합 표 확인';
});

// ═════════════════════════════ 계산 예시 ═════════════════════════════
group('계산 예시');

let sampleReport = '';
test('SAMPLE', '1980-03-15 12:00 남, 서울(126.978°) 기준 계산 예시', () => {
  const me = SAMPLE;
  const lk = luck(me, { year: 2027, month: 12 });
  const line1 = `사주 ${['year', 'month', 'day', 'hour'].map((k) => `${me.pillars[k].kor}(${me.pillars[k].hanja})`).join(' ')}`;
  const line2 = `오행 목${me.elements.wood} 화${me.elements.fire} 토${me.elements.earth} 금${me.elements.metal} 수${me.elements.water} · 과다 ${me.elements.dominant.join('·') || '없음'} · 부족 ${me.elements.lacking.join('·') || '없음'} · 공망 ${me.voidBranches.join('·')}`;
  const line3 = `대운 ${lk.directionBasis} · 대운수 ${lk.startAgeYears}년 ${lk.startAgeMonths}개월 ${lk.startAgeDays}일 · 시작 ${lk.startDate} · 첫 대운 ${lk.pillars[0].kor}(${lk.pillars[0].hanja})`;
  const line4 = `2027 정미년: 세운 ${lk.years.find((y) => y.year === 2027).kor} ${lk.years.find((y) => y.year === 2027).tenGod} · 현재 대운 ${lk.pillars.find((p) => p.index === lk.currentDaYunIndex).kor} · 12월 축월 ${lk.months[11].kor} ${lk.months[11].tenGod}`;
  sampleReport = [line1, line2, line3, line4].join('\n');
  eq(line1, '사주 경신(庚申) 기묘(己卯) 정해(丁亥) 병오(丙午)', '샘플 사주');
  eq(me.voidBranches.join('·'), '오·미', '샘플 공망');
  eq(me.meta.lunarDate, '1980-01-29', '샘플 음력');
  eq(lk.startDate, '1987-01-16', '샘플 대운 시작일');
  eq(lk.months.length, 12, '샘플 월운 12');
  return sampleReport.replace(/\n/g, ' | ');
});

// ═════════════════════════════ 출력 ═════════════════════════════

const pad = (s, n) => String(s).padEnd(n, ' ');
let lastGroup = '';
console.log('\n════════════════════════════════════════════════════════════════════════');
console.log(' 한밤사주 계산 엔진 검증 — verify-saju.mjs');
console.log('════════════════════════════════════════════════════════════════════════');
for (const r of results) {
  if (r.group !== lastGroup) {
    console.log(`\n── ${r.group} ──`);
    lastGroup = r.group;
  }
  const mark = r.pass ? 'PASS' : 'FAIL';
  console.log(`${pad(r.id, 11)} ${mark}  ${r.name}`);
  if (r.detail) console.log(`${' '.repeat(17)}${r.detail}`);
}
const passed = results.filter((r) => r.pass).length;
const failed = results.filter((r) => !r.pass);
console.log('\n────────────────────────────────────────────────────────────────────────');
console.log(`결과: ${passed}/${results.length} PASS${failed.length ? ` · ${failed.length} FAIL` : ''}`);
if (failed.length) {
  console.log('실패 목록:');
  for (const f of failed) console.log(` - ${f.id} ${f.name}: ${f.detail}`);
}
console.log('\n[계산 예시] 1980-03-15 12:00 남, 서울 126.978°');
console.log(sampleReport);
console.log('\n[파일]');
for (const rel of ['js/saju-engine.js', 'js/saju-extra.js', 'js/saju-luck.js', 'js/saju-menus.js', 'tests/verify-saju.mjs', 'docs/engine-api.md']) {
  const p = join(SAJU_ROOT, rel);
  if (existsSync(p)) {
    const buf = readFileSync(p);
    console.log(` ${rel.padEnd(28)} ${String(buf.length).padStart(7)} bytes`);
  } else {
    console.log(` ${rel.padEnd(28)} (없음)`);
  }
}
console.log('');

process.exitCode = failed.length ? 1 : 0;
