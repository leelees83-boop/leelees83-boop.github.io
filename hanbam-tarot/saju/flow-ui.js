/* flow-ui.js — 한밤사주 홈: 팔괘 다이얼 · 60갑자 카드 연출 · 오늘 일진 · 이번 달 달력 · 흐름 그래프 · 2027년
   (2026-12-30 님 작업지시서 19). 계산은 saju/js 엔진·표를 불러만 써. 바깥 전송 0건, 무작위 없음.
   상세 풀이(일·월·연) 버튼은 12-31부터 home-ui.js 의 saju-more.js 엔진을 열어(무료 공개). */
import { CARDS, cardOfPillar, cardOfDate, cardArt, cardCode, ELEMENT_COLORS, BACK_ART, CARD_DIR } from './js/saju-60gapja.js';
import { flowSeries, goodDays, actionLine, AXES } from './js/saju-flow.js';
import { productLabel } from './js/saju-products.js?v=2';
import { monthGanjiOf, yearGanjiOfSajuYear, termInstantMs, MONTH_START_TERM, MONTH_KOR, sajuYearOfSolarDate } from './js/saju-engine.js';
import { menu } from './js/saju-menus.js';
/* 12-31 서재 60갑자 일주 글 주소 (카드 번호 순) */
const ILJU = ["saju-ilju-01-gapja", "saju-ilju-02-eulchuk", "saju-ilju-03-byeongin", "saju-ilju-04-jeongmyo", "saju-ilju-05-mujin", "saju-ilju-06-gisa", "saju-ilju-07-gyeongo", "saju-ilju-08-sinmi", "saju-ilju-09-imsin", "saju-ilju-10-gyeyu", "saju-ilju-11-gapsul", "saju-ilju-12-eulhae", "saju-ilju-13-byeongja", "saju-ilju-14-jeongchuk", "saju-ilju-15-muin", "saju-ilju-16-gimyo", "saju-ilju-17-gyeongjin", "saju-ilju-18-sinsa", "saju-ilju-19-imo", "saju-ilju-20-gyemi", "saju-ilju-21-gapsin", "saju-ilju-22-eulyu", "saju-ilju-23-byeongsul", "saju-ilju-24-jeonghae", "saju-ilju-25-muja", "saju-ilju-26-gichuk", "saju-ilju-27-gyeongin", "saju-ilju-28-sinmyo", "saju-ilju-29-imjin", "saju-ilju-30-gyesa", "saju-ilju-31-gabo", "saju-ilju-32-eulmi", "saju-ilju-33-byeongsin", "saju-ilju-34-jeongyu", "saju-ilju-35-musul", "saju-ilju-36-gihae", "saju-ilju-37-gyeongja", "saju-ilju-38-sinchuk", "saju-ilju-39-imin", "saju-ilju-40-gyemyo", "saju-ilju-41-gapjin", "saju-ilju-42-eulsa", "saju-ilju-43-byeongo", "saju-ilju-44-jeongmi", "saju-ilju-45-musin", "saju-ilju-46-giyu", "saju-ilju-47-gyeongsul", "saju-ilju-48-sinhae", "saju-ilju-49-imja", "saju-ilju-50-gyechuk", "saju-ilju-51-gapin", "saju-ilju-52-eulmyo", "saju-ilju-53-byeongjin", "saju-ilju-54-jeongsa", "saju-ilju-55-muo", "saju-ilju-56-gimi", "saju-ilju-57-gyeongsin", "saju-ilju-58-sinyu", "saju-ilju-59-imsul", "saju-ilju-60-gyehae"];

const $ = (s, r = document) => r.querySelector(s);
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const pad = (n) => String(n).padStart(2, '0');
const WD = '일월화수목금토';
const RM = matchMedia('(prefers-reduced-motion: reduce)');
const SEEN_KEY = 'hanbam.saju.iljin.seen.v1'; // 오늘 일진 카드 연출을 본 날짜(이 기기만)
const AX_COLOR = { all: '#7E5A1F', money: '#A6824E', love: '#A9668A', health: '#5E7F52' };

