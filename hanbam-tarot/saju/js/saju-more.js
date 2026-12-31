/**
 * 한밤사주 — '준비 중'이던 메뉴 엔진 (saju-more.js, 2026-12-31 님 "준비중 서비스 벤치마크해서 엔진 만들어 붙이기" + "시안 없이 바로 붙이기")
 *
 * 메뉴 7개: tojeong(토정비결) · move(이사 날짜) · goodday(좋은 날) · dream(꿈 풀이)
 *          · day_deep(일 심화) · month_deep(월운 상세) · year_deep(연운 상세)
 * 돌려주는 모양은 saju-menus.js 의 MenuResult 와 같아 (summary3 · blocks · next · badges · disclaimers · meta).
 * 계산은 기존 엔진(saju-engine · saju-extra · saju-flow · 만세력 번들) 위에서만 하고, 그 파일들은 고치지 않아.
 * 풀이 문장은 전부 한밤사주가 새로 쓴 것. 다른 서비스의 이름·문구는 쓰지 않아. 적중·단정·겁주는 말 없음.
 * 새 블록 'cards' : { type:'cards', title, items:[{ no, label, text }] } → 60갑자 카드 그림으로 그려 (home-ui.js).
 */
import { solarToLunar, lunarToSolar, getTenGod } from './vendor/manseryeok-2.0.0.esm.js';
import {
  monthGanjiOf, yearGanjiOfSajuYear, termInstantMs, MONTH_START_TERM, MONTH_KOR, sajuYearOfSolarDate, conventionBadges,
} from './saju-engine.js';
import { TEN_GOD_INFO, relationsBetween, twelveStageOf, ELEMENT_GENERATES, ELEMENT_CONTROLS } from './saju-extra.js';
import { cardOfDate, cardOfPillar } from './saju-60gapja.js';
import { flowSeries } from './saju-flow.js';
import { DISCLAIMERS } from './saju-menus.js';

const STEMS = ['갑', '을', '병', '정', '무', '기', '경', '신', '임', '계'];
const BRANCHES = ['자', '축', '인', '묘', '진', '사', '오', '미', '신', '유', '술', '해'];
const STEM_EL = { 갑: '목', 을: '목', 병: '화', 정: '화', 무: '토', 기: '토', 경: '금', 신: '금', 임: '수', 계: '수' };
const BRANCH_EL = { 자: '수', 축: '토', 인: '목', 묘: '목', 진: '토', 사: '화', 오: '화', 미: '토', 신: '금', 유: '금', 술: '토', 해: '수' };
const WD = ['일', '월', '화', '수', '목', '금', '토'];
const pad = (n) => String(n).padStart(2, '0');
const ymd = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const md = (d) => (d.getMonth() + 1) + '/' + d.getDate() + ' ' + WD[d.getDay()];
const dateOf = (s) => (s instanceof Date ? new Date(s.getFullYear(), s.getMonth(), s.getDate()) : new Date(String(s) + 'T00:00:00'));
const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);

function todayDate() { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate()); }
function requireMe(ctx) {
  if (!ctx || !ctx.me || !ctx.me.pillars) throw new RangeError('먼저 생년월일을 넣고 내 사주 펼치기를 눌러 줘.');
  return ctx.me;
}
function nowIso() {
  const d = new Date(Date.now() + 9 * 36e5);
  return d.toISOString().replace('Z', '+09:00');
}
function wrap(id, summary3, blocks, next, badges, meta, me) {
  return {
    menu: id, summary3, blocks, next, badges: badges.concat(me ? conventionBadges(me) : []),
    disclaimers: [...DISCLAIMERS],
    meta: Object.assign({ engine: 'manseryeok@2.0', engineSchema: 'saju-1', schemaVersion: '1.0', module: 'saju-more@1', computedAt: nowIso() }, meta || {}),
  };
}

/* 그날의 간지 */
function dayGanji(d) { const c = cardOfDate(d); return { stem: c.kor[0], branch: c.kor[1], kor: c.kor, no: c.no, card: c }; }
/* 그날이 속한 절기월 */
function sajuMonth(d) {
  const sy = sajuYearOfSolarDate(d.getFullYear(), d.getMonth() + 1, d.getDate());
  const t = Date.UTC(d.getFullYear(), d.getMonth(), d.getDate(), 3);
  let mo = 1;
  for (let m = 1; m <= 12; m++) if (termInstantMs(m === 12 ? sy + 1 : sy, MONTH_START_TERM[m - 1]) <= t) mo = m;
  return { sajuYear: sy, mo, g: monthGanjiOf(sy, mo) };
}
function monthStartDate(sy, mo) {
  const ms = termInstantMs(mo === 12 ? sy + 1 : sy, MONTH_START_TERM[mo - 1]) + 9 * 36e5;
  const u = new Date(ms); return new Date(u.getUTCFullYear(), u.getUTCMonth(), u.getUTCDate());
}

/* ───────── 건제 12신: 절기월 지지와 그날 지지의 거리로 정하는 전통 날 표 ───────── */
const JIANCHU = ['건', '제', '만', '평', '정', '집', '파', '위', '성', '수', '개', '폐'];
const JIANCHU_LINE = {
  건: '새로 세우는 날', 제: '묵은 것을 치우는 날', 만: '가득 차는 날', 평: '고르게 평평한 날', 정: '자리를 정하는 날', 집: '붙잡아 지키는 날',
  파: '깨지기 쉬운 날', 위: '조심조심 건너는 날', 성: '이루어지는 날', 수: '거두어들이는 날', 개: '문이 열리는 날', 폐: '문을 닫는 날',
};
function jianchu(d) {
  const mb = sajuMonth(d).g.branch, db = dayGanji(d).branch;
  return JIANCHU[(BRANCHES.indexOf(db) - BRANCHES.indexOf(mb) + 12) % 12];
}
/* 손 없는 날: 음력 날짜 끝자리가 9·0 인 날 */
function lunarOf(d) { try { return solarToLunar(d.getFullYear(), d.getMonth() + 1, d.getDate()); } catch (_) { return null; } }
function sonEopNeun(l) { return !!l && (l.day % 10 === 9 || l.day % 10 === 0); }

const CHEONEUL = { 갑: ['축', '미'], 을: ['자', '신'], 병: ['해', '유'], 정: ['해', '유'], 무: ['축', '미'], 기: ['자', '신'], 경: ['축', '미'], 신: ['인', '오'], 임: ['묘', '사'], 계: ['묘', '사'] };

