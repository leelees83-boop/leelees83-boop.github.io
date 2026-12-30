// 시안 · 사방 보석 다이얼 (2026-12-30 님 지시서). 네 고리가 따로 돈다: 연(금빛) · 월(비취) · 일(진사) · 시(남색).
// 계산은 기존 검증된 엔진(saju-engine.js)에 그대로 넘긴다. 저장·외부 전송 없음. 고리 눈금은 여기서 코드로 그린다.
import { compute } from '/hanbam-tarot/saju/js/saju-engine.js';
import { lunarToSolar } from '/hanbam-tarot/saju/js/vendor/manseryeok-2.0.0.esm.js';

const YMIN = 1800, YMAX = 2100;
const S = { cal: 'solar', y: 1990, mo: 1, d: 1, h: 12, mi: 0, tu: false, leap: false };
const $ = (s, r = document) => r.querySelector(s);
const dial = $('#gdDial'), form = $('#gdForm'), out = $('#gdOut'), err = $('#gdErr');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ── 달력 규칙 ── */
function lunarLen(y, m, leap) {
  for (const d of [30, 29]) { try { lunarToSolar(y, m, d, leap); return d; } catch (_) { /* 없는 날 */ } }
  return 0;
}
const leapExists = (y, m) => lunarLen(y, m, true) > 0;
function dim() {
  if (S.cal === 'solar') return new Date(Date.UTC(S.y, S.mo, 0)).getUTCDate();
  return lunarLen(S.y, S.mo, S.leap) || 30;
}
function fix() {
  S.y = Math.min(YMAX, Math.max(YMIN, S.y | 0));
  if (S.cal !== 'lunar' || !leapExists(S.y, S.mo)) S.leap = false;
  const n = dim(); if (S.d > n) S.d = n; if (S.d < 1) S.d = 1;
}
const wrap = (v, lo, hi) => (v < lo ? hi - ((lo - v - 1) % (hi - lo + 1)) : lo + ((v - lo) % (hi - lo + 1)));
function step(k, s) {
  if (k === 'y') S.y = Math.min(YMAX, Math.max(YMIN, S.y + s));
  else if (k === 'mo') S.mo = wrap(S.mo + s, 1, 12);
  else if (k === 'd') { fix(); S.d = wrap(S.d + s, 1, dim()); }
  else if (k === 'h') { if (S.tu) return; S.h = wrap(S.h + s, 0, 23); }
  fix(); draw();
}