let me = null;
const today = new Date(); today.setHours(0, 0, 0, 0);
const ymd = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const md = (d) => (d.getMonth() + 1) + '/' + d.getDate() + ' ' + WD[d.getDay()];
// 행동 한 줄은 '오늘은 …'으로 써 있어. 오늘이 아닌 날엔 '이날은 …'
const act = (day, ax) => { const t = actionLine(day, ax); return ymd(day.date) === ymd(today) ? t : t.replace(/^오늘은/, '이날은'); };

/* ───────── 카드 그리기 (그림 없으면 CSS 종이 카드) ───────── */
function cardStyle(c) {
  const a = ELEMENT_COLORS[c.el[0]], b = ELEMENT_COLORS[c.el[1]];
  return `--t1:${a.tint};--m1:${a.main};--d1:${a.deep};--t2:${b.tint};--m2:${b.main};--d2:${b.deep}`;
}
export function front(c, size = '') {
  const art = cardArt(c);
  const inner = art
    ? `<img src="${art}" alt="${esc(c.no + '번 ' + c.kor + ' ' + c.alias)}" width="480" height="720" decoding="async"${size === 'sm' ? ' loading="lazy"' : ''}>`
    : `<span class="gz-no">${cardCode(c)}</span><span class="gz-kor">${esc(c.kor)}</span>` +
      `<span class="gz-win" aria-hidden="true"><b style="color:var(--d1)">${esc(c.hanja[0])}</b><b style="color:var(--d2)">${esc(c.hanja[1])}</b><i>${esc(c.animal)}</i></span>` +
      `<span class="gz-alias">${esc(c.alias)}</span><span class="gz-tick" aria-hidden="true"><i style="left:${((c.no - 1) / 59 * 100).toFixed(1)}%"></i></span>`;
  return `<div class="gz-card ${size}${art ? ' art' : ''}" style="${cardStyle(c)}" role="img" aria-label="${esc(cardCode(c) + ' ' + c.kor + '(' + c.hanja + ') ' + c.alias)}">${inner}</div>`;
}
function back() {
  if (BACK_ART) return `<div class="gz-card gz-back art"><img src="${CARD_DIR}back.webp" alt="" width="744" height="1039" decoding="async"></div>`;
  return `<div class="gz-card gz-back" aria-hidden="true"><svg viewBox="0 0 100 100"><circle cx="50" cy="44" r="23" class="bk-o"/><path class="bk-m" d="M57 30a15 15 0 1 0 0 28 12 12 0 1 1 0-28z"/><path class="bk-s" d="M14 14l1.6 3.4 3.4 1.6-3.4 1.6-1.6 3.4-1.6-3.4-3.4-1.6 3.4-1.6zM86 14l1.6 3.4 3.4 1.6-3.4 1.6-1.6 3.4-1.6-3.4-3.4-1.6 3.4-1.6zM14 86l1.2 2.6 2.6 1.2-2.6 1.2-1.2 2.6-1.2-2.6-2.6-1.2 2.6-1.2zM86 86l1.2 2.6 2.6 1.2-2.6 1.2-1.2 2.6-1.2-2.6-2.6-1.2 2.6-1.2z"/></svg><b>한밤사주</b><i class="bk-seal"></i></div>`;
}
function mini(c) {
  return `<span class="gz-mini" style="${cardStyle(c)}" aria-hidden="true"><b>${esc(c.kor)}</b></span>`;
}

/* 뒷면 풀이 (카드 한 장의 결 + 덧붙일 줄들) */
function readingSide(c, lines, title) {
  return `<div class="gz-read" style="${cardStyle(c)}"><p class="gz-rk">${esc(title || cardCode(c) + ' ' + c.kor)}</p><h3>${esc(c.alias)}</h3>` +
    `<p class="gz-kw">${c.keywords.map((k) => `<span>${esc(k)}</span>`).join('')}</p>` +
    [c.line].concat(lines || []).map((l, i) => `<p class="gz-ln" style="--i:${i}">${esc(l)}</p>`).join('') + `</div>`;
}
function flipCard(c, lines, title, size) {
  return `<div class="gz-flip ${size || ''}" tabindex="0" role="button" aria-label="카드 뒤집기"><div class="gz-f gz-front">${front(c)}</div><div class="gz-f gz-backside">${readingSide(c, lines, title)}</div></div>`;
}