/* 내 원국과 그날의 결 */
function personal(me, g) {
  const day = me.pillars.day, year = me.pillars.year;
  const rd = relationsBetween({ stem: day.stem, branch: day.branch }, g).join(' ');
  const ry = relationsBetween({ stem: '', branch: year.branch }, { stem: '', branch: g.branch }).join(' ');
  let s = 0; const why = [], warn = [];
  if (/지지충/.test(rd)) { s -= 45; warn.push('내 일지와 부딪히는 날'); }
  if (/지지충/.test(ry)) { s -= 15; warn.push('태어난 해 지지와 부딪히는 날'); }
  if (/지지형/.test(rd)) { s -= 15; warn.push('일지와 긴장이 생기는 날'); }
  if (/지지파|지지해/.test(rd)) s -= 8;
  if (/지지육합/.test(rd)) { s += 22; why.push('내 일지와 손잡는 날'); }
  if (/반합|가합|삼합/.test(rd)) { s += 14; why.push('내 일지와 한 방향으로 모이는 날'); }
  if (/천간합/.test(rd)) { s += 10; why.push('내 일간과 어울리는 날'); }
  if ((CHEONEUL[day.stem] || []).includes(g.branch)) { s += 18; why.push('도움 주는 사람이 가까운 자리(천을귀인)'); }
  return { s, why, warn };
}

const PURPOSE = {
  move: { name: '이사', good: ['성', '개', '정', '만', '제'], bad: ['파', '위', '폐'], son: 14 },
  start: { name: '시작·계약', good: ['성', '개', '정', '건'], bad: ['파', '위', '폐'], son: 0 },
  meet: { name: '만남·약속', good: ['성', '개', '만', '평', '제'], bad: ['파'], son: 0 },
  exam: { name: '시험·발표', good: ['성', '개', '정', '집'], bad: ['파', '폐'], son: 0 },
};

function pickDays(me, from, days, purpose) {
  const P = PURPOSE[purpose];
  const list = [];
  for (let i = 0; i < days; i++) {
    const d = addDays(from, i), g = dayGanji(d), jc = jianchu(d), l = lunarOf(d), p = personal(me, g);
    let s = 50 + p.s;
    const why = p.why.slice(), warn = p.warn.slice();
    if (P.good.includes(jc)) { s += 16; why.unshift(`건제 '${jc}' · ${JIANCHU_LINE[jc]}`); }
    if (P.bad.includes(jc)) { s -= 22; warn.push(`건제 '${jc}' · ${JIANCHU_LINE[jc]}`); }
    const son = sonEopNeun(l);
    if (son && P.son) { s += P.son; why.push('손 없는 날(음력 ' + l.month + '월 ' + l.day + '일)'); }
    list.push({ d, g, jc, l, son, s, why, warn });
  }
  return list;
}
function dayLabel(x) { return md(x.d) + ' · ' + x.g.kor + '일'; }

/* ═════════ 이사 날짜 ═════════ */
function menuMove(ctx) {
  const me = requireMe(ctx);
  const from = ctx.date ? dateOf(ctx.date) : addDays(todayDate(), 1);
  const span = 90;
  const all = pickDays(me, from, span, 'move');
  const best = all.filter((x) => !x.warn.length).sort((a, b) => b.s - a.s || a.d - b.d).slice(0, 5).sort((a, b) => a.d - b.d);
  const avoid = all.filter((x) => x.warn.some((w) => /부딪히는/.test(w)));
  const sonCount = all.filter((x) => x.son).length;
  const top = best.slice().sort((a, b) => b.s - a.s)[0];
  // 달마다 한 곳
  const byMonth = new Map();
  for (const x of all) { const k = x.d.getFullYear() + '-' + (x.d.getMonth() + 1); if (x.warn.length) continue; if (!byMonth.has(k) || byMonth.get(k).s < x.s) byMonth.set(k, x); }
  return wrap('move', [
    `앞으로 ${span}일 가운데 이사하기 편한 날을 다섯 곳 골랐어요.`,
    top ? `가장 결이 고운 날은 ${dayLabel(top)}이에요.` : '눈에 띄게 고운 날이 적어, 무난한 날 위주로 골랐어요.',
    `내 일지와 부딪히는 날 ${avoid.length}곳은 후보에서 뺐어요.`,
  ], [
    { type: 'cards', title: '이사하기 편한 날 다섯 곳', items: best.map((x) => ({ no: x.g.no, label: dayLabel(x), text: x.why.slice(0, 2).join(' · ') || '무난하게 쓸 수 있는 날이에요.' })) },
    { type: 'timeline', title: '달마다 한 곳씩', items: [...byMonth.values()].map((x) => ({ label: (x.d.getMonth() + 1) + '월', text: dayLabel(x), sub: x.why[0] || '무난한 날' })) },
    { type: 'list', title: '피해 가면 좋은 날', items: avoid.slice(0, 6).map((x) => ({ label: dayLabel(x), text: x.warn[0] + '이라 짐 옮기는 날로는 한 번 더 생각해 봐요.' })).concat(avoid.length > 6 ? [{ label: '그 밖에', text: `${avoid.length - 6}곳이 더 있어요.` }] : []) },
    { type: 'text', title: '이렇게 골랐어요', lines: [
      '건제 12신(그날이 그달 안에서 맡은 역할)에서 이루고 여는 날을 앞에 두었어요.',
      `음력 끝자리가 9·0인 '손 없는 날'은 ${sonCount}곳이 있고, 후보를 고를 때 더 얹어 주었어요.`,
      '내 일주와 손잡는 날은 올리고, 부딪히는 날은 뺐어요. 계약·잔금 날짜와 함께 정해 주세요.',
    ] },
  ], { menu: 'goodday', label: '다른 일 좋은 날 고르기' }, ['이사 날짜', `앞으로 ${span}일`, '건제 12신 · 손 없는 날'], { from: ymd(from), days: span }, me);
}

/* ═════════ 좋은 날 (목적별) ═════════ */
function menuGoodday(ctx) {
  const me = requireMe(ctx);
  const purpose = PURPOSE[ctx.purpose] ? ctx.purpose : 'start';
  const P = PURPOSE[purpose];
  const from = ctx.date ? dateOf(ctx.date) : todayDate();
  const span = 60;
  const all = pickDays(me, from, span, purpose);
  const best = all.filter((x) => !x.warn.length).sort((a, b) => b.s - a.s || a.d - b.d).slice(0, 5).sort((a, b) => a.d - b.d);
  const top = best.slice().sort((a, b) => b.s - a.s)[0];
  const week = all.slice(0, 7);
  return wrap('goodday', [
    `${P.name}에 쓰기 좋은 날을 앞으로 ${span}일 안에서 다섯 곳 골랐어요.`,
    top ? `가장 먼저 눈여겨볼 날은 ${dayLabel(top)}이에요.` : '눈에 띄게 고운 날이 적어, 무난한 날 위주로 골랐어요.',
    '이번 주 이레의 결도 아래에 함께 펼쳐 두었어요.',
  ], [
    { type: 'cards', title: `${P.name} 좋은 날 다섯 곳`, items: best.map((x) => ({ no: x.g.no, label: dayLabel(x), text: x.why.slice(0, 2).join(' · ') || '무난하게 쓸 수 있는 날이에요.' })) },
    { type: 'timeline', title: '이번 주 이레', items: week.map((x) => ({ label: md(x.d), text: `${x.g.kor}일 · ${JIANCHU_LINE[x.jc]}`, sub: x.warn[0] || x.why[0] || '', highlight: best.includes(x) })) },
    { type: 'text', title: '이렇게 골랐어요', lines: [
      `${P.name}에는 건제 12신 가운데 ${P.good.map((j) => "'" + j + "'").join('·')} 날을 앞에 두고, ${P.bad.map((j) => "'" + j + "'").join('·')} 날은 뒤로 미뤘어요.`,
      '내 일지와 부딪히는 날은 빼고, 손잡는 날과 천을귀인 날은 올렸어요.',
    ] },
  ], { menu: 'move', label: '이사 날짜 고르기' }, ['좋은 날', P.name, `앞으로 ${span}일`], { purpose, from: ymd(from), days: span }, me);
}