/* ── 고리 눈금 (코드로 생성) ── */
const RING = {
  y: { R1: 490, R2: 395, base: -90, n: () => 60, idx: () => (((S.y - 4) % 60) + 60) % 60, major: 5, tick: '#5E431A', motif: 'dia' },
  mo: { R1: 395, R2: 300, base: 0, n: () => 12, idx: () => S.mo - 1, major: 3, tick: '#F4E2A8', motif: 'leaf' },
  d: { R1: 300, R2: 205, base: 90, n: () => dim(), idx: () => S.d - 1, major: 5, tick: '#F4E2A8', motif: 'plum' },
  h: { R1: 205, R2: 120, base: 180, n: () => 24, idx: () => S.h + S.mi / 60, major: 6, tick: '#F4E2A8', motif: 'star' },
};
const NS = 'http://www.w3.org/2000/svg';
const built = {};
function motif(kind, x, y, c) {
  if (kind === 'dia') return `<path d="M${x} ${y - 9}L${x + 7} ${y}L${x} ${y + 9}L${x - 7} ${y}Z" fill="${c}"/>`;
  if (kind === 'leaf') return `<ellipse cx="${x}" cy="${y}" rx="5" ry="10" fill="${c}" opacity=".9"/>`;
  if (kind === 'plum') { let s = ''; for (let i = 0; i < 5; i++) { const a = i * 72 * Math.PI / 180; s += `<circle cx="${(x + 6 * Math.cos(a)).toFixed(1)}" cy="${(y + 6 * Math.sin(a)).toFixed(1)}" r="3.6" fill="${c}"/>`; } return s + `<circle cx="${x}" cy="${y}" r="2.2" fill="#C9A45C"/>`; }
  return `<path d="M${x} ${y - 8}L${x + 2.4} ${y - 2.4}L${x + 8} ${y}L${x + 2.4} ${y + 2.4}L${x} ${y + 8}L${x - 2.4} ${y + 2.4}L${x - 8} ${y}L${x - 2.4} ${y - 2.4}Z" fill="${c}"/>`;
}
function buildRing(k) {
  const r = RING[k], n = r.n();
  if (built[k] === n) return;
  built[k] = n;
  const st = 360 / n, mid = (r.R1 + r.R2) / 2;
  let s = '';
  for (let i = 0; i < n; i++) {
    const a = (r.base + i * st) * Math.PI / 180, c = Math.cos(a), sn = Math.sin(a);
    const maj = i % r.major === 0, l1 = r.R1 - 4, l2 = r.R1 - (maj ? 30 : 16);
    s += `<line x1="${(500 + l1 * c).toFixed(1)}" y1="${(500 + l1 * sn).toFixed(1)}" x2="${(500 + l2 * c).toFixed(1)}" y2="${(500 + l2 * sn).toFixed(1)}" stroke="${r.tick}" stroke-width="${maj ? 3.4 : 1.8}" stroke-linecap="round" opacity="${maj ? .95 : .7}"/>`;
    if (maj) s += motif(r.motif, +(500 + (mid - 6) * c).toFixed(1), +(500 + (mid - 6) * sn).toFixed(1), r.tick);
  }
  // 선택 자리 표시(맨 처음 눈금 = 현재 값 자리)
  const a0 = r.base * Math.PI / 180;
  s += `<circle cx="${(500 + (r.R2 + 14) * Math.cos(a0)).toFixed(1)}" cy="${(500 + (r.R2 + 14) * Math.sin(a0)).toFixed(1)}" r="0" fill="none"/>`;
  $('#rot-' + k).innerHTML = s;
}
function rotate(k) {
  const r = RING[k];
  $('#rot-' + k).style.transform = `rotate(${(-r.idx() * 360 / r.n()).toFixed(3)}deg)`;
}

/* ── 화면 그리기 ── */
const pad = (v) => String(v).padStart(2, '0');
function draw() {
  for (const k of Object.keys(RING)) { buildRing(k); rotate(k); }
  $('[data-o=y]').textContent = S.y;
  $('[data-o=mo]').textContent = (S.leap ? '윤' : '') + S.mo;
  $('[data-o=d]').textContent = S.d;
  $('[data-o=h]').textContent = S.tu ? '모름' : pad(S.h) + ':' + pad(S.mi);
  const pv = (k, v, t) => { const p = $('.p-' + k); p.setAttribute('aria-valuenow', v); p.setAttribute('aria-valuetext', t); };
  pv('y', S.y, S.y + '년'); pv('mo', S.mo, (S.leap ? '윤' : '') + S.mo + '월'); pv('d', S.d, S.d + '일');
  pv('h', S.h, S.tu ? '시각 모름' : S.h + '시 ' + S.mi + '분');
  $('.p-d').setAttribute('aria-valuemax', dim());
  dial.classList.toggle('tu', S.tu);
  // 2×2 직접 입력과 맞추기
  const f = form.elements;
  if (document.activeElement !== f.y) f.y.value = S.y;
  fillSelect(f.mo, 12, S.mo, (i) => i + '월');
  fillSelect(f.d, dim(), S.d, (i) => i + '일');
  if (document.activeElement !== f.t) f.t.value = pad(S.h) + ':' + pad(S.mi);
  f.t.disabled = S.tu; f.t.closest('.gd-box').classList.toggle('off', S.tu);
  f.tu.checked = S.tu;
  const canLeap = S.cal === 'lunar' && leapExists(S.y, S.mo);
  f.leap.disabled = !canLeap; f.leap.checked = S.leap; $('#gdLeapL').classList.toggle('off', !canLeap);
}
function fillSelect(sel, n, v, lab) {
  if (sel.options.length !== n) { let h = ''; for (let i = 1; i <= n; i++) h += `<option value="${i}">${lab(i)}</option>`; sel.innerHTML = h; }
  sel.value = String(v);
}