/* ───────── 팔괘 다이얼 ───────── */
const form = $('#sjForm'), ba = $('#sfBa'), ring = $('#sfRing');
const LIM = { y: [1900, 2030, false], mo: [1, 12, true], d: [1, 31, true], h: [0, 23, true] };
const PX = { y: 12, mo: 22, d: 16, h: 18 }; // 이만큼 밀면 한 칸
let turn = 0;
function getV(k) { return +form.elements[k].value || LIM[k][0]; }
function setV(k, v) {
  const [lo, hi, wrap] = LIM[k];
  if (wrap) v = ((v - lo) % (hi - lo + 1) + (hi - lo + 1)) % (hi - lo + 1) + lo; else v = Math.max(lo, Math.min(hi, v));
  form.elements[k].value = v;
  form.dispatchEvent(new Event('change', { bubbles: true }));
  paintDials();
}
function step(k, n) {
  if (k === 'h' && form.elements.tu.checked) return;
  setV(k, getV(k) + n);
  turn += n * 7.5; if (ring) ring.style.transform = `rotate(${turn}deg)`;
}
function paintDials() {
  if (!ba) return;
  ba.querySelectorAll('.sf-dial').forEach((d) => {
    const k = d.dataset.k, b = d.querySelector('b');
    const off = k === 'h' && form.elements.tu.checked;
    const v = getV(k);
    b.textContent = off ? '모름' : k === 'h' ? pad(v) + ':' + pad(+form.elements.mi.value || 0) : String(v);
    d.setAttribute('aria-valuenow', off ? '' : v);
    d.setAttribute('aria-valuetext', off ? '시각 모름' : b.textContent + ' ' + d.querySelector('small').textContent);
    d.classList.toggle('off', off);
  });
}
if (ba && form) {
  ba.querySelectorAll('.sf-dial').forEach((d) => {
    const k = d.dataset.k;
    d.setAttribute('aria-valuemin', LIM[k][0]); d.setAttribute('aria-valuemax', LIM[k][1]);
    let x0 = null, acc = 0, moved = false;
    d.addEventListener('pointerdown', (e) => {
      if (e.target.closest('.dv')) return;
      x0 = e.clientX; acc = 0; moved = false; d.setPointerCapture(e.pointerId); d.classList.add('drag');
    });
    d.addEventListener('pointermove', (e) => {
      if (x0 == null) return;
      acc += e.clientX - x0; x0 = e.clientX;
      while (Math.abs(acc) >= PX[k]) { const n = acc > 0 ? 1 : -1; step(k, n); acc -= n * PX[k]; moved = true; }
    });
    const end = () => { x0 = null; d.classList.remove('drag'); };
    d.addEventListener('pointerup', end); d.addEventListener('pointercancel', end);
    d.addEventListener('click', (e) => {
      const b = e.target.closest('.dv');
      if (b) { step(k, +b.dataset.step); return; }
      if (moved) return;
      // 가운데 탭: 왼쪽 반은 −1, 오른쪽 반은 +1
      const r = d.getBoundingClientRect();
      step(k, e.clientX < r.left + r.width / 2 ? -1 : 1);
    });
    d.addEventListener('keydown', (e) => {
      const m = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1, PageDown: -10, PageUp: 10 }[e.key];
      if (m) { e.preventDefault(); step(k, m); }
      else if (e.key === 'Home') { e.preventDefault(); setV(k, LIM[k][0]); }
      else if (e.key === 'End') { e.preventDefault(); setV(k, LIM[k][1]); }
    });
  });
  form.addEventListener('input', paintDials);
  form.addEventListener('change', paintDials);
  paintDials();
}