/* ═════════ 토정비결 ═════════
   괘 번호: 상괘(나이+태세수)%8 · 중괘(생월 날수+월건수)%6 · 하괘(생일+일진수)%3, 나머지 0은 끝 숫자로.
   태세수·월건수·일진수 = 그 해 연주 / 그 해 생월의 월주 / 그 해 생일의 일진 간지의 선천수 합.
   풀이 문장은 한밤사주가 새로 쓴 것(옛 괘사 원문을 옮기지 않음). */
const SEONCHEON = { 갑: 9, 기: 9, 자: 9, 오: 9, 을: 8, 경: 8, 축: 8, 미: 8, 병: 7, 신: 7, 인: 7, 정: 6, 임: 6, 묘: 6, 유: 6, 무: 5, 계: 5, 진: 5, 술: 5, 사: 4, 해: 4 };
// '신'은 천간 辛(7)과 지지 申(7)이 같은 7이라 표 하나로 충분해
const sc = (g) => (SEONCHEON[g.stem] || 0) + (SEONCHEON[g.branch] || 0);
function lunarMonthLength(year, month, leap) {
  try {
    const a = lunarToSolar(year, month, 1, !!leap);
    for (const [y, m, lp] of [[year, month, true], [month === 12 ? year + 1 : year, month === 12 ? 1 : month + 1, false]]) {
      if (lp && leap) continue;
      try { const b = lunarToSolar(y, m, 1, lp); const da = Date.UTC(a.year, a.month - 1, a.day), db = Date.UTC(b.year, b.month - 1, b.day); const n = Math.round((db - da) / 864e5); if (n === 29 || n === 30) return n; } catch (_) { /* 윤달 없음 */ }
    }
  } catch (_) { /* fallthrough */ }
  return 30;
}
const SANG = [null,
  { t: '첫 마음이 다시 서는 해', l: '묵혀 둔 계획에 첫발을 떼기 좋은 흐름이에요. 크게 벌이기보다 한 가지를 끝까지 밀어 보면 해 끝에 손에 쥐는 게 있어요.' },
  { t: '사람 덕을 보는 해', l: '혼자 끙끙대던 일이 누군가의 한마디로 풀리기 쉬워요. 먼저 안부를 건네는 쪽이 길을 넓혀요.' },
  { t: '바람이 자주 바뀌는 해', l: '계획이 몇 번 고쳐지기 쉬운 해예요. 고칠 때마다 덜어 내면 오히려 가벼워져요.' },
  { t: '곳간을 채우는 해', l: '들어오고 나가는 셈이 또렷해지는 해예요. 작은 지출을 묶어 두면 해 끝에 남는 몫이 보여요.' },
  { t: '몸과 마음을 고르는 해', l: '속도를 조금 늦추면 오래 가는 해예요. 잠과 밥때를 지키는 것이 가장 큰 밑천이 돼요.' },
  { t: '이름이 알려지는 해', l: '해 온 일이 밖으로 드러나기 쉬운 해예요. 보여 줄 것을 미리 정리해 두면 기회를 놓치지 않아요.' },
  { t: '자리를 옮겨 보는 해', l: '사는 곳·일하는 곳·만나는 사람 가운데 하나가 바뀌기 쉬워요. 바뀌는 쪽으로 몸을 맡겨 봐도 괜찮아요.' },
  { t: '매듭을 짓는 해', l: '오래 끌던 일을 정리하기 좋은 해예요. 끝낸 자리에 다음 해의 씨앗이 남아요.' },
];
const JUNG = [null,
  { t: '일', l: '일에서는 맡은 몫이 늘기 쉬워요. 다 끌어안기보다 나눌 일을 먼저 골라 두면 편해요.' },
  { t: '돈', l: '돈은 크게 한 번보다 작게 여러 번 들어오는 결이에요. 기록해 두면 흐름이 눈에 보여요.' },
  { t: '사람', l: '사람 사이에서는 오래된 인연이 다시 이어지기 쉬워요. 반가운 연락에 먼저 답해 봐요.' },
  { t: '집', l: '집과 가족 쪽에 손볼 일이 생기기 쉬워요. 미뤄 둔 정리를 하면 마음까지 가벼워져요.' },
  { t: '배움', l: '새로 배우는 것이 길을 열어 줘요. 자격이든 취미든 하나를 붙잡아 봐요.' },
  { t: '마음', l: '마음이 앞서는 때가 있어요. 결정은 하룻밤 재운 뒤에 내리면 후회가 적어요.' },
];
const HA = [null,
  { t: '앞으로', l: '마무리는 앞으로 나아가는 쪽이에요. 망설여지면 작은 쪽부터 시작해 봐요.' },
  { t: '곁으로', l: '마무리는 곁을 돌보는 쪽이에요. 가까운 사람과 보내는 시간이 해를 든든하게 해요.' },
  { t: '안으로', l: '마무리는 안을 채우는 쪽이에요. 쉬어 가는 달을 일부러 하나 비워 두면 좋아요.' },
];
const GROUP_MONTH = {
  비겁: '스스로 밀고 나가는 달이에요. 혼자 정할 일은 이달에 정해 봐요.',
  식상: '하고 싶은 말과 만들고 싶은 것이 많아지는 달이에요. 손으로 남겨 보면 좋아요.',
  재성: '돈과 일의 셈이 바빠지는 달이에요. 들고 나는 것을 한 번 적어 봐요.',
  관성: '맡은 자리의 책임이 커지는 달이에요. 약속한 시간을 지키는 것이 힘이 돼요.',
  인성: '배우고 채우는 달이에요. 읽고 쉬는 시간을 아끼지 마요.',
};
function menuTojeong(ctx) {
  const me = requireMe(ctx);
  const target = Number.isInteger(ctx.year) ? ctx.year : todayDate().getFullYear() + (todayDate().getMonth() >= 10 ? 1 : 0); // 11·12월엔 다음 해
  const inp = me.meta && me.meta.input;
  let ly, lm, ld, leap = false;
  if (me.meta && me.meta.lunarDate) { [ly, lm, ld] = me.meta.lunarDate.split('-').map(Number); leap = !!me.meta.lunarIsLeapMonth; }
  else if (inp) { const l = solarToLunar(inp.year, inp.month, inp.day); ly = l.year; lm = l.month; ld = l.day; leap = !!l.isLeapMonth; }
  if (!ly) throw new RangeError('음력 생일을 찾지 못했어요. 생년월일을 다시 확인해 주세요.');
  const age = target - ly + 1; // 세는나이
  const yg = yearGanjiOfSajuYear(target);
  // 그 해 생월(음력)의 월주: 음력 생월 15일이 속한 절기월로 정해
  let mg, dg, birthDayInYear;
  try {
    const mid = lunarToSolar(target, lm, 15, false); const midD = new Date(mid.year, mid.month - 1, mid.day); mg = sajuMonth(midD).g;
    const bd = lunarToSolar(target, lm, Math.min(ld, lunarMonthLength(target, lm, false)), false); birthDayInYear = new Date(bd.year, bd.month - 1, bd.day); dg = dayGanji(birthDayInYear);
  } catch (_) { throw new RangeError('그 해의 음력 날짜를 찾지 못했어요.'); }
  const mlen = lunarMonthLength(ly, lm, leap);
  const sang = ((age + sc(yg)) % 8) || 8;
  const jung = ((mlen + sc(mg)) % 6) || 6;
  const ha = ((ld + sc(dg)) % 3) || 3;
  const code = '' + sang + jung + ha;
  // 열두 달 (그 해 절기월 간지 → 내 일간 기준 십신 무리)
  const dayStem = me.pillars.day.stem;
  const months = [];
  for (let mo = 1; mo <= 12; mo++) {
    const g = monthGanjiOf(target, mo), tg = getTenGod(dayStem, g.stem), grp = (TEN_GOD_INFO[tg] || {}).group || '비겁';
    const rel = relationsBetween({ stem: '', branch: me.pillars.day.branch }, { stem: '', branch: g.branch }).join(' ');
    let note = GROUP_MONTH[grp];
    if (/지지충/.test(rel)) note += ' 큰 결정은 다음 달로 미뤄도 괜찮아요.';
    else if (/지지육합|반합|삼합/.test(rel)) note += ' 손 내미는 사람이 있으면 잡아 봐요.';
    const st = monthStartDate(target, mo);
    months.push({ label: `${mo}월 · ${MONTH_KOR[mo]}`, text: `${g.kor}월 · ${grp}`, sub: `${st.getMonth() + 1}/${st.getDate()}부터`, note });
  }
  const S = SANG[sang], J = JUNG[jung], H = HA[ha];
  return wrap('tojeong', [
    `${target}년 내 괘는 ${code}, '${S.t}'예요.`,
    J.l,
    H.l,
  ], [
    { type: 'cards', title: `${target}년을 여는 세 장`, items: [
      { no: cardOfPillar(yg.kor).no, label: `태세 ${yg.kor} · 상괘 ${sang}`, text: S.t },
      { no: cardOfPillar(mg.kor).no, label: `생월 ${mg.kor} · 중괘 ${jung}`, text: J.t + ' 쪽 이야기' },
      { no: dg.no, label: `생일 ${dg.kor} · 하괘 ${ha}`, text: H.t + ' 마무리' },
    ] },
    { type: 'text', title: `한 해 이야기 · 괘 ${code}`, lines: [S.l, J.l, H.l] },
    { type: 'timeline', title: `${target}년 열두 달`, items: months },
    { type: 'text', title: '괘는 이렇게 뽑았어요', lines: [
      `세는나이 ${age}살 · 음력 생일 ${lm}월 ${ld}일(그달 ${mlen}일)로 계산했어요.`,
      `상괘 = (나이 ${age} + 태세 ${yg.kor} ${sc(yg)}) ÷ 8의 나머지 → ${sang}`,
      `중괘 = (생월 날수 ${mlen} + 월건 ${mg.kor} ${sc(mg)}) ÷ 6의 나머지 → ${jung}`,
      `하괘 = (생일 ${ld} + 일진 ${dg.kor} ${sc(dg)}) ÷ 3의 나머지 → ${ha}`,
      '괘 번호는 전통 방식으로 뽑고, 풀이 문장은 한밤사주가 새로 썼어요. 집안·학파마다 표가 조금씩 달라요.',
    ] },
  ], { menu: 'newyear', label: `${target} 신년운세도 보기` }, ['토정비결', `${target}년`, `괘 ${code}`], { targetYear: target, code }, me);
}