/* ── 화살표: 한 번 누르면 한 칸, 누르고 있으면 점점 빨리 ── */
let hold = null;
function stopHold() { if (hold) { clearTimeout(hold.t); hold = null; } }
dial.addEventListener('pointerdown', (e) => {
  const b = e.target.closest('.gd-a');
  if (!b) return;
  e.preventDefault(); e.stopPropagation();
  const k = b.dataset.k, s = +b.dataset.s;
  step(k, s);
  let n = 0;
  const tick = () => { n++; step(k, s * (k === 'y' && n > 12 ? 5 : 1)); hold.t = setTimeout(tick, n > 6 ? 60 : 120); };
  hold = { t: setTimeout(tick, 420) };
});
['pointerup', 'pointercancel', 'pointerleave'].forEach((t) => dial.addEventListener(t, stopHold));
dial.addEventListener('click', (e) => { const b = e.target.closest('.gd-a'); if (b && e.detail === 0) step(b.dataset.k, +b.dataset.s); });

/* ── 고리 끌기: 누른 자리로 어느 고리인지 정하고, 그 고리만 돈다 ── */
const PX = { y: 9, mo: 24, d: 14, h: 16 };
function ringAt(e) {
  const r = dial.getBoundingClientRect();
  const dx = (e.clientX - r.left) / r.width * 1000 - 500, dy = (e.clientY - r.top) / r.height * 1000 - 500;
  const apo = Math.max(Math.abs(dx), Math.abs(dy), (Math.abs(dx) + Math.abs(dy)) / Math.SQRT2);
  const R = apo / Math.cos(Math.PI / 8);
  if (R > 505 || R < 120) return null;
  return R >= 395 ? 'y' : R >= 300 ? 'mo' : R >= 205 ? 'd' : 'h';
}
let drag = null;
dial.addEventListener('pointerdown', (e) => {
  if (e.target.closest('.gd-pill') || e.button > 0) return;
  const k = ringAt(e); if (!k || (k === 'h' && S.tu)) return;
  drag = { k, x: e.clientX, y: e.clientY, acc: 0, t: e.timeStamp, id: e.pointerId };
  dial.setPointerCapture(e.pointerId); dial.classList.add('drag');
  $('.b-' + k).classList.add('hot');
});
dial.addEventListener('pointermove', (e) => {
  if (!drag || e.pointerId !== drag.id) return;
  const horiz = drag.k === 'y' || drag.k === 'd';
  const d = horiz ? e.clientX - drag.x : drag.y - e.clientY;
  const dt = Math.max(1, e.timeStamp - drag.t), sp = Math.abs(d) / dt;
  drag.x = e.clientX; drag.y = e.clientY; drag.t = e.timeStamp;
  drag.acc += d;
  const px = PX[drag.k], n = Math.trunc(drag.acc / px);
  if (n) { drag.acc -= n * px; step(drag.k, n * (drag.k === 'y' && sp > 0.9 ? 5 : 1)); }
});
function endDrag(e) { if (!drag || (e && e.pointerId !== drag.id)) return; $('.b-' + drag.k).classList.remove('hot'); drag = null; dial.classList.remove('drag'); }
dial.addEventListener('pointerup', endDrag); dial.addEventListener('pointercancel', endDrag);