/* ───────── 일주 카드 연출: 가운데서 빛나며 떠오름 → 뒤집힘 → 뒷면 풀이 ───────── */
const rv = $('#sfReveal');
let rvTimer = [];
function reveal(c, lines, title, quiet) {
  if (!rv) return;
  rvTimer.forEach(clearTimeout); rvTimer = [];
  rv.innerHTML = `<div class="sf-rv-in"><div class="sf-burst" aria-hidden="true"></div>${flipCard(c, lines, title, 'big')}` +
    `<p class="sf-rv-act"><button type="button" class="sf-skip">바로 보기</button><button type="button" class="sf-more2" hidden>자세히 보기 ↓</button><button type="button" class="sf-close" hidden>다시 돌리기</button><button type="button" class="sf-share" data-no="${c.no}" data-k="me" hidden>내 일주 카드 보내기</button><a class="sf-read" href="/hanbam-tarot/saju/${ILJU[c.no - 1]}.html" hidden>내 일주 이야기 읽기</a></p></div>`;
  rv.hidden = false;
  const box = rv.firstElementChild, fl = rv.querySelector('.gz-flip');
  const done = () => { rvTimer.forEach(clearTimeout); box.classList.add('on', 'rise', 'glow', 'shown'); fl.classList.add('flipped'); rv.querySelector('.sf-skip').hidden = true; rv.querySelector('.sf-more2').hidden = false; rv.querySelector('.sf-close').hidden = false; rv.querySelector('.sf-share').hidden = false; const rd = rv.querySelector('.sf-read'); if (rd) rd.hidden = false; };
  if (quiet || RM.matches) { box.classList.add('instant'); done(); return; }
  // 그림이 다 그려진 뒤에 떠오르게 (깜박임 방지, 최대 0.8초만 기다림)
  const im = rv.querySelector('.gz-front img');
  const ready = im && !im.complete && im.decode ? Promise.race([im.decode().catch(() => {}), new Promise((r) => setTimeout(r, 800))]) : Promise.resolve();
  ready.then(() => requestAnimationFrame(() => {
    box.classList.add('on');
    rvTimer.push(setTimeout(() => box.classList.add('rise'), 60));
    rvTimer.push(setTimeout(() => box.classList.add('glow'), 900));
    rvTimer.push(setTimeout(() => fl.classList.add('flipped'), 1500));
    rvTimer.push(setTimeout(done, 2500));
  }));
}
if (rv) rv.addEventListener('click', (e) => {
  if (e.target.closest('.sf-skip')) { rv.firstElementChild.classList.add('instant'); rvTimer.forEach(clearTimeout); rvTimer = []; const fl = rv.querySelector('.gz-flip'); rv.firstElementChild.classList.add('on', 'rise', 'glow', 'shown'); fl.classList.add('flipped'); e.target.hidden = true; rv.querySelector('.sf-more2').hidden = false; rv.querySelector('.sf-close').hidden = false; rv.querySelector('.sf-share').hidden = false; return; }
  if (e.target.closest('.sf-more2')) { const o = $('#sjOut'); if (o && !o.hidden) o.scrollIntoView({ behavior: RM.matches ? 'auto' : 'smooth', block: 'start' }); return; }
  if (e.target.closest('.sf-close')) { rv.hidden = true; rv.innerHTML = ''; return; }
});

/* 카드 뒤집기 (탭·엔터) */
document.addEventListener('click', (e) => { const f = e.target.closest('.gz-flip'); if (f && !e.target.closest('button,a')) f.classList.toggle('flipped'); });
document.addEventListener('keydown', (e) => { const f = e.target.closest && e.target.closest('.gz-flip'); if (f && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); f.classList.toggle('flipped'); } });

/* ───────── 오늘의 일진 카드 ───────── */
function seenToday() { try { return localStorage.getItem(SEEN_KEY) === ymd(today); } catch (_) { return false; } }
function markSeen() { try { localStorage.setItem(SEEN_KEY, ymd(today)); } catch (_) {} }
function drawToday(play) {
  const box = $('#sfToday'); if (!box) return;
  const c = cardOfDate(today);
  let lines = [];
  if (me) { const s = flowSeries(me, today, 1)[0]; lines = [actionLine(s, 'all')]; }
  box.innerHTML = `<h2 class="sf-h">오늘의 일진 카드<small>${md(today)}</small></h2>` +
    `<div class="sf-today"><div class="sf-tcard">${flipCard(c, lines, '오늘 · ' + c.kor + '일')}</div>` +
    `<div class="sf-tside"><p class="sf-one">${esc(c.line)}</p>` +
    (me ? scoreBars(flowSeries(me, today, 1)[0]) : `<p class="sf-note">내 사주를 펼치면 오늘 흐름도 함께 보여</p>`) +
    `<p class="sf-hint">카드를 누르면 뒤집혀</p><p class="sf-rv-act sf-shr"><button type="button" class="sf-share" data-no="${c.no}" data-k="today">오늘 카드 보내기</button></p></div></div>`;
  const fl = box.querySelector('.gz-flip');
  if (play && !RM.matches) {
    fl.classList.add('pre');
    requestAnimationFrame(() => { fl.classList.add('rise'); setTimeout(() => { fl.classList.add('flipped'); fl.classList.remove('pre'); }, 1100); });
    markSeen();
  } else if (play === false) {
    fl.classList.add('quick'); requestAnimationFrame(() => fl.classList.add('flipped'));
  }
}
function scoreBars(day) {
  return `<ul class="sf-bars">${AXES.map((a) => `<li><span>${a.label}</span><s><u style="width:${day.scores[a.id]}%;background:${AX_COLOR[a.id]}"></u></s><b>${day.scores[a.id]}</b></li>`).join('')}</ul>`;
}