/* ═════════ 꿈 풀이 (낱말 사전) ═════════ */
export const DREAMS = Object.freeze([
  ['물', ['맑은 물', '강', '시냇물', '샘'], '맑은 물은 마음이 정리되고 일이 술술 흐를 조짐으로 읽어요. 흙탕물이었다면 정리할 감정이 남아 있다는 신호예요.'],
  ['바다', ['파도', '바닷가'], '잔잔한 바다는 넓어지는 마음, 거친 파도는 한꺼번에 몰려온 일을 뜻해요. 하나씩 나눠 처리하면 돼요.'],
  ['비', ['소나기', '장마'], '비는 묵은 것을 씻어 내는 꿈이에요. 시원하게 맞았다면 걱정이 걷히는 쪽으로 읽어요.'],
  ['눈', ['함박눈', '눈 내리는'], '하얗게 쌓이는 눈은 새로 시작할 빈 종이예요. 차분히 계획을 다시 세우기 좋은 때예요.'],
  ['불', ['불길', '화재', '불타는'], '활활 타는 불은 기운이 크게 오르는 꿈으로 봐요. 다만 마음이 급해졌다는 뜻도 있어 속도를 살펴 봐요.'],
  ['해', ['태양', '햇빛'], '밝은 해는 드러나고 인정받는 흐름을 뜻해요. 미뤄 둔 발표나 제안을 꺼내 보기 좋아요.'],
  ['달', ['보름달', '달빛'], '둥근 달은 바라던 일이 차오르는 꿈이에요. 가까운 사람과의 관계가 깊어지는 쪽으로도 읽어요.'],
  ['별', ['별빛', '유성'], '별은 작지만 오래가는 바람을 뜻해요. 꿈꾸던 일을 작게라도 다시 시작해 봐요.'],
  ['무지개', [], '무지개는 걱정이 걷힌 뒤의 반가운 소식으로 읽어요. 사람 사이 화해의 꿈이기도 해요.'],
  ['산', ['산에 오르는', '등산'], '산을 오르는 꿈은 목표를 향해 한 걸음씩 가고 있다는 뜻이에요. 정상에 닿았다면 성취의 꿈이에요.'],
  ['꽃', ['꽃밭', '꽃다발'], '활짝 핀 꽃은 기쁜 일과 좋은 인연을 뜻해요. 시든 꽃이라면 쉬어 갈 때라는 신호예요.'],
  ['나무', ['숲', '큰 나무'], '크게 자란 나무는 뿌리가 단단해지는 흐름이에요. 오래 해 온 일이 기반을 잡는 쪽으로 읽어요.'],
  ['돼지', ['멧돼지', '아기 돼지'], '돼지는 예부터 재물과 복이 들어오는 꿈으로 여겨 왔어요. 품에 안았다면 더 반가운 꿈이에요.'],
  ['뱀', ['구렁이', '큰 뱀'], '뱀은 지혜와 변화를 뜻해요. 몸에 감겼다면 가까운 인연이나 새 소식으로도 읽어요.'],
  ['용', ['용이 승천'], '하늘로 오르는 용은 크게 뻗어 나가는 꿈이에요. 시험·승진처럼 한 단계 오르는 일과 잇대어 읽어요.'],
  ['호랑이', ['범'], '호랑이는 든든한 힘과 보호를 뜻해요. 쫓겼다면 부담스러운 책임이 있다는 신호예요.'],
  ['개', ['강아지'], '반기는 개는 믿을 만한 사람을 뜻해요. 짖는 개라면 오해를 풀 일이 있는지 살펴 봐요.'],
  ['고양이', ['새끼 고양이'], '고양이는 독립심과 예민해진 감각을 뜻해요. 혼자만의 시간이 필요하다는 신호이기도 해요.'],
  ['물고기', ['잉어', '고기 잡는'], '물고기를 잡는 꿈은 기회와 재물을 손에 쥐는 쪽으로 읽어요. 큰 물고기일수록 반가운 꿈이에요.'],
  ['새', ['날아가는 새', '학'], '훨훨 나는 새는 자유롭게 펼쳐지는 바람을 뜻해요. 반가운 소식이 오는 꿈으로도 봐요.'],
  ['돈', ['지폐', '동전', '돈다발'], '돈을 줍는 꿈은 뜻밖의 도움이나 기회를, 잃는 꿈은 지출을 살펴보라는 신호로 읽어요.'],
  ['금', ['금반지', '보석'], '반짝이는 금이나 보석은 귀한 인연과 인정받는 일을 뜻해요.'],
  ['반지', ['결혼반지'], '반지는 약속과 인연을 뜻해요. 받는 꿈은 관계가 깊어지는 쪽으로 읽어요.'],
  ['이가 빠지는 꿈', ['이빨', '치아', '이가 빠짐'], '이가 빠지는 꿈은 몸이 피곤하거나 변화 앞에서 마음이 불안할 때 자주 꿔요. 쉼을 챙기라는 신호로 읽어요.'],
  ['머리카락', ['머리 자르는', '머리카락 빠짐'], '머리를 자르는 꿈은 묵은 것을 정리하고 새로 시작하는 마음이에요.'],
  ['피', [], '피는 기운이 강하게 움직이는 꿈이에요. 옛 해석에서는 재물이 들어오는 꿈으로도 봤어요.'],
  ['똥', ['대변', '화장실'], '똥 꿈은 예부터 재물이 쌓이는 꿈으로 여겨 왔어요. 시원하게 본 꿈이라면 걱정이 풀리는 쪽이에요.'],
  ['돌아가신 분', ['조상', '돌아가신 부모님', '할머니', '할아버지'], '돌아가신 분이 웃으며 나오면 마음이 놓이는 꿈으로 읽어요. 그리운 마음이 꿈으로 찾아온 것이기도 해요.'],
  ['아기', ['갓난아기', '임신'], '아기는 새로 시작하는 일과 새 계획을 뜻해요. 소중히 키워 갈 것이 생겼다는 신호예요.'],
  ['결혼', ['결혼식', '웨딩'], '결혼식 꿈은 새로운 약속이나 관계의 시작을 뜻해요. 일에서도 새 협력이 생기기 쉬워요.'],
  ['전 연인', ['헤어진 사람', '옛 애인'], '옛 연인 꿈은 지금 마음이 쉬고 싶거나 지난 감정을 정리하는 중이라는 뜻으로 읽어요.'],
  ['연예인', ['유명인'], '유명한 사람을 만나는 꿈은 인정받고 싶은 마음, 또는 좋은 기회가 가까이 있다는 신호예요.'],
  ['시험', ['시험 보는', '답을 모르는'], '시험 꿈은 준비가 덜 됐다고 느낄 때 자주 꿔요. 할 일 목록을 한 번 정리하면 마음이 편해져요.'],
  ['늦는 꿈', ['지각', '놓치는', '기차를 놓치는'], '늦거나 놓치는 꿈은 일정이 빡빡하다는 마음의 신호예요. 하나를 덜어 내 봐요.'],
  ['쫓기는 꿈', ['쫓김', '도망'], '쫓기는 꿈은 피하고 싶은 일이 있을 때 자주 꿔요. 작게라도 먼저 마주하면 꿈도 조용해져요.'],
  ['떨어지는 꿈', ['추락', '떨어짐'], '떨어지는 꿈은 기대와 부담이 클 때 꿔요. 발 디딜 곳을 하나씩 다시 확인해 봐요.'],
  ['나는 꿈', ['하늘을 나는', '날아다니는'], '하늘을 나는 꿈은 답답함에서 벗어나고 싶은 마음, 그리고 일이 잘 풀리는 흐름을 함께 뜻해요.'],
  ['길을 잃는 꿈', ['길 잃음', '헤매는'], '길을 잃는 꿈은 방향을 다시 정할 때라는 신호예요. 가장 하고 싶은 것 하나만 적어 봐요.'],
  ['집', ['새 집', '집 짓는'], '새 집은 새로운 환경과 마음가짐을 뜻해요. 낡은 집이라면 돌봐야 할 내 몸과 마음이에요.'],
  ['이사', ['짐 싸는'], '이사하는 꿈은 생활이나 생각이 바뀌는 흐름이에요. 바꾸고 싶던 습관을 하나 골라 봐요.'],
  ['차', ['운전', '자동차'], '직접 운전하는 꿈은 내 삶의 방향을 쥐고 있다는 뜻이에요. 브레이크가 안 들었다면 속도를 늦추라는 신호예요.'],
  ['비행기', ['공항'], '비행기는 멀리 가는 계획과 큰 도약을 뜻해요. 미뤄 둔 여행이나 도전을 떠올려 봐요.'],
  ['엘리베이터', ['승강기'], '올라가는 엘리베이터는 오르는 흐름, 멈춘 엘리베이터는 잠시 숨 고를 때라는 뜻이에요.'],
  ['계단', ['계단 오르는'], '계단을 오르는 꿈은 차근차근 쌓아 가는 흐름이에요. 내려가는 꿈은 쉬어 가라는 신호예요.'],
  ['다리', ['다리를 건너는'], '다리를 건너는 꿈은 한 시기를 넘어 다음으로 가는 때를 뜻해요.'],
  ['거울', [], '거울은 나를 돌아보는 꿈이에요. 비친 얼굴이 밝았다면 자신감이 차오르는 때예요.'],
  ['옷', ['새 옷', '옷을 입는'], '새 옷은 새 역할이나 새 모습을 뜻해요. 옷이 맞지 않았다면 맞지 않는 자리를 살펴 봐요.'],
  ['신발', ['신발 잃어버리는'], '신발은 내가 가는 길과 발판이에요. 잃어버렸다면 방향을 다시 잡을 때라는 신호예요.'],
  ['음식', ['밥', '잔치'], '맛있게 먹는 꿈은 몸과 마음이 채워지는 흐름이에요. 잔치는 사람이 모이는 기쁜 일을 뜻해요.'],
  ['과일', ['사과', '복숭아', '감'], '잘 익은 과일은 노력한 일의 열매를 거두는 꿈이에요.'],
  ['지진', ['땅이 흔들리는'], '땅이 흔들리는 꿈은 생활에 큰 변화가 오거나 마음이 흔들릴 때 꿔요. 기댈 곳을 하나 정해 두면 든든해요.'],
]);
function findDreams(q) {
  const s = String(q || '').replace(/\s+/g, ' ').trim();
  if (!s) return [];
  const hit = [];
  for (const [k, al, line] of DREAMS) {
    const words = [k, ...al];
    if (words.some((w) => s.includes(w) || w.includes(s))) hit.push({ k, line });
  }
  return hit.slice(0, 6);
}
function menuDream(ctx) {
  const q = (ctx && ctx.q) || '';
  const hits = findDreams(q);
  const blocks = hits.length
    ? [{ type: 'list', title: `'${q}' 꿈 풀이`, items: hits.map((h) => ({ label: h.k, text: h.line })) }]
    : [{ type: 'text', title: q ? `'${q}'은(는) 아직 사전에 없어요` : '낱말을 넣어 봐', lines: ['물·불·뱀·돼지·돈·이가 빠지는 꿈처럼 꿈에서 가장 또렷했던 낱말 하나로 찾아봐요.'] }];
  blocks.push({ type: 'list', title: '자주 찾는 꿈', items: DREAMS.filter((d) => ['물', '돼지', '뱀', '돈', '이가 빠지는 꿈', '돌아가신 분', '똥', '쫓기는 꿈'].includes(d[0])).map((d) => ({ label: d[0], text: d[2] })) });
  return wrap('dream', [
    hits.length ? `'${q}' 꿈은 ${hits.length}가지 풀이로 찾았어요.` : `꿈 사전에는 낱말 ${DREAMS.length}개가 들어 있어요.`,
    '옛 해석과 마음 쪽 해석을 함께 적었어요.',
    '꿈은 마음이 보내는 쪽지예요. 가볍게 읽고 오늘에 집중해요.',
  ], blocks, { menu: 'today', label: '오늘의 사주 보기' }, ['꿈 풀이', `낱말 ${DREAMS.length}개`], { q }, null);
}