/* ── 키보드: 숫자판마다 ←→↑↓ · PgUp/PgDn · Home/End ── */
dial.addEventListener('keydown', (e) => {
  const p = e.target.closest('.gd-pill'); if (!p) return;
  const k = p.dataset.k, big = k === 'y' ? 10 : k === 'h' ? 6 : 5;
  const m = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1, PageUp: big, PageDown: -big }[e.key];
  if (m) { e.preventDefault(); step(k, m); return; }
  if (e.key === 'Home' || e.key === 'End') {
    e.preventDefault(); const end = e.key === 'End';
    if (k === 'y') S.y = end ? YMAX : YMIN; else if (k === 'mo') S.mo = end ? 12 : 1; else if (k === 'd') S.d = end ? dim() : 1; else if (!S.tu) S.h = end ? 23 : 0;
    fix(); draw();
  }
});

/* ── 2×2 직접 입력 ── */
form.addEventListener('input', (e) => {
  const f = form.elements, t = e.target;
  if (t === f.y) { const v = +t.value; if (t.value.length === 4 && v >= YMIN && v <= YMAX) { S.y = v; fix(); draw(); } return; }
  if (t === f.t) { const m = /^(\d{2}):(\d{2})/.exec(t.value); if (m) { S.h = +m[1]; S.mi = +m[2]; draw(); } }
});
form.addEventListener('change', (e) => {
  const f = form.elements, t = e.target;
  if (t === f.y) { const v = +t.value; if (Number.isInteger(v) && v >= YMIN && v <= YMAX) S.y = v; }
  else if (t === f.mo) S.mo = +t.value;
  else if (t === f.d) S.d = +t.value;
  else if (t === f.tu) S.tu = t.checked;
  else if (t === f.leap) S.leap = t.checked;
  else if (t.name === 'cal') S.cal = t.value;
  fix(); draw();
});
form.elements.y.addEventListener('blur', () => draw());

/* ── 계산: 기존 엔진에 그대로 ── */
form.addEventListener('submit', (e) => {
  e.preventDefault(); err.textContent = '';
  const f = form.elements;
  const input = { calendar: S.cal, year: S.y, month: S.mo, day: S.d, regionLongitude: +f.place.value, dayBoundary: f.db.value };
  if (S.cal === 'lunar' && S.leap) input.isLeapMonth = true;
  if (S.tu) input.timeUnknown = true; else { input.hour = S.h; input.minute = S.mi; }
  const g = [...form.querySelectorAll('[name=g]')].find((r) => r.checked); if (g) input.gender = g.value;
  let r;
  try { r = compute(input); } catch (x) { err.textContent = x && x.message ? x.message : '입력을 다시 확인해 주세요.'; out.hidden = true; return; }
  const P = r.pillars, cols = [['시주', P.hour], ['일주', P.day], ['월주', P.month], ['년주', P.year]];
  out.innerHTML = `<h3>내 여덟 글자</h3><p class="gd-meta">${[P.year, P.month, P.day, P.hour].filter(Boolean).map((p, i) => p.kor + ['년', '월', '일', '시'][i]).join(' · ')}</p>` +
    `<div class="gd-pp">${cols.map(([l, p]) => `<div><small>${l}</small><b>${p ? p.hanja : '—'}</b><small>${p ? p.kor : '시각 모름'}</small></div>`).join('')}</div>` +
    `<p class="gd-meta">양력 ${r.meta.solarDate}${r.meta.lunarDate ? ' · 음력 ' + r.meta.lunarDate + (r.meta.lunarIsLeapMonth ? ' (윤달)' : '') : ''}${r.meta.apparentTime ? ' · 진태양시 ' + r.meta.apparentTime : ''}</p>` +
    (r.meta.nearBoundaryWarning ? `<p class="gd-meta">${r.meta.nearBoundaryWarning}</p>` : '');
  out.hidden = false;
  out.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'nearest' });
});

fix(); draw();
window.__gd = { S, step, dim, leapExists }; // 시안 점검용