/* ───────── 이번 달: 절기월 카드 + 날짜별 일진 달력 ───────── */
let calY = today.getFullYear(), calM = today.getMonth(), calSel = ymd(today);
function sajuMonthNow(d) {
  const sy = sajuYearOfSolarDate(d.getFullYear(), d.getMonth() + 1, d.getDate());
  const t = d.getTime() + 12 * 36e5;
  let pick = 1;
  for (let mo = 1; mo <= 12; mo++) if (termInstantMs(mo === 12 ? sy + 1 : sy, MONTH_START_TERM[mo - 1]) <= t) pick = mo;
  return { sajuYear: sy, mo: pick };
}
function monthStrip(sy, cur) {
  let h = '<ol class="sf-strip">';
  for (let mo = 1; mo <= 12; mo++) {
    const g = monthGanjiOf(sy, mo), c = cardOfPillar(g.kor);
    const st = new Date(termInstantMs(mo === 12 ? sy + 1 : sy, MONTH_START_TERM[mo - 1]));
    h += `<li${mo === cur ? ' class="on"' : ''}>${front(c, 'sm')}<span>${mo}월 · ${esc(MONTH_KOR[mo])}</span><small>${st.getMonth() + 1}/${st.getDate()}부터</small></li>`;
  }
  return h + '</ol>';
}
function drawMonth() {
  const box = $('#sfMonthBox'); if (!box) return;
  const now = sajuMonthNow(today), g = monthGanjiOf(now.sajuYear, now.mo), mc = cardOfPillar(g.kor);
  const first = new Date(calY, calM, 1), days = new Date(calY, calM + 1, 0).getDate();
  let cells = '';
  for (let i = 0; i < first.getDay(); i++) cells += '<span class="cal-x" aria-hidden="true"></span>';
  for (let d = 1; d <= days; d++) {
    const dt = new Date(calY, calM, d), c = cardOfDate(dt), k = ymd(dt);
    cells += `<button type="button" class="cal-d${k === ymd(today) ? ' today' : ''}${k === calSel ? ' sel' : ''}" data-day="${k}" aria-label="${calM + 1}월 ${d}일 ${c.kor}일${k === ymd(today) ? ' 오늘' : ''}"><i>${d}</i>${mini(c)}</button>`;
  }
  box.innerHTML = `<h2 class="sf-h">이번 달<small>${esc(MONTH_KOR[now.mo])} · ${esc(g.kor)}</small></h2>` +
    `<div class="sf-mhead">${flipCard(mc, ['이번 달(' + MONTH_KOR[now.mo] + ')의 간지 카드예요.'], MONTH_KOR[now.mo] + ' · ' + g.kor, 'md')}` +
    `<div><p class="sf-one">${esc(mc.line)}</p><button type="button" class="sf-paid on" data-m="month_deep">${esc(productLabel('month_deep'))}</button></div></div>` +
    `<div class="sf-cal"><div class="cal-nav"><button type="button" data-cal="-1" aria-label="지난달">‹</button><b>${calY}년 ${calM + 1}월</b><button type="button" data-cal="1" aria-label="다음 달">›</button></div>` +
    `<div class="cal-w" aria-hidden="true">${[...WD].map((w) => `<span>${w}</span>`).join('')}</div><div class="cal-g">${cells}</div></div>` +
    `<div class="sf-dayd" id="sfDay" aria-live="polite"></div>` +
    `<h3 class="sf-h3">12개월 미리보기 <small>${now.sajuYear}년 입춘부터</small></h3>${monthStrip(now.sajuYear, now.mo)}`;
  drawDay(calSel);
}
function dayDetail(k) {
  const dt = new Date(k + 'T00:00:00'), c = cardOfDate(dt);
  let h = `<div class="sf-dd">${front(c, 'sm')}<div><p class="sf-dt">${md(dt)} · ${esc(c.kor)}일</p><p class="sf-one">${esc(c.line)}</p>`;
  if (me) {
    const s = flowSeries(me, dt, 1)[0];
    h += `<p class="sf-act">${esc(act(s, topAxis(s)))}</p>${scoreBars(s)}`;
  } else h += `<p class="sf-note">내 사주를 펼치면 그날 흐름도 보여</p>`;
  return h + `<button type="button" class="sf-paid on" data-m="day_deep" data-date="${k}">${esc(productLabel('day_deep'))}</button></div></div>`;
}
function topAxis(s) { let b = 'all', v = -1; for (const a of AXES) if (a.id !== 'all' && s.scores[a.id] > v) { v = s.scores[a.id]; b = a.id; } return v >= s.scores.all ? b : 'all'; }
function drawDay(k) { const el = $('#sfDay'); if (el) el.innerHTML = dayDetail(k); }
document.addEventListener('click', (e) => {
  const n = e.target.closest('[data-cal]');
  if (n) { calM += +n.dataset.cal; if (calM < 0) { calM = 11; calY--; } if (calM > 11) { calM = 0; calY++; } drawMonth(); return; }
  const d = e.target.closest('.cal-d');
  if (d) { calSel = d.dataset.day; document.querySelectorAll('.cal-d.sel').forEach((x) => x.classList.remove('sel')); d.classList.add('sel'); drawDay(calSel); }
});