/* ═════════ 심화 풀이 (일 · 월운 · 연운) ═════════ */
const AREA = {
  비겁: { work: '내 판단으로 밀고 나가기 좋아요. 혼자 맡은 일에서 속도가 나요.', money: '나눠 쓰는 돈이 늘기 쉬워요. 함께 내는 돈은 미리 몫을 정해 두면 깔끔해요.', love: '내 주장이 또렷해지는 때라, 한 박자 들어 주면 관계가 편해요.', body: '기운이 넘쳐 무리하기 쉬워요. 운동은 평소의 팔 할만 해 봐요.', do: '미뤄 둔 결정 하나를 스스로 내려 봐요.', avoid: '고집이 세 보일 수 있어요. 말끝을 부드럽게 해요.' },
  식상: { work: '아이디어와 표현이 빛나요. 보고서·발표·글처럼 밖으로 내는 일에 좋아요.', money: '재능이 돈으로 이어지는 결이에요. 해 오던 걸 작게 팔아 봐도 좋아요.', love: '말과 표현이 늘어 다가가기 쉬워요. 칭찬 한마디가 오래 남아요.', body: '말을 많이 하고 움직이니 목과 어깨를 풀어 줘요.', do: '머릿속 생각을 하나 꺼내 적거나 만들어 봐요.', avoid: '말이 앞서기 쉬워요. 약속은 지킬 만큼만 해요.' },
  재성: { work: '성과와 숫자가 또렷해지는 때예요. 마감과 정산을 챙기기 좋아요.', money: '들어오고 나가는 셈이 바빠요. 들어온 날 바로 일부를 떼어 두면 남아요.', love: '현실적인 이야기가 오가기 쉬워요. 같이 할 계획을 함께 짜 봐요.', body: '바쁘게 움직이며 끼니를 거르기 쉬워요. 밥때를 지켜요.', do: '가계부나 할 일 목록을 한 번 정리해 봐요.', avoid: '서두른 큰 결제는 하루 재워 두고 정해요.' },
  관성: { work: '책임과 평가가 따라오는 때예요. 맡은 자리에서 반듯하게 해내면 신뢰가 쌓여요.', money: '고정 지출과 의무가 눈에 띄어요. 내야 할 것부터 정리하면 마음이 편해요.', love: '믿음과 약속이 중요해지는 때예요. 작은 약속도 지켜 봐요.', body: '긴장이 쌓이기 쉬워요. 잠자리에 들기 전 휴대폰을 내려놔요.', do: '마감 하나를 미리 끝내 두세요.', avoid: '스스로를 너무 몰아붙이지 마요.' },
  인성: { work: '배우고 정리하는 일에 좋아요. 자료 조사·공부·계획 세우기에 힘이 나요.', money: '쓰기보다 지키는 쪽이 편한 때예요. 배움에 쓰는 돈은 아깝지 않아요.', love: '돌봄을 주고받는 때예요. 고마운 사람에게 먼저 연락해 봐요.', body: '몸이 쉬고 싶어 해요. 낮잠 한 번이 큰 힘이 돼요.', do: '읽고 싶던 책이나 강의를 하나 시작해 봐요.', avoid: '생각만 많아지기 쉬워요. 작은 것부터 손을 움직여요.' },
};
const STAGE_LINE = {
  장생: '새싹처럼 기운이 막 돋는 자리예요.', 목욕: '설레고 들뜨는 자리라 마음 단속이 필요해요.', 관대: '어깨가 펴지고 자신감이 붙는 자리예요.', 건록: '스스로 서서 힘을 쓰는 자리예요.',
  제왕: '기운이 가장 높이 오른 자리라, 겸손이 힘을 오래 지켜 줘요.', 쇠: '한창을 지나 노련해지는 자리예요.', 병: '쉬어 가며 몸을 살피라는 자리예요.', 사: '하던 일을 매듭짓기 좋은 자리예요.',
  묘: '안으로 거두어 저장하는 자리예요.', 절: '끊고 새로 잇는 자리라, 정리가 다음을 열어요.', 태: '새 계획이 잉태되는 자리예요.', 양: '조용히 길러 내는 자리예요.',
};
function relLines(me, g) {
  const out = [];
  const pos = [['년', me.pillars.year], ['월', me.pillars.month], ['일', me.pillars.day], ['시', me.pillars.hour]];
  for (const [nm, p] of pos) {
    if (!p) continue;
    const r = relationsBetween({ stem: p.stem, branch: p.branch }, g);
    for (const x of r) {
      if (/천간합|지지육합/.test(x)) out.push(`내 ${nm}주와 손잡는 결(${x.split(' ')[0]})이라 그 자리의 일이 부드럽게 풀리기 쉬워요.`);
      else if (/반합|삼합|가합/.test(x)) out.push(`내 ${nm}주와 같은 방향으로 모이는 결이라 힘을 보태 주는 사람이 생기기 쉬워요.`);
      else if (/충/.test(x)) out.push(`내 ${nm}주와 부딪히는 결(${x.split(' ')[0]})이라 그 자리에 변화가 생기기 쉬워요. 급한 결정은 하루 미뤄 봐요.`);
      else if (/형/.test(x)) out.push(`내 ${nm}주와 긴장이 생기는 결이라 말과 서류를 한 번 더 살펴 봐요.`);
    }
  }
  return [...new Set(out)].slice(0, 3);
}
function elementLine(me, g) {
  const lack = (me.elements && me.elements.lacking) || [], dom = (me.elements && me.elements.dominant) || [];
  const els = [STEM_EL[g.stem], BRANCH_EL[g.branch]];
  const fill = els.filter((e) => lack.includes(e));
  if (fill.length) return `내 원국에 비어 있던 ${[...new Set(fill)].join('·')} 기운이 들어와 균형이 편해지는 때예요.`;
  const more = els.filter((e) => dom.includes(e));
  if (more.length) return `이미 많은 ${[...new Set(more)].join('·')} 기운이 더해져요. ${ELEMENT_CONTROLS[more[0]] ? '넘치는 쪽을 덜어 내는 쉼이 도움이 돼요.' : ''}`;
  return `${els[0]}·${els[1]} 기운이 들어와 원국과 무난하게 어울려요.`;
}
function deepCore(me, g, label) {
  const ds = me.pillars.day.stem;
  const tgS = getTenGod(ds, g.stem), tgB = getTenGod(ds, hiddenMain(g.branch)); // 지지는 본기(정기) 천간으로
  const grpS = (TEN_GOD_INFO[tgS] || {}).group || '비겁', grpB = (TEN_GOD_INFO[tgB] || {}).group || grpS;
  const A = AREA[grpS], B = AREA[grpB];
  const stage = twelveStageOf(ds, g.branch);
  return {
    tgS, tgB, grpS, grpB, stage,
    blocks: [
      { type: 'list', title: `${label} 한눈에`, items: [
        { label: '겉으로 드러나는 결', text: `${tgS} · ${(TEN_GOD_INFO[tgS] || {}).easy || ''}` },
        { label: '속에서 받치는 결', text: `${tgB} · ${(TEN_GOD_INFO[tgB] || {}).easy || ''}` },
        { label: '기운의 자리', text: `${stage} · ${STAGE_LINE[stage] || ''}` },
        { label: '오행', text: elementLine(me, g) },
      ] },
      { type: 'list', title: '영역별로 보면', items: [
        { label: '일·공부', text: A.work }, { label: '돈', text: B.money }, { label: '사람·연애', text: A.love }, { label: '몸·마음', text: B.body },
      ] },
      { type: 'list', title: '해 보면 좋은 것 · 아껴 둘 것', items: [{ label: '해 보면 좋은 것', text: A.do }, { label: '아껴 둘 것', text: B.avoid }] },
    ],
  };
}
const MAIN_HIDDEN = { 자: '계', 축: '기', 인: '갑', 묘: '을', 진: '무', 사: '병', 오: '정', 미: '기', 신: '경', 유: '신', 술: '무', 해: '임' };
function hiddenMain(b) { return MAIN_HIDDEN[b]; }

