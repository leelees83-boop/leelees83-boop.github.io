/* saju-flow.js — 날짜별 흐름 점수 (2026-12-30 님 작업지시서 19 §3).
   날짜의 일진 간지 × 내 사주(일간·오행·일지)를 맞대어 전체·재물·연애·건강 네 줄 점수를 내.
   엔진(saju-engine·saju-extra·vendor)은 불러만 쓰고 고치지 않아. 계산은 전부 기기 안, 바깥 전송 0건, 무작위 없음.

   산식 (원점수 raw → 점수 0~100):
   - 일간 기준 십신: 일진 천간 십신(가중 1) + 일진 지지 정기 십신(가중 0.5)
   - 재물 = 재성(정재 3 · 편재 2.5) + 식신 2 · 상관 1 − 겁재 2 · 비견 1.5 (+ 일지와 합 1, 충 −1)
   - 연애 = 관성(정관 3 · 편관 2) + 정인 0.5 + 도화(일진 지지가 내 도화 자리) 2.5 + 일지와 합 2 − 충 2 − 형·파·해 1
   - 건강 = 기본 1 + 없는 오행을 채우면 +2(글자마다) · 많은 오행을 더하면 −1.5 · 많은 오행을 덜어 주는(설기) 오행 +1 · 일지와 합 +0.5 · 충 −2.5 · 형·파·해 −1.5
   - 전체 = 재물 0.35 + 연애 0.35 + 건강 0.3 + 십이운성(장생·관대·건록·제왕 +1 / 병·사·묘·절 −1) + 합 +1 · 충 −1
   - 점수 = 50 + raw × SCALE, 5~95로 자름 → 앞뒤 날과 SMOOTH 비율로 섞어 부드러운 곡선(바이오리듬처럼)
   값은 모두 아래 상수에 모아 둠 — 야야가 바꿔 써. */

import { getTenGod, getHeavenlyStemElement, getEarthlyBranchElement } from './vendor/manseryeok-2.0.0.esm.js';
import { relationsBetween, hiddenStemsOf, twelveStageOf, SINSAL_TARGETS, JIJI_SAMHAP } from './saju-extra.js';
import { cardOfDate } from './saju-60gapja.js';

export const AXES = Object.freeze([
  { id: 'all', label: '전체 흐름' },
  { id: 'money', label: '재물' },
  { id: 'love', label: '연애' },
  { id: 'health', label: '건강' },
]);

export const SCALE = 9;            // raw 1점 = 9점
export const SMOOTH = [0.25, 0.5, 0.25]; // 어제 · 오늘 · 내일 섞는 비율
export const GOOD = 70;            // 이 점수 넘고 앞뒤보다 높으면 '좋은 날' 금빛 점
export const LOW = 35;             // 이 점수 아래는 '쉬어 가는 날'

const MONEY_TG = { 정재: 3, 편재: 2.5, 식신: 2, 상관: 1, 겁재: -2, 비견: -1.5 };
const LOVE_TG = { 정관: 3, 편관: 2, 정인: 0.5 };
const STAGE_UP = ['장생', '관대', '건록', '제왕'];
const STAGE_DOWN = ['병', '사', '묘', '절'];
const EL_KEY = { 목: 'wood', 화: 'fire', 토: 'earth', 금: 'metal', 수: 'water' };
const KEY_EL = { wood: '목', fire: '화', earth: '토', metal: '금', water: '수' };
const GEN = { 목: '화', 화: '토', 토: '금', 금: '수', 수: '목' }; // 상생: 앞이 뒤를 생함
const HEALTH_BASE = 1;

/** 행동 한 줄 (해요체 · lintText 통과 · 80자 이하). 같은 날엔 늘 같은 문장(카드 번호로 고름) */
export const LINES = Object.freeze({
  all: [
    '오늘은 미뤄 둔 일 하나를 시작하기 좋은 기운이에요.',
    '오늘은 마음먹은 일을 소리 내어 말해 보기 좋은 날이에요.',
    '오늘은 새 약속을 잡기 좋은 흐름이에요.',
  ],
  money: [
    '오늘은 가계부를 정리하고 작은 저축을 시작하기 좋은 기운이에요.',
    '오늘은 일의 값을 또렷하게 말해 보기 좋은 날이에요.',
    '오늘은 쌓아 둔 일을 마무리해 결실을 챙기기 좋은 흐름이에요.',
  ],
  love: [
    '오늘은 고백하기 좋은 기운이에요.',
    '오늘은 먼저 안부를 건네기 좋은 날이에요.',
    '오늘은 함께 걷자고 말해 보기 좋은 흐름이에요.',
  ],
  health: [
    '오늘은 가볍게 걷고 일찍 잠들기 좋은 기운이에요.',
    '오늘은 물을 자주 마시고 몸을 풀어 주기 좋은 날이에요.',
    '오늘은 새 운동을 가볍게 시작해 보기 좋은 흐름이에요.',
  ],
  low: [
    '오늘은 속도를 늦추고 한 가지에만 집중해 보세요.',
    '오늘은 큰 결정은 하루 미루고 숨을 고르는 날로 써 보세요.',
  ],
});

function mainHidden(branch) {
  const h = hiddenStemsOf(branch);
  return h.length ? h[h.length - 1].stem : null;
}