/* ───────── 흐름 그래프: 왼쪽(지난날) → 오늘 → 오른쪽(다가올 날) ───────── */
const SPAN_BACK = 30, SPAN = 120, DW = 18; // 지난 30일 ~ 앞으로 89일, 하루 18px
const LANES = [{ id: 'all', h: 120 }, { id: 'money', h: 84 }, { id: 'love', h: 84 }, { id: 'health', h: 84 }];
function smoothPath(pts) {
  if (pts.length < 2) return '';
  let d = `M${pts[0][0].toFixed(1)},${pts[0][1].toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6], c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += `C${c1[0].toFixed(1)},${c1[1].toFixed(1)} ${c2[0].toFixed(1)},${c2[1].toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}`;
  }
  return d;
}
let series = null;
function drawFlow() {
  const box = $('#sfFlowBox'); if (!box) return;
  if (!me) {
    box.innerHTML = `<h2 class="sf-h">흐름 그래프<small>전체 · 재물 · 연애 · 건강</small></h2><div class="sf-empty"><svg viewBox="0 0 320 90" aria-hidden="true"><path d="M0,60 C40,20 70,20 100,48 S160,80 200,40 S270,10 320,46" class="ghost"/></svg><p>내 사주를 펼치면 날마다 흐름이 그려져</p><a class="sf-go" href="#me">위로 가서 펼치기</a></div>`;
    return;
  }
  const start = new Date(today); start.setDate(start.getDate() - SPAN_BACK);
  series = flowSeries(me, start, SPAN);
  const W = SPAN * DW, top = 22, gap = 10;
  let y = top, svg = '', labels = '';
  const ti = SPAN_BACK, tx = ti * DW + DW / 2;
  // 날짜 눈금 (7일마다, 달 첫날 굵게)
  let grid = '';
  series.forEach((s, i) => {
    const x = i * DW + DW / 2;
    if (s.date.getDate() === 1) grid += `<line x1="${x}" x2="${x}" y1="14" y2="100%" class="g-m"/><text x="${x + 4}" y="12" class="g-t b">${s.date.getMonth() + 1}월</text>`;
    else if (s.date.getDay() === 1) grid += `<line x1="${x}" x2="${x}" y1="16" y2="100%" class="g-w"/><text x="${x + 3}" y="12" class="g-t">${s.date.getDate()}</text>`;
  });
  LANES.forEach((ln) => {
    const pts = series.map((s, i) => [i * DW + DW / 2, y + ln.h - (s.scores[ln.id] / 100) * ln.h]);
    const c = AX_COLOR[ln.id];
    svg += `<rect x="0" y="${y}" width="${W}" height="${ln.h}" class="lane"/><line x1="0" x2="${W}" y1="${y + ln.h / 2}" y2="${y + ln.h / 2}" class="mid"/>`;
    svg += `<path d="${smoothPath(pts)} L${W - DW / 2},${y + ln.h} L${DW / 2},${y + ln.h} Z" fill="${c}" opacity=".10"/><path d="${smoothPath(pts)}" stroke="${c}" class="ln${ln.id === 'all' ? ' main' : ''}"/>`;
    goodDays(series, ln.id).forEach((i) => { svg += `<circle cx="${pts[i][0]}" cy="${pts[i][1]}" r="${ln.id === 'all' ? 7 : 6}" class="good" data-i="${i}" data-ax="${ln.id}" tabindex="0" role="button" aria-label="${md(series[i].date)} ${AXES.find((a) => a.id === ln.id).label} 좋은 날"/>`; });
    labels += `<span style="height:${ln.h}px;margin-bottom:${gap}px;color:${c}">${AXES.find((a) => a.id === ln.id).label}</span>`;
    y += ln.h + gap;
  });
  const H = y + 4;
  svg = `<svg class="fl-svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="지난 30일부터 앞으로 약 석 달까지 전체·재물·연애·건강 흐름">${grid}${svg}<line x1="${tx}" x2="${tx}" y1="14" y2="${H}" class="g-today"/><text x="${tx}" y="${H - 4}" class="g-tt">오늘</text></svg>`;
  box.innerHTML = `<h2 class="sf-h">흐름 그래프<small>금빛 점 = 좋은 날</small></h2>` +
    `<div class="fl"><div class="fl-lab" style="padding-top:${top}px">${labels}</div><div class="fl-sc" id="flSc" tabindex="0" aria-label="흐름 그래프, 좌우로 밀어 날짜 넘기기">${svg}</div></div>` +
    `<div class="sf-gd" id="sfGood" aria-live="polite"><p class="sf-note">금빛 점을 누르면 그날 카드와 한 줄이 나와</p></div>`;
  const sc = $('#flSc');
  requestAnimationFrame(() => { sc.scrollLeft = Math.max(0, tx - sc.clientWidth * 0.3); });
  // PC 마우스로 끌어 넘기기 · 키보드 ←→
  let dx = null;
  sc.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse' || e.target.closest('.good')) return; dx = e.clientX; sc.classList.add('drag'); });
  window.addEventListener('pointermove', (e) => { if (dx == null) return; sc.scrollLeft -= e.clientX - dx; dx = e.clientX; });
  window.addEventListener('pointerup', () => { dx = null; sc.classList.remove('drag'); });
  sc.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight') sc.scrollLeft += DW * 7; if (e.key === 'ArrowLeft') sc.scrollLeft -= DW * 7; });
}
function showGood(i, ax) {
  const s = series[i], el = $('#sfGood'); if (!s || !el) return;
  const lab = AXES.find((a) => a.id === ax).label;
  el.innerHTML = `<div class="sf-dd">${front(s.card, 'sm')}<div><p class="sf-dt">${md(s.date)} · ${esc(s.card.kor)}일 · ${esc(lab)} ${s.scores[ax]}</p><p class="sf-act">${esc(act(s, ax))}</p><p class="sf-one">${esc(s.card.line)}</p></div></div>`;
}
document.addEventListener('click', (e) => { const g = e.target.closest('.good'); if (g) showGood(+g.dataset.i, g.dataset.ax); });
document.addEventListener('keydown', (e) => { const g = e.target.closest && e.target.closest('.good'); if (g && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); showGood(+g.dataset.i, g.dataset.ax); } });