function menuDayDeep(ctx) {
  const me = requireMe(ctx);
  const d = ctx.date ? dateOf(ctx.date) : todayDate();
  const g = dayGanji(d), core = deepCore(me, g, md(d) + ' ' + g.kor + '일');
  const s = flowSeries(me, d, 1)[0];
  const rel = relLines(me, g);
  const blocks = [
    { type: 'cards', title: '그날의 카드', items: [{ no: g.no, label: md(d) + ' · ' + g.kor + '일', text: g.card.alias }] },
    { type: 'bars', title: '그날의 흐름', total: 100, items: [['all', '전체 흐름'], ['money', '재물'], ['love', '연애'], ['health', '건강']].map(([k, l]) => ({ key: k, label: l, score: s.scores[k] })) },
    ...core.blocks,
  ];
  if (rel.length) blocks.push({ type: 'text', title: '내 사주와 만나는 자리', lines: rel });
  blocks.push({ type: 'text', title: '시간대 리듬', lines: [
    `아침에는 ${AREA[core.grpS].do.replace(/요\.$/, '요.')}`,
    '한낮에는 가장 중요한 일 하나에 힘을 모아 봐요.',
    `저녁에는 ${AREA[core.grpB].body}`,
  ] });
  return wrap('day_deep', [
    `${md(d)} ${g.kor}일은 ${(TEN_GOD_INFO[core.tgS] || {}).mood || '무난한 결'}이 흐르는 날이에요.`,
    AREA[core.grpS].work,
    AREA[core.grpS].do,
  ], blocks, { menu: 'month_deep', label: '이달 월운 상세 보기' }, ['일 심화 풀이', g.kor + '일'], { date: ymd(d) }, me);
}