function samhapKey(branch) {
  for (const s of JIJI_SAMHAP) {
    const key = s.group.join('');
    if (s.group.includes(branch) && key in SINSAL_TARGETS) return key;
  }
  return null;
}

/** 내 사주에서 미리 한 번만 뽑아 두는 값 */
export function profileOf(me) {
  const p = me.pillars;
  const dohwa = new Set();
  for (const b of [p.year.branch, p.day.branch]) {
    const k = samhapKey(b);
    if (k) dohwa.add(SINSAL_TARGETS[k].도화);
  }
  const counts = me.elements || {};
  // lacking/dominant 는 'wood' 같은 키일 수도, '목' 일 수도 있어 dayRaw 에서 둘 다 봐
  const lacking = new Set(counts.lacking || []);
  const dominant = new Set(counts.dominant || []);
  // 많은 오행의 기운을 덜어 주는(그 오행이 생하는) 오행 = 설기 → 건강 +1
  const drain = new Set([...dominant].map((e) => GEN[KEY_EL[e] || e]).filter(Boolean));
  return { dayStem: p.day.stem, dayPillar: { stem: p.day.stem, branch: p.day.branch }, dohwa, lacking, dominant, drain };
}

/** 하루 원점수 */
export function dayRaw(prof, stem, branch) {
  const tg1 = getTenGod(prof.dayStem, stem);
  const hs = mainHidden(branch);
  const tg2 = hs ? getTenGod(prof.dayStem, hs) : null;
  const rel = relationsBetween({ stem, branch }, prof.dayPillar).join(' ');
  const hap = /합/.test(rel) ? 1 : 0;
  const chung = /충/.test(rel) ? 1 : 0;
  const harm = /지지형|지지파|지지해/.test(rel) ? 1 : 0;

  const money = (MONEY_TG[tg1] || 0) + 0.5 * (MONEY_TG[tg2] || 0) + hap - chung;
  const love = (LOVE_TG[tg1] || 0) + 0.5 * (LOVE_TG[tg2] || 0) + (prof.dohwa.has(branch) ? 2.5 : 0) + 2 * hap - 2 * chung - harm;

  let health = HEALTH_BASE - 2.5 * chung - 1.5 * harm + 0.5 * hap;
  for (const el of [getHeavenlyStemElement(stem), getEarthlyBranchElement(branch)]) {
    const k = EL_KEY[el];
    if (prof.lacking.has(el) || prof.lacking.has(k)) health += 2;
    else if (prof.dominant.has(el) || prof.dominant.has(k)) health -= 1.5;
    else if (prof.drain.has(el)) health += 1;
  }

  const stage = twelveStageOf(prof.dayStem, branch);
  const all = 0.35 * money + 0.35 * love + 0.3 * health + (STAGE_UP.includes(stage) ? 1 : STAGE_DOWN.includes(stage) ? -1 : 0) + hap - chung;
  return { all, money, love, health, tenGod: tg1, stage, relation: rel };
}

const clamp = (v) => Math.max(5, Math.min(95, v));

function ymd(d) {
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}

/**
 * 연속된 날짜의 흐름 (시작일부터 days일).
 * @returns {Array<{date: Date, ymd: string, card, raw, scores: {all, money, love, health}}>}
 */
export function flowSeries(me, start, days) {
  const prof = profileOf(me);
  const s = start instanceof Date ? new Date(start.getFullYear(), start.getMonth(), start.getDate()) : new Date(start + 'T00:00:00');
  const list = [];
  // 앞뒤 하루씩 더 계산해 섞기
  for (let i = -1; i <= days; i++) {
    const d = new Date(s.getFullYear(), s.getMonth(), s.getDate() + i);
    const card = cardOfDate(d);
    const stem = card.kor[0], branch = card.kor[1];
    list.push({ date: d, ymd: ymd(d), card, raw: dayRaw(prof, stem, branch) });
  }
  const out = [];
  for (let i = 1; i <= days; i++) {
    const a = list[i - 1], b = list[i], c = list[i + 1];
    const scores = {};
    for (const ax of AXES) {
      const v = SMOOTH[0] * a.raw[ax.id] + SMOOTH[1] * b.raw[ax.id] + SMOOTH[2] * c.raw[ax.id];
      scores[ax.id] = Math.round(clamp(50 + v * SCALE));
    }
    out.push({ date: b.date, ymd: b.ymd, card: b.card, raw: b.raw, scores });
  }
  return out;
}

/** 좋은 날: GOOD 넘고 앞뒤 날보다 높은 날 */
export function goodDays(series, axis = 'all') {
  const out = [];
  for (let i = 0; i < series.length; i++) {
    const v = series[i].scores[axis];
    const p = i > 0 ? series[i - 1].scores[axis] : -1;
    const n = i < series.length - 1 ? series[i + 1].scores[axis] : -1;
    if (v >= GOOD && v >= p && v >= n) out.push(i);
  }
  return out;
}

/** 그날 행동 한 줄 */
export function actionLine(day, axis = 'all') {
  const v = day.scores[axis];
  const pool = v < LOW ? LINES.low : LINES[axis] || LINES.all;
  return pool[(day.card.no - 1) % pool.length];
}

export default { AXES, SCALE, SMOOTH, GOOD, LOW, LINES, profileOf, dayRaw, flowSeries, goodDays, actionLine };