/* ───────── 2027년: 세운 카드 1장 + 열두 달 ───────── */
function drawYear() {
  const box = $('#sfYearBox'); if (!box) return;
  const Y = 2027, g = yearGanjiOfSajuYear(Y), c = cardOfPillar(g.kor);
  const lines = [Y + '년 입춘부터 한 해의 간지가 ' + g.kor + '로 바뀌어요.'];
  if (me) { try { const n = menu('newyear', { me }); if (n && n.summary3) lines.push(n.summary3[0]); } catch (_) {} }
  box.innerHTML = `<h2 class="sf-h">${Y}년<small>${esc(g.kor)}(${esc(g.hanja)})년</small></h2>` +
    `<div class="sf-mhead">${flipCard(c, lines, Y + '년 · ' + g.kor, 'md')}<div><p class="sf-one">${esc(c.line)}</p><button type="button" class="sf-paid on" data-m="year_deep" data-year="${Y}">${esc(productLabel('year_deep'))}</button></div></div>` +
    `<h3 class="sf-h3">${Y}년 열두 달 <small>절기 기준</small></h3>${monthStrip(Y, 0)}`;
}

/* ───────── 내 사주가 펼쳐지면 ───────── */
document.addEventListener('sj:me', (e) => {
  me = e.detail && e.detail.me; if (!me) return;
  const p = me.pillars.day, c = cardOfPillar(p.kor || p.stem + p.branch);
  let lines = [];
  try { const r = menu('chart', { me }); lines = r.summary3.slice(0, 2); } catch (_) {}
  if (c) reveal(c, lines, '내 일주 · ' + c.kor, e.detail.quiet);
  { const a = cardArt(cardOfDate(today)); if (a) { const w = new Image(); w.decoding = 'async'; w.src = a; } }
drawToday(null); drawMonth(); drawFlow(); drawYear();
});