function menuMonthDeep(ctx) {
  const me = requireMe(ctx);
  const d = ctx.date ? dateOf(ctx.date) : todayDate();
  const sm = sajuMonth(d), g = sm.g, c = cardOfPillar(g.kor);
  const st = monthStartDate(sm.sajuYear, sm.mo), en = monthStartDate(sm.mo === 12 ? sm.sajuYear + 1 : sm.sajuYear, sm.mo === 12 ? 1 : sm.mo + 1);
  const days = Math.max(28, Math.round((en - st) / 864e5));
  const series = flowSeries(me, st, days);
  const core = deepCore(me, g, `${MONTH_KOR[sm.mo]} ${g.kor}월`);
  const avg = (k) => Math.round(series.reduce((a, x) => a + x.scores[k], 0) / series.length);
  // 주마다 가장 좋은 날
  const weeks = [];
  for (let i = 0; i < series.length; i += 7) {
    const w = series.slice(i, i + 7); if (!w.length) continue;
    const b = w.slice().sort((a, b2) => b2.scores.all - a.scores.all)[0], lo = w.slice().sort((a, b2) => a.scores.all - b2.scores.all)[0];
    weeks.push({ label: `${weeks.length + 1}주 · ${md(w[0].date)}~`, text: `좋은 날 ${md(b.date)} ${b.card.kor}일`, sub: `쉬어 갈 날 ${md(lo.date)}`, note: '' });
  }
  const top3 = series.slice().sort((a, b) => b.scores.all - a.scores.all).slice(0, 3).sort((a, b) => a.date - b.date);
  const rel = relLines(me, g);
  const blocks = [
    { type: 'cards', title: '이달의 카드와 좋은 날 세 곳', items: [{ no: c.no, label: `${MONTH_KOR[sm.mo]} · ${g.kor}월`, text: c.alias }].concat(top3.map((x) => ({ no: x.card.no, label: md(x.date) + ' · ' + x.card.kor + '일', text: '이달 흐름이 가장 고운 날' }))) },
    { type: 'bars', title: '이달 평균 흐름', total: 100, items: [['all', '전체 흐름'], ['money', '재물'], ['love', '연애'], ['health', '건강']].map(([k, l]) => ({ key: k, label: l, score: avg(k) })) },
    ...core.blocks,
    { type: 'timeline', title: '주마다 한 줄', items: weeks },
  ];
  if (rel.length) blocks.push({ type: 'text', title: '내 사주와 만나는 자리', lines: rel });
  return wrap('month_deep', [
    `${MONTH_KOR[sm.mo]}(${g.kor}월)은 ${(TEN_GOD_INFO[core.tgS] || {}).mood || '무난한 결'}이 흐르는 달이에요.`,
    `가장 고운 날은 ${md(top3[0].date)}부터 눈여겨봐요.`,
    AREA[core.grpS].do,
  ], blocks, { menu: 'year_deep', label: '연운 상세 보기' }, ['월운 상세 풀이', `${g.kor}월`, `${st.getMonth() + 1}/${st.getDate()}부터`], { sajuYear: sm.sajuYear, month: sm.mo }, me);
}

function menuYearDeep(ctx) {
  const me = requireMe(ctx);
  const y = Number.isInteger(ctx.year) ? ctx.year : (ctx.date ? sajuYearOfSolarDate(dateOf(ctx.date).getFullYear(), dateOf(ctx.date).getMonth() + 1, dateOf(ctx.date).getDate()) : todayDate().getFullYear() + 1);
  const g = yearGanjiOfSajuYear(y), c = cardOfPillar(g.kor);
  const core = deepCore(me, g, `${y}년 ${g.kor}년`);
  const ds = me.pillars.day.stem;
  const months = [];
  const scoreOf = { 비겁: 0, 식상: 1, 재성: 1, 관성: 0, 인성: 1 };
  let best = null;
  for (let mo = 1; mo <= 12; mo++) {
    const mg = monthGanjiOf(y, mo), tg = getTenGod(ds, mg.stem), grp = (TEN_GOD_INFO[tg] || {}).group || '비겁';
    const rel = relationsBetween({ stem: me.pillars.day.stem, branch: me.pillars.day.branch }, mg).join(' ');
    const sc2 = scoreOf[grp] + (/육합|반합|삼합|천간합/.test(rel) ? 2 : 0) - (/충/.test(rel) ? 2 : 0);
    const st = monthStartDate(y, mo);
    const it = { label: `${mo}월 · ${MONTH_KOR[mo]}`, text: `${mg.kor}월 · ${tg}`, sub: `${st.getMonth() + 1}/${st.getDate()}부터`, note: GROUP_MONTH[grp] + (/충/.test(rel) ? ' 큰 결정은 서두르지 않아도 돼요.' : ''), sc2, mg };
    if (!best || sc2 > best.sc2) best = it;
    months.push(it);
  }
  best.highlight = true;
  const rel = relLines(me, g);
  const blocks = [
    { type: 'cards', title: `${y}년의 카드`, items: [{ no: c.no, label: `${y} · ${g.kor}년`, text: c.alias }, { no: cardOfPillar(best.mg.kor).no, label: `가장 손이 잘 맞는 달 · ${best.label}`, text: best.text }] },
    ...core.blocks,
    { type: 'timeline', title: `${y}년 열두 달`, items: months.map(({ sc2, mg, ...x }) => x) },
  ];
  if (rel.length) blocks.push({ type: 'text', title: '내 사주와 만나는 자리', lines: rel });
  return wrap('year_deep', [
    `${y}년(${g.kor}년)은 ${(TEN_GOD_INFO[core.tgS] || {}).easy || '무난한 기운'}이 겉으로 흐르는 해예요.`,
    `가장 손이 잘 맞는 달은 ${best.label}이에요.`,
    AREA[core.grpS].do,
  ], blocks, { menu: 'tojeong', label: `${y} 토정비결도 보기` }, ['연운 상세 풀이', `${y} ${g.kor}년`, '입춘 경계'], { targetYear: y }, me);
}

export const MORE = Object.freeze({
  tojeong: menuTojeong, move: menuMove, goodday: menuGoodday, dream: menuDream,
  day_deep: menuDayDeep, month_deep: menuMonthDeep, year_deep: menuYearDeep,
});
export const MORE_NAME = Object.freeze({
  tojeong: '토정비결', move: '이사 날짜', goodday: '좋은 날', dream: '꿈 풀이', day_deep: '일 심화 풀이', month_deep: '월운 상세 풀이', year_deep: '연운 상세 풀이',
});
export const PURPOSES = Object.freeze(Object.entries(PURPOSE).filter(([k]) => k !== 'move').map(([k, v]) => [k, v.name]));
export function moreMenu(id, ctx) { const f = MORE[id]; if (!f) throw new RangeError('없는 메뉴예요.'); return f(ctx || {}); }
export default { MORE, MORE_NAME, PURPOSES, DREAMS, moreMenu };