/* 첫 그림: 오늘 카드 · 이번 달 · 그래프 자리 · 2027 (계산 전에도 카드는 날짜로 정해져 있어 그대로 보여) */
{ const a = cardArt(cardOfDate(today)); if (a) { const w = new Image(); w.decoding = 'async'; w.src = a; } }
drawToday(null); drawMonth(); drawFlow(); drawYear();
// 오늘 일진 카드: 그날 처음 보면 빛나며 뒤집히는 연출 한 번, 그 뒤엔 짧게
const tBox = $('#sfToday');
if (tBox && 'IntersectionObserver' in window) {
  const io = new IntersectionObserver((ents) => {
    if (!ents.some((x) => x.isIntersecting)) return;
    io.disconnect();
    const fl = tBox.querySelector('.gz-flip'); if (!fl || fl.classList.contains('flipped')) return;
    if (seenToday() || RM.matches) { fl.classList.add('quick'); fl.classList.add('flipped'); }
    else { fl.classList.add('pre'); requestAnimationFrame(() => { fl.classList.add('rise'); setTimeout(() => { fl.classList.add('flipped'); fl.classList.remove('pre'); }, 1100); }); markSeen(); }
  }, { threshold: 0.5 });
  io.observe(tBox);
}

/* 12-31 친구에게 카드 보내기: 카드마다 미리보기 그림이 있는 saju/c/NN.html 링크만 보냄 (생일·사주 내용은 안 보냄) */
document.addEventListener('click', (e) => {
  const b = e.target.closest && e.target.closest('.sf-share'); if (!b) return;
  const no = +b.dataset.no, c = CARDS.find((x) => x.no === no); if (!c) return;
  const url = location.origin + '/hanbam-tarot/saju/c/' + cardCode(c) + '.html' + (b.dataset.k === 'today' ? '?k=today' : '');
  const text = b.dataset.msg ? (b.dataset.self ? '내 한밤사주 기록 · ' : '한밤사주에서 본 ') + b.dataset.msg + (b.dataset.self ? '' : ' ✦ 너도 펼쳐 봐') : (b.dataset.k === 'today' ? '오늘 일진 카드는 ' : '내 일주 카드는 ') + c.kor + ' · ' + c.alias + ' ✦ 너도 펼쳐 봐';
  const said = (t) => { const o = b.textContent; b.textContent = t; setTimeout(() => { b.textContent = o; }, 2200); };
  if (window.HBShare) { window.HBShare({ title: '한밤사주', text, url, img: location.origin + '/hanbam-tarot/assets/share/s/' + String(c.no).padStart(2, '0') + '.jpg', button: '카드 보러 가기' }); return; } // 01-01 카톡 창·폰 공유창 먼저
  if (navigator.share) { navigator.share({ title: '한밤사주', text, url }).catch(() => {}); return; }
  const done = () => said('링크 복사했어 ✓');
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text + ' ' + url).then(done, () => said('복사가 안 됐어'));
  else said('복사가 안 됐어');
});
